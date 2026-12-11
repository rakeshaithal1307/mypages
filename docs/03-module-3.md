# Module 3: Operations, Group Webinars, Chat, Rubrics & Evaluations

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 3.1 `service_contexts`

**Why This Table Exists:** Master catalog of selectable evaluation contexts per service (e.g., Product Management, Management Consulting, Human Resources — merging deprecated HR, and Internship Mentoring 1st/2nd/3rd sessions). Supports both global platform contexts (is_global = true) and custom contexts restricted to specific institutes or programs via service_context_scopes.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique context identifier | `mock_interview_context.id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE CASCADE` | Associated service (1..4) | *New* |
| `context_code` | `VARCHAR(100)` | No | `UNIQUE` | — | Clean slug (product_management, human_resources) | *New* |
| `context_name` | `VARCHAR(150)` | No | — | — | Display title (Context Name in rubric sheet) | `mock_interview_context.context / feedback_fields.context` |
| `description` | `TEXT` | Yes | — | — | Optional context guidance | *New* |
| `is_global` | `BOOLEAN` | No | `DEFAULT true` | — | true = available to all B2C & B2B; false = restricted via service_context_scopes | *New* |
| `enable_red_flag` | `BOOLEAN` | No | `DEFAULT true` | — | Dynamically toggles Red Flag checkbox + private comment box at bottom of form | `Sheet red_flag rows` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Dropdown display order | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','draft','inactive','archived'))` | — | Context lifecycle status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.2 `service_context_scopes`

**Why This Table Exists:** Multi-tenant scope mapping table allowing a custom non-global context (is_global = false) to be shared across multiple specific institutes, or narrowed down to a specific academic program (EPGP, PGP, HRM) or yearly cohort without duplicating the context.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Scope mapping ID | *New* |
| `context_id` | `UUID` | No | — | `service_contexts(id) ON DELETE CASCADE` | Custom context being shared | *New* |
| `institute_id` | `UUID` | No | — | `institutes(id) ON DELETE CASCADE` | Allowed institute (supports sharing 1 context across multiple institutes) | *New* |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE CASCADE` | NULL = all programs in institute; populated = specific program (EPGP, HRM) | *New* |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE CASCADE` | NULL = all batches of program; populated = one specific batch | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Scope assignment status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

*Table Constraint:* `UNIQUE NULLS NOT DISTINCT (context_id, institute_id, program_id, cohort_id)`.

---

## 3.3 `appointments`

**Why This Table Exists:** Core operational ledger for **both** 1:1 sessions (`wp_ea_appointments`) and group masterclasses/webinars (`one_to_many_sessions`), with Google Meet and Google Calendar sync support (`room_or_venue` removed per review).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique appointment ID | `wp_ea_appointments.id / one_to_many_sessions.id` |
| `legacy_id` | `BIGINT` | Yes | `UNIQUE` | — | Traceability to MySQL PK | `wp_ea_appointments.id` |
| `session_type` | `VARCHAR(30)` | No | `DEFAULT 'one_to_one' CHECK (session_type IN ('one_to_one','group_webinar','campus_workshop'))` | — | 1:1 vs group/cohort session | *New* / one_to_many_sessions |
| `session_title` | `VARCHAR(255)` | Yes | — | — | Topic/title for group sessions ("IIMB EPGP Kickoff") | `one_to_many_sessions.remarks` |
| `max_attendees` | `INTEGER` | No | `DEFAULT 1` | — | Capacity (1 for 1:1, 30–100+ for group) | *New* |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Candidate in 1:1 session (NULL for group_webinar) | `candidate_boarding.user_id` |
| `mentor_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Mentor conducting session | `mentor.user_id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE RESTRICT` | Service booked (1..4) | `wp_ea_appointments.service` |
| `context_id` | `UUID` | Yes | — | `service_contexts(id) ON DELETE SET NULL` | Evaluation rubric context | `mock_interview_context.id` |
| `context_description` | `TEXT` | Yes | — | — | Booking context description | `wp_ea_fields (field_id=10/11)` |
| `additional_notes` | `TEXT` | Yes | — | — | Candidate agenda / booking notes | `wp_ea_fields (field_id=11)` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (resolved via cohort_code) | `cand_identifier` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Sponsoring cohort (resolved via cohort_code) | `cand_identifier` |
| `session_start` | `TIMESTAMPTZ` | No | — | — | Session start datetime (UTC) | `date + start (IST → UTC)` |
| `session_end` | `TIMESTAMPTZ` | No | — | — | Session end datetime (UTC) | `date + end (IST → UTC)` |
| `duration_minutes` | `INTEGER` | No | — | — | Booked duration in minutes | `app_duration_in_minutes` |
| `session_number` | `INTEGER` | No | `DEFAULT 1` | — | Sequence in multi-call engagement | `wp_ea_appointments.session` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled','no_show','rescheduled'))` | — | Operational appointment state | `wp_ea_appointments.status` |
| `delivery_mode` | `VARCHAR(20)` | No | `DEFAULT 'online' CHECK (delivery_mode IN ('online','phone','offline'))` | — | Session delivery channel | `interview_type` |
| `meeting_url` | `TEXT` | Yes | — | — | Google Meet / video link | `hangouts.hangouts_link` |
| `calendar_event_id` | `VARCHAR(255)` | Yes | — | — | Google Calendar Event ID for patch/delete sync | `hangouts.event_id / event_id` |
| `booking_source` | `VARCHAR(30)` | No | `DEFAULT 'b2c' CHECK (booking_source IN ('b2c','ops_bulk_allocation','campus_kiosk'))` | — | Origin of booking | *New* |
| `payment_status` | `VARCHAR(30)` | No | `DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','waived','institutional_invoice'))` | — | High-level settlement state | `payment_status` |
| `is_feedback_suppressed` | `BOOLEAN` | No | `DEFAULT false` | — | Ops override to hold back evaluation | `admin_closed_feedback` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `wp_ea_appointments.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `wp_ea_appointments.created` |

---

## 3.4 `appointment_attendees`

**Why This Table Exists:** Tracks student registrations and attendance for group webinars and cohort masterclasses (`UNIQUE (appointment_id, mentee_user_id)`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Enrollment record ID | *New* |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Target group session | `one_to_many_sessions.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Registered candidate | `one_to_many_feedbacks.candidate_email` |
| `attendance_status` | `VARCHAR(30)` | No | `DEFAULT 'registered' CHECK (attendance_status IN ('registered','attended','absent','cancelled'))` | — | Attendance state (created_at tracks registration time) | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.5.1 `chat_threads`

**Why This Table Exists:** Conversation container powering the unified Dual-Mode Messaging Engine: supports both operational in-appointment chats (thread_type = 'appointment') and Freemium Mentor Direct Messages (thread_type = 'direct_dm') with 1-free-reply paywall tracking.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique thread ID | *New* |
| `thread_type` | `VARCHAR(30)` | No | `CHECK (thread_type IN ('appointment','direct_dm'))` | — | Operational session chat vs Freemium DM | *New* |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE CASCADE` | Linked appointment (when operational) | `appointment_notes.app_id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE CASCADE` | Mentee participant (Nullable for group session chat) | `appointment_notes.from` |
| `mentor_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Mentor participant | `appointment_notes.to` |
| `is_paid` | `BOOLEAN` | No | `DEFAULT false` | — | Paid DM unlock switch | *New* |
| `free_responses_left` | `INTEGER` | No | `DEFAULT 1` | — | Freemium Paywall counter | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'open' CHECK (status IN ('open','locked','archived'))` | — | Thread state | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `appointment_notes.send_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `appointment_notes.send_date` |

---

## 3.5.2 `chat_messages`

**Why This Table Exists:** Stores individual chronological chat messages, S3 attachments, and UTC read receipts inside both appointment threads and direct DM threads.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Message ID | `appointment_notes.id` |
| `thread_id` | `UUID` | No | — | `chat_threads(id) ON DELETE CASCADE` | Parent thread | *New* |
| `sender_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Message author | `appointment_notes.from` |
| `message_text` | `TEXT` | No | — | — | Body text | `appointment_notes.notes` |
| `attachment_url` | `TEXT` | Yes | — | — | Attachment S3 link | *New* |
| `is_read` | `BOOLEAN` | No | `DEFAULT false` | — | Read receipt indicator | *New* |
| `read_at` | `TIMESTAMPTZ` | Yes | — | — | Auto-filled UTC read timestamp | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','deleted'))` | — | Message status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `appointment_notes.send_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `appointment_notes.send_date` |

---

## 3.7 `appointment_files`

**Why This Table Exists:** Versioned document vault for candidate resumes, job descriptions, and mentor-revised resume uploads (`appointment_files` + `appointment_files_revised`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | File record ID | `appointment_files.id` |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Associated appointment | `appointment_files.app_id` |
| `file_type` | `VARCHAR(30)` | No | `DEFAULT 'resume' CHECK (file_type IN ('initial_resume','revised_resume','jd','case_file'))` | — | Document category | *New* |
| `original_filename` | `VARCHAR(255)` | No | — | — | Original file name (split on ;) | `appointment_files.file_name` |
| `s3_key` | `TEXT` | No | — | — | Storage URL / S3 key | `appointment_files.file_name` |
| `version_number` | `INTEGER` | No | `DEFAULT 1` | — | Revision version | *New* |
| `mentor_approved` | `BOOLEAN` | No | `DEFAULT false` | — | Mentor sign-off flag | *New* |
| `uploaded_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Uploader (Nullable for 2018 legacy rows) | `uploaded_by` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived','deleted'))` | — | File status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `upload_time` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `upload_time` |

---

## 3.8 `master_feedback_fields`

**Why This Table Exists:** Reusable dictionary of clean, typo-fixed canonical feedback parameter slugs (e.g., domain_or_industry_knowledge, business_acumen_and_strategic_thinking, suggestions, project_usefulness) with an explicit legacy_field_name lookup column for lossless ETL migration from legacy MySQL.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Field dictionary ID | `feedback_categories.id` |
| `field_code` | `VARCHAR(100)` | No | `UNIQUE` | — | Clean typo-fixed slug (domain_or_industry_knowledge, business_acumen_and_strategic_thinking, suggestions, project_usefulness) | `Cleaned feedback_categories.field_name` |
| `legacy_field_name` | `VARCHAR(100)` | Yes | `UNIQUE` | — | Exact old MySQL feedbacks column name (domin_or_industry_knowledge, sugessions) for lossless ETL | `feedback_categories.field_name` |
| `default_label` | `VARCHAR(255)` | No | — | — | Default question label | `feedback_categories.field_label` |
| `competency_group` | `VARCHAR(100)` | Yes | — | — | Analytics grouping (Problem Solving, Communication, Domain Expertise, SIEP, Summary) | `feedback_categories.categories` |
| `default_button_type` | `VARCHAR(30)` | No | `DEFAULT 'option_button' CHECK (default_button_type IN ('option_button','dropdown','textarea','checkbox'))` | — | Default UI widget | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Dictionary status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.9 `context_feedback_fields`

**Why This Table Exists:** 100% database-driven Dynamic Form Builder mapping ordered fields, custom labels, mentor tooltips, UI control types (option_button, dropdown, textarea, checkbox), JSONB score weights (1..4 or Yes/No), and student/institute visibility flags to each context—plus optional institute_id, program_id, and cohort_id overrides for program-specific questions.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Context-field configuration ID | *New* |
| `context_id` | `UUID` | No | — | `service_contexts(id) ON DELETE CASCADE` | Target context | `feedback_fields.context` |
| `field_id` | `UUID` | No | — | `master_feedback_fields(id) ON DELETE RESTRICT` | Canonical field (Fields column in rubric sheet) | `feedback_fields.fields` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE CASCADE` | NULL = all institutes; populated = question specific to this institute | *New* |
| `program_id` | `UUID` | Yes | — | `master_programs(id) ON DELETE CASCADE` | NULL = all programs; populated = question specific to this program (PGP, EPGP, HRM) | *New* |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE CASCADE` | NULL = all batches; populated = question specific to one yearly batch | *New* |
| `label` | `TEXT` | No | — | — | Question/label shown on form (Label column in sheet) | `feedback_fields.label` |
| `explanation` | `TEXT` | Yes | — | — | Mentor evaluation hint (Explanation column in sheet) | `feedback_fields.explanation` |
| `button_type` | `VARCHAR(30)` | No | `CHECK (button_type IN ('option_button','dropdown','textarea','checkbox'))` | — | UI input control (Button type column in sheet) | *New* |
| `options_config` | `JSONB` | Yes | — | — | Score weights/choices ([{"label":"Needs Improvement","score":1}, ..., {"label":"Excellent","score":4}] or Yes/No; NULL for textarea/checkbox) | `Sheet Parameters` |
| `is_required` | `BOOLEAN` | No | `DEFAULT true` | — | Mandatory input validation flag | *New* |
| `is_visible_to_student` | `BOOLEAN` | No | `DEFAULT true` | — | false hides non-disciplinary private fields from student (feedback_to_company, SIEP-3 comments) | `Sheet Parameters rule` |
| `is_visible_to_institute` | `BOOLEAN` | No | `DEFAULT true` | — | Controls B2B Placement Office visibility | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 1` | — | Top-to-bottom form render order | `Array index in feedback_fields` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Archiving preserves historical responses | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

*Table Constraint:* `UNIQUE NULLS NOT DISTINCT (context_id, field_id, institute_id, program_id, cohort_id)`.

---

## 3.10.1 `evaluations`

**Why This Table Exists:** Clean submission header (1 row per evaluated appointment) recording the exact context_id evaluated, mentor_id, auto-computed overall_score (1.00–4.00 average of numeric option_button answers), and UTC submission state.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Evaluation ID | `feedbacks.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Evaluated appointment | `feedbacks.app_id` |
| `context_id` | `UUID` | No | — | `service_contexts(id) ON DELETE RESTRICT` | Rubric context used at evaluation time | `appointments.context_id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Evaluating mentor | `feedback_status.mentor_id` |
| `overall_score` | `NUMERIC(4,2)` | Yes | — | — | Auto-computed average of numeric option_button responses (1.00–4.00) | `feedbacks.average_rating / overall_rating` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'submitted' CHECK (status IN ('draft','submitted','reviewed'))` | — | Submission lifecycle | `feedback_status.feedback_status` |
| `submitted_at` | `TIMESTAMPTZ` | Yes | — | — | UTC submission timestamp | `feedbacks.created` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `feedbacks.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `feedbacks.created` |

---

## 3.10.2 `evaluation_responses`

**Why This Table Exists:** Unpivots all 59 columns of the legacy flat feedbacks table—plus any future custom institute/program questions—into typed rows storing selected_option, numeric_score (1..4), text_value, or boolean_value, filtered automatically on student endpoints via context_feedback_fields.is_visible_to_student.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential response ID | *New* |
| `evaluation_id` | `UUID` | No | `UNIQUE(evaluation_id, context_field_id)` | `evaluations(id) ON DELETE CASCADE` | Parent evaluation | `feedbacks.id` |
| `context_field_id` | `UUID` | No | `UNIQUE(evaluation_id, context_field_id)` | `context_feedback_fields(id) ON DELETE RESTRICT` | Exact question & visibility rule answered | *New* |
| `field_id` | `UUID` | No | — | `master_feedback_fields(id) ON DELETE RESTRICT` | Canonical field FK for fast cross-context competency reporting | `Unpivoted feedbacks.<col>` |
| `selected_option` | `VARCHAR(100)` | Yes | — | — | Selected label ('Excellent', 'Good', 'Average', 'Needs Improvement', 'Yes', 'No', 'Not Tested') | `feedbacks.<col>` |
| `numeric_score` | `NUMERIC(4,2)` | Yes | — | — | Numeric score (1..4 from options_config; NULL if 'Not Tested' or text) | `Mapped numeric grade` |
| `text_value` | `TEXT` | Yes | — | — | Free-text response (action_point, overall_fit, suggestions, feedback_to_company) | `feedbacks.<text_col>` |
| `boolean_value` | `BOOLEAN` | Yes | — | — | Checkbox response (for non-red-flag boolean fields) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Record status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `feedbacks.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `feedbacks.created` |

---

## 3.10.3 `evaluation_red_flags`

**Why This Table Exists:** ISO/IEC 27001 Defense-in-Depth physically segregated table for confidential disciplinary red-flag escalations and private mentor warnings. Kept physically separate from evaluation_responses so student-facing DB roles and serializers have zero read access.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Confidential record ID | *New* |
| `evaluation_id` | `UUID` | No | `UNIQUE` | `evaluations(id) ON DELETE CASCADE` | Linked evaluation | `feedbacks.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Linked appointment | `feedbacks.app_id` |
| `is_red_flag` | `BOOLEAN` | No | `DEFAULT true` | — | Red flag toggle | `feedbacks.red_flag` |
| `private_notes` | `TEXT` | No | — | — | Confidential mentor Red Flag Comments (isolated from student API) | `feedbacks.red_flag_comment` |
| `escalated_to_institute` | `BOOLEAN` | No | `DEFAULT false` | — | Visible to Institute Placement Director when approved by Ops | *New* |
| `resolution_notes` | `TEXT` | Yes | — | — | Internal Ops follow-up and resolution remarks | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'open' CHECK (status IN ('open','under_review','resolved'))` | — | Escalation triage status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `feedbacks.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `feedbacks.created` |

---

## 3.13.1 `reflections`

**Why This Table Exists:** Captures candidate ratings and takeaways on 1:1 and group sessions (merging `reflection` + `reflection_all` + `one_to_many_feedbacks`, keyed by `UNIQUE (appointment_id, mentee_user_id)`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique reflection ID | `reflection.id / reflection_all` |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Evaluated appointment | `reflection.appointment_id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Candidate author | `reflection.candidate_id` |
| `helpfulness_score` | `INTEGER` | No | — | — | Helpfulness rating (1–5) | `interview_helpful / session_rating` |
| `mentor_rating` | `INTEGER` | No | — | — | Mentor rating (1–5) | `mentor_rating` |
| `mentee_action_items` | `TEXT` | Yes | — | — | Candidate takeaway plan | `reflection.action_item` |
| `learnings` | `TEXT` | Yes | — | — | Key personal learnings | `other_comment / learnings_from_session` |
| `what_could_improve` | `TEXT` | Yes | — | — | Constructive feedback | `reflection_all.what_could_be_improved` |
| `is_testimonial_allowed` | `BOOLEAN` | No | `DEFAULT true` | — | Public testimonial consent | `reflection.show_this_review` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','hidden','archived'))` | — | Reflection visibility | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `reflection.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `reflection.created` |

---

## 3.13.2 `gd_feedbacks`

**Why This Table Exists:** Captures structured 1–5 Group Discussion rubric scores (`content_quality`, `communication`, `leadership`, `build_on_others_points`, `consistency_of_participation`, `gd_topic`, `remarks`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | GD feedback ID | `gd_feedbacks.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Evaluated candidate | `gd_feedbacks.candidate_id` |
| `mentor_user_id` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Evaluating mentor | `gd_feedbacks.mentor_name` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Cohort batch | `gd_feedbacks.institute` |
| `session_date` | `DATE` | No | — | — | Date of GD session | `gd_feedbacks.date` |
| `gd_topic` | `TEXT` | Yes | — | — | Discussion topic | `gd_feedbacks.gd_topic` |
| `content_quality` | `SMALLINT` | Yes | `CHECK (content_quality BETWEEN 1 AND 5)` | — | Content score (1–5) | `gd_feedbacks.content_quality` |
| `communication` | `SMALLINT` | Yes | `CHECK (communication BETWEEN 1 AND 5)` | — | Communication score (1–5) | `gd_feedbacks.communication` |
| `leadership` | `SMALLINT` | Yes | `CHECK (leadership BETWEEN 1 AND 5)` | — | Leadership score (1–5) | `gd_feedbacks.leadership` |
| `build_on_others_points` | `SMALLINT` | Yes | `CHECK (build_on_others_points BETWEEN 1 AND 5)` | — | Collaboration score (1–5) | `gd_feedbacks.build_on_others_points` |
| `consistency_of_participation` | `SMALLINT` | Yes | `CHECK (consistency_of_participation BETWEEN 1 AND 5)` | — | Participation score (1–5) | `gd_feedbacks.consistency_of_participation` |
| `remarks` | `TEXT` | Yes | — | — | Written mentor remarks | `gd_feedbacks.remarks` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'submitted' CHECK (status IN ('submitted','archived'))` | — | Feedback status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.13.3 `workshop_feedbacks`

**Why This Table Exists:** Captures QR-code feedback for open/B2C workshops (`session_code`) that don't have an `appointment_id` or `institute_id`.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Workshop feedback ID | `workshop_feedbacks.id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | Linked user (resolved via email if registered) | `workshop_feedbacks.candidate_email` |
| `mentor_id` | `UUID` | Yes | — | `mentor_profiles(id) ON DELETE SET NULL` | Workshop mentor | `workshop_feedbacks.mentor_id` |
| `candidate_email` | `VARCHAR(255)` | No | — | — | Respondent email | `workshop_feedbacks.candidate_email` |
| `candidate_name` | `VARCHAR(255)` | Yes | — | — | Respondent name | `workshop_feedbacks.candidate_name` |
| `session_code` | `VARCHAR(100)` | Yes | — | — | Workshop code (GCIWorkshop, B2C) | `workshop_feedbacks.session_code` |
| `topic` | `VARCHAR(255)` | Yes | — | — | Workshop topic | `workshop_feedbacks.topic` |
| `session_rating` | `SMALLINT` | No | `CHECK (session_rating BETWEEN 1 AND 5)` | — | Overall session rating (1–5) | `workshop_feedbacks.session_rating` |
| `mentor_rating` | `SMALLINT` | No | `CHECK (mentor_rating BETWEEN 1 AND 5)` | — | Mentor rating (1–5) | `workshop_feedbacks.mentor_rating` |
| `learnings` | `TEXT` | Yes | — | — | Key takeaways | `workshop_feedbacks.learnings_from_session` |
| `other_comments` | `TEXT` | Yes | — | — | Additional remarks | `workshop_feedbacks.other_comments` |
| `feedback_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | UTC submission time | `workshop_feedbacks.feedback_date` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Record status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.13.4 `resume_scores`

**Why This Table Exists:** Stores Excel-uploaded quantitative resume & profile ratings (`resume_strength`, `profile_strength`, `communication_skill`, `resume_fitment_to_major`, `mentor_comments`) feeding admin analytics.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Resume score ID | `resume_score.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Evaluated candidate | `resume_score.candidate_id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Evaluating mentor | `resume_score.mentor_id` |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE SET NULL` | Optional linked appointment (0 -> NULL) | `resume_score.app_id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Target cohort | `resume_score.cand_identifier` |
| `score_date` | `DATE` | Yes | — | — | Scoring date (0000-00-00 -> NULL) | `resume_score.date` |
| `app_type` | `VARCHAR(50)` | Yes | — | — | Session/upload type | `resume_score.app_type` |
| `resume_strength` | `NUMERIC(3,1)` | Yes | — | — | Resume strength rating | `resume_score.resume_strength` |
| `profile_strength` | `NUMERIC(3,1)` | Yes | — | — | Overall profile rating | `resume_score.profile_strength` |
| `communication_skill` | `NUMERIC(3,1)` | Yes | — | — | Communication score | `resume_score.communication_skill` |
| `resume_fitment_to_major` | `NUMERIC(3,1)` | Yes | — | — | Alignment to target domain/major | `resume_score.resume_fitment_to_major` |
| `mentor_comments` | `TEXT` | Yes | — | — | Written summary | `resume_score.mentor_comments` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Score status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

