# Module 4: Candidate Roadmaps (SAF, CDP), Resources & Transcripts

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 4.1 `saf_forms`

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

## 4.2.1 `cdp_master_goals`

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

## 4.2.2 `cdp_categories`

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

## 4.2.3 `cdp_candidate_goals`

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

## 4.2.4 `cdp_plans`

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

## 4.2.5 `cdp_sample_plans`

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

## 4.3.1 `candidate_one_to_one_resources`

**Why This Table Exists:** Stores personal Google Drive links (`resource_link`, `drive_file_id`), AI/written summaries (`summary_link`), session descriptions, and recording durations (`duration_in_minutes`, `sequence`) per candidate/appointment/cohort.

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

## 4.3.2 `candidate_resources`

**Why This Table Exists:** Stores cohort-level preparation materials (`cohort_id`, `title`, `resource_description`, `resource_url`, `embed_html`, `sequence`).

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

## 4.4.1 `session_transcripts`

**Why This Table Exists:** Stores meeting recordings and 278 MB of speech-to-text transcripts (`session_transcripts`: `appointment_id`, `raw_transcript`, `audio_recording_url`, `duration_seconds`, `speech_engine`, `status`) along with structured AI-extracted quotes, keywords, Q&As, and case studies (`session_insights`: `appointment_id`, `insight_type`, `content_payload` `JSONB`, `status`).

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

## 4.4.2 `session_insights`

**Why This Table Exists:** Stores meeting recordings and 278 MB of speech-to-text transcripts (`session_transcripts`: `appointment_id`, `raw_transcript`, `audio_recording_url`, `duration_seconds`, `speech_engine`, `status`) along with structured AI-extracted quotes, keywords, Q&As, and case studies (`session_insights`: `appointment_id`, `insight_type`, `content_payload` `JSONB`, `status`).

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

