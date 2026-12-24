# GoCrackIt (GCI) Target PostgreSQL Architecture & Schema Specification (v4.0 Final)
### Complete Data Dictionary, Meeting Decisions, UTC/IST Standards, CHECK Constraints & Master Table Blueprint

> [!NOTE]
> **v4.0 Summary of Decisions Applied:**
> 1. **UTC & Auto-Filled Audit Columns:** Every table includes `created_by`, `created_at`, `updated_by`, `updated_at` (`TIMESTAMPTZ`, default `(now() AT TIME ZONE 'UTC')`). `created_at` and `updated_at` are auto-filled by DB triggers/ORM (never from API payloads).
> 2. **Recurring Availability in IST:** `mentor_availability_rules` migrates strictly from `mentor_availability` (ignoring 8× duplicated `wp_ea_connections`) and preserves weekly slots in **IST (`Asia/Kolkata`)** via a `timezone` column; seasonal check-ins (`mentor_availability_updation`) merge into `mentor_profiles`.
> 3. **Mentor Profile & Admin Split:** Separated `mentor_profiles` (mentor-owned: `about` from `mentor.headline`, `why_mentor` from `mentor.description`, `average_rating DEFAULT NULL`, `is_linkedin_published`, dropped `headline`/`is_featured`) from `mentor_admin_details` (`approval_status`, `mentor_tier`, `do_not_use`, `search_keywords`, `internal_rank_score`, `admin_comments`).
> 4. **Legacy `services.id` Preserved:** Changed `services.id` (and all FKs) to **`SMALLINT`** (`1=Career Conversation`, `2=Resume Review`, `3=Mock Interview`, `4=Internship Mentoring`).
> 5. **Appointments & Nullable Legacy Fields:** Removed `room_or_venue` from `appointments` (kept `context_description` & `additional_notes` from `wp_ea_fields`). Made `work_experiences.start_date`, `appointment_files.uploaded_by`, and `mentor_expenses.bill_receipt_url` **nullable** for dirty historical rows.
> 6. **`CHECK` Constraints & Standardization:** Replaced `is_active` with constrained multi-value `status` (`CHECK`), renamed `display_order` to `sequence`, removed `mentee_service_credits` (`packages_for_candidates`), and kept `master_ic_igc_codes` (dropped `master_industry`).
> 7. **Expanded Scope Tables Added:** `candidate_one_to_one_resources`, `candidate_resources`, `case_studies`, complete CDP tables, `gd_feedbacks`, `workshop_feedbacks`, `resume_scores`, `mentor_badges` / `mentor_badges_assigned`, `questionbank_*` (3 tables), `quiz_*` (6 tables, excluding all 35 GoWin `q_*` tables), `contacts`, `hubspot_registrations`, `gocrackit_announcements`, and `terms_and_conditions`.
> 8. **Dynamic Multi-Institute & Program-Scoped Rubrics Engine:** Replaced rigid rubric wrappers with a 100% DB-driven form engine (`service_contexts`, `service_context_scopes`, `master_feedback_fields` with typo-cleaned `field_code` + `legacy_field_name`, `context_feedback_fields` with `button_type`, `options_config` JSONB, `is_visible_to_student`, and institute/program/cohort question overrides, `evaluations`, `evaluation_responses`, and ISO 27001 physically isolated `evaluation_red_flags`; deprecated `HR` context merged into `Human Resources`).
> 9. **Clear Core vs. Additional Tables Separation:** Organized into **Modules 1–5 (47 Core Phase-1 Platform Tables, with Dynamic Rubrics & Evaluations in its own dedicated Module 4)** first, followed by **Section 6: Additional Tables (27 Legacy Backup, Retention & Phase-2 "Migrate As-Is" Tables)** at the very end so architectural overview stays clean and focused.

---

## Global Column & Constraint Standards (Applied to Every Table)

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Creator user ID (Null for system/self-signup) |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-generated UTC creation timestamp via trigger |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Last modifier user ID |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp via trigger |

* **Status Enforcement:** All `status`, `account_status`, `payment_status`, `session_type`, and `thread_type` columns enforce allowed values via PostgreSQL `CHECK (... IN (...))` constraints.

---

## 1. Identity, Access Control (RBAC), Preferences & Tenants

### 1.1 `users`
*Canonical authentication identity enclave.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique internal surrogate identifier | `master_users.id` |
| `firebase_uid` | `VARCHAR(128)` | Yes | `UNIQUE` | — | Google/Firebase UID (`''` converted to `NULL`) | `master_users.firebase_id` |
| `email` | `VARCHAR(255)` | No | `UNIQUE` *(also `UNIQUE (LOWER(email))`)* | — | Canonical login & communication email | `master_users.email` |
| `phone` | `VARCHAR(50)` | Yes | — | — | Contact mobile with country code | `master_users.mobile` |
| `is_verified` | `BOOLEAN` | No | `DEFAULT false` | — | Verification status flag | `admin_users.is_verified` |
| `last_login_at` | `TIMESTAMPTZ` | Yes | — | — | Auto-updated UTC timestamp of last login | `master_users.last_updated` |
| `is_deleted` | `BOOLEAN` | No | `DEFAULT false` | — | Soft deletion flag (timestamp via `updated_at`) | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Creator user ID | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp | `master_users.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Last updater user ID | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp | `master_users.last_updated` |

---

### 1.2 `user_account_statuses`
*Dedicated 1-to-1 table tracking current user account status (1 row per user).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `DEFAULT gen_random_uuid()` | — | Status record ID (Composite PK `(id, user_id)`) | *New* |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | Target user account (Composite PK `(id, user_id)`) | *New* |
| `account_status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (account_status IN ('active','inactive','suspended','pending_verification','deactivated'))` | — | Current account lifecycle state | *New* |
| `reason` | `TEXT` | Yes | — | — | Reason for suspension/deactivation | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 1.3 `user_details`
*Personal profile attributes and institutional/program affiliation (`institute_id`, `program_id`).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique details record ID | *New* |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | 1-to-1 link to `users` | `master_users.id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Affiliated institute (B2B students & institute admins) | `admin_user_identifier.identifier` |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE SET NULL` | Optional program scope (allows institute admins to be scoped to a specific program like `EPGP` or `PGP`) | *New* |
| `full_name` | `VARCHAR(255)` | No | — | — | Legal / display full name | `master_users.name` |
| `avatar_url` | `TEXT` | Yes | — | — | Public S3 CDN URL to profile photo | `master_users.profile_pic` |
| `linkedin_url` | `TEXT` | Yes | — | — | Public LinkedIn profile URL | `master_users.linkedin_url` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 1.4 `roles` & `user_roles`
*Multi-persona role definitions. Permissions are enforced in the API layer.*

#### `roles`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique role identifier | *New* |
| `role_code` | `VARCHAR(50)` | No | `UNIQUE` | — | `super_admin`, `ops_admin`, `institute_admin`, `mentor`, `mentee` | *New* |
| `role_name` | `VARCHAR(100)` | No | — | — | Display role name | *New* |
| `description` | `TEXT` | Yes | — | — | Role scope description | *New* |
| `is_system` | `BOOLEAN` | No | `DEFAULT true` | — | Protects core system roles from deletion | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated'))` | — | Role status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `user_roles`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Junction record ID | *New* |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Target user account | `master_users.id` |
| `role_id` | `UUID` | No | — | `roles(id) ON DELETE RESTRICT` | Assigned persona/role | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','revoked'))` | — | Assignment status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 1.5 `user_preferences`
*Dynamic `JSONB` key-value preference store across all personas (`default_persona` stored here).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record surrogate key | *New* |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Target user account | *New* |
| `role_id` | `UUID` | Yes | — | `roles(id) ON DELETE CASCADE` | Persona scope (`NULL` = global user pref like `default_persona`) | *New* |
| `preference_key` | `VARCHAR(100)` | No | — | — | Dynamic key (`default_persona`, `ui_theme`, `notification_email`, etc.) | *New* |
| `preference_value`| `JSONB` | No | — | — | Natively typed JSON value (`"mentor"`, `true`, `2`) | `q_candidates_1.unsubscribe` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Preference status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

*Constraint:* `UNIQUE NULLS NOT DISTINCT (user_id, role_id, preference_key)`.

---

### 1.6 `institutes` & `institute_preferences`

#### `institutes`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique institute ID | *New* |
| `code` | `VARCHAR(50)` | No | `UNIQUE` | — | Short slug code (`IIMA`, `XLRI`, `ISB`) | `candidate_identifiers.candidate_identifier` |
| `name` | `VARCHAR(255)` | No | `UNIQUE` | — | Full institutional name | `candidate_boarding.institute` |
| `billing_email` | `VARCHAR(255)` | Yes | — | — | Consolidated invoicing contact email | `admin_user_identifier.email` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | `candidate_identifiers.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','onboarding','suspended'))` | — | Tenant status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `institute_preferences`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique preference ID | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Target institute tenant | *New* |
| `preference_key` | `VARCHAR(100)` | No | — | — | e.g., `allow_student_self_cancel`, `max_reschedules` | *New* |
| `preference_value`| `JSONB` | No | — | — | Natively typed JSON value (`false`, `2`) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Preference status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 1.7 `master_programs` & `cohorts`

#### `master_programs`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique program ID | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Parent institution | `candidate_boarding.institute` |
| `program_code` | `VARCHAR(50)` | No | — | — | e.g., `EPGP`, `PGP`, `IPMX`, `BTECH-CS` | `candidate_boarding.class` |
| `program_name` | `VARCHAR(200)` | No | — | — | Full program title | `candidate_boarding.class` |
| `degree_type` | `VARCHAR(50)` | Yes | — | — | `MBA`, `BTech`, `Executive` | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Program status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `cohorts`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique cohort ID | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Parent institution | `candidate_identifiers.institute` |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE SET NULL` | Parent program | `candidate_boarding.class` |
| `cohort_code` | `VARCHAR(100)` | No | `UNIQUE` | — | Canonical batch code (`XLRI_BM_2024_26`) | `candidate_identifiers.candidate_identifier` |
| `cohort_name` | `VARCHAR(255)` | No | — | — | Batch display label | `candidate_boarding.class` + `batch` |
| `batch_year` | `VARCHAR(50)` | No | — | — | Academic graduation range (`2024-2026`) | `candidate_boarding.batch` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | `candidate_identifiers.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','completed','archived'))` | — | Cohort status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

## 2. Profiles, Internal Vetting, Taxonomies, Badges & Availability

### 2.1 `mentee_profiles`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `candidate_boarding.id` |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | 1-to-1 link to `users` | `candidate_boarding.user_id` |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE SET NULL` | B2B Program link (Institute is in `user_details`) | `candidate_boarding.class` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | B2B Cohort batch (Null for B2C) | `candidate_boarding.cand_identifier` |
| `institutional_email`| `VARCHAR(255)`| Yes | — | — | University-issued `.edu` / `.ac.in` email | `candidate_boarding.institute_email` |
| `total_experience_months`|`INTEGER` | No | `DEFAULT 0` | — | Aggregated work experience | `total_years*12 + total_months` |
| `bio_notes` | `TEXT` | Yes | — | — | Candidate summary notes | `candidate_boarding.other_note` |
| `expectations` | `TEXT` | Yes | — | — | Mentorship expectations | `candidate_boarding.candidate_expectations` |
| `enrollment_type` | `VARCHAR(50)` | No | `DEFAULT 'B2C' CHECK (enrollment_type IN ('B2B','B2C','Corporate','Sponsored'))` | — | Enrollment channel | `candidate_boarding.customer_type` |
| `can_reschedule` | `BOOLEAN` | No | `DEFAULT true` | — | Reschedule permission flag | `candidate_boarding.allowed_to_reschedule` |
| `storage_used_bytes` | `BIGINT` | No | `DEFAULT 0` | — | Uploaded asset usage (20MB cap) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','graduated','suspended','inactive'))` | — | Mentee status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `candidate_boarding.created` |

---

### 2.2 `mentor_profiles`
*Mentor-owned public profile, coaching details, ratings (`DEFAULT NULL` for new mentors), and seasonal confirmation timestamp.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `mentor.id` |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | 1-to-1 link to `users` | `mentor.user_id` |
| `about` | `TEXT` | Yes | — | — | Public "About Me" section (`headline` dropped & merged) | `mentor.headline` |
| `why_mentor` | `TEXT` | Yes | — | — | "Why I want to be a mentor at GoCrackIt" | `mentor.description` |
| `current_location` | `VARCHAR(150)`| Yes | — | — | Current city / region | `mentor.location` |
| `ready_to_travel` | `BOOLEAN` | No | `DEFAULT false` | — | Offline campus session travel willingness | `mentor.ready_to_travel` |
| `intro_video_url` | `TEXT` | Yes | — | — | Video elevator pitch URL | *New* |
| `total_experience_years`| `NUMERIC(4,1)`| No | `DEFAULT 0.0` | — | Total industry experience in years | `mentor.total_experience` |
| `average_rating` | `NUMERIC(3,2)`| Yes | `DEFAULT NULL` | — | Dynamically computed from `reflections` (`NULL` until rated) | `mentor.mentor_rating` |
| `rating_count` | `INTEGER` | No | `DEFAULT 0` | — | Total candidate ratings received | *Computed* (`reflections`) |
| `completed_sessions_count`| `INTEGER` | No | `DEFAULT 0` | — | Completed appointments counter | *Computed* (`appointments`) |
| `is_photo_published` | `BOOLEAN` | No | `DEFAULT true` | — | Controls public visibility of mentor photo & listing | `mentor.publish_photo` |
| `is_linkedin_published` | `BOOLEAN` | No | `DEFAULT true` | — | Controls public visibility of mentor LinkedIn link | *New* |
| `availability_confirmed_at`|`TIMESTAMPTZ`| Yes | — | — | UTC timestamp of last seasonal confirmation | `mentor_availability_updation.updated_on` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','suspended'))` | — | Mentor operational status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `mentor.created` / `last_updated` |

---

### 2.3 `mentor_admin_details`
*Isolated 1-to-1 table for internal Ops vetting, tier classification, mentoring skills, seasonal availability status/notes, semantic search keywords, ranking boost, and suppression flags.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique internal vetting record ID | *New* |
| `mentor_id` | `UUID` | No | `UNIQUE` | `mentor_profiles(id) ON DELETE CASCADE` | 1-to-1 link to mentor profile | `mentor.id` |
| `approval_status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (approval_status IN ('pending','approved','rejected'))` | — | Admin approval gate | `mentor.mentor_status` |
| `approved_at` | `TIMESTAMPTZ` | Yes | — | — | UTC timestamp of approval | `mentor.approved_on` |
| `approved_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Operations admin who approved mentor | *New* |
| `mentor_tier` | `VARCHAR(100)` | Yes | — | — | Admin-assigned educational/program tier (free-text) | *New* |
| `mentoring_skills` | `TEXT[]` | Yes | — | — | Ops-curated coaching & functional skills array | `mentor.mentoring_skills` (split `\n`) |
| `seasonal_status` | `VARCHAR(30)` | No | `DEFAULT 'available' CHECK (seasonal_status IN ('available','unavailable'))` | — | Seasonal availability check-in response | `mentor_availability_updation.mentoring` |
| `availability_notes` | `TEXT` | Yes | — | — | Free-text seasonal availability notice (e.g. 2-week notice) | `mentor_availability_updation.availability` / `comments` |
| `do_not_use` | `BOOLEAN` | No | `DEFAULT false` | — | Suppresses mentor from search due to complaints/low rating | `mentor.comments_by_admin` (`'Dont use'`) |
| `search_keywords` | `TEXT[]` | Yes | — | — | Admin/AI-curated expertise keywords for search | `mentor.other_comments` |
| `manual_rank_boost` | `NUMERIC(6,2)`| No | `DEFAULT 0.00` | — | Optional manual ranking offset by Ops | `mentor_availability_weightage.manual_weightage` |
| `admin_comments` | `TEXT` | Yes | — | — | Confidential internal vetting notes | `mentor.comments_by_admin` |
| `special_comments` | `TEXT` | Yes | — | — | Operational flags / special notes | `mentor.special_comments` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 2.4 `master_domains` & `mentor_domains`
*Functional coaching domain catalog (`master_domains`) and mentor junction (`mentor_domains`, 1–5 cap).*

#### `master_domains`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique domain ID | `area_of_interest.id` |
| `domain_name` | `VARCHAR(100)`| No | `UNIQUE` | — | e.g., `Consulting`, `Product Management` | `area_of_interest.name` |
| `description` | `TEXT` | Yes | — | — | Domain description | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated'))` | — | Catalog status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `mentor_domains`
*Maps up to **5 primary domains** per mentor from `master_domains`, OR allows selecting **"Others"** with a free-text `custom_domain_name`.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record ID | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Target mentor | `mentor.id` |
| `domain_id` | `UUID` | Yes | — | `master_domains(id) ON DELETE RESTRICT` | Functional domain (`NULL` when mentor selects "Others") | `mentor.area_of_interest` / `secondary_*` |
| `custom_domain_name` | `VARCHAR(150)` | Yes | — | — | Free-text domain when mentor selects "Others" (`domain_id IS NULL`) | `mentor.interest_other` |
| `is_primary` | `BOOLEAN` | No | `DEFAULT false` | — | Primary domain flag (max **5** primary domains per mentor enforced in service/trigger) | `mentor.area_of_interest` |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Display sequence (1–5) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Mapping status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

*Constraint:* `UNIQUE NULLS NOT DISTINCT (mentor_id, domain_id, custom_domain_name)` and `CHECK ((domain_id IS NOT NULL AND custom_domain_name IS NULL) OR (domain_id IS NULL AND custom_domain_name IS NOT NULL))`.

---

### 2.5 `master_ic_igc_codes`
*Master Industry Classification (`IC`) and Industry Group Classification (`IGC`) taxonomy used for mentor semantic/cosine similarity search.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique taxonomy record ID | `master_ic_igc_codes.id` |
| `industry` | `VARCHAR(150)` | No | `UNIQUE` | — | Canonical industry label (`Accounting`, `Airlines/Aviation`) | `master_ic_igc_codes.industry` |
| `ic_code` | `INTEGER` | No | `UNIQUE` | — | Granular industry code (`1`, `2`, ...) | `master_ic_igc_codes.ic` |
| `igc_code` | `INTEGER` | No | — | — | Broad industry group code (`11`, `3`, ...) | `master_ic_igc_codes.igc` |
| `igc_description` | `VARCHAR(255)` | No | — | — | Sector description (`Finance Sector`, `Aviation Sector`) | `master_ic_igc_codes.igc_description` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated'))` | — | Taxonomy status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 2.6 `services`, `service_pricing` & `mentor_services`
*Preserves legacy integer IDs (`1=Career Conversation`, `2=Resume Review`, `3=Mock Interview`, `4=Internship Mentoring`) using `SMALLINT`. Pricing is maintained independently in `service_pricing`, linked solely to `services`.*

#### `services`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `SMALLINT` | No | `PRIMARY KEY` | — | Preserved legacy ID (`1`, `2`, `3`, `4`) | `wp_ea_services.id` |
| `service_code` | `VARCHAR(50)` | No | `UNIQUE` | — | `CC`, `RR`, `MI`, `IM` | *New* |
| `service_name` | `VARCHAR(150)` | No | — | — | Service display title | `wp_ea_services.name` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','retired'))` | — | Catalog status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `service_pricing`
*Standalone pricing catalog linked strictly to `services(id)` (no FKs to users, mentors, or appointments).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Pricing rule ID | *New* |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE RESTRICT` | Service type (`1..4`) | `wp_ea_services.id` |
| `duration_minutes` | `INTEGER` | No | `DEFAULT 60 CHECK (duration_minutes > 0)` | — | Standard duration for this pricing tier | `wp_ea_services.duration` |
| `price` | `NUMERIC(10,2)` | No | `DEFAULT 0.00 CHECK (price >= 0)` | — | Catalog price | `wp_ea_services.price` |
| `currency` | `VARCHAR(10)` | No | `DEFAULT 'INR'` | — | Currency code (`INR`, `USD`) | *New* |
| `effective_from` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | UTC validity start | *New* |
| `effective_to` | `TIMESTAMPTZ` | Yes | — | — | UTC validity end (`NULL` = currently active) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Pricing status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `mentor_services`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record ID | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Target mentor profile | `mentor.id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE RESTRICT` | Enabled service (`1..4`) | `mentor.services` (split) |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','paused','disabled'))` | — | Mapping status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

*Constraint:* `UNIQUE (mentor_id, service_id)`.

---

### 2.7 `mentor_badges` & `mentor_badges_assigned`
*Milestone and achievement badges (e.g., `25 Sessions Completed`, `Mentor of the Month`).*

#### `mentor_badges`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique badge ID | `mentor_badges.id` |
| `badge_name` | `VARCHAR(150)` | No | `UNIQUE` | — | Badge title (`50 Sessions Completed`) | `mentor_badges.badge_name` |
| `badge_image_url` | `TEXT` | No | — | — | S3 icon URL | `mentor_badges.badge_link` |
| `milestone_sessions`|`INTEGER` | Yes | — | — | Auto-award threshold (`25`, `50`, `100`, `1000`; Null for manual awards) | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort priority | `mentor_badges.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Badge status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `mentor_badges_assigned`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Assignment record ID | `mentor_badges_assigned.id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Awarded mentor | `mentor_badges_assigned.mentor_id` |
| `badge_id` | `UUID` | No | — | `mentor_badges(id) ON DELETE CASCADE` | Awarded badge | `mentor_badges_assigned.badge_id` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','revoked'))` | — | Assignment status (`created_at` tracks award time) | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

*Constraint:* `UNIQUE (mentor_id, badge_id)`.

---

### 2.8 `work_experiences` & `educations`

#### `work_experiences`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `user_designation.id` / `mentor_exp.id` |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | `user_designation.user_id` |
| `company_name` | `VARCHAR(255)` | No | — | — | Employer corporate name (prefer cleaned) | `cleaned_company` / `company` |
| `designation` | `VARCHAR(255)` | No | — | — | Job title (prefer cleaned) | `cleaned_position` / `position` |
| `industry` | `VARCHAR(150)` | Yes | — | — | Industry domain label | `user_designation.ic1` |
| `ic_igc_code_id` | `UUID` | Yes | — | `master_ic_igc_codes(id) ON DELETE SET NULL` | Linked IC/IGC taxonomy for semantic search | `user_designation.ic1` / `igc1` |
| `start_date` | `DATE` | Yes | — | — | Role start date (Nullable for missing 2018 rows) | `year_start` |
| `end_date` | `DATE` | Yes | — | — | Role end date (`NULL` if `-1` or `'Present'`) | `year_end` |
| `is_current` | `BOOLEAN` | No | `DEFAULT false` | — | Current active employment flag | *New* |
| `duration_months` | `INTEGER` | No | `DEFAULT 0` | — | Auto-calculated & stored on save | *New* |
| `description` | `TEXT` | Yes | — | — | Job responsibilities & accomplishments | `details_of_work_done` |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Chronological sequence | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `educations`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `user_education.id` / `mentor_edu.id` |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | `user_education.user_id` |
| `institution_name` | `VARCHAR(255)` | No | — | — | College or university name | `user_education.institute` |
| `degree_name` | `VARCHAR(255)` | No | — | — | Degree earned (`MBA`, `BTech`) | `user_education.degree` |
| `field_of_study` | `VARCHAR(200)` | Yes | — | — | Major / specialization | *New* |
| `start_year` | `INTEGER` | Yes | — | — | Starting academic year (`0` converted to `NULL`) | `user_education.start` |
| `end_year` | `INTEGER` | Yes | — | — | Completion academic year (`0` converted to `NULL`) | `user_education.end` |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Display sequence | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 2.9 `career_transitions` & `profile_other_details`

#### `career_transitions`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `candidate_target.id` |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Associated user identity | `candidate_target.candidate_id` |
| `domain_id` | `UUID` | Yes | — | `master_domains(id) ON DELETE SET NULL` | Target/achieved master domain (enables fresher matching) | `candidate_target.target_industry` |
| `from_role` | `VARCHAR(150)` | Yes | — | — | Starting role (`NULL` for freshers) | `before_mba_profile` |
| `from_industry` | `VARCHAR(150)` | Yes | — | — | Starting industry (`NULL` for freshers) | `target_industry` |
| `to_role` | `VARCHAR(150)` | Yes | — | — | Target role / function | `target_function` |
| `to_industry` | `VARCHAR(150)` | Yes | — | — | Target industry (free-text fallback) | `target_industry` |
| `target_companies` | `TEXT[]` | Yes | — | — | Target company names | `target_company` (array) |
| `transition_type` | `VARCHAR(30)` | No | `DEFAULT 'target' CHECK (transition_type IN ('target','achieved'))` | — | `target` (mentee) or `achieved` (mentor) | *New* |
| `how_i_cracked_it` | `TEXT` | Yes | — | — | Career transition Q&A narrative | `user_designation.career_story` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `profile_other_details`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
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
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 2.10 `mentor_availability_rules`
*Recurring weekly schedule windows migrated from `mentor_availability` (ignoring duplicated `wp_ea_connections`). Weekly slots remain anchored in **IST (`Asia/Kolkata`)**.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record identifier | `mentor_availability.id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE CASCADE` | Associated mentor profile | `mentor_availability.mentor_id` |
| `day_of_week` | `VARCHAR(20)` | No | `CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'))` | — | Recurring day of week (IST) | `mentor_availability.days` (split) |
| `start_time` | `TIME` | No | — | — | Window start time (IST) | `mentor_availability.time_start` |
| `end_time` | `TIME` | No | — | — | Window end time (IST) | `mentor_availability.time_end` |
| `timezone` | `VARCHAR(64)` | No | `DEFAULT 'Asia/Kolkata'` | — | Schedule timezone (`Asia/Kolkata` / IST) | *New* |
| `effective_from` | `DATE` | No | — | — | Validity start date | `mentor_availability.time_from` |
| `effective_to` | `DATE` | No | — | — | Validity end date | `mentor_availability.time_to` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','paused','expired'))` | — | Slot status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 2.11 `mentee_resumes`
*Personal multi-version resume vault for mentees, feeding `mentee_profiles.storage_used_bytes` (20 MB cap) and selectable when booking appointments.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique resume version ID | *New* |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate who owns this resume | *New* |
| `parent_resume_id` | `UUID` | Yes | — | `mentee_resumes(id) ON DELETE SET NULL` | Previous version ID for tracking v1 → v2 lineage | *New* |
| `resume_title` | `VARCHAR(150)` | No | — | — | User-friendly label (`"Consulting CV"`, `"PM Master Resume"`) | *New* |
| `version_number` | `INTEGER` | No | `DEFAULT 1` | — | Incremental version number (`1`, `2`, `3`...) | *New* |
| `original_filename`|`VARCHAR(255)`| No | — | — | Original uploaded filename | *New* |
| `s3_key` | `TEXT` | No | — | — | Private S3 object key (served via pre-signed URLs) | *New* |
| `mime_type` | `VARCHAR(100)` | No | `DEFAULT 'application/pdf'` | — | MIME type (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`) | *New* |
| `file_size_bytes` | `BIGINT` | No | `DEFAULT 0 CHECK (file_size_bytes >= 0)` | — | File size in bytes (aggregated into `mentee_profiles.storage_used_bytes`) | *New* |
| `is_primary` | `BOOLEAN` | No | `DEFAULT false` | — | Default resume pre-selected during booking *(partial unique index where `is_primary = true AND status = 'active'`)* | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived','deleted'))` | — | Lifecycle status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

## 3. Operations, Group Webinars, Chat & Reflections

### 3.1 `appointments`
*Core session ledger for both 1:1 bookings and group masterclasses/webinars (`room_or_venue` removed per team decision).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique appointment ID | `wp_ea_appointments.id` / `one_to_many_sessions.id` |
| `legacy_id` | `BIGINT` | Yes | `UNIQUE` | — | Traceability to MySQL PK | `wp_ea_appointments.id` |
| `session_type` | `VARCHAR(30)` | No | `DEFAULT 'one_to_one' CHECK (session_type IN ('one_to_one','group_webinar','campus_workshop'))` | — | 1:1 vs group/cohort session | *New* / `one_to_many_sessions` |
| `session_title` | `VARCHAR(255)`| Yes | — | — | Topic/title for group sessions (`"IIMB EPGP Kickoff"`) | `one_to_many_sessions.remarks` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Candidate in 1:1 session (`NULL` for `group_webinar`) | `candidate_boarding.user_id` |
| `mentor_user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Mentor conducting 1:1 session (`NULL` or primary host when multi-mentor via `appointment_mentors`) | `mentor.user_id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE RESTRICT` | Service booked (`1..4`) | `wp_ea_appointments.service` |
| `context_id` | `UUID` | Yes | — | `service_contexts(id) ON DELETE SET NULL` | Evaluation rubric context | `mock_interview_context.id` |
| `context_description`| `TEXT` | Yes | — | — | Booking context description | `wp_ea_fields` (`field_id=10/11`) |
| `additional_notes`| `TEXT` | Yes | — | — | Candidate agenda / booking notes | `wp_ea_fields` (`field_id=11`) |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (resolved via `cohort_code`) | `cand_identifier` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Sponsoring cohort (resolved via `cohort_code`) | `cand_identifier` |
| `session_start` | `TIMESTAMPTZ` | No | — | — | Session start datetime (UTC) | `date` + `start` (IST → UTC) |
| `session_end` | `TIMESTAMPTZ` | No | — | — | Session end datetime (UTC) | `date` + `end` (IST → UTC) |
| `duration_minutes`| `INTEGER` | No | — | — | Booked duration in minutes | `app_duration_in_minutes` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled','no_show','rescheduled'))` | — | Operational appointment state | `wp_ea_appointments.status` |
| `delivery_mode` | `VARCHAR(20)` | No | `DEFAULT 'online' CHECK (delivery_mode IN ('online','phone','offline'))` | — | Session delivery channel | `interview_type` |
| `meeting_url` | `TEXT` | Yes | — | — | Google Meet / video link | `hangouts.hangouts_link` |
| `calendar_event_id`|`VARCHAR(255)`| Yes | — | — | Google Calendar Event ID for patch/delete sync | `hangouts.event_id` / `event_id` |
| `booking_source` | `VARCHAR(30)` | No | `DEFAULT 'b2c' CHECK (booking_source IN ('b2c','ops_bulk_allocation','campus_kiosk'))` | — | Origin of booking | *New* |
| `payment_status` | `VARCHAR(30)` | No | `DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','waived','institutional_invoice'))` | — | High-level settlement state | `payment_status` |
| `is_feedback_suppressed`|`BOOLEAN`|No | `DEFAULT false` | — | Ops override to hold back evaluation | `admin_closed_feedback` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `wp_ea_appointments.created` |

---

### 3.2 `appointment_mentors`
*Multi-mentor assignment table enabling 1-to-many group webinars and campus workshops to have more than 1 mentor (`UNIQUE (appointment_id, mentor_user_id)`).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Assignment ID | *New* |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Target session | `one_to_many_sessions.id` |
| `mentor_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Assigned mentor / co-host | `one_to_many_sessions.mentor_id` |
| `is_primary` | `BOOLEAN` | No | `DEFAULT false` | — | Marks lead host mentor | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','removed'))` | — | Assignment status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 3.3 `appointment_attendees`
*Multi-student roster for group masterclasses and cohort webinars (`UNIQUE (appointment_id, mentee_user_id)`).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Enrollment record ID | *New* |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Target group session | `one_to_many_sessions.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Registered candidate | `one_to_many_feedbacks.candidate_email` |
| `attendance_status`| `VARCHAR(30)` | No | `DEFAULT 'registered' CHECK (attendance_status IN ('registered','attended','absent','cancelled'))` | — | Attendance state (`created_at` tracks registration time) | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 3.4 `chat_threads` & 3.5 `chat_messages`

#### `chat_threads`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique thread ID | *New* |
| `thread_type` | `VARCHAR(30)` | No | `CHECK (thread_type IN ('appointment','direct_dm'))` | — | Operational session chat vs Direct DM | *New* |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE CASCADE` | Linked appointment (when operational) | `appointment_notes.app_id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE CASCADE` | Mentee participant (Nullable for group session chat) | `appointment_notes.from` |
| `mentor_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Mentor participant | `appointment_notes.to` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'open' CHECK (status IN ('open','locked','archived'))` | — | Thread state | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `appointment_notes.send_date` |

#### `chat_messages`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Message ID | `appointment_notes.id` |
| `thread_id` | `UUID` | No | — | `chat_threads(id) ON DELETE CASCADE` | Parent thread | *New* |
| `sender_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Message author | `appointment_notes.from` |
| `message_text` | `TEXT` | No | — | — | Body text | `appointment_notes.notes` |
| `attachment_url` | `TEXT` | Yes | — | — | Attachment S3 link | *New* |
| `is_read` | `BOOLEAN` | No | `DEFAULT false` | — | Read receipt indicator | *New* |
| `read_at` | `TIMESTAMPTZ` | Yes | — | — | Auto-filled UTC read timestamp | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','deleted'))` | — | Message status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `appointment_notes.send_date` |

---

### 3.6 `appointment_files`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | File record ID | `appointment_files.id` |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Associated appointment | `appointment_files.app_id` |
| `mentee_resume_id` | `UUID` | Yes | — | `mentee_resumes(id) ON DELETE SET NULL` | Optional link to saved `mentee_resumes` version (avoids S3 duplication) | *New* |
| `file_type` | `VARCHAR(30)` | No | `DEFAULT 'resume' CHECK (file_type IN ('initial_resume','revised_resume','jd','case_file'))` | — | Document category | *New* |
| `original_filename`|`VARCHAR(255)`| No | — | — | Original file name (split on `;`) | `appointment_files.file_name` |
| `s3_key` | `TEXT` | No | — | — | Storage URL / S3 key | `appointment_files.file_name` |
| `version_number` | `INTEGER` | No | `DEFAULT 1` | — | Revision version | *New* |
| `mentor_approved` | `BOOLEAN` | No | `DEFAULT false` | — | Mentor sign-off flag | *New* |
| `uploaded_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Uploader (Nullable for 2018 legacy rows) | `uploaded_by` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived','deleted'))` | — | File status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `upload_time` |

---

### 3.7 `reflections`
*Candidate feedback on 1:1 and group sessions (includes merged `reflection_all` data; `UNIQUE (appointment_id, mentee_user_id)`).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique reflection ID | `reflection.id` / `reflection_all` |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Evaluated appointment | `reflection.appointment_id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Candidate author | `reflection.candidate_id` |
| `helpfulness_score`| `INTEGER` | No | — | — | Helpfulness rating (1–5) | `interview_helpful` / `session_rating` |
| `mentor_rating` | `INTEGER` | No | — | — | Mentor rating (1–5) | `mentor_rating` |
| `mentee_action_items`| `TEXT` | Yes | — | — | Candidate takeaway plan | `reflection.action_item` |
| `learnings` | `TEXT` | Yes | — | — | Key personal learnings | `other_comment` / `learnings_from_session` |
| `what_could_improve`| `TEXT` | Yes | — | — | Constructive feedback | `reflection_all.what_could_be_improved` |
| `is_testimonial_allowed`|`BOOLEAN`|No| `DEFAULT true` | — | Public testimonial consent | `reflection.show_this_review` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','hidden','archived'))` | — | Reflection visibility | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `reflection.created` |

---

## 4. Dynamic Multi-Institute Rubrics & Evaluations

### 4.1 `service_contexts`
*Master catalog of evaluation contexts per service (`HR` migrated into `Human Resources`). Global contexts use `is_global = true`; custom contexts set `is_global = false` and map via `service_context_scopes`.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique context identifier | `mock_interview_context.id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE CASCADE` | Associated service (`1..4`) | *New* |
| `context_code` | `VARCHAR(100)` | No | `UNIQUE` | — | Clean slug (`product_management`, `human_resources`) | *New* |
| `context_name` | `VARCHAR(150)`| No | — | — | Display title (`Context Name` in rubric sheet) | `mock_interview_context.context` / `feedback_fields.context` |
| `description` | `TEXT` | Yes | — | — | Optional context guidance | *New* |
| `is_global` | `BOOLEAN` | No | `DEFAULT true` | — | `true` = available to all B2C & B2B; `false` = restricted via `service_context_scopes` | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Dropdown display order | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','draft','inactive','archived'))` | — | Context lifecycle status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 4.2 `service_context_scopes`
*Assigns non-global custom contexts (`is_global = false`) to one or more institutes, specific programs (`EPGP`, `PGP`, `HRM`), or specific cohorts.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Scope mapping ID | *New* |
| `context_id` | `UUID` | No | — | `service_contexts(id) ON DELETE CASCADE` | Custom context being shared | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Allowed institute (supports sharing 1 context across multiple institutes) | *New* |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE CASCADE` | `NULL` = all programs in institute; populated = specific program (`EPGP`, `HRM`) | *New* |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE CASCADE` | `NULL` = all batches of program; populated = one specific batch | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Scope assignment status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

*Constraint:* `UNIQUE NULLS NOT DISTINCT (context_id, institute_id, program_id, cohort_id)`.

---

### 4.3 `master_feedback_fields`
*Reusable dictionary of clean typo-fixed field slugs with explicit `legacy_field_name` lookup for lossless ETL migration.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Field dictionary ID | `feedback_categories.id` |
| `field_code` | `VARCHAR(100)` | No | `UNIQUE` | — | Clean typo-fixed slug (`domain_or_industry_knowledge`, `business_acumen_and_strategic_thinking`, `suggestions`, `project_usefulness`) | Cleaned `feedback_categories.field_name` |
| `legacy_field_name` | `VARCHAR(100)` | Yes | `UNIQUE` | — | Exact old MySQL `feedbacks` column name (`domin_or_industry_knowledge`, `sugessions`) for lossless ETL | `feedback_categories.field_name` |
| `default_label` | `VARCHAR(255)` | No | — | — | Default question label | `feedback_categories.field_label` |
| `competency_group` | `VARCHAR(100)` | Yes | — | — | Analytics grouping (`Problem Solving`, `Communication`, `Domain Expertise`, `SIEP`, `Summary`) | `feedback_categories.categories` |
| `default_button_type` | `VARCHAR(30)` | No | `DEFAULT 'option_button' CHECK (default_button_type IN ('option_button','dropdown','textarea','checkbox'))` | — | Default UI widget | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Dictionary status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 4.4 `context_feedback_fields`
*Dynamic Form Builder mapping ordered fields, custom labels, explanations, UI button types, JSONB options/weights, and visibility rules to each context—with optional `institute_id` / `program_id` / `cohort_id` for institute- and program-specific questions.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Context-field configuration ID | *New* |
| `context_id` | `UUID` | No | — | `service_contexts(id) ON DELETE CASCADE` | Target context | `feedback_fields.context` |
| `field_id` | `UUID` | No | — | `master_feedback_fields(id) ON DELETE RESTRICT` | Canonical field (`Fields` column in rubric sheet) | `feedback_fields.fields` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE CASCADE` | `NULL` = all institutes; populated = question specific to this institute | *New* |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE CASCADE` | `NULL` = all programs; populated = question specific to this program (`PGP`, `EPGP`, `HRM`) | *New* |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE CASCADE` | `NULL` = all batches; populated = question specific to one yearly batch | *New* |
| `label` | `TEXT` | No | — | — | Question/label shown on form (`Label` column in sheet) | `feedback_fields.label` |
| `explanation` | `TEXT` | Yes | — | — | Mentor evaluation hint (`Explanation` column in sheet) | `feedback_fields.explanation` |
| `button_type` | `VARCHAR(30)` | No | `CHECK (button_type IN ('option_button','dropdown','textarea','checkbox'))` | — | UI input control (`Button type` column in sheet) | *New* |
| `options_config` | `JSONB` | Yes | — | — | Score weights/choices (`[{"label":"Needs Improvement","score":1}, ..., {"label":"Excellent","score":4}]` or `Yes/No`; `NULL` for `textarea`/`checkbox`) | Sheet `Parameters` |
| `is_required` | `BOOLEAN` | No | `DEFAULT true` | — | Mandatory input validation flag | *New* |
| `is_visible_to_student` | `BOOLEAN` | No | `DEFAULT true` | — | `false` hides non-disciplinary private fields from student (`feedback_to_company`, SIEP-3 `comments`) | Sheet `Parameters` rule |
| `is_visible_to_institute` | `BOOLEAN` | No | `DEFAULT true` | — | Controls B2B Placement Office visibility | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Top-to-bottom form render order | Array index in `feedback_fields` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Archiving preserves historical responses | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

*Constraint:* `UNIQUE NULLS NOT DISTINCT (context_id, field_id, institute_id, program_id, cohort_id)`.

---

### 4.5 `evaluations`, 4.6 `evaluation_responses` & 4.7 `evaluation_red_flags`

#### `evaluations`
*Clean submission header (1 row per evaluated appointment).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Evaluation ID | `feedbacks.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Evaluated appointment | `feedbacks.app_id` |
| `context_id` | `UUID` | No | — | `service_contexts(id) ON DELETE RESTRICT` | Rubric context used at evaluation time | `appointments.context_id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Evaluating mentor | `feedback_status.mentor_id` |
| `overall_score` | `NUMERIC(4,2)` | Yes | — | — | Auto-computed average of numeric `option_button` responses (`1.00–4.00`) | `feedbacks.average_rating` / `overall_rating` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'submitted' CHECK (status IN ('draft','submitted','reviewed'))` | — | Submission lifecycle | `feedback_status.feedback_status` |
| `submitted_at` | `TIMESTAMPTZ` | Yes | — | — | UTC submission timestamp | `feedbacks.created` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `feedbacks.created` |

#### `evaluation_responses`
*Unpivots all non-red-flag form answers (1–4 option buttons, Yes/No dropdowns, textareas, checkboxes) uniformly.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential response ID | *New* |
| `evaluation_id` | `UUID` | No | `UNIQUE(evaluation_id, context_field_id)` | `evaluations(id) ON DELETE CASCADE` | Parent evaluation | `feedbacks.id` |
| `context_field_id` | `UUID` | No | `UNIQUE(evaluation_id, context_field_id)` | `context_feedback_fields(id) ON DELETE RESTRICT` | Exact question & visibility rule answered | *New* |
| `field_id` | `UUID` | No | — | `master_feedback_fields(id) ON DELETE RESTRICT` | Canonical field FK for fast cross-context competency reporting | Unpivoted `feedbacks.<col>` |
| `selected_option` | `VARCHAR(100)` | Yes | — | — | Selected label (`'Excellent'`, `'Good'`, `'Average'`, `'Needs Improvement'`, `'Yes'`, `'No'`, `'Not Tested'`) | `feedbacks.<col>` |
| `numeric_score` | `NUMERIC(4,2)` | Yes | — | — | Numeric score (`1..4` from `options_config`; `NULL` if `'Not Tested'` or text) | Mapped numeric grade |
| `text_value` | `TEXT` | Yes | — | — | Free-text response (`action_point`, `overall_fit`, `suggestions`, `feedback_to_company`) | `feedbacks.<text_col>` |
| `boolean_value` | `BOOLEAN` | Yes | — | — | Checkbox response (for non-red-flag boolean fields) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `feedbacks.created` |

#### `evaluation_red_flags`
*ISO 27001 physically segregated escalation vault created when `Is Red Flag` is checked (`enable_red_flag = true`). Isolated from student-facing DB roles and endpoints.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Confidential record ID | *New* |
| `evaluation_id` | `UUID` | No | `UNIQUE` | `evaluations(id) ON DELETE CASCADE` | Linked evaluation | `feedbacks.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Linked appointment | `feedbacks.app_id` |
| `is_red_flag` | `BOOLEAN` | No | `DEFAULT true` | — | Red flag toggle | `feedbacks.red_flag` |
| `private_notes` | `TEXT` | No | — | — | Confidential mentor `Red Flag Comments` (isolated from student API) | `feedbacks.red_flag_comment` |
| `escalated_to_institute`|`BOOLEAN`|No | `DEFAULT false` | — | Visible to Institute Placement Director when approved by Ops | *New* |
| `resolution_notes` | `TEXT` | Yes | — | — | Internal Ops follow-up and resolution remarks | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'open' CHECK (status IN ('open','under_review','resolved'))` | — | Escalation triage status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `feedbacks.created` |

---

## 5. Financial Operations, Notifications & Graph Sync

### 5.1 `payments`
*Candidate payment gateway transaction ledger (Razorpay / Cashfree / Instamojo) supporting multiple retry attempts and partial refunds.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Transaction ID | *New* |
| `user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Paying candidate (resolved via `app_id` if `candidate_id=0`) | `appointment_payment.candidate_id` |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE SET NULL` | Linked 1:1 / group booking | `appointment_payment.app_id` |
| `payment_gateway` | `VARCHAR(50)` | No | — | — | `razorpay`, `cashfree`, `instamojo`, `institutional` | *New* |
| `gateway_order_id` | `VARCHAR(255)` | Yes | — | — | Order reference | *New* |
| `gateway_transaction_id`|`VARCHAR(255)`| Yes | `UNIQUE` | — | Gateway payment ID (`MOJO...`, `pay_...`) | `appointment_payment.payment_id` |
| `gross_amount` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Base checkout amount before discount | `appointment_payment.amount` |
| `discount_amount` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Coupon / promo discount applied | *New* |
| `tax_amount` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | GST / tax component for invoicing | *New* |
| `amount_paid` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Net settled amount | `appointment_payment.amount` |
| `currency` | `VARCHAR(10)` | No | `DEFAULT 'INR'` | — | Currency code | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'initiated' CHECK (status IN ('initiated','captured','failed','refunded','partially_refunded'))` | — | Payment state | `appointment_payment.status` |
| `gateway_payload` | `JSONB` | Yes | — | — | Raw webhook payload | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `appointment_payment.last_update` |

---

### 5.2 `mentor_session_commitments`, 5.3 `mentor_payouts` & 5.4 `mentor_expenses`

#### `mentor_session_commitments`
*Operations pre-start-of-day promise table recording N promised sessions at X promised honorarium before the day begins (`completed_sessions_count` remains `NULL` until the day concludes).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique commitment ID | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Mentor making the commitment | `mentor_per_day_sessions.mentor_id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (for campus drives) | `mentor_per_day_sessions.institute` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Optional target cohort | `mentor_per_day_sessions.institute` |
| `commitment_type` | `VARCHAR(30)` | No | `DEFAULT 'campus_day_rate' CHECK (commitment_type IN ('campus_day_rate','group_session','bulk_allocation'))` | — | Type of pre-agreed commitment | *New* |
| `session_date` | `DATE` | No | — | — | Scheduled date of the commitment | `mentor_per_day_sessions.session_date` |
| `promised_sessions_count`|`INTEGER`| No | `CHECK (promised_sessions_count >= 1)` | — | Target sessions promised before start of day (e.g., `18`) | `mentor_per_day_sessions.no_of_sessions` |
| `completed_sessions_count`|`INTEGER`| Yes | `DEFAULT NULL CHECK (completed_sessions_count IS NULL OR completed_sessions_count >= 0)` | — | Actual sessions achieved (`NULL` before day runs; filled after completion) | `mentor_per_day_sessions.no_of_sessions` |
| `amount_promised` | `NUMERIC(10,2)` | No | `CHECK (amount_promised >= 0)` | — | Honorarium promised for the commitment (e.g., `4000.00`) | `mentor_per_day_sessions.amount_promised` |
| `remarks` | `TEXT` | Yes | — | — | Ops agreement notes | `mentor_per_day_sessions.remarks` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'promised' CHECK (status IN ('promised','in_progress','fulfilled','partially_fulfilled','cancelled'))` | — | Fulfillment lifecycle | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `mentor_payouts`
*Accounts settlement ledger for per-appointment payouts, group workshops, and pre-agreed `mentor_session_commitments`.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Payout record ID | `mentor_payment.id` |
| `payout_type` | `VARCHAR(30)` | No | `DEFAULT 'per_appointment' CHECK (payout_type IN ('per_appointment','campus_day_rate','group_session'))` | — | Settlement model | *New* |
| `appointment_id` | `UUID` | Yes | *(Partial unique index where non-null)* | `appointments(id) ON DELETE RESTRICT` | Linked 1:1/group session (`NULL` when settled via `commitment_id`) | `mentor_payment.app_id` / `one_to_many_sessions` |
| `commitment_id` | `UUID` | Yes | — | `mentor_session_commitments(id) ON DELETE RESTRICT` | Linked pre-day Ops commitment (for campus day-rates / bulk commitments) | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Beneficiary mentor | `mentor_payment.mentor_id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (for campus day-rates) | `mentor_per_day_sessions.institute` |
| `amount_promised` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Promised honorarium (for 1:1 / direct payouts) | `mentor_payment.amount_promised` |
| `amount_paid` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Actually settled amount (after TDS / adjustments) | `mentor_payment.amount_paid` |
| `payment_status` | `VARCHAR(30)` | No | `DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','in_processing','paid','disputed'))` | — | Settlement status | `payment_status` |
| `settlement_date` | `TIMESTAMPTZ` | Yes | — | — | UTC settlement date | `payment_date` |
| `remarks` | `TEXT` | Yes | — | — | Accounts notes | `remarks` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `updated_date` |

#### `mentor_expenses`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Expense ID | `mentor_expenses.id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Claiming mentor | `mentor_expenses.mentor_id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (via `cohort_code`) | `mentor_expenses.institute` |
| `expense_date` | `DATE` | No | — | — | Expense date | `mentor_expenses.date` |
| `category` | `VARCHAR(50)` | No | — | — | `travel`, `hotel`, `food`, `transit` | `mentor_expenses.category` |
| `payment_mode` | `VARCHAR(50)` | Yes | — | — | Reimbursement mode | `mentor_expenses.mode_of_payment` |
| `amount` | `NUMERIC(10,2)`| No | — | — | Amount claimed | `mentor_expenses.amount` |
| `bill_receipt_url` | `TEXT` | Yes | — | — | Receipt image URL (Nullable for legacy rows) | `mentor_expenses.link_to_bills` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (status IN ('pending','approved','reimbursed','rejected'))` | — | Claim status | `expense_payment_status` |
| `remarks` | `TEXT` | Yes | — | — | Notes / rejection reason | `mentor_expenses.remarks` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `created_date` / `updated_date` |

---

### 5.5 `notifications_log` & 5.6 `graph_sync_outbox`

#### `notifications_log`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential ID | *New* |
| `recipient_user_id`|`UUID` | No | — | `users(id) ON DELETE CASCADE` | Recipient user | *New* |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE CASCADE` | Linked appointment (for 12h/30m reminder tracking) | `12hr_reminder` / `30minutes_reminder` |
| `channel` | `VARCHAR(20)` | No | `CHECK (channel IN ('email','whatsapp'))` | — | Notification channel | *New* |
| `template_code` | `VARCHAR(100)` | No | — | — | Template key (`REMINDER_12H`, `SESSION_BOOKED`) | *New* |
| `destination` | `VARCHAR(255)` | No | — | — | Email or phone | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','delivered'))` | — | Dispatch status | *New* |
| `scheduled_for` | `TIMESTAMPTZ` | No | — | — | Scheduled UTC time | *New* |
| `sent_at` | `TIMESTAMPTZ` | Yes | — | — | Actual UTC dispatch time | *New* |
| `error_message` | `TEXT` | Yes | — | — | Gateway error details | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `graph_sync_outbox`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Queue ID | *New* |
| `event_type` | `VARCHAR(100)` | No | — | — | `USER_UPSERT`, `EXPERIENCE_SYNC`, `EDGE_CONNECT` | *New* |
| `payload` | `JSONB` | No | — | — | Cypher ingestion payload | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (status IN ('pending','processed','failed'))` | — | Processing status | *New* |
| `retry_count` | `INTEGER` | No | `DEFAULT 0` | — | Retry counter | *New* |
| `last_error` | `TEXT` | Yes | — | — | Sync error message | *New* |
| `processed_at` | `TIMESTAMPTZ` | Yes | — | — | UTC completion time | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

## 6. Additional Tables (Legacy Backup, Retention & Phase-2 "Migrate As-Is")

> [!IMPORTANT]
> **Why These 27 Tables Are Separated Here:**
> The tables in Section 6 are migrated into PostgreSQL primarily for **historical data backup, operational continuity, static content retention, or Phase-2 roadmap features** ("migrate as-is" with standardized UTC audit columns), rather than core Phase-1 application redesign scope.

### 6.1 `saf_forms` (Phase 2 — Migrate As-Is)
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique SAF ID | `sa_forms.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate author (resolved via `email`) | `sa_forms.email` |
| `career_interests` | `TEXT` | Yes | — | — | Career interests | `sa_forms.interest` |
| `likes_in_career` | `TEXT` | Yes | — | — | Career enjoyments | `sa_forms.likes_in_career` |
| `strengths` | `TEXT` | Yes | — | — | Core strengths | `sa_forms.strengths` |
| `weaknesses` | `TEXT` | Yes | — | — | Areas for improvement | `sa_forms.weaknesses` |
| `skills` | `TEXT` | Yes | — | — | Self-assessed skills | `sa_forms.skills` |
| `accomplishments` | `TEXT` | Yes | — | — | Key achievements | `sa_forms.accomplishments` |
| `personal_brand` | `TEXT` | Yes | — | — | Brand positioning statement | `sa_forms.describe_as_a_brand` |
| `start_doing` | `TEXT` | Yes | — | — | Habits to start | `sa_forms.start_doing` |
| `continue_doing` | `TEXT` | Yes | — | — | Habits to continue | `sa_forms.continue_doing` |
| `stop_doing` | `TEXT` | Yes | — | — | Habits to stop | `sa_forms.stop_doing` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'submitted' CHECK (status IN ('draft','submitted','archived'))` | — | Form state | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `sa_forms.created_date` |

---

### 6.2 `cdp_master_goals`, `cdp_categories`, `cdp_candidate_goals`, `cdp_plans` & `cdp_sample_plans`

#### `cdp_master_goals`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique goal ID | `cdp_master_goals.id` |
| `goal_name` | `VARCHAR(255)` | No | `UNIQUE` | — | Goal title (`Management Consulting`, `Finance`) | `cdp_master_goals.goal_name` |
| `image_url` | `TEXT` | Yes | — | — | Goal cover image S3 URL | `cdp_master_goals.image_url` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Catalog status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `cdp_categories`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique category ID | `cdp_category.id` |
| `category_name` | `VARCHAR(150)` | No | `UNIQUE` | — | e.g., `Subject Knowledge`, `Industry & Company knowledge` | `cdp_category.category_name` |
| `info` | `TEXT` | Yes | — | — | Explanatory guidance | `cdp_category.info` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Catalog status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `cdp_candidate_goals`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Mapping ID | `cdp_candidate_goals` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate selecting goal | `cdp_candidate_goals` |
| `goal_id` | `UUID` | No | — | `cdp_master_goals(id) ON DELETE RESTRICT` | Target CDP goal | `cdp_candidate_goals` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Mapping status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `cdp_plans` & `cdp_sample_plans`
*Candidate action plans (`cd_plans`) and reusable goal templates (`cd_sample_plans`).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Action item / template ID | `cd_plans.id` / `cd_sample_plans.id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE CASCADE` | Owner (`NULL` for `cdp_sample_plans` templates) | `cd_plans.email` |
| `goal_id` | `UUID` | Yes | — | `cdp_master_goals(id) ON DELETE SET NULL` | Linked master goal | `cd_plans.goal_id` |
| `category_id` | `UUID` | Yes | — | `cdp_categories(id) ON DELETE SET NULL` | Linked development category | `cd_plans.category_id` |
| `action_item` | `TEXT` | No | — | — | Concrete action step | `cd_plans.action` |
| `resources` | `TEXT` | Yes | — | — | Books, courses, prep links | `cd_plans.resources` |
| `start_date` | `DATE` | Yes | — | — | Planned start date | `cd_plans.start_date` |
| `target_end_date` | `DATE` | Yes | — | — | Target completion date | `cd_plans.end_date` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed','deferred'))` | — | Progress status | `cd_plans.status` |
| `remarks` | `TEXT` | Yes | — | — | Progress notes | `cd_plans.remarks` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `cd_plans.created_date` |

*(Note: `cdp_sample_plans` mirrors the same columns without `mentee_user_id`, serving as master templates.)*

---

### 6.3 `candidate_one_to_one_resources` & `candidate_resources`

#### `candidate_one_to_one_resources`
*Personal Google Drive links, recording summaries, and session durations per candidate/appointment.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Resource ID | `candidate_one_to_one_resources.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Target candidate (resolved via `email`) | `email` |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE SET NULL` | Linked appointment (`0` -> `NULL`) | `app_id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Associated cohort | `admin_identifier` |
| `resource_link` | `TEXT` | No | — | — | Google Drive / recording URL | `resource_link` |
| `drive_file_id` | `VARCHAR(255)` | Yes | — | — | Extracted Drive file ID | `drive_file_id` |
| `summary_link` | `TEXT` | Yes | — | — | Link to AI/written session summary | `summary_link` |
| `description` | `TEXT` | Yes | — | — | Session/resource title | `description` |
| `duration_in_minutes`|`NUMERIC(6,2)`| Yes | — | — | Recording duration | `duration_in_minutes` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `section_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Visibility status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `candidate_resources`
*Cohort-level preparation guides, SlideShare embeds, and document links.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Cohort resource ID | `candidate_resources.id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE CASCADE` | Target cohort batch | `cand_identifier` |
| `title` | `VARCHAR(255)` | Yes | — | — | Resource title | `title` |
| `resource_description`| `TEXT` | Yes | — | — | Category / description (`Best Practices`) | `resource_description` |
| `resource_url` | `TEXT` | Yes | — | — | Direct clean resource URL | `resource_link_new` |
| `embed_html` | `TEXT` | Yes | — | — | Legacy iframe embed markup | `resource_link` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `section_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Visibility status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.4 `session_transcripts` & `session_insights`

#### `session_transcripts`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Transcript ID | `transcripts.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Linked appointment | `transcripts.app_id` |
| `raw_transcript` | `TEXT` | No | — | — | Full transcript text | `transcripts.transcript` |
| `audio_recording_url`| `TEXT` | Yes | — | — | Drive / S3 recording URI | `transcripts.resource_link` |
| `duration_seconds` | `INTEGER` | Yes | — | — | Duration in seconds | *New* |
| `speech_engine` | `VARCHAR(50)` | Yes | — | — | Engine (`google_meet`, `whisper`) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'completed' CHECK (status IN ('pending','processing','completed','failed'))` | — | Processing state | `transcripts.processed` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `session_insights`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential insight ID | *New* |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Parent appointment | `transcript_*.app_id` |
| `insight_type` | `VARCHAR(50)` | No | `CHECK (insight_type IN ('quote','keyword','qna','case_study','strengths_weaknesses'))` | — | Extracted insight category | *New* |
| `content_payload` | `JSONB` | No | — | — | Structured extracted data | `transcript_keywords`/`quotes`/`q_n_a`/`case_study` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived','superseded'))` | — | Insight status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.5 `gd_feedbacks`, 6.6 `workshop_feedbacks` & 6.7 `resume_scores`

#### `gd_feedbacks`
*Group Discussion (GD) structured 1–5 evaluation rubric scores.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | GD feedback ID | `gd_feedbacks.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Evaluated candidate | `gd_feedbacks.candidate_id` |
| `mentor_user_id` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Evaluating mentor | `gd_feedbacks.mentor_name` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Cohort batch | `gd_feedbacks.institute` |
| `session_date` | `DATE` | No | — | — | Date of GD session | `gd_feedbacks.date` |
| `gd_topic` | `TEXT` | Yes | — | — | Discussion topic | `gd_feedbacks.gd_topic` |
| `content_quality` | `SMALLINT` | Yes | `CHECK (content_quality BETWEEN 1 AND 5)` | — | Content score (1–5) | `gd_feedbacks.content_quality` |
| `communication` | `SMALLINT` | Yes | `CHECK (communication BETWEEN 1 AND 5)` | — | Communication score (1–5) | `gd_feedbacks.communication` |
| `leadership` | `SMALLINT` | Yes | `CHECK (leadership BETWEEN 1 AND 5)` | — | Leadership score (1–5) | `gd_feedbacks.leadership` |
| `build_on_others_points`|`SMALLINT`|Yes| `CHECK (build_on_others_points BETWEEN 1 AND 5)` | — | Collaboration score (1–5) | `gd_feedbacks.build_on_others_points` |
| `consistency_of_participation`|`SMALLINT`|Yes|`CHECK (consistency_of_participation BETWEEN 1 AND 5)`|— | Participation score (1–5) | `gd_feedbacks.consistency_of_participation` |
| `remarks` | `TEXT` | Yes | — | — | Written mentor remarks | `gd_feedbacks.remarks` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'submitted' CHECK (status IN ('submitted','archived'))` | — | Feedback status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `workshop_feedbacks`
*Open/B2C workshop feedback captured via QR codes without requiring an institute identifier.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Workshop feedback ID | `workshop_feedbacks.id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Linked user (resolved via email if registered) | `workshop_feedbacks.candidate_email` |
| `mentor_id` | `UUID` | Yes | — | `mentor_profiles(id) ON DELETE SET NULL` | Workshop mentor | `workshop_feedbacks.mentor_id` |
| `candidate_email` | `VARCHAR(255)` | No | — | — | Respondent email | `workshop_feedbacks.candidate_email` |
| `candidate_name` | `VARCHAR(255)` | Yes | — | — | Respondent name | `workshop_feedbacks.candidate_name` |
| `session_code` | `VARCHAR(100)` | Yes | — | — | Workshop code (`GCIWorkshop`, `B2C`) | `workshop_feedbacks.session_code` |
| `topic` | `VARCHAR(255)` | Yes | — | — | Workshop topic | `workshop_feedbacks.topic` |
| `session_rating` | `SMALLINT` | No | `CHECK (session_rating BETWEEN 1 AND 5)` | — | Overall session rating (1–5) | `workshop_feedbacks.session_rating` |
| `mentor_rating` | `SMALLINT` | No | `CHECK (mentor_rating BETWEEN 1 AND 5)` | — | Mentor rating (1–5) | `workshop_feedbacks.mentor_rating` |
| `learnings` | `TEXT` | Yes | — | — | Key takeaways | `workshop_feedbacks.learnings_from_session` |
| `other_comments` | `TEXT` | Yes | — | — | Additional remarks | `workshop_feedbacks.other_comments` |
| `feedback_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | UTC submission time | `workshop_feedbacks.feedback_date` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Record status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `resume_scores`
*Excel-uploaded quantitative resume & profile scores feeding admin analytics.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Resume score ID | `resume_score.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Evaluated candidate | `resume_score.candidate_id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Evaluating mentor | `resume_score.mentor_id` |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE SET NULL` | Optional linked appointment (`0` -> `NULL`) | `resume_score.app_id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Target cohort | `resume_score.cand_identifier` |
| `score_date` | `DATE` | Yes | — | — | Scoring date (`0000-00-00` -> `NULL`) | `resume_score.date` |
| `app_type` | `VARCHAR(50)` | Yes | — | — | Session/upload type | `resume_score.app_type` |
| `resume_strength` | `NUMERIC(3,1)` | Yes | — | — | Resume strength rating | `resume_score.resume_strength` |
| `profile_strength` | `NUMERIC(3,1)` | Yes | — | — | Overall profile rating | `resume_score.profile_strength` |
| `communication_skill`|`NUMERIC(3,1)` | Yes | — | — | Communication score | `resume_score.communication_skill` |
| `resume_fitment_to_major`|`NUMERIC(3,1)`| Yes | — | — | Alignment to target domain/major | `resume_score.resume_fitment_to_major` |
| `mentor_comments` | `TEXT` | Yes | — | — | Written summary | `resume_score.mentor_comments` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Score status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.8 `questionbank_domains`
*Prep domains for static Question Bank pages (`Marketing`, `Finance`, etc.).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique domain ID | `questionbank_domain.id` |
| `domain_name` | `VARCHAR(150)` | No | `UNIQUE` | — | Prep domain name | `questionbank_domain.domain` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Domain status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.9 `questionbank_categories`
*Question Bank categories (`Key companies trends`, `Key industry and domain trends`).*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique category ID | `questionbank_category.id` |
| `category_name` | `VARCHAR(150)` | No | `UNIQUE` | — | Category label | `questionbank_category.category_name` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Category status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.10 `questionbank_questions`
*Excel-populated interview prep questions with multi-tier answer rubrics.*

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Question ID | `questionbank_questions.id` |
| `domain_id` | `UUID` | No | — | `questionbank_domains(id) ON DELETE RESTRICT` | Target domain | `questionbank_questions.domain_id` |
| `category_id` | `UUID` | No | — | `questionbank_categories(id) ON DELETE RESTRICT` | Question category | `questionbank_questions.category_id` |
| `question` | `TEXT` | No | — | — | Interview prompt / question | `questionbank_questions.question` |
| `answer` | `TEXT` | Yes | — | — | Model solution / answer | `questionbank_questions.answer` |
| `average_rubric` | `TEXT` | Yes | — | — | Criteria for average answer | `questionbank_questions.average_rubric` |
| `strong_rubric` | `TEXT` | Yes | — | — | Criteria for strong answer | `questionbank_questions.strong_rubric` |
| `exceptional_rubric` | `TEXT` | Yes | — | — | Criteria for exceptional answer | `questionbank_questions.excepional_rubric` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Question status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.11 `quiz_topics` & 6.12 `quiz_topic_institutes`
*(Note: Migrates platform `quiz_*` tables as-is while excluding all 35 GoWin Quiz App `q_*` tables.)*

#### `quiz_topics`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | `PRIMARY KEY` | — | Topic ID | `quiz_topics.quiz_topic_id` |
| `topic_name` | `VARCHAR(150)` | No | — | — | Quiz topic (`Product Management`, `Consulting`) | `quiz_topics.topic_name` |
| `image_url` | `TEXT` | Yes | — | — | Topic cover image URL | `quiz_topics.quiz_topic_image` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `quiz_topics.topic_display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Topic status | `quiz_topics.is_active` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `quiz_topic_institutes`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Mapping ID | *New* |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE CASCADE` | Unlocked quiz topic | `quiz_topic_institute.quiz_topic_id` |
| `cohort_id` | `UUID` | No | — | `cohorts(id) ON DELETE CASCADE` | Target cohort batch | `quiz_topic_institute.cand_identifier` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Access status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.13 `quiz_questions` & 6.14 `quiz_answers`

#### `quiz_questions`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | `PRIMARY KEY` | — | Question ID | `quiz_questions.id` |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE CASCADE` | Parent topic | `quiz_questions.quiz_topic_id` |
| `question` | `TEXT` | No | — | — | Question prompt | `quiz_questions.question` |
| `question_image` | `TEXT` | Yes | — | — | Optional image URL | `quiz_questions.question_image` |
| `explanation` | `TEXT` | Yes | — | — | Post-answer explanation | `quiz_questions.explanation` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Question order | `quiz_questions.question_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Question status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `quiz_answers`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | `PRIMARY KEY` | — | Option ID | `quiz_answers.id` |
| `question_id` | `INTEGER` | No | — | `quiz_questions(id) ON DELETE CASCADE` | Parent question | `quiz_answers.question_id` |
| `option_text` | `TEXT` | No | — | — | Answer option text or image URL | `quiz_answers.options` |
| `is_correct` | `BOOLEAN` | No | `DEFAULT false` | — | Correct answer flag | `quiz_answers.is_option_correct` |
| `is_image` | `BOOLEAN` | No | `DEFAULT false` | — | Indicates option is an image | `quiz_answers.is_image` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Option status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.15 `quiz_candidate_responses` & 6.16 `quiz_candidate_scores`

#### `quiz_candidate_responses`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Response ID | `quiz_candidate_response.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate respondent | `quiz_candidate_response.candidate_id` |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE RESTRICT` | Quiz topic | `quiz_candidate_response.quiz_topic_id` |
| `question_id` | `INTEGER` | No | — | `quiz_questions(id) ON DELETE RESTRICT` | Answered question | `quiz_candidate_response.question_id` |
| `answer_option_id` | `INTEGER` | Yes | — | `quiz_answers(id) ON DELETE SET NULL` | Chosen option | `quiz_candidate_response.answer_option_id` |
| `candidate_answer` | `TEXT` | Yes | — | — | Submitted answer text | `quiz_candidate_response.candidate_answer` |
| `points_earned` | `INTEGER` | No | `DEFAULT 0` | — | Points awarded | `quiz_candidate_response.points_earned` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `quiz_candidate_response.created` |

#### `quiz_candidate_scores`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Score summary ID | `quiz_candidates_score.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate | `quiz_candidates_score.candidate_id` |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE RESTRICT` | Quiz topic | `quiz_candidates_score.quiz_topic_id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Candidate cohort | `quiz_candidates_score.cand_identifier` |
| `total_score` | `INTEGER` | No | `DEFAULT 0` | — | Total calculated score | `quiz_candidates_score.total_score` |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `quiz_candidates_score.created` |

---

### 6.17 `case_studies`, 6.18 `gocrackit_announcements` & 6.19 `terms_and_conditions`

#### `case_studies`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Case study ID | `case_studies.id` |
| `case_study_name` | `VARCHAR(255)` | No | — | — | Title (`Zomato : Towards Profitability`) | `case_studies.case_study_name` |
| `description` | `TEXT` | Yes | — | — | Case study summary | `case_studies.description` |
| `link_to_case_study` | `TEXT` | Yes | — | — | Document / external link | `case_studies.link_to_case_study` |
| `image_url` | `TEXT` | Yes | — | — | Cover image link | `case_studies.image_link` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Publish status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `gocrackit_announcements`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Banner / announcement ID | `gocrackit_announcement.id` |
| `page_type` | `VARCHAR(100)` | Yes | — | — | Target page (`home_page`, etc.) | `gocrackit_announcement.page_type` |
| `page_title` | `VARCHAR(255)` | Yes | — | — | Headline (`Crack Your Dream Job`) | `gocrackit_announcement.page_title` |
| `image_url` | `TEXT` | Yes | — | — | Banner image URL | `gocrackit_announcement.image` |
| `content` | `TEXT` | Yes | — | — | Announcement body text / HTML | `gocrackit_announcement.content` |
| `button_text` | `VARCHAR(100)` | Yes | — | — | CTA label (`Find a Mentor`) | `gocrackit_announcement.button_text` |
| `button_url` | `TEXT` | Yes | — | — | CTA destination (`/best-mentor`) | `gocrackit_announcement.button_url` |
| `is_hidden` | `BOOLEAN` | No | `DEFAULT false` | — | Visibility toggle | `gocrackit_announcement.hide` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `gocrackit_announcement.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Banner status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

#### `terms_and_conditions`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Document version ID | `terms_and_condition.id` |
| `version` | `VARCHAR(50)` | No | `DEFAULT 'v1.0'` | — | Policy version label | *New* |
| `content_html` | `TEXT` | No | — | — | Full HTML/Markdown terms content | `terms_and_condition.terms` |
| `effective_from` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | UTC effective date | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'published' CHECK (status IN ('draft','published','archived'))` | — | Version state | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | *New* |

---

### 6.20 `contacts` & 6.21 `hubspot_registrations`

#### `contacts`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Inquiry ID | `contact.id` |
| `name` | `VARCHAR(255)` | No | — | — | Submitter name | `contact.name` |
| `email` | `VARCHAR(255)` | No | — | — | Contact email | `contact.email` |
| `mobile` | `VARCHAR(50)` | Yes | — | — | Contact phone | `contact.mobile` |
| `message` | `TEXT` | No | — | — | Inquiry message body | `contact.message` |
| `agree_information` | `BOOLEAN` | No | `DEFAULT false` | — | Consent to receive info | `contact.agree_information` |
| `agree_announcement`| `BOOLEAN` | No | `DEFAULT false` | — | Consent to receive announcements | `contact.agree_announcement` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'new' CHECK (status IN ('new','in_review','resolved'))` | — | Inquiry handling status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `contact.created` |

#### `hubspot_registrations`
| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key / Target | Purpose & Business Logic | Legacy MySQL Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Lead record ID | `hubsport_registration.id` |
| `name` | `VARCHAR(255)` | No | — | — | Prospect name | `hubsport_registration.name` |
| `email` | `VARCHAR(255)` | No | — | — | Prospect email | `hubsport_registration.email` |
| `mobile` | `VARCHAR(50)` | Yes | — | — | Prospect phone | `hubsport_registration.mobile` |
| `service_name` | `VARCHAR(150)` | Yes | — | — | Requested service (`Resume Review`, `Practice Interview`) | `hubsport_registration.service` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'synced' CHECK (status IN ('synced','pending','failed'))` | — | CRM sync status | *New* |
| `created_by` / `created_at` / `updated_by` / `updated_at` | `UUID` / `TIMESTAMPTZ` | — | Auto-managed UTC | `users(id) ON DELETE SET NULL` | Standard audit columns | `hubsport_registration.created` |

---

## 7. End-to-End Visual Table Map (Entity Relationship Diagram)

```mermaid
erDiagram
    %% Identity, Details, Account Statuses & RBAC
    users ||--o| user_details : "has_profile_details"
    users ||--o| user_account_statuses : "current_status"
    users ||--o{ user_roles : "assigned"
    roles ||--o{ user_roles : "granted_to"
    institutes ||--o{ user_details : "affiliates"
    master_programs |o--o{ user_details : "scopes_program"

    %% Dynamic Preferences
    users ||--o{ user_preferences : "configures"
    roles ||--o{ user_preferences : "scopes_persona"
    institutes ||--o{ institute_preferences : "configures"

    %% Multi-tenancy & Academic
    institutes ||--o{ master_programs : "offers"
    institutes ||--o{ cohorts : "manages"
    master_programs ||--o{ cohorts : "groups"
    master_programs ||--o{ mentee_profiles : "enrolls"
    cohorts ||--o{ mentee_profiles : "contains"

    %% Core Profiles, Vetting & Badges
    users ||--o| mentee_profiles : "mentee_identity"
    users ||--o| mentor_profiles : "mentor_identity"
    mentor_profiles ||--o| mentor_admin_details : "internal_vetting"
    mentor_profiles ||--o{ mentor_badges_assigned : "earns"
    mentor_badges ||--o{ mentor_badges_assigned : "awarded_as"
    users ||--o{ work_experiences : "employed_at"
    master_ic_igc_codes ||--o{ work_experiences : "classifies_industry"
    users ||--o{ educations : "studied_at"
    users ||--o{ career_transitions : "transitions"
    master_domains ||--o{ career_transitions : "targets_domain"
    users ||--o{ profile_other_details : "owns"
    users ||--o{ mentee_resumes : "versions_resumes"
    mentee_resumes |o--o{ appointment_files : "linked_to_session"

    %% Mentor Catalogs & Availability (IST)
    master_domains ||--o{ mentor_domains : "categorizes"
    mentor_profiles ||--o{ mentor_domains : "specializes_in"
    services ||--o{ mentor_services : "configures"
    services ||--o{ service_pricing : "prices"
    mentor_profiles ||--o{ mentor_services : "offers"
    mentor_profiles ||--o{ mentor_availability_rules : "publishes_ist_slots"

    %% Operations, Group Sessions & Chat
    services ||--o{ service_contexts : "specializes"
    services ||--o{ appointments : "books"
    service_contexts ||--o{ appointments : "contextualizes"
    users ||--o{ appointments : "mentee_1on1"
    users ||--o{ appointments : "mentor_conducts"
    institutes ||--o{ appointments : "sponsors"
    appointments ||--o{ appointment_mentors : "assigns_mentors"
    users ||--o{ appointment_mentors : "co_hosts_group"
    appointments ||--o{ appointment_attendees : "enrolls_group"
    users ||--o{ appointment_attendees : "attends_group"
    appointments ||--o| chat_threads : "operational_session"
    users ||--o{ chat_threads : "direct_dm_mentee"
    users ||--o{ chat_threads : "direct_dm_mentor"
    chat_threads ||--o{ chat_messages : "contains"
    appointments ||--o{ appointment_files : "attaches"

    %% Dynamic Rubrics, Scopes, Evaluations & Feedbacks
    service_contexts ||--o{ service_context_scopes : "shared_across"
    institutes ||--o{ service_context_scopes : "allowed_institute"
    master_programs ||--o{ service_context_scopes : "optional_program_scope"
    cohorts ||--o{ service_context_scopes : "optional_cohort_scope"
    service_contexts ||--o{ context_feedback_fields : "configures_fields"
    master_feedback_fields ||--o{ context_feedback_fields : "canonical_slug"
    institutes ||--o{ context_feedback_fields : "institute_specific_field"
    master_programs ||--o{ context_feedback_fields : "program_specific_field"
    cohorts ||--o{ context_feedback_fields : "cohort_specific_field"
    appointments ||--o| evaluations : "evaluates"
    service_contexts ||--o{ evaluations : "evaluated_under"
    evaluations ||--o{ evaluation_responses : "answers"
    context_feedback_fields ||--o{ evaluation_responses : "answered_field"
    master_feedback_fields ||--o{ evaluation_responses : "aggregates_competency"
    evaluations ||--o| evaluation_red_flags : "escalates_privately"
    appointments ||--o{ reflections : "candidate_feedback"
    users ||--o{ gd_feedbacks : "receives_gd_score"
    cohorts ||--o{ gd_feedbacks : "hosts_gd"
    mentor_profiles ||--o{ workshop_feedbacks : "rated_in_workshop"
    users ||--o{ resume_scores : "receives_resume_score"

    %% Roadmaps, Resources & Transcripts
    users ||--o{ saf_forms : "submits_saf"
    users ||--o{ cdp_candidate_goals : "selects_goal"
    cdp_master_goals ||--o{ cdp_candidate_goals : "chosen_as"
    users ||--o{ cdp_plans : "tracks_cdp"
    cdp_master_goals ||--o{ cdp_plans : "organizes"
    cdp_categories ||--o{ cdp_plans : "categorizes"
    users ||--o{ candidate_one_to_one_resources : "owns_resource"
    appointments ||--o{ candidate_one_to_one_resources : "links_recording"
    cohorts ||--o{ candidate_resources : "shares_materials"
    appointments ||--o| session_transcripts : "transcribes"
    appointments ||--o{ session_insights : "extracts_insights"

    %% Question Bank & Quizzes
    questionbank_domains ||--o{ questionbank_questions : "groups"
    questionbank_categories ||--o{ questionbank_questions : "categorizes"
    quiz_topics ||--o{ quiz_topic_institutes : "assigned_to"
    cohorts ||--o{ quiz_topic_institutes : "unlocks"
    quiz_topics ||--o{ quiz_questions : "contains"
    quiz_questions ||--o{ quiz_answers : "has_options"
    users ||--o{ quiz_candidate_responses : "answers"
    users ||--o{ quiz_candidate_scores : "scores"

    %% Finance & Notifications
    users ||--o{ payments : "pays"
    appointments ||--o{ payments : "checkout_attempts"
    appointments ||--o| mentor_payouts : "triggers_settlement"
    mentor_profiles ||--o{ mentor_session_commitments : "commits_before_day"
    institutes ||--o{ mentor_session_commitments : "sponsors_campus_drive"
    mentor_session_commitments ||--o{ mentor_payouts : "settled_by"
    mentor_profiles ||--o{ mentor_payouts : "receives_payout"
    institutes ||--o{ mentor_payouts : "funds_campus_day_rate"
    mentor_profiles ||--o{ mentor_expenses : "claims"
    users ||--o{ notifications_log : "receives"
    appointments ||--o{ notifications_log : "triggers_reminders"
```
