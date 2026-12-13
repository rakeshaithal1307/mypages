# Module 2: Profiles, Internal Vetting, Taxonomies, Badges & Availability

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 2.1 `mentee_profiles`

**Why This Table Exists:** Holds candidate-specific onboarding data, academic links, storage quotas, and expectations separately from `users`. Supports both B2B students (linked to `program_id`/`cohort_id`) and B2C freshers (using fallback custom text fields so unlisted colleges don't pollute `institutes`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `candidate_boarding.id` |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | 1-to-1 link to users | `candidate_boarding.user_id` |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE SET NULL` | B2B Program link (Institute is in user_details) | `candidate_boarding.class` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | B2B Cohort batch (Null for B2C) | `candidate_boarding.cand_identifier` |
| `custom_college_name` | `VARCHAR(255)` | Yes | — | — | Fallback string for non-B2B colleges | `candidate_boarding.institute` |
| `custom_program_name` | `VARCHAR(150)` | Yes | — | — | Fallback string for non-B2B degrees | `candidate_boarding.class` |
| `custom_batch_year` | `VARCHAR(50)` | Yes | — | — | Fallback graduation year for B2C | `candidate_boarding.batch` |
| `institutional_email` | `VARCHAR(255)` | Yes | — | — | University-issued .edu / .ac.in email | `candidate_boarding.institute_email` |
| `total_experience_months` | `INTEGER` | No | `DEFAULT 0` | — | Aggregated work experience | `total_years*12 + total_months` |
| `bio_notes` | `TEXT` | Yes | — | — | Candidate summary notes | `candidate_boarding.other_note` |
| `expectations` | `TEXT` | Yes | — | — | Mentorship expectations | `candidate_boarding.candidate_expectations` |
| `enrollment_type` | `VARCHAR(50)` | No | `DEFAULT 'B2C' CHECK (enrollment_type IN ('B2B','B2C','Corporate','Sponsored'))` | — | Enrollment channel | `candidate_boarding.customer_type` |
| `can_reschedule` | `BOOLEAN` | No | `DEFAULT true` | — | Reschedule permission flag | `candidate_boarding.allowed_to_reschedule` |
| `storage_used_bytes` | `BIGINT` | No | `DEFAULT 0` | — | Uploaded asset usage (20MB cap) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','graduated','suspended','inactive'))` | — | Mentee status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `candidate_boarding.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `candidate_boarding.created` |

---

## 2.2 `mentor_profiles`

**Why This Table Exists:** Holds all mentor-owned and public-facing profile information, coaching skills, calculated ratings, daily capacity limits, and seasonal availability check-ins. Admin-only fields are separated into `mentor_admin_details` for strict security isolation.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `mentor.id` |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | 1-to-1 link to users | `mentor.user_id` |
| `about` | `TEXT` | Yes | — | — | Public "About Me" section (headline dropped & merged) | `mentor.headline` |
| `why_mentor` | `TEXT` | Yes | — | — | "Why I want to be a mentor at GoCrackIt" | `mentor.description` |
| `current_location` | `VARCHAR(150)` | Yes | — | — | Current city / region | `mentor.location` |
| `ready_to_travel` | `BOOLEAN` | No | `DEFAULT false` | — | Offline campus session travel willingness | `mentor.ready_to_travel` |
| `intro_video_url` | `TEXT` | Yes | — | — | Video elevator pitch URL | *New* |
| `mentoring_skills` | `TEXT[]` | Yes | — | — | Coaching & functional skills array | `mentor.mentoring_skills (split \n)` |
| `preferred_delivery_modes` | `TEXT[]` | Yes | — | — | Preferred modes (['Video','Phone']) | `mentor.method (split ,)` |
| `total_experience_years` | `NUMERIC(4,1)` | No | `DEFAULT 0.0` | — | Total industry experience in years | `mentor.total_experience` |
| `average_rating` | `NUMERIC(3,2)` | Yes | `DEFAULT NULL` | — | Dynamically computed from reflections (NULL until rated) | `mentor.mentor_rating` |
| `rating_count` | `INTEGER` | No | `DEFAULT 0` | — | Total candidate ratings received | *Computed* (reflections) |
| `completed_sessions_count` | `INTEGER` | No | `DEFAULT 0` | — | Completed appointments counter | *Computed* (appointments) |
| `max_daily_sessions` | `INTEGER` | Yes | `DEFAULT 2` | — | Daily booking throttle (NULL = unlimited for campus drives) | *New* |
| `is_photo_published` | `BOOLEAN` | No | `DEFAULT true` | — | Controls public visibility of mentor photo & listing | `mentor.publish_photo` |
| `is_linkedin_published` | `BOOLEAN` | No | `DEFAULT true` | — | Controls public visibility of mentor LinkedIn link | *New* |
| `seasonal_status` | `VARCHAR(30)` | No | `DEFAULT 'continue' CHECK (seasonal_status IN ('continue','on_break','unavailable'))` | — | Seasonal availability check-in response | `mentor_availability_updation.mentoring` |
| `availability_notes` | `TEXT` | Yes | — | — | Free-text seasonal availability notice (e.g. 2-week notice) | `mentor_availability_updation.availability / comments` |
| `availability_confirmed_at` | `TIMESTAMPTZ` | Yes | — | — | UTC timestamp of last seasonal confirmation | `mentor_availability_updation.updated_on` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','on_leave'))` | — | Mentor operational status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `mentor.created / last_updated` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `mentor.created / last_updated` |

---

## 2.3 `mentor_admin_details`

**Why This Table Exists:** Physically isolates confidential Ops/Admin vetting data from `mentor_profiles` so public or mentor-facing APIs can never accidentally expose internal comments, `do_not_use` flags, or `tier_1`/`tier_2` labels.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique internal vetting record ID | *New* |
| `mentor_id` | `UUID` | No | `UNIQUE` | `mentor_profiles(id) ON DELETE CASCADE` | 1-to-1 link to mentor profile | `mentor.id` |
| `approval_status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected','suspended'))` | — | Admin approval gate | `mentor.mentor_status` |
| `approved_at` | `TIMESTAMPTZ` | Yes | — | — | UTC timestamp of approval | `mentor.approved_on` |
| `approved_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Operations admin who approved mentor | *New* |
| `mentor_tier` | `VARCHAR(30)` | Yes | `CHECK (mentor_tier IN ('tier_1','tier_2'))` | — | Admin-assigned educational/program tier | *New* |
| `do_not_use` | `BOOLEAN` | No | `DEFAULT false` | — | Suppresses mentor from search due to complaints/low rating | `mentor.comments_by_admin ('Dont use')` |
| `search_keywords` | `TEXT[]` | Yes | — | — | Admin/AI-curated expertise keywords for search | `mentor.other_comments` |
| `internal_rank_score` | `NUMERIC(8,2)` | No | `DEFAULT 0.00` | — | Cron-computed score balancing availability, Bayesian rating & volume | `mentor.ranking` |
| `manual_rank_boost` | `NUMERIC(6,2)` | No | `DEFAULT 0.00` | — | Optional manual ranking offset by Ops | `mentor_availability_weightage.manual_weightage` |
| `admin_comments` | `TEXT` | Yes | — | — | Confidential internal vetting notes | `mentor.comments_by_admin` |
| `special_comments` | `TEXT` | Yes | — | — | Operational flags / special notes | `mentor.special_comments` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.4.1 `master_domains`

**Why This Table Exists:** Canonical catalog of functional coaching and career domains (e.g., Management Consulting, Product Management, Finance, Marketing). Replaces comma-separated legacy text lists with clean relational filtering.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique domain ID | `area_of_interest.id` |
| `domain_name` | `VARCHAR(100)` | No | `UNIQUE` | — | e.g., Consulting, Product Management | `area_of_interest.name` |
| `description` | `TEXT` | Yes | — | — | Domain description | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated'))` | — | Catalog status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.4.2 `mentor_domains`

**Why This Table Exists:** Junction table mapping mentors to 1–5 functional domains from master_domains, distinguishing the mentor's self-selected primary domain (is_primary = true) from admin-curated secondary domains.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record ID | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Target mentor | `mentor.id` |
| `domain_id` | `UUID` | No | — | `master_domains(id) ON DELETE RESTRICT` | Functional domain | `mentor.area_of_interest / secondary_*` |
| `is_primary` | `BOOLEAN` | No | `DEFAULT false` | — | True for mentor-selected primary domain | `mentor.area_of_interest` |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Display sequence (1–5) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Mapping status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

*Table Constraint:* `UNIQUE (mentor_id, domain_id)`.

---

## 2.5 `master_ic_igc_codes`

**Why This Table Exists:** Retains the canonical Industry Classification (`IC`) and Industry Group Classification (`IGC`) taxonomy used for mentor semantic / cosine similarity search (`master_industry` was consolidated into this table).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique taxonomy record ID | `master_ic_igc_codes.id` |
| `industry` | `VARCHAR(150)` | No | `UNIQUE` | — | Canonical industry label (Accounting, Airlines/Aviation) | `master_ic_igc_codes.industry` |
| `ic_code` | `INTEGER` | No | `UNIQUE` | — | Granular industry code (1, 2, ...) | `master_ic_igc_codes.ic` |
| `igc_code` | `INTEGER` | No | — | — | Broad industry group code (11, 3, ...) | `master_ic_igc_codes.igc` |
| `igc_description` | `VARCHAR(255)` | No | — | — | Sector description (Finance Sector, Aviation Sector) | `master_ic_igc_codes.igc_description` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated'))` | — | Taxonomy status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.6.1 `services`

**Why This Table Exists:** Master catalog of core mentorship offerings using SMALLINT primary keys to strictly preserve legacy IDs (1 = Career Conversations, 2 = Resume Reviews, 3 = Mock Interviews, 4 = Internship Mentoring) for Operations continuity.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `SMALLINT` | No | `PRIMARY KEY` | — | Preserved legacy ID (1, 2, 3, 4) | `wp_ea_services.id` |
| `service_code` | `VARCHAR(50)` | No | `UNIQUE` | — | CC, RR, MI, IM | *New* |
| `service_name` | `VARCHAR(150)` | No | — | — | Service display title | `wp_ea_services.name` |
| `duration_minutes` | `INTEGER` | No | `DEFAULT 60` | — | Default session duration | `wp_ea_services.duration` |
| `default_price` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Base catalog price | `wp_ea_services.price` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','retired'))` | — | Catalog status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.6.2 `mentor_services`

**Why This Table Exists:** Maps which approved mentorship services (1..4) each mentor is enabled to deliver, with support for optional mentor-specific custom price overrides.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record ID | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Target mentor profile | `mentor.id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE RESTRICT` | Enabled service (1..4) | `mentor.services (split)` |
| `custom_price` | `NUMERIC(10,2)` | Yes | — | — | Optional mentor price override | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','paused','disabled'))` | — | Mapping status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

*Table Constraint:* `UNIQUE (mentor_id, service_id)`.

---

## 2.7.1 `mentor_badges`

**Why This Table Exists:** Master catalog of achievement and session-milestone badges (e.g., 25 Sessions Completed, 50 Sessions Completed, Mentor of the Month) displayed on public mentor profiles.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique badge ID | `mentor_badges.id` |
| `badge_name` | `VARCHAR(150)` | No | `UNIQUE` | — | Badge title (50 Sessions Completed) | `mentor_badges.badge_name` |
| `badge_image_url` | `TEXT` | No | — | — | S3 icon URL | `mentor_badges.badge_link` |
| `milestone_sessions` | `INTEGER` | Yes | — | — | Auto-award threshold (25, 50, 100, 1000; Null for manual awards) | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort priority | `mentor_badges.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Badge status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.7.2 `mentor_badges_assigned`

**Why This Table Exists:** Tracks badges awarded to mentors either automatically via milestone cron jobs or manually by Operations admins. Award timestamp is recorded via created_at.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Assignment record ID | `mentor_badges_assigned.id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Awarded mentor | `mentor_badges_assigned.mentor_id` |
| `badge_id` | `UUID` | No | — | `mentor_badges(id) ON DELETE CASCADE` | Awarded badge | `mentor_badges_assigned.badge_id` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','revoked'))` | — | Assignment status (created_at tracks award time) | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

*Table Constraint:* `UNIQUE (mentor_id, badge_id)`.

---

## 2.8.1 `work_experiences`

**Why This Table Exists:** Unified employment history shared by both mentees and mentors (consolidating legacy user_designation and mentor_complete_data_experience). Stores pre-calculated duration_months for fast experience totals and links to master_ic_igc_codes for semantic mentor search.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `user_designation.id / mentor_exp.id` |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | `user_designation.user_id` |
| `company_name` | `VARCHAR(255)` | No | — | — | Employer corporate name (prefer cleaned) | `cleaned_company / company` |
| `company_alias` | `VARCHAR(255)` | Yes | — | — | Normalized company name for graph | `user_designation.company_alias` |
| `designation` | `VARCHAR(255)` | No | — | — | Job title (prefer cleaned) | `cleaned_position / position` |
| `industry` | `VARCHAR(150)` | Yes | — | — | Industry domain label | `user_designation.ic1` |
| `ic_igc_code_id` | `UUID` | Yes | — | `master_ic_igc_codes(id) ON DELETE SET NULL` | Linked IC/IGC taxonomy for semantic search | `user_designation.ic1 / igc1` |
| `start_date` | `DATE` | Yes | — | — | Role start date (Nullable for missing 2018 rows) | `year_start` |
| `end_date` | `DATE` | Yes | — | — | Role end date (NULL if -1 or 'Present') | `year_end` |
| `is_current` | `BOOLEAN` | No | `DEFAULT false` | — | Current active employment flag | *New* |
| `duration_months` | `INTEGER` | No | `DEFAULT 0` | — | Auto-calculated & stored on save | *New* |
| `description` | `TEXT` | Yes | — | — | Job responsibilities & accomplishments | `details_of_work_done` |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Chronological sequence | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.8.2 `educations`

**Why This Table Exists:** Unified academic history shared by both mentees and mentors (consolidating legacy user_education and mentor_complete_data_education) for alumni matching and profile display.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `user_education.id / mentor_edu.id` |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | `user_education.user_id` |
| `institution_name` | `VARCHAR(255)` | No | — | — | College or university name | `user_education.institute` |
| `degree_name` | `VARCHAR(255)` | No | — | — | Degree earned (MBA, BTech) | `user_education.degree` |
| `field_of_study` | `VARCHAR(200)` | Yes | — | — | Major / specialization | *New* |
| `start_year` | `INTEGER` | Yes | — | — | Starting academic year (0 converted to NULL) | `user_education.start` |
| `end_year` | `INTEGER` | Yes | — | — | Completion academic year (0 converted to NULL) | `user_education.end` |
| `grade_or_gpa` | `VARCHAR(50)` | Yes | — | — | CGPA or percentage | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Display sequence | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.9.1 `career_transitions`

**Why This Table Exists:** Powers the 'X-to-Y' career pivot badges and Memgraph recommendation graph. Supports both lateral switchers (from_role -> to_role) and college freshers (nullable from_role with foreign key domain_id to master_domains).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `candidate_target.id` |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | `candidate_target.candidate_id` |
| `domain_id` | `UUID` | Yes | — | `master_domains(id) ON DELETE SET NULL` | Target/achieved master domain (enables fresher matching) | `candidate_target.target_industry` |
| `from_role` | `VARCHAR(150)` | Yes | — | — | Starting role (NULL for freshers) | `before_mba_profile` |
| `from_industry` | `VARCHAR(150)` | Yes | — | — | Starting industry (NULL for freshers) | `target_industry` |
| `to_role` | `VARCHAR(150)` | Yes | — | — | Target role / function | `target_function` |
| `to_industry` | `VARCHAR(150)` | Yes | — | — | Target industry (free-text fallback) | `target_industry` |
| `target_companies` | `TEXT[]` | Yes | — | — | Target company names | `target_company (array)` |
| `transition_type` | `VARCHAR(30)` | No | `DEFAULT 'target' CHECK (transition_type IN ('target','achieved'))` | — | target (mentee) or achieved (mentor) | *New* |
| `how_i_cracked_it` | `TEXT` | Yes | — | — | Career transition Q&A narrative | `user_designation.career_story` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.9.2 `profile_other_details`

**Why This Table Exists:** Single consolidated portfolio table for certifications, projects, publications, awards, and patents, using a detail_type discriminator and JSONB attributes instead of fragmented sub-tables.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | *New* |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | *New* |
| `detail_type` | `VARCHAR(50)` | No | `CHECK (detail_type IN ('certificate','project','publication','award','patent'))` | — | Portfolio item category | *New* |
| `title` | `VARCHAR(255)` | No | — | — | Title of credential or project | *New* |
| `organization` | `VARCHAR(255)` | Yes | — | — | Issuing body / university | *New* |
| `issue_date` | `VARCHAR(50)` | Yes | — | — | Issue or completion date | *New* |
| `is_ongoing` | `BOOLEAN` | No | `DEFAULT false` | — | In-progress flag | *New* |
| `url` | `TEXT` | Yes | — | — | Verification or portfolio link | *New* |
| `description` | `TEXT` | Yes | — | — | Detailed description | *New* |
| `attributes` | `JSONB` | Yes | — | — | Flexible metadata | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Display sequence | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.10 `mentor_availability_rules`

**Why This Table Exists:** Stores recurring weekly availability windows migrated from `mentor_availability` (ignoring 8× duplicated `wp_ea_connections`). Weekly slots remain anchored in **IST (`Asia/Kolkata`)** so early-morning slots never shift days across midnight.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `mentor_availability.id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Associated mentor profile | `mentor_availability.mentor_id` |
| `day_of_week` | `VARCHAR(20)` | No | `CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'))` | — | Recurring day of week (IST) | `mentor_availability.days (split)` |
| `start_time` | `TIME` | No | — | — | Window start time (IST) | `mentor_availability.time_start` |
| `end_time` | `TIME` | No | — | — | Window end time (IST) | `mentor_availability.time_end` |
| `timezone` | `VARCHAR(64)` | No | `DEFAULT 'Asia/Kolkata'` | — | Schedule timezone (Asia/Kolkata / IST) | *New* |
| `effective_from` | `DATE` | No | — | — | Validity start date | `mentor_availability.time_from` |
| `effective_to` | `DATE` | No | — | — | Validity end date | `mentor_availability.time_to` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','paused','expired'))` | — | Slot status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 2.11 `mentee_resumes`

**Why This Table Exists:** Personal multi-version resume vault allowing mentees to store and manage multiple resume versions (e.g., `"Consulting CV v1"`, `"PM Resume v2"`) on their profile before booking, enforce the 20 MB storage cap in `mentee_profiles.storage_used_bytes`, and attach a saved version to any appointment without duplicating S3 files.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique resume version ID | *New* |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate who owns this resume | *New* |
| `parent_resume_id` | `UUID` | Yes | — | `mentee_resumes(id) ON DELETE SET NULL` | Previous version ID for tracking v1 → v2 lineage | *New* |
| `resume_title` | `VARCHAR(150)` | No | — | — | User-friendly label ("Consulting CV", "PM Master Resume") | *New* |
| `version_number` | `INTEGER` | No | `DEFAULT 1` | — | Incremental version number (1, 2, 3...) | *New* |
| `original_filename` | `VARCHAR(255)` | No | — | — | Original uploaded filename | *New* |
| `s3_key` | `TEXT` | No | — | — | Private S3 object key (served via pre-signed URLs) | *New* |
| `mime_type` | `VARCHAR(100)` | No | `DEFAULT 'application/pdf'` | — | MIME type (application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document) | *New* |
| `file_size_bytes` | `BIGINT` | No | `DEFAULT 0 CHECK (file_size_bytes >= 0)` | — | File size in bytes (aggregated into mentee_profiles.storage_used_bytes) | *New* |
| `is_primary` | `BOOLEAN` | No | `DEFAULT false` | — | Default resume pre-selected during booking *(partial unique index where is_primary = true AND status = 'active')* | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived','deleted'))` | — | Lifecycle status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

