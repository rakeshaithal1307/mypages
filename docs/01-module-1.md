# Module 1: Identity, Access Control (RBAC), Preferences & Tenants

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 1.1 `users`

**Why This Table Exists:** Serves as the single canonical login and authentication registry for all personas (mentees, mentors, institute admins, ops admins). Separating authentication from personal profile details (`user_details`) and status (`user_account_statuses`) keeps login queries fast and secure.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique internal surrogate identifier | `master_users.id` |
| `firebase_uid` | `VARCHAR(128)` | Yes | `UNIQUE` | — | Google/Firebase UID ('' converted to NULL) | `master_users.firebase_id` |
| `email` | `VARCHAR(255)` | No | `UNIQUE *(also UNIQUE (LOWER(email)))*` | — | Canonical login & communication email | `master_users.email` |
| `phone` | `VARCHAR(50)` | Yes | — | — | Contact mobile with country code | `master_users.mobile` |
| `is_verified` | `BOOLEAN` | No | `DEFAULT false` | — | Verification status flag | `admin_users.is_verified` |
| `last_login_at` | `TIMESTAMPTZ` | Yes | — | — | Auto-updated UTC timestamp of last login | `master_users.last_updated` |
| `is_deleted` | `BOOLEAN` | No | `DEFAULT false` | — | Soft deletion flag (timestamp via updated_at) | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Creator user ID | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp | `master_users.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Last updater user ID | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp | `master_users.last_updated` |

---

## 1.2 `user_account_statuses`

**Why This Table Exists:** Isolates account lifecycle state (`active`, `suspended`, `deactivated`, etc.) into a strict 1-to-1 table (`PRIMARY KEY (id, user_id)` + `UNIQUE(user_id)`) instead of keeping a simple `is_active` boolean on `users`. The timestamp of the last status change is automatically tracked by `updated_at`.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `DEFAULT gen_random_uuid()` | — | Status record ID (Composite PK (id, user_id)) | *New* |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | Target user account (Composite PK (id, user_id)) | *New* |
| `account_status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (account_status IN ('active','inactive','suspended','pending_verification','deactivated'))` | — | Current account lifecycle state | *New* |
| `reason` | `TEXT` | Yes | — | — | Reason for suspension/deactivation | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.3 `user_details`

**Why This Table Exists:** Holds personal display attributes and institutional/program affiliation separately from authentication (`users`) so personal edits don't touch auth records.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique details record ID | *New* |
| `user_id` | `UUID` | No | `UNIQUE` | `users(id) ON DELETE CASCADE` | 1-to-1 link to users | `master_users.id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Affiliated institute (B2B students & institute admins) | `admin_user_identifier.identifier` |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE SET NULL` | Optional program scope (allows institute admins to be scoped to a specific program like EPGP or PGP) | *New* |
| `full_name` | `VARCHAR(255)` | No | — | — | Legal / display full name | `master_users.name` |
| `avatar_url` | `TEXT` | Yes | — | — | Public S3 CDN URL to profile photo | `master_users.profile_pic` |
| `linkedin_url` | `TEXT` | Yes | — | — | Public LinkedIn profile URL | `master_users.linkedin_url` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.4.1 `roles`

**Why This Table Exists:** Master catalog of platform personas (super_admin, ops_admin, institute_admin, mentor, mentee). Separating roles into a master table allows a single user account to hold multiple personas simultaneously while granular endpoint permissions are enforced cleanly in the API layer.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique role identifier | *New* |
| `role_code` | `VARCHAR(50)` | No | `UNIQUE` | — | super_admin, ops_admin, institute_admin, mentor, mentee | *New* |
| `role_name` | `VARCHAR(100)` | No | — | — | Display role name | *New* |
| `description` | `TEXT` | Yes | — | — | Role scope description | *New* |
| `is_system` | `BOOLEAN` | No | `DEFAULT true` | — | Protects core system roles from deletion | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated'))` | — | Role status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.4.2 `user_roles`

**Why This Table Exists:** Many-to-many junction table assigning one or more personas (roles) to a user. Enables dual-persona users (such as an alumnus who acts as both a mentor and an ops_admin, or a mentee who later becomes a mentor) without duplicating user accounts.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Junction record ID | *New* |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Target user account | `master_users.id` |
| `role_id` | `UUID` | No | — | `roles(id) ON DELETE RESTRICT` | Assigned persona/role | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','revoked'))` | — | Assignment status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.5 `user_preferences`

**Why This Table Exists:** Stores dynamic user settings without adding new columns every time a UI or notification preference is introduced. Using `role_id` allows every persona (`mentor`, `mentee`, `ops_admin`) to have its own settings, while `role_id = NULL` stores global settings like `default_persona` (which replaces `active_persona` on `users` to prevent mobile vs. desktop session collisions).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Record surrogate key | *New* |
| `user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Target user account | *New* |
| `role_id` | `UUID` | Yes | — | `roles(id) ON DELETE CASCADE` | Persona scope (NULL = global user pref like default_persona) | *New* |
| `preference_key` | `VARCHAR(100)` | No | — | — | Dynamic key (default_persona, ui_theme, notification_email, etc.) | *New* |
| `preference_value` | `JSONB` | No | — | — | Natively typed JSON value ("mentor", true, 2) | `q_candidates_1.unsubscribe` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Preference status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

*Table Constraint:* `UNIQUE NULLS NOT DISTINCT (user_id, role_id, preference_key)`.

---

## 1.6.1 `institutes`

**Why This Table Exists:** Multi-tenant B2B directory of partner universities, business schools, and corporate clients (e.g., IIMA, XLRI, ISB). Anchors institutional billing, cohorts, academic programs, and campus-level administrative access.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique institute ID | *New* |
| `code` | `VARCHAR(50)` | No | `UNIQUE` | — | Short slug code (IIMA, XLRI, ISB) | `candidate_identifiers.candidate_identifier` |
| `name` | `VARCHAR(255)` | No | `UNIQUE` | — | Full institutional name | `candidate_boarding.institute` |
| `billing_email` | `VARCHAR(255)` | Yes | — | — | Consolidated invoicing contact email | `admin_user_identifier.email` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | `candidate_identifiers.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','onboarding','suspended'))` | — | Tenant status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.6.2 `institute_preferences`

**Why This Table Exists:** Dynamic JSONB key-value policy store for B2B partner institutions (e.g., allow_student_self_cancel, max_reschedules). Allows Ops to configure custom rules per university without altering table columns.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique preference ID | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Target institute tenant | *New* |
| `preference_key` | `VARCHAR(100)` | No | — | — | e.g., allow_student_self_cancel, max_reschedules | *New* |
| `preference_value` | `JSONB` | No | — | — | Natively typed JSON value (false, 2) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Preference status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.7.1 `master_programs`

**Why This Table Exists:** Normalized catalog of academic degree programs per institution (e.g., PGP, EPGP, IPMX, BTech-CS), replacing inconsistent free-text legacy 'class' strings so reporting and curriculum assignments work reliably across cohorts.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique program ID | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Parent institution | `candidate_boarding.institute` |
| `program_code` | `VARCHAR(50)` | No | — | — | e.g., EPGP, PGP, IPMX, BTECH-CS | `candidate_boarding.class` |
| `program_name` | `VARCHAR(200)` | No | — | — | Full program title | `candidate_boarding.class` |
| `degree_type` | `VARCHAR(50)` | Yes | — | — | MBA, BTech, Executive | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Program status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 1.7.2 `cohorts`

**Why This Table Exists:** Represents a specific graduating batch within an institute and program (e.g., XLRI_BM_2024_26). Acts as the primary B2B grouping unit for student enrollments, cohort resources, group workshops, and quiz access.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique cohort ID | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Parent institution | `candidate_identifiers.institute` |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE SET NULL` | Parent program | `candidate_boarding.class` |
| `cohort_code` | `VARCHAR(100)` | No | `UNIQUE` | — | Canonical batch code (XLRI_BM_2024_26) | `candidate_identifiers.candidate_identifier` |
| `cohort_name` | `VARCHAR(255)` | No | — | — | Batch display label | `candidate_boarding.class + batch` |
| `batch_year` | `VARCHAR(50)` | No | — | — | Academic graduation range (2024-2026) | `candidate_boarding.batch` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | UI sort order | `candidate_identifiers.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','completed','archived'))` | — | Cohort status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

