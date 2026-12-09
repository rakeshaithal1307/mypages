# Module 3: Operations, Group Webinars, Chat, Rubrics & Evaluations

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 3.1 `service_contexts`

**Why This Table Exists:** Defines the selectable interview/mentorship specializations per service (e.g., `Product Management`, `Management Consulting`, `Resume Based`, `Internship Mentoring - 1st session`) replacing `mock_interview_context`.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique context identifier | `mock_interview_context.id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE CASCADE` | Associated service (1..4) | *New* |
| `context_name` | `VARCHAR(150)` | No | — | — | Rubric context name | `context / feedback_fields.context` |
| `description` | `TEXT` | Yes | — | — | Context description | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Context status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.2 `appointments`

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

## 3.3 `appointment_attendees`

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

## 3.4.1 `chat_threads`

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

## 3.4.2 `chat_messages`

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

## 3.6 `appointment_files`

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

## 3.7.1 `rubrics`

**Why This Table Exists:** Versionable evaluation template header linking a mentorship service (1..4) and specialization context (e.g., Product Management, Resume Based) to its ordered set of evaluation criteria.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Rubric ID | *New* |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE CASCADE` | Associated service (1..4) | *New* |
| `context_id` | `UUID` | Yes | — | `service_contexts(id) ON DELETE SET NULL` | Associated context | `mock_interview_context.id` |
| `rubric_name` | `VARCHAR(150)` | No | — | — | Rubric title | `feedback_fields.label` |
| `description` | `TEXT` | Yes | — | — | Rubric guidelines | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','draft','archived'))` | — | Rubric status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.7.2 `rubric_parameters`

**Why This Table Exists:** Individual scoring criteria and questions belonging to a rubric, replacing legacy $- and *-delimited feedback_fields strings and feedback_categories competency groupings.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Parameter ID | `feedback_categories.id` |
| `rubric_id` | `UUID` | No | — | `rubrics(id) ON DELETE CASCADE` | Parent rubric | *New* |
| `parameter_code` | `VARCHAR(50)` | No | — | — | Parameter slug | `feedback_categories.field_name` |
| `parameter_name` | `VARCHAR(150)` | No | — | — | Display label | `feedback_categories.field_label` |
| `category_group` | `VARCHAR(100)` | Yes | — | — | Section group | `feedback_categories.categories` |
| `scale_type` | `VARCHAR(30)` | No | `DEFAULT 'rubric_grade' CHECK (scale_type IN ('1-5','1-10','rubric_grade'))` | — | Rating scale | *New* |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sequence | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Parameter status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.9.1 `evaluations`

**Why This Table Exists:** Header record for a mentor's post-session evaluation of a candidate, capturing overall rating, qualitative overall fit, and recommended action items (replacing the 59-column flat feedbacks table).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Evaluation ID | `feedbacks.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Evaluated appointment | `feedbacks.app_id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Evaluating mentor | `feedback_status.mentor_id` |
| `overall_rating` | `NUMERIC(3,2)` | No | — | — | Overall score (1.00–5.00) | `average_rating / overall_rating` |
| `overall_fit` | `TEXT` | Yes | — | — | Overall fit narrative | `feedbacks.overall_fit` |
| `action_items` | `TEXT` | Yes | — | — | Next steps | `feedbacks.action_point` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'submitted' CHECK (status IN ('draft','submitted','reviewed'))` | — | Evaluation state | `feedback_status.feedback_status` |
| `submitted_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | UTC submission timestamp | `feedbacks.created` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `feedbacks.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `feedbacks.created` |

---

## 3.9.2 `evaluation_scores`

**Why This Table Exists:** Unpivoted per-parameter evaluation answers linking an evaluation header to each rubric_parameter, supporting both legacy text-enum grades (Excellent, Good, Average, Need significant improvement) and numeric scores.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential score ID | *New* |
| `evaluation_id` | `UUID` | No | — | `evaluations(id) ON DELETE CASCADE` | Parent evaluation | `feedbacks.id` |
| `parameter_id` | `UUID` | No | — | `rubric_parameters(id) ON DELETE RESTRICT` | Evaluated parameter | `Unpivoted columns` |
| `score_value` | `NUMERIC(4,2)` | Yes | — | — | Quantitative score | `Legacy column value` |
| `score_label` | `VARCHAR(50)` | Yes | — | — | Text rating (Excellent, Good, Average, Need significant improvement, Not Tested) | `feedbacks.<column>` |
| `qualitative_comment` | `TEXT` | Yes | — | — | Parameter-specific feedback | `Legacy comment value` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Score status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 3.9.3 `evaluation_red_flags`

**Why This Table Exists:** Physically isolated table for confidential student escalations and red-flag notes submitted by mentors. Kept separate from evaluations so candidate-facing APIs can never accidentally leak internal warnings.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Confidential record ID | *New* |
| `evaluation_id` | `UUID` | No | `UNIQUE` | `evaluations(id) ON DELETE CASCADE` | Linked evaluation | `feedbacks.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Linked appointment | `feedbacks.app_id` |
| `is_red_flag` | `BOOLEAN` | No | `DEFAULT true` | — | Red flag toggle | `feedbacks.red_flag` |
| `private_notes` | `TEXT` | No | — | — | Confidential mentor notes (isolated from student API) | `feedbacks.red_flag_comment` |
| `escalated_to_institute` | `BOOLEAN` | No | `DEFAULT false` | — | Visible to Institute Director | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'open' CHECK (status IN ('open','under_review','resolved'))` | — | Escalation status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `feedbacks.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `feedbacks.created` |

---

## 3.12.1 `reflections`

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

## 3.12.2 `gd_feedbacks`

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

## 3.12.3 `workshop_feedbacks`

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

## 3.12.4 `resume_scores`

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

