# Module 5: Question Bank, Quizzes, CMS & Lead Capture

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 5.1 `questionbank_domains`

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

## 5.2 `questionbank_categories`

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

## 5.3 `questionbank_questions`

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

## 5.4.1 `quiz_topics`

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

## 5.4.2 `quiz_topic_institutes`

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

## 5.6.1 `quiz_questions`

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

## 5.6.2 `quiz_answers`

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

## 5.8.1 `quiz_candidate_responses`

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

## 5.8.2 `quiz_candidate_scores`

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

## 5.10.1 `case_studies`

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

## 5.10.2 `gocrackit_announcements`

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

## 5.10.3 `terms_and_conditions`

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

## 5.13.1 `contacts`

**Why This Table Exists:** Website "Contact Us" form submissions (`name`, `email`, `mobile`, `message`, `agree_information`, `agree_announcement`, `status`).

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

## 5.13.2 `hubspot_registrations`

**Why This Table Exists:** CRM lead capture log (`name`, `email`, `mobile`, `service_name`, `status`).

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

