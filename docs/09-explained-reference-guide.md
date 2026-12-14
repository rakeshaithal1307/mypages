# GoCrackIt (GCI) Database Reference Guide (v4.0)
### Detailed Explanation of Every Table & Every Column

> [!NOTE]
> **How to Read This Document:**
> This guide complements the technical DDL specification ([gci_database_architecture_v4_detailed.md](file:///C:/Users/admin/.gemini/antigravity/brain/dc857edc-1c48-4ddb-a24a-06f0969d09ab/gci_database_architecture_v4_detailed.md)). For every table, it explains **why the table exists** in the new architecture and **what every column stores**.

---

## Global Audit Columns (Present on Every Table)

Because `audit_logs` was removed per team review, **every table** in the database automatically maintains its own UTC audit trail via database triggers/ORM hooks:

* **`created_by`**: The `users.id` of the person who created the row (`NULL` if created automatically by the system or during self-signup).
* **`created_at`**: Auto-filled UTC timestamp (`TIMESTAMPTZ`) recording exactly when the row was created. Never accepted from API payloads.
* **`updated_by`**: The `users.id` of the person who last modified the row.
* **`updated_at`**: Auto-updated UTC timestamp (`TIMESTAMPTZ`) refreshed on every `UPDATE`. Never accepted from API payloads.

---

## Module 1: Identity, Access Control (RBAC), Preferences & Tenants

### 1.1 `users`
* **Why it exists:** Serves as the single canonical login and authentication registry for all personas (mentees, mentors, institute admins, ops admins). Separating authentication from personal profile details (`user_details`) and status (`user_account_statuses`) keeps login queries fast and secure.
* **Columns:**
  * `id`: Unique `UUID` primary key for the user across the entire platform.
  * `firebase_uid`: Unique Google/Firebase authentication ID used for SSO login (`NULL` if the user hasn't logged in via Firebase yet).
  * `email`: Primary login and communication email (case-insensitive uniqueness enforced via `LOWER(email)`).
  * `phone`: Mobile contact number.
  * `is_verified`: Boolean indicating whether the user's email/phone has been verified.
  * `last_login_at`: UTC timestamp of the user's most recent platform login.
  * `is_deleted`: Soft-delete flag (ISO 27001 retention); the exact deletion timestamp is tracked by `updated_at`.

### 1.2 `user_account_statuses`
* **Why it exists:** Isolates account lifecycle state (`active`, `suspended`, `deactivated`, etc.) into a strict 1-to-1 table (`PRIMARY KEY (id, user_id)` + `UNIQUE(user_id)`) instead of keeping a simple `is_active` boolean on `users`. The timestamp of the last status change is automatically tracked by `updated_at`.
* **Columns:**
  * `id`: Unique `UUID` for the status record.
  * `user_id`: Foreign key to `users(id)`, unique so each user has exactly one status row.
  * `account_status`: Current lifecycle state (`active`, `inactive`, `suspended`, `pending_verification`, `deactivated`).
  * `reason`: Optional explanation for why an account was suspended or deactivated.

### 1.3 `user_details`
* **Why it exists:** Holds personal display attributes and institutional affiliation separately from authentication (`users`) so personal edits don't touch auth records.
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `user_id`: 1-to-1 foreign key to `users(id)`.
  * `institute_id`: Foreign key to `institutes(id)` (moved out of `user_roles`). Links B2B students and institute admins to their university/college (`NULL` for B2C users or global ops admins).
  * `full_name`: User's full display name.
  * `avatar_url`: Public S3/CDN link to the user's profile picture.
  * `linkedin_url`: Public LinkedIn profile URL.

### 1.4 `roles` & `user_roles`
* **Why they exist:** A single user can act as both a `mentee` and a `mentor`, or an `ops_admin` and a `mentor`. Instead of hardcoding a single role on `users`, `roles` defines the available personas and `user_roles` assigns one or more personas to each user. Granular permissions (`permissions`, `role_permissions`) are handled in the API layer.
* **Columns (`roles`):**
  * `id`: Unique `UUID` primary key.
  * `role_code`: Machine-readable key (`super_admin`, `ops_admin`, `institute_admin`, `mentor`, `mentee`).
  * `role_name`: Human-readable title (e.g., `"Operations Admin"`).
  * `description`: Summary of what the role can do.
  * `is_system`: Protects core built-in roles from accidental deletion or renaming.
  * `status`: Role lifecycle state (`active`, `inactive`, `deprecated`).
* **Columns (`user_roles`):**
  * `id`: Unique `UUID` primary key.
  * `user_id`: Foreign key to `users(id)`.
  * `role_id`: Foreign key to `roles(id)`.
  * `status`: Assignment status (`active`, `inactive`, `revoked`).

### 1.5 `user_preferences`
* **Why it exists:** Stores dynamic user settings without adding new columns every time a UI or notification preference is introduced. Using `role_id` allows every persona (`mentor`, `mentee`, `ops_admin`) to have its own settings, while `role_id = NULL` stores global settings like `default_persona` (which replaces `active_persona` on `users` to prevent mobile vs. desktop session collisions).
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `user_id`: Foreign key to `users(id)`.
  * `role_id`: Optional foreign key to `roles(id)` scoping the preference to a specific persona.
  * `preference_key`: Setting name (e.g., `default_persona`, `ui_theme`, `notification_email`, `notification_whatsapp`).
  * `preference_value`: `JSONB` value preserving native types (`"mentor"`, `true`, `2`).
  * `status`: `active` or `inactive`.

### 1.6 `institutes` & `institute_preferences`
* **Why they exist:** `institutes` is the multi-tenant directory for B2B partner universities and corporate clients. `institute_preferences` stores dynamic institution-level policy rules (like `allow_student_self_cancel`) as key-value pairs so new B2B rules don't require database migrations.
* **Columns (`institutes`):**
  * `id`: Unique `UUID` primary key.
  * `code`: Short slug/code (`IIMA`, `XLRI`, `ISB`).
  * `name`: Full official institution name.
  * `billing_email`: Email address for consolidated institutional invoicing.
  * `sequence`: Numeric sort order in UI dropdowns.
  * `status`: Tenant state (`active`, `inactive`, `onboarding`, `suspended`).
* **Columns (`institute_preferences`):**
  * `id`: Unique `UUID` primary key.
  * `institute_id`: Foreign key to `institutes(id)`.
  * `preference_key`: Policy name (e.g., `allow_student_self_cancel`, `max_reschedules`).
  * `preference_value`: `JSONB` policy value (`false`, `2`).
  * `status`: `active` or `inactive`.

### 1.7 `master_programs` & `cohorts`
* **Why they exist:** Normalizes free-text academic degree/batch strings from the legacy DB (`EPGP`, `PGP`, `XLRI_BM_2024_26`) into structured academic hierarchies so B2B reporting, quizzes, and candidate resources can be cleanly scoped to a program or batch.
* **Columns (`master_programs`):**
  * `id`: Unique `UUID` primary key.
  * `institute_id`: Parent `institutes(id)`.
  * `program_code`: Short code (`EPGP`, `PGP`, `IPMX`, `BTECH-CS`).
  * `program_name`: Full degree/program name.
  * `degree_type`: Category (`MBA`, `BTech`, `Executive`).
  * `status`: `active`, `inactive`, or `archived`.
* **Columns (`cohorts`):**
  * `id`: Unique `UUID` primary key.
  * `institute_id`: Parent `institutes(id)`.
  * `program_id`: Optional parent `master_programs(id)`.
  * `cohort_code`: Canonical legacy batch identifier (`XLRI_BM_2024_26`).
  * `cohort_name`: Human-readable batch name.
  * `batch_year`: Academic year range (`2024-2026`).
  * `sequence`: Display sort order.
  * `status`: `active`, `completed`, or `archived`.

---

## Module 2: Profiles, Internal Vetting, Taxonomies, Badges & Availability

### 2.1 `mentee_profiles`
* **Why it exists:** Holds candidate-specific onboarding data, academic links, storage quotas, and expectations separately from `users`. Supports both B2B students (linked to `program_id`/`cohort_id`) and B2C freshers (using fallback custom text fields so unlisted colleges don't pollute `institutes`).
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `user_id`: 1-to-1 foreign key to `users(id)`.
  * `program_id`: Foreign key to `master_programs(id)` for B2B students (`NULL` for B2C).
  * `cohort_id`: Foreign key to `cohorts(id)` for B2B students (`NULL` for B2C).
  * `custom_college_name`: Free-text college name for B2C/unlisted colleges.
  * `custom_program_name`: Free-text degree/program for B2C students.
  * `custom_batch_year`: Free-text graduation year for B2C students.
  * `institutional_email`: Student's official `.edu` / `.ac.in` campus email.
  * `total_experience_months`: Aggregated total months of work experience.
  * `bio_notes`: Candidate background summary.
  * `expectations`: What the candidate hopes to gain from mentoring.
  * `enrollment_type`: `B2B`, `B2C`, `Corporate`, or `Sponsored`.
  * `can_reschedule`: Flag indicating whether the candidate is permitted to reschedule appointments.
  * `storage_used_bytes`: Tracks uploaded file volume against the 20 MB candidate storage limit.
  * `status`: `active`, `graduated`, `suspended`, or `inactive`.

### 2.2 `mentor_profiles`
* **Why it exists:** Holds all mentor-owned and public-facing profile information, coaching skills, calculated ratings, daily capacity limits, and seasonal availability check-ins. Admin-only fields are separated into `mentor_admin_details` for strict security isolation.
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `user_id`: 1-to-1 foreign key to `users(id)`.
  * `about`: Public "About Me" multi-paragraph biography (migrated from legacy `mentor.headline`).
  * `why_mentor`: Mentor's motivation essay ("Why I want to be a mentor at GoCrackIt", migrated from `mentor.description`).
  * `current_location`: City/metro region (from `mentor.location`).
  * `ready_to_travel`: Indicates willingness to travel for offline campus drives.
  * `intro_video_url`: Link to the mentor's short video introduction.
  * `mentoring_skills`: Array of coaching/functional skill tags (`TEXT[]`).
  * `preferred_delivery_modes`: Array of preferred session modes (`['Video', 'Phone']`).
  * `total_experience_years`: Total industry work experience in years.
  * `average_rating`: Dynamically computed average score from `reflections` (`DEFAULT NULL` for new mentors until they receive ratings).
  * `rating_count`: Total number of candidate ratings received.
  * `completed_sessions_count`: Total completed sessions (computed from `appointments`).
  * `max_daily_sessions`: Booking throttle limiting sessions per day (`DEFAULT 2`; `NULL` = unlimited for campus events).
  * `is_photo_published`: Consent toggle controlling whether the mentor's photo and profile appear publicly.
  * `is_linkedin_published`: Consent toggle controlling whether the mentor's LinkedIn link appears publicly.
  * `seasonal_status`: Mentor's seasonal check-in response (`continue`, `on_break`, `unavailable` — merged from `mentor_availability_updation`).
  * `availability_notes`: Free-text seasonal availability notice (e.g., *"Minimum 2-week notice"*).
  * `availability_confirmed_at`: UTC timestamp of the mentor's last seasonal confirmation.
  * `status`: `active`, `inactive`, or `on_leave`.

### 2.3 `mentor_admin_details`
* **Why it exists:** Physically isolates confidential Ops/Admin vetting data from `mentor_profiles` so public or mentor-facing APIs can never accidentally expose internal comments, `do_not_use` flags, or `tier_1`/`tier_2` labels.
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `mentor_id`: 1-to-1 foreign key to `mentor_profiles(id)`.
  * `approval_status`: Onboarding gate (`pending`, `approved`, `rejected`, `suspended`).
  * `approved_at`: UTC timestamp when the mentor was approved.
  * `approved_by`: `users.id` of the Ops admin who approved the mentor.
  * `mentor_tier`: Admin-assigned category (`tier_1`, `tier_2`) based on educational/career background.
  * `do_not_use`: Internal suppression flag hiding mentors with complaints or low ratings from search results regardless of active status.
  * `search_keywords`: Array of admin/AI-curated expertise keywords used for mentor search.
  * `internal_rank_score`: Cron-computed ranking score balancing open availability, Bayesian rating, and session volume.
  * `manual_rank_boost`: Optional numeric offset applied by Ops to override ranking order.
  * `admin_comments`: Internal vetting and interview notes.
  * `special_comments`: Additional operational flags or instructions.

### 2.4 `master_domains` & `mentor_domains`
* **Why they exist:** Replaces comma-separated strings (`mentor.area_of_interest`) with a normalized catalog (`master_domains`) and junction table (`mentor_domains`) so mentors can be cleanly filtered and capped at 1–5 domains.
* **Columns (`master_domains`):** `id`, `domain_name` (unique, e.g., `Consulting`, `Product Management`), `description`, `sequence`, `status`.
* **Columns (`mentor_domains`):** `id`, `mentor_id` (FK to `mentor_profiles`), `domain_id` (FK to `master_domains`, `UNIQUE (mentor_id, domain_id)`), `is_primary` (marks the mentor's primary domain vs. admin-added secondary domains), `sequence` (1–5), `status`.

### 2.5 `master_ic_igc_codes`
* **Why it exists:** Retains the canonical Industry Classification (`IC`) and Industry Group Classification (`IGC`) taxonomy used for mentor semantic / cosine similarity search (`master_industry` was consolidated into this table).
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `industry`: Canonical industry name (`Accounting`, `Airlines/Aviation`).
  * `ic_code`: Unique granular industry integer code (`UNIQUE`).
  * `igc_code`: Broad industry group integer code.
  * `igc_description`: Human-readable sector description (`Finance Sector`, `Aviation Sector`).
  * `status`: `active`, `inactive`, or `deprecated`.

### 2.6 `services` & `mentor_services`
* **Why they exist:** `services` is the master catalog of mentorship offerings. Its primary key is `SMALLINT` to preserve exact legacy IDs (`1 = Career Conversations`, `2 = Resume Reviews`, `3 = Mock Interviews`, `4 = Internship Mentoring`). `mentor_services` maps which services each mentor offers.
* **Columns (`services`):** `id` (`SMALLINT` `1..4`), `service_code` (`CC`, `RR`, `MI`, `IM`), `service_name`, `duration_minutes`, `default_price`, `sequence`, `status`.
* **Columns (`mentor_services`):** `id`, `mentor_id` (FK), `service_id` (`SMALLINT` FK, `UNIQUE (mentor_id, service_id)`), `custom_price` (optional override), `status`.

### 2.7 `mentor_badges` & `mentor_badges_assigned`
* **Why they exist:** Tracks milestone badges (e.g., `25 Sessions Completed`, `50 Sessions Completed`, `Mentor of the Month`) awarded automatically via cron or manually by Ops.
* **Columns (`mentor_badges`):** `id`, `badge_name`, `badge_image_url` (S3 icon), `milestone_sessions` (threshold like `25`, `50`, `100`, `1000`, or `NULL` for manual awards), `sequence`, `status`.
* **Columns (`mentor_badges_assigned`):** `id`, `mentor_id` (FK), `badge_id` (FK), `status` (`active`, `revoked`). `created_at` records when the badge was awarded.

### 2.8 `work_experiences` & `educations`
* **Why they exist:** Unified employment and academic history tables shared by both candidates and mentors (avoiding duplicate `mentor_exp` vs `user_designation` tables).
* **Columns (`work_experiences`):**
  * `id`, `user_id` (FK to `users`).
  * `company_name`: Cleaned company name.
  * `company_alias`: Normalized canonical company brand for Memgraph graph matching.
  * `designation`: Cleaned job title.
  * `industry`: Industry text label.
  * `ic_igc_code_id`: Foreign key to `master_ic_igc_codes(id)` for semantic search.
  * `start_date`: Employment start date (nullable for incomplete 2018 legacy records).
  * `end_date`: Employment end date (`NULL` when `is_current = true`).
  * `is_current`: Indicates active role.
  * `duration_months`: Pre-calculated duration in months for fast profile/experience totals.
  * `description`: Role responsibilities and achievements.
  * `sequence`, `status`.
* **Columns (`educations`):**
  * `id`, `user_id` (FK), `institution_name`, `degree_name`, `field_of_study`, `start_year` (`INTEGER`, nullable), `end_year` (`INTEGER`, nullable), `grade_or_gpa`, `sequence`, `status`.

### 2.9 `career_transitions` & `profile_other_details`
* **Why they exist:** `career_transitions` captures "X-to-Y" career pivots (`from_role`/`from_industry` → `to_role`/`domain_id`/`target_companies`) for Memgraph recommendations and fresher targeting. `profile_other_details` stores certificates, projects, publications, and awards in one flexible table.
* **Columns (`career_transitions`):** `id`, `user_id` (FK), `domain_id` (FK to `master_domains` for fresher matching), `from_role` (`NULL` for freshers), `from_industry`, `to_role`, `to_industry`, `target_companies` (`TEXT[]`), `transition_type` (`target` vs `achieved`), `how_i_cracked_it`, `status`.
* **Columns (`profile_other_details`):** `id`, `user_id` (FK), `detail_type` (`certificate`, `project`, `publication`, `award`, `patent`), `title`, `organization`, `issue_date`, `is_ongoing`, `url`, `description`, `attributes` (`JSONB`), `sequence`, `status`.

### 2.10 `mentor_availability_rules`
* **Why it exists:** Stores recurring weekly availability windows migrated from `mentor_availability` (ignoring 8× duplicated `wp_ea_connections`). Weekly slots remain anchored in **IST (`Asia/Kolkata`)** so early-morning slots never shift days across midnight.
* **Columns:** `id`, `mentor_id` (FK), `day_of_week` (`Monday`..`Sunday`), `start_time` (`TIME`), `end_time` (`TIME`), `timezone` (`DEFAULT 'Asia/Kolkata'`), `effective_from` (`DATE`), `effective_to` (`DATE`), `status` (`active`, `paused`, `expired`).

### 2.11 `mentee_resumes`
* **Why it exists:** Personal multi-version resume vault allowing mentees to store and manage multiple resume versions (e.g., `"Consulting CV v1"`, `"PM Resume v2"`) on their profile before booking, enforce the 20 MB storage cap in `mentee_profiles.storage_used_bytes`, and attach a saved version to any appointment without duplicating S3 files.
* **Columns:** `id`, `mentee_user_id` (FK), `parent_resume_id` (optional self-FK for v1 → v2 lineage), `resume_title`, `version_number`, `original_filename`, `s3_key` (private S3 object key), `mime_type`, `file_size_bytes`, `is_primary` (default resume for booking), `status` (`active`, `archived`, `deleted`).

---

## Module 3: Operations, Group Webinars, Chat & Reflections

### 3.1 `appointments`
* **Why it exists:** Core operational ledger for **both** 1:1 sessions (`wp_ea_appointments`) and group masterclasses/webinars (`one_to_many_sessions`), with Google Meet and Google Calendar sync support (`room_or_venue` removed per review).
* **Columns:**
  * `id`: Unique `UUID` primary key.
  * `legacy_id`: Historical MySQL ID for traceability.
  * `session_type`: `one_to_one`, `group_webinar`, or `campus_workshop`.
  * `session_title`: Title/topic for group webinars (e.g., `"IIMB EPGP Kickoff"`).
  * `max_attendees`: Seat capacity (`1` for 1:1, `30–100+` for group sessions).
  * `mentee_user_id`: Candidate in a 1:1 session (`NULL` for group sessions; attendees live in `appointment_attendees`).
  * `mentor_user_id`: Mentor conducting the session.
  * `service_id`: `SMALLINT` FK to `services(id)`.
  * `context_id`: FK to `service_contexts(id)`.
  * `context_description`: Pre-session topic/context submitted at booking (`wp_ea_fields`).
  * `additional_notes`: Candidate agenda/notes submitted at booking (`wp_ea_fields`).
  * `institute_id` & `cohort_id`: Sponsoring B2B institute/cohort (resolved via `cohort_code`).
  * `session_start` & `session_end`: Exact session start/end datetimes stored in **UTC (`TIMESTAMPTZ`)**.
  * `duration_minutes`: Length of session in minutes.
  * `session_number`: Sequence number in multi-session engagements.
  * `status`: `pending`, `confirmed`, `completed`, `cancelled`, `no_show`, or `rescheduled`.
  * `delivery_mode`: `online`, `phone`, or `offline`.
  * `meeting_url`: Google Meet / video conference link (`hangouts.hangouts_link`).
  * `calendar_event_id`: Google Calendar event ID used to `patch` or `delete` calendar invites on reschedule/cancel.
  * `booking_source`: `b2c`, `ops_bulk_allocation`, or `campus_kiosk`.
  * `payment_status`: `unpaid`, `paid`, `waived`, or `institutional_invoice`.
  * `is_feedback_suppressed`: Ops switch to withhold evaluation visibility (`admin_closed_feedback`).

### 3.2 `appointment_attendees`
* **Why it exists:** Tracks student registrations and attendance for group webinars and cohort masterclasses (`UNIQUE (appointment_id, mentee_user_id)`).
* **Columns:** `id`, `appointment_id` (FK), `mentee_user_id` (FK), `attendance_status` (`registered`, `attended`, `absent`, `cancelled`). `created_at` tracks registration time.

### 3.3 `chat_threads` & 3.4 `chat_messages`
* **Why they exist:** Dual-mode messaging engine supporting both operational session chats (`thread_type = 'appointment'`) and Freemium Mentor Direct Messages (`thread_type = 'direct_dm'`).
* **Columns (`chat_threads`):** `id`, `thread_type`, `appointment_id` (nullable FK), `mentee_user_id` (nullable FK for group Q&A), `mentor_user_id` (FK), `is_paid`, `free_responses_left` (Freemium 1-free-reply gate), `status` (`open`, `locked`, `archived`).
* **Columns (`chat_messages`):** `id`, `thread_id` (FK), `sender_user_id` (FK), `message_text`, `attachment_url`, `is_read`, `read_at` (UTC), `status` (`active`, `deleted`).

### 3.5 `appointment_files`
* **Why it exists:** Versioned document vault for candidate resumes, job descriptions, and mentor-revised resume uploads (`appointment_files` + `appointment_files_revised`).
* **Columns:** `id`, `appointment_id` (FK), `mentee_resume_id` (nullable FK to `mentee_resumes` when attaching a saved profile resume), `file_type` (`initial_resume`, `revised_resume`, `jd`, `case_file`), `original_filename`, `s3_key`, `version_number`, `mentor_approved` (sign-off flag), `uploaded_by` (nullable FK for legacy 2018 rows), `status`.

### 3.6 `reflections`
* **Why it exists:** Captures candidate ratings and takeaways on 1:1 and group sessions (merging `reflection` + `reflection_all` + `one_to_many_feedbacks`, keyed by `UNIQUE (appointment_id, mentee_user_id)`).
* **Columns:** `id`, `appointment_id` (FK), `mentee_user_id` (FK), `helpfulness_score` (1–5), `mentor_rating` (1–5), `mentee_action_items`, `learnings`, `what_could_improve`, `is_testimonial_allowed`, `status`.

---

## Module 4: Dynamic Multi-Institute Rubrics & Evaluations

### 4.1 `service_contexts`
* **Why it exists:** Defines selectable interview/mentorship rubric specializations per service (e.g., `Product Management`, `Management Consulting`, `Resume Based`, `Human Resources`—with legacy `HR` merged into `Human Resources`, and `Internship Mentoring - 1st/2nd/3rd session`). Supports both global platform contexts (`is_global = true`) and custom contexts restricted to specific institutes/programs via `service_context_scopes`.
* **Columns:** `id`, `service_id` (`SMALLINT` FK to `services`), `context_code` (unique slug), `context_name` (display title), `description`, `is_global` (`true` = all B2C & B2B; `false` = scoped), `enable_red_flag` (toggles Red Flag section on the evaluation form), `sequence`, `status` (`active`, `draft`, `inactive`, `archived`).

### 4.2 `service_context_scopes`
* **Why it exists:** Allows a custom non-global context (`is_global = false`) to be shared across **multiple specific institutes**, or narrowed down to a specific academic **program** (`EPGP`, `PGP`, `HRM`) or yearly **cohort** without duplicating the context.
* **Columns:** `id`, `context_id` (FK to `service_contexts`), `institute_id` (FK to `institutes`), `program_id` (nullable FK to `master_programs`), `cohort_id` (nullable FK to `cohorts`), `status` (`active`, `inactive`).

### 4.3 `master_feedback_fields` & 4.4 `context_feedback_fields`
* **Why they exist:** Replaces legacy `$`/`*`-delimited `feedback_fields` strings, `feedback_categories`, and hardcoded `ALTER TABLE feedbacks` columns with a 100% database-driven form builder. Ops can create brand-new contexts, add institute- or program-specific (`master_programs`) custom questions, configure 1–4 radio weights or dropdowns, and hide specific fields from students purely via database rows—zero code changes required.
* **Columns (`master_feedback_fields`):** `id`, `field_code` (clean typo-fixed canonical slug like `domain_or_industry_knowledge`, `business_acumen_and_strategic_thinking`, `suggestions`, `project_usefulness`), `legacy_field_name` (exact old MySQL `feedbacks` column name like `domin_or_industry_knowledge` for lossless ETL), `default_label`, `competency_group` (`Problem Solving`, `Communication`, `Domain Expertise`, `SIEP`, `Summary`), `default_button_type`, `status`.
* **Columns (`context_feedback_fields`):** `id`, `context_id` (FK), `field_id` (FK), `institute_id` / `program_id` / `cohort_id` (nullable FKs allowing institute-, program-, or batch-specific extra/overridden questions inside any context), `label` (context-specific prompt), `explanation` (mentor evaluation tooltip), `button_type` (`option_button`, `dropdown`, `textarea`, `checkbox`), `options_config` (`JSONB` weights/choices, e.g., `Needs Improvement -> 1 .. Excellent -> 4` or `Yes / No`), `is_required`, `is_visible_to_student` (`false` hides stakeholder-private fields like `feedback_to_company` or SIEP-3 `comments`), `is_visible_to_institute`, `sequence`, `status`.

### 4.5 `evaluations`, 4.6 `evaluation_responses` & 4.7 `evaluation_red_flags`
* **Why they exist:** Unpivots the 59-column `feedbacks` table into a clean submission header (`evaluations`) + typed dynamic field responses (`evaluation_responses`), while keeping disciplinary red-flag escalations physically segregated in `evaluation_red_flags` per ISO/IEC 27001 Defense-in-Depth so student APIs can never accidentally leak private warnings.
* **Columns (`evaluations`):** `id`, `appointment_id` (unique FK), `context_id` (FK to `service_contexts`), `mentor_id` (FK), `overall_score` (auto-computed average of numeric `option_button` responses `1.00–4.00`), `status` (`draft`, `submitted`, `reviewed`), `submitted_at` (UTC).
* **Columns (`evaluation_responses`):** `id`, `evaluation_id` (FK), `context_field_id` (FK to `context_feedback_fields`), `field_id` (FK to `master_feedback_fields` for fast competency analytics), `selected_option` (`Excellent`, `Good`, `Average`, `Needs Improvement`, `Yes`, `No`, `Not Tested`), `numeric_score` (`1..4`), `text_value` (`action_point`, `overall_fit`, `suggestions`, `feedback_to_company`), `boolean_value`, `status`.
* **Columns (`evaluation_red_flags`):** `id`, `evaluation_id` (unique FK), `appointment_id` (unique FK), `is_red_flag`, `private_notes` (`Red Flag Comments`), `escalated_to_institute` (Director escalation switch), `resolution_notes` (internal Ops triage notes), `status` (`open`, `under_review`, `resolved`).

---

## Module 5: Financial Operations, Notifications & Graph Sync

### 5.1 `payments`
* **Why it exists:** Dedicated candidate checkout ledger (`appointment_payment`) supporting multiple payment attempts/retries per booking, Razorpay/Cashfree/Instamojo references, GST/discount breakdowns, and partial refunds.
* **Columns:** `id`, `user_id` (paying candidate), `appointment_id` (nullable FK), `payment_gateway`, `gateway_order_id`, `gateway_transaction_id`, `gross_amount`, `discount_amount`, `tax_amount`, `amount_paid`, `currency`, `status`, `gateway_payload` (`JSONB`).

### 5.2 `mentor_session_commitments`
* **Why it exists:** Separates Operations' **pre-start-of-day promise** from Accounts' final settlement (`mentor_payouts`). Before a campus drive or bulk session day starts, Ops records that a mentor has promised `N` sessions (e.g., `18`) for an `amount_promised` (e.g., `₹4,000`). `completed_sessions_count` stays **`NULL`** until the day concludes so unrun commitments are never confused with `0` completed sessions.
* **Columns:** `id`, `mentor_id` (FK), `institute_id` (nullable FK), `cohort_id` (nullable FK), `commitment_type` (`campus_day_rate`, `group_session`, `bulk_allocation`), `session_date`, `promised_sessions_count`, `completed_sessions_count` (nullable `INTEGER`, `NULL` until completed), `amount_promised`, `remarks`, `status` (`promised`, `in_progress`, `fulfilled`, `partially_fulfilled`, `cancelled`).

### 5.3 `mentor_payouts`
* **Why it exists:** Accounts settlement ledger supporting 1:1 session payouts (`mentor_payment`), group workshop payouts (`one_to_many_sessions`), and settlements linked to pre-day promises (`commitment_id` → `mentor_session_commitments`, migrated from `mentor_per_day_sessions`).
* **Columns:** `id`, `payout_type` (`per_appointment`, `campus_day_rate`, `group_session`), `appointment_id` (nullable with partial unique index), `commitment_id` (nullable FK to `mentor_session_commitments`), `mentor_id` (FK), `institute_id` (FK for campus drives), `amount_promised`, `amount_paid`, `payment_status`, `settlement_date`, `remarks`.

### 5.4 `mentor_expenses`
* **Why it exists:** Tracks mentor travel, hotel, and food reimbursement claims from campus visits.
* **Columns:** `id`, `mentor_id` (FK), `institute_id` (FK resolved via `cohort_code`), `expense_date`, `category`, `payment_mode`, `amount`, `bill_receipt_url` (nullable for legacy rows), `status`, `remarks`.

### 5.5 `notifications_log`
* **Why it exists:** Tracks automated Email and WhatsApp deliveries and links directly to `appointment_id` so 12-hour and 30-minute session reminders are idempotent and never sent twice.
* **Columns:** `id`, `recipient_user_id` (FK), `appointment_id` (nullable FK), `channel` (`email`, `whatsapp`), `template_code` (`REMINDER_12H`, `SESSION_BOOKED`), `destination`, `status` (`queued`, `sent`, `failed`, `delivered`), `scheduled_for`, `sent_at`, `error_message`.

### 5.6 `graph_sync_outbox`
* **Why it exists:** Implements the transactional outbox pattern so profile, work experience, and career transition updates in PostgreSQL are reliably synchronized into Memgraph without dual-write inconsistencies.
* **Columns:** `id`, `event_type`, `payload` (`JSONB`), `status` (`pending`, `processed`, `failed`), `retry_count`, `last_error`, `processed_at`.

---

## Section 6: Additional Tables (Legacy Backup, Retention & Phase-2 "Migrate As-Is")

> [!IMPORTANT]
> These 27 tables are migrated primarily for historical backup, static CMS retention, or Phase-2 features ("migrate as-is" with standardized UTC audit columns), kept separate at the end so the core 43-table Phase-1 architecture stays uncluttered.

### 6.1 `saf_forms` (Phase 2 — Migrate As-Is)
* **Why it exists:** Preserves candidate Self-Assessment Forms (`sa_forms`) for Phase 2 introspection workflows.
* **Columns:** `id`, `mentee_user_id` (FK), `career_interests`, `likes_in_career`, `strengths`, `weaknesses`, `skills`, `accomplishments`, `personal_brand`, `start_doing`, `continue_doing`, `stop_doing`, `status`.

### 6.2 `cdp_master_goals`, `cdp_categories`, `cdp_candidate_goals`, `cdp_plans` & `cdp_sample_plans`
* **Why they exist:** Full relational migration of the Career Development Plan (CDP) module (18,450+ candidate action plans):
  * `cdp_master_goals`: Master goal catalog (`id`, `goal_name`, `image_url`, `status`).
  * `cdp_categories`: Development categories (`id`, `category_name`, `info`, `status`).
  * `cdp_candidate_goals`: Links a candidate (`mentee_user_id`) to chosen `goal_id` (`status`).
  * `cdp_plans` & `cdp_sample_plans`: Action items (`mentee_user_id` for personal plans, `NULL` for sample templates; `goal_id`, `category_id`, `action_item`, `resources`, `start_date`, `target_end_date`, `status`, `remarks`).

### 6.3 `candidate_one_to_one_resources` & `candidate_resources`
* **Why they exist:**
  * `candidate_one_to_one_resources`: Retains historical personal Google Drive links (`resource_link`, `drive_file_id`), AI/written summaries (`summary_link`), session descriptions, and recording durations (`duration_in_minutes`, `sequence`) per candidate/appointment/cohort.
  * `candidate_resources`: Retains cohort-level preparation materials (`cohort_id`, `title`, `resource_description`, `resource_url`, `embed_html`, `sequence`).

### 6.4 `session_transcripts` & `session_insights`
* **Why they exist:** Retains meeting recordings and 278 MB of speech-to-text transcripts (`session_transcripts`: `appointment_id`, `raw_transcript`, `audio_recording_url`, `duration_seconds`, `speech_engine`, `status`) along with structured AI-extracted quotes, keywords, Q&As, and case studies (`session_insights`: `appointment_id`, `insight_type`, `content_payload` `JSONB`, `status`).

### 6.5 `gd_feedbacks`, 6.6 `workshop_feedbacks` & 6.7 `resume_scores`
* **Why they exist:**
  * `gd_feedbacks`: Retains structured 1–5 offline Group Discussion rubric scores (`content_quality`, `communication`, `leadership`, `build_on_others_points`, `consistency_of_participation`, `gd_topic`, `remarks`).
  * `workshop_feedbacks`: Retains QR-code feedback for open/B2C workshops (`session_code`) that don't have an `appointment_id` or `institute_id`.
  * `resume_scores`: Retains Excel-uploaded quantitative resume & profile ratings (`resume_strength`, `profile_strength`, `communication_skill`, `resume_fitment_to_major`, `mentor_comments`).

### 6.8–6.10 Question Bank (`questionbank_domains`, `questionbank_categories`, `questionbank_questions`)
* **Why they exist:** Powers static interview preparation pages populated via Excel dumps:
  * `questionbank_domains`: Domains (`Marketing`, `Finance`).
  * `questionbank_categories`: Categories (`Key companies trends`, `Key industry and domain trends`).
  * `questionbank_questions`: Questions, model `answer`, and 3-tier grading rubrics (`average_rubric`, `strong_rubric`, `exceptional_rubric`).

### 6.11–6.16 Quizzes (`quiz_topics`, `quiz_topic_institutes`, `quiz_questions`, `quiz_answers`, `quiz_candidate_responses`, `quiz_candidate_scores`)
* **Why they exist:** Migrates the 6 GoCrackIt platform `quiz_*` tables as-is (while excluding all 35 separate GoWin Quiz App `q_*` tables):
  * `quiz_topics`: Topic catalog (`id` `INTEGER`, `topic_name`, `image_url`, `sequence`, `status`).
  * `quiz_topic_institutes`: Maps which `cohorts` have access to each `quiz_topic_id`.
  * `quiz_questions` & `quiz_answers`: Quiz questions (`question`, `question_image`, `explanation`, `sequence`) and answer choices (`option_text`, `is_correct`, `is_image`).
  * `quiz_candidate_responses` & `quiz_candidate_scores`: Individual submitted answers (`points_earned`, `candidate_answer`) and final calculated quiz totals (`total_score`) per candidate and cohort.

### 6.17–6.21 Static CMS Pages & Legacy Lead Capture
* **`case_studies`**: Stores static Case Study page entries (`case_study_name`, `description`, `link_to_case_study`, `image_url`, `status`).
* **`gocrackit_announcements`**: Stores portal/homepage banners (`page_type`, `page_title`, `image_url`, `content`, `button_text`, `button_url`, `is_hidden`, `sequence`, `status`).
* **`terms_and_conditions`**: Stores versioned HTML/Markdown legal terms (`version`, `content_html`, `effective_from`, `status`).
* **`contacts`**: Legacy website "Contact Us" form submissions (`name`, `email`, `mobile`, `message`, `agree_information`, `agree_announcement`, `status`).
* **`hubspot_registrations`**: Historical HubSpot CRM lead capture log (`name`, `email`, `mobile`, `service_name`, `status`).
