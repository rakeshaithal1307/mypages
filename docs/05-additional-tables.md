# Section 5: Additional Tables (Legacy Backup, Retention & Phase-2 "Migrate As-Is")

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 5.1 `saf_forms`

**Why This Table Exists:** Preserves candidate Self-Assessment Forms (`sa_forms`) for Phase 2 introspection workflows.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique SAF ID | `sa_forms.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate author (resolved via email) | `sa_forms.email` |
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
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `sa_forms.created_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `sa_forms.created_date` |

---

## 5.2.1 `cdp_master_goals`

**Why This Table Exists:** Master catalog of high-level Career Development Plan (CDP) career goals (e.g., Management Consulting, Finance) with cover imagery.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique goal ID | `cdp_master_goals.id` |
| `goal_name` | `VARCHAR(255)` | No | `UNIQUE` | — | Goal title (Management Consulting, Finance) | `cdp_master_goals.goal_name` |
| `image_url` | `TEXT` | Yes | — | — | Goal cover image S3 URL | `cdp_master_goals.image_url` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Catalog status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.2.2 `cdp_categories`

**Why This Table Exists:** Master catalog of skill/preparation categories within a Career Development Plan (e.g., Subject Knowledge, Industry & Company Knowledge).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique category ID | `cdp_category.id` |
| `category_name` | `VARCHAR(150)` | No | `UNIQUE` | — | e.g., Subject Knowledge, Industry & Company knowledge | `cdp_category.category_name` |
| `info` | `TEXT` | Yes | — | — | Explanatory guidance | `cdp_category.info` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Catalog status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.2.3 `cdp_candidate_goals`

**Why This Table Exists:** Maps candidates to their selected target Career Development Plan master goals.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Mapping ID | `cdp_candidate_goals` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate selecting goal | `cdp_candidate_goals` |
| `goal_id` | `UUID` | No | — | `cdp_master_goals(id) ON DELETE RESTRICT` | Target CDP goal | `cdp_candidate_goals` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Mapping status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.2.4 `cdp_plans`

**Why This Table Exists:** Stores 18,450+ personalized candidate Career Development Plan action items, target completion dates, prep resources, and status progress (migrated from cd_plans).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Action item / template ID | `cd_plans.id / cd_sample_plans.id` |
| `mentee_user_id` | `UUID` | Yes | — | `users(id) ON DELETE CASCADE` | Owner (NULL for cdp_sample_plans templates) | `cd_plans.email` |
| `goal_id` | `UUID` | Yes | — | `cdp_master_goals(id) ON DELETE SET NULL` | Linked master goal | `cd_plans.goal_id` |
| `category_id` | `UUID` | Yes | — | `cdp_categories(id) ON DELETE SET NULL` | Linked development category | `cd_plans.category_id` |
| `action_item` | `TEXT` | No | — | — | Concrete action step | `cd_plans.action` |
| `resources` | `TEXT` | Yes | — | — | Books, courses, prep links | `cd_plans.resources` |
| `start_date` | `DATE` | Yes | — | — | Planned start date | `cd_plans.start_date` |
| `target_end_date` | `DATE` | Yes | — | — | Target completion date | `cd_plans.end_date` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed','deferred'))` | — | Progress status | `cd_plans.status` |
| `remarks` | `TEXT` | Yes | — | — | Progress notes | `cd_plans.remarks` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `cd_plans.created_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `cd_plans.created_date` |

---

## 5.2.5 `cdp_sample_plans`

**Why This Table Exists:** Reusable master template action items organized by CDP goal and category (migrated from cd_sample_plans) used to seed new candidate roadmaps.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Template item ID | `cd_sample_plans.id` |
| `goal_id` | `UUID` | Yes | — | `cdp_master_goals(id) ON DELETE SET NULL` | Linked master goal | `cd_sample_plans.goal_id` |
| `category_id` | `UUID` | Yes | — | `cdp_categories(id) ON DELETE SET NULL` | Linked development category | `cd_sample_plans.category_id` |
| `action_item` | `TEXT` | No | — | — | Concrete action step | `cd_sample_plans.action` |
| `resources` | `TEXT` | Yes | — | — | Books, courses, prep links | `cd_sample_plans.resources` |
| `start_date` | `DATE` | Yes | — | — | Planned start date | `cd_sample_plans.start_date` |
| `target_end_date` | `DATE` | Yes | — | — | Target completion date | `cd_sample_plans.end_date` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed','deferred'))` | — | Progress status | `cd_sample_plans.status` |
| `remarks` | `TEXT` | Yes | — | — | Progress notes | `cd_sample_plans.remarks` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `cd_sample_plans.created_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `cd_sample_plans.created_date` |

---

## 5.3.1 `candidate_one_to_one_resources`

**Why This Table Exists:** Retains historical personal Google Drive links (`resource_link`, `drive_file_id`), AI/written summaries (`summary_link`), session descriptions, and recording durations (`duration_in_minutes`, `sequence`) per candidate/appointment/cohort.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Resource ID | `candidate_one_to_one_resources.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Target candidate (resolved via email) | `email` |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE SET NULL` | Linked appointment (0 -> NULL) | `app_id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Associated cohort | `admin_identifier` |
| `resource_link` | `TEXT` | No | — | — | Google Drive / recording URL | `resource_link` |
| `drive_file_id` | `VARCHAR(255)` | Yes | — | — | Extracted Drive file ID | `drive_file_id` |
| `summary_link` | `TEXT` | Yes | — | — | Link to AI/written session summary | `summary_link` |
| `description` | `TEXT` | Yes | — | — | Session/resource title | `description` |
| `duration_in_minutes` | `NUMERIC(6,2)` | Yes | — | — | Recording duration | `duration_in_minutes` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `section_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Visibility status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.3.2 `candidate_resources`

**Why This Table Exists:** Retains cohort-level preparation materials (`cohort_id`, `title`, `resource_description`, `resource_url`, `embed_html`, `sequence`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Cohort resource ID | `candidate_resources.id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE CASCADE` | Target cohort batch | `cand_identifier` |
| `title` | `VARCHAR(255)` | Yes | — | — | Resource title | `title` |
| `resource_description` | `TEXT` | Yes | — | — | Category / description (Best Practices) | `resource_description` |
| `resource_url` | `TEXT` | Yes | — | — | Direct clean resource URL | `resource_link_new` |
| `embed_html` | `TEXT` | Yes | — | — | Legacy iframe embed markup | `resource_link` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `section_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived'))` | — | Visibility status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.4.1 `session_transcripts`

**Why This Table Exists:** Retains meeting recordings and 278 MB of speech-to-text transcripts (`session_transcripts`: `appointment_id`, `raw_transcript`, `audio_recording_url`, `duration_seconds`, `speech_engine`, `status`) along with structured AI-extracted quotes, keywords, Q&As, and case studies (`session_insights`: `appointment_id`, `insight_type`, `content_payload` `JSONB`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Transcript ID | `transcripts.id` |
| `appointment_id` | `UUID` | No | `UNIQUE` | `appointments(id) ON DELETE CASCADE` | Linked appointment | `transcripts.app_id` |
| `raw_transcript` | `TEXT` | No | — | — | Full transcript text | `transcripts.transcript` |
| `audio_recording_url` | `TEXT` | Yes | — | — | Drive / S3 recording URI | `transcripts.resource_link` |
| `duration_seconds` | `INTEGER` | Yes | — | — | Duration in seconds | *New* |
| `speech_engine` | `VARCHAR(50)` | Yes | — | — | Engine (google_meet, whisper) | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'completed' CHECK (status IN ('pending','processing','completed','failed'))` | — | Processing state | `transcripts.processed` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.4.2 `session_insights`

**Why This Table Exists:** Retains meeting recordings and 278 MB of speech-to-text transcripts (`session_transcripts`: `appointment_id`, `raw_transcript`, `audio_recording_url`, `duration_seconds`, `speech_engine`, `status`) along with structured AI-extracted quotes, keywords, Q&As, and case studies (`session_insights`: `appointment_id`, `insight_type`, `content_payload` `JSONB`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential insight ID | *New* |
| `appointment_id` | `UUID` | No | — | `appointments(id) ON DELETE CASCADE` | Parent appointment | `transcript_*.app_id` |
| `insight_type` | `VARCHAR(50)` | No | `CHECK (insight_type IN ('quote','keyword','qna','case_study','strengths_weaknesses'))` | — | Extracted insight category | *New* |
| `content_payload` | `JSONB` | No | — | — | Structured extracted data | `transcript_keywords/quotes/q_n_a/case_study` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','archived','superseded'))` | — | Insight status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.5.1 `gd_feedbacks`

**Why This Table Exists:** Retains structured 1–5 offline Group Discussion rubric scores (`content_quality`, `communication`, `leadership`, `build_on_others_points`, `consistency_of_participation`, `gd_topic`, `remarks`).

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

## 5.5.2 `workshop_feedbacks`

**Why This Table Exists:** Retains QR-code feedback for open/B2C workshops (`session_code`) that don't have an `appointment_id` or `institute_id`.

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

## 5.5.3 `resume_scores`

**Why This Table Exists:** Retains Excel-uploaded quantitative resume & profile ratings (`resume_strength`, `profile_strength`, `communication_skill`, `resume_fitment_to_major`, `mentor_comments`).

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

## 5.8 `questionbank_domains`

**Why This Table Exists:** Domain taxonomy (e.g., Marketing, Finance) organizing static interview preparation Question Bank pages.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique domain ID | `questionbank_domain.id` |
| `domain_name` | `VARCHAR(150)` | No | `UNIQUE` | — | Prep domain name | `questionbank_domain.domain` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Domain status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.9 `questionbank_categories`

**Why This Table Exists:** Question classification catalog (e.g., Key companies trends, Key industry and domain trends) for the interview Question Bank.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique category ID | `questionbank_category.id` |
| `category_name` | `VARCHAR(150)` | No | `UNIQUE` | — | Category label | `questionbank_category.category_name` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Category status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.10 `questionbank_questions`

**Why This Table Exists:** Curated interview preparation questions populated via Excel dumps, complete with model answers and 3-tier grading rubrics (average, strong, exceptional).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Question ID | `questionbank_questions.id` |
| `domain_id` | `UUID` | No | — | `questionbank_domains(id) ON DELETE RESTRICT` | Target domain | `questionbank_questions.domain_id` |
| `category_id` | `UUID` | No | — | `questionbank_categories(id) ON DELETE RESTRICT` | Question category | `questionbank_questions.category_id` |
| `question` | `TEXT` | No | — | — | Interview prompt / question | `questionbank_questions.question` |
| `answer` | `TEXT` | Yes | — | — | Model solution / answer | `questionbank_questions.answer` |
| `average_rubric` | `TEXT` | Yes | — | — | Criteria for average answer | `questionbank_questions.average_rubric` |
| `strong_rubric` | `TEXT` | Yes | — | — | Criteria for strong answer | `questionbank_questions.strong_rubric` |
| `exceptional_rubric` | `TEXT` | Yes | — | — | Criteria for exceptional answer | `questionbank_questions.excepional_rubric` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Question status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.11.1 `quiz_topics`

**Why This Table Exists:** Platform quiz topic catalog (e.g., Product Management, Consulting) preserving integer IDs from GoCrackIt's native quiz module (excluding the 35 GoWin q_* tables).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | `PRIMARY KEY` | — | Topic ID | `quiz_topics.quiz_topic_id` |
| `topic_name` | `VARCHAR(150)` | No | — | — | Quiz topic (Product Management, Consulting) | `quiz_topics.topic_name` |
| `image_url` | `TEXT` | Yes | — | — | Topic cover image URL | `quiz_topics.quiz_topic_image` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `quiz_topics.topic_display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Topic status | `quiz_topics.is_active` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.11.2 `quiz_topic_institutes`

**Why This Table Exists:** Access control junction mapping which B2B student cohorts have unlocked specific quiz topics.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Mapping ID | *New* |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE CASCADE` | Unlocked quiz topic | `quiz_topic_institute.quiz_topic_id` |
| `cohort_id` | `UUID` | No | — | `cohorts(id) ON DELETE CASCADE` | Target cohort batch | `quiz_topic_institute.cand_identifier` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Access status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.13.1 `quiz_questions`

**Why This Table Exists:** Individual multiple-choice and true/false questions, optional images, and post-answer explanations within a quiz topic.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | `PRIMARY KEY` | — | Question ID | `quiz_questions.id` |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE CASCADE` | Parent topic | `quiz_questions.quiz_topic_id` |
| `question` | `TEXT` | No | — | — | Question prompt | `quiz_questions.question` |
| `question_image` | `TEXT` | Yes | — | — | Optional image URL | `quiz_questions.question_image` |
| `explanation` | `TEXT` | Yes | — | — | Post-answer explanation | `quiz_questions.explanation` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Question order | `quiz_questions.question_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Question status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.13.2 `quiz_answers`

**Why This Table Exists:** Selectable answer options for each quiz question, flagging the correct choice and whether the option renders an image.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | No | `PRIMARY KEY` | — | Option ID | `quiz_answers.id` |
| `question_id` | `INTEGER` | No | — | `quiz_questions(id) ON DELETE CASCADE` | Parent question | `quiz_answers.question_id` |
| `option_text` | `TEXT` | No | — | — | Answer option text or image URL | `quiz_answers.options` |
| `is_correct` | `BOOLEAN` | No | `DEFAULT false` | — | Correct answer flag | `quiz_answers.is_option_correct` |
| `is_image` | `BOOLEAN` | No | `DEFAULT false` | — | Indicates option is an image | `quiz_answers.is_image` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Option status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.15.1 `quiz_candidate_responses`

**Why This Table Exists:** Granular per-question log of answers submitted by candidates during quiz attempts and points earned.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Response ID | `quiz_candidate_response.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate respondent | `quiz_candidate_response.candidate_id` |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE RESTRICT` | Quiz topic | `quiz_candidate_response.quiz_topic_id` |
| `question_id` | `INTEGER` | No | — | `quiz_questions(id) ON DELETE RESTRICT` | Answered question | `quiz_candidate_response.question_id` |
| `answer_option_id` | `INTEGER` | Yes | — | `quiz_answers(id) ON DELETE SET NULL` | Chosen option | `quiz_candidate_response.answer_option_id` |
| `candidate_answer` | `TEXT` | Yes | — | — | Submitted answer text | `quiz_candidate_response.candidate_answer` |
| `points_earned` | `INTEGER` | No | `DEFAULT 0` | — | Points awarded | `quiz_candidate_response.points_earned` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `quiz_candidate_response.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `quiz_candidate_response.created` |

---

## 5.15.2 `quiz_candidate_scores`

**Why This Table Exists:** Aggregated final score ledger per candidate, quiz topic, and cohort.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Score summary ID | `quiz_candidates_score.id` |
| `mentee_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Candidate | `quiz_candidates_score.candidate_id` |
| `quiz_topic_id` | `INTEGER` | No | — | `quiz_topics(id) ON DELETE RESTRICT` | Quiz topic | `quiz_candidates_score.quiz_topic_id` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Candidate cohort | `quiz_candidates_score.cand_identifier` |
| `total_score` | `INTEGER` | No | `DEFAULT 0` | — | Total calculated score | `quiz_candidates_score.total_score` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `quiz_candidates_score.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `quiz_candidates_score.created` |

---

## 5.17.1 `case_studies`

**Why This Table Exists:** Stores static Case Study page entries (`case_study_name`, `description`, `link_to_case_study`, `image_url`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Case study ID | `case_studies.id` |
| `case_study_name` | `VARCHAR(255)` | No | — | — | Title (Zomato : Towards Profitability) | `case_studies.case_study_name` |
| `description` | `TEXT` | Yes | — | — | Case study summary | `case_studies.description` |
| `link_to_case_study` | `TEXT` | Yes | — | — | Document / external link | `case_studies.link_to_case_study` |
| `image_url` | `TEXT` | Yes | — | — | Cover image link | `case_studies.image_link` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive','archived'))` | — | Publish status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.17.2 `gocrackit_announcements`

**Why This Table Exists:** Stores portal/homepage banners (`page_type`, `page_title`, `image_url`, `content`, `button_text`, `button_url`, `is_hidden`, `sequence`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Banner / announcement ID | `gocrackit_announcement.id` |
| `page_type` | `VARCHAR(100)` | Yes | — | — | Target page (home_page, etc.) | `gocrackit_announcement.page_type` |
| `page_title` | `VARCHAR(255)` | Yes | — | — | Headline (Crack Your Dream Job) | `gocrackit_announcement.page_title` |
| `image_url` | `TEXT` | Yes | — | — | Banner image URL | `gocrackit_announcement.image` |
| `content` | `TEXT` | Yes | — | — | Announcement body text / HTML | `gocrackit_announcement.content` |
| `button_text` | `VARCHAR(100)` | Yes | — | — | CTA label (Find a Mentor) | `gocrackit_announcement.button_text` |
| `button_url` | `TEXT` | Yes | — | — | CTA destination (/best-mentor) | `gocrackit_announcement.button_url` |
| `is_hidden` | `BOOLEAN` | No | `DEFAULT false` | — | Visibility toggle | `gocrackit_announcement.hide` |
| `sequence` | `INTEGER` | No | `DEFAULT 0` | — | Display sort order | `gocrackit_announcement.display_order` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'active' CHECK (status IN ('active','inactive'))` | — | Banner status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.17.3 `terms_and_conditions`

**Why This Table Exists:** Stores versioned HTML/Markdown legal terms (`version`, `content_html`, `effective_from`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Document version ID | `terms_and_condition.id` |
| `version` | `VARCHAR(50)` | No | `DEFAULT 'v1.0'` | — | Policy version label | *New* |
| `content_html` | `TEXT` | No | — | — | Full HTML/Markdown terms content | `terms_and_condition.terms` |
| `effective_from` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | UTC effective date | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'published' CHECK (status IN ('draft','published','archived'))` | — | Version state | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.20.1 `contacts`

**Why This Table Exists:** Legacy website "Contact Us" form submissions (`name`, `email`, `mobile`, `message`, `agree_information`, `agree_announcement`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Inquiry ID | `contact.id` |
| `name` | `VARCHAR(255)` | No | — | — | Submitter name | `contact.name` |
| `email` | `VARCHAR(255)` | No | — | — | Contact email | `contact.email` |
| `mobile` | `VARCHAR(50)` | Yes | — | — | Contact phone | `contact.mobile` |
| `message` | `TEXT` | No | — | — | Inquiry message body | `contact.message` |
| `agree_information` | `BOOLEAN` | No | `DEFAULT false` | — | Consent to receive info | `contact.agree_information` |
| `agree_announcement` | `BOOLEAN` | No | `DEFAULT false` | — | Consent to receive announcements | `contact.agree_announcement` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'new' CHECK (status IN ('new','in_review','resolved'))` | — | Inquiry handling status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `contact.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `contact.created` |

---

## 5.20.2 `hubspot_registrations`

**Why This Table Exists:** Historical HubSpot CRM lead capture log (`name`, `email`, `mobile`, `service_name`, `status`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Lead record ID | `hubsport_registration.id` |
| `name` | `VARCHAR(255)` | No | — | — | Prospect name | `hubsport_registration.name` |
| `email` | `VARCHAR(255)` | No | — | — | Prospect email | `hubsport_registration.email` |
| `mobile` | `VARCHAR(50)` | Yes | — | — | Prospect phone | `hubsport_registration.mobile` |
| `service_name` | `VARCHAR(150)` | Yes | — | — | Requested service (Resume Review, Practice Interview) | `hubsport_registration.service` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'synced' CHECK (status IN ('synced','pending','failed'))` | — | CRM sync status | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `hubsport_registration.created` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `hubsport_registration.created` |

---

