# Module 3: Operations, Group Webinars, Chat & Reflections

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 3.1 `appointments`

**Why This Table Exists:** Core operational ledger for **both** 1:1 sessions (`wp_ea_appointments`) and group masterclasses/webinars (`one_to_many_sessions`), with Google Meet and Google Calendar sync support (`room_or_venue` removed per review).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique appointment ID | `wp_ea_appointments.id / one_to_many_sessions.id` |
| `legacy_id` | `BIGINT` | Yes | `UNIQUE` | — | Traceability to MySQL PK | `wp_ea_appointments.id` |
| `session_type` | `VARCHAR(30)` | No | `DEFAULT 'one_to_one' CHECK (session_type IN ('one_to_one','group_webinar','campus_workshop'))` | — | 1:1 vs group/cohort session | *New* / one_to_many_sessions |
| `session_title` | `VARCHAR(255)` | Yes | — | — | Topic/title for group sessions ("IIMB EPGP Kickoff") | `one_to_many_sessions.remarks` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Candidate in 1:1 session (NULL for group_webinar) | `candidate_boarding.user_id` |
| `mentor_user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Mentor conducting 1:1 session (NULL or primary host when multi-mentor via appointment_mentors) | `mentor.user_id` |
| `service_id` | `SMALLINT` | No | — | `services(id) ON DELETE RESTRICT` | Service booked (1..4) | `wp_ea_appointments.service` |
| `context_id` | `UUID` | Yes | — | `service_contexts(id) ON DELETE SET NULL` | Evaluation rubric context | `mock_interview_context.id` |
| `context_description` | `TEXT` | Yes | — | — | Booking context description | `wp_ea_fields (field_id=10/11)` |
| `additional_notes` | `TEXT` | Yes | — | — | Candidate agenda / booking notes | `wp_ea_fields (field_id=11)` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (resolved via cohort_code) | `cand_identifier` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Sponsoring cohort (resolved via cohort_code) | `cand_identifier` |
| `session_start` | `TIMESTAMPTZ` | No | — | — | Session start datetime (UTC) | `date + start (IST → UTC)` |
| `session_end` | `TIMESTAMPTZ` | No | — | — | Session end datetime (UTC) | `date + end (IST → UTC)` |
| `duration_minutes` | `INTEGER` | No | — | — | Booked duration in minutes | `app_duration_in_minutes` |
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

## 3.2 `appointment_mentors`

**Why This Table Exists:** Multi-mentor assignment table enabling 1-to-many group webinars and campus workshops to have more than 1 mentor (UNIQUE (appointment_id, mentor_user_id)).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Assignment ID | *New* |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Target session | `one_to_many_sessions.id` |
| `mentor_user_id` | `UUID` | No | — | `users(id) ON DELETE RESTRICT` | Assigned mentor / co-host | `one_to_many_sessions.mentor_id` |
| `is_primary` | `BOOLEAN` | No | `DEFAULT false` | — | Marks lead host mentor | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','removed'))` | — | Assignment status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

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

**Why This Table Exists:** Conversation container powering the unified Dual-Mode Messaging Engine: supports both operational in-appointment chats (thread_type = 'appointment') and Direct Messages (thread_type = 'direct_dm').

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique thread ID | *New* |
| `thread_type` | `VARCHAR(30)` | No | `CHECK (thread_type IN ('appointment','direct_dm'))` | — | Operational session chat vs Direct DM | *New* |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE CASCADE` | Linked appointment (when operational) | `appointment_notes.app_id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE CASCADE` | Mentee participant (Nullable for group session chat) | `appointment_notes.from` |
| `mentor_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Mentor participant | `appointment_notes.to` |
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
| `mentee_resume_id` | `UUID` | Yes | — | `mentee_resumes(id) ON DELETE SET NULL` | Optional link to saved mentee_resumes version (avoids S3 duplication) | *New* |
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

## 3.7 `reflections`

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

