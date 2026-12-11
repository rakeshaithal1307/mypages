# Dynamic Multi-Institute & Program-Scoped Rubrics — Walkthrough with Mock Data

> **Purpose:** This guide walks through a concrete, end-to-end example showing how the **7 tables in Module 4** work together with realistic mock data—covering **global contexts**, **multi-institute shared contexts**, **program-specific questions**, **student privacy filtering**, and **ISO 27001 red-flag isolation**.

---

## Scenario Overview

1. **Global Context:** `Product Management` (`service_id = 3` Mock Interview) is available to all B2C & B2B students.
2. **Custom Multi-Institute & Program Context:** `Healthcare & Pharma Strategy` (`is_global = false`) is shared between **IIM Bangalore** (`EPGP` program only) and **ISB** (all programs).
3. **Program-Specific Question Override:** Inside `Product Management`, **IIM Bangalore (`EPGP`)** adds one extra question (*"Enterprise B2B SaaS GTM Strategy"*) that only IIMB EPGP mentors see.
4. **Live Session Evaluation:** Mentor **Rahul** evaluates Student **Priya** (`appointment_id = A-101`, IIMB EPGP, `Product Management`), submits 1–4 scores, an `Action Point`, and checks `Is Red Flag` with a private note.

---

## Step 1: Contexts Catalog (`service_contexts`)

| `id` | `service_id` | `context_code` | `context_name` | `is_global` | `enable_red_flag` | `status` |
| :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `ctx-pm-01` | `3` *(Mock Interview)* | `product_management` | `Product Management` | `true` | `true` | `active` |
| `ctx-im3-02` | `4` *(Internship)* | `internship_mentoring_3rd_session` | `Internship Mentoring - 3rd session` | `true` | `true` | `active` |
| `ctx-hc-03` | `3` *(Mock Interview)* | `healthcare_pharma_strategy` | `Healthcare & Pharma Strategy` | **`false`** | `true` | `active` |

*(Note: Legacy `HR` context is merged into `human_resources` (`Human Resources`) and is not seeded separately.)*

---

## Step 2: Sharing Custom Contexts (`service_context_scopes`)

Because `Healthcare & Pharma Strategy` (`ctx-hc-03`) has `is_global = false`, PostgreSQL checks `service_context_scopes` to decide which students/mentors see it in the dropdown:

| `id` | `context_id` | `institute_id` | `program_id` | `cohort_id` | Effect |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `scp-01` | `ctx-hc-03` | `IIM Bangalore` | **`EPGP`** | `NULL` | Shown to **all batches** of IIMB EPGP (not PGP). |
| `scp-02` | `ctx-hc-03` | `ISB` | `NULL` | `NULL` | Shown to **all programs & batches** at ISB. |

---

## Step 3: Canonical Field Dictionary (`master_feedback_fields`)

Every skill slug is defined once here (with typos cleaned in `field_code` and `legacy_field_name` preserved for lossless MySQL ETL):

| `id` | `field_code` | `legacy_field_name` | `default_label` | `competency_group` | `default_button_type` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fld-cust` | `understand_customers_business` | `understand_customers_business` | `Understanding Customer's Business` | `Customer Focus` | `option_button` |
| `fld-prob` | `problem_solving` | `problem_solving` | `Problem Solving Skills` | `Problem Solving` | `option_button` |
| `fld-dom` | `domain_or_industry_knowledge` | `domin_or_industry_knowledge` | `Domain / Industry Knowledge` | `Domain Expertise` | `option_button` |
| `fld-act` | `action_point` | `action_point` | `Action Point` | `Summary` | `textarea` |
| `fld-comp` | `feedback_to_company` | `feedback_to_company` | `Any feedback for the company` | `SIEP` | `textarea` |
| `fld-gtm` | `enterprise_b2b_gtm` | `NULL` *(New)* | `Enterprise B2B SaaS GTM Strategy` | `Domain Expertise` | `option_button` |

---

## Step 4: Dynamic Form Builder (`context_feedback_fields`)

When Mentor Rahul opens the form for **Priya (IIMB EPGP, `Product Management`)**, the app queries active fields where `context_id = 'ctx-pm-01'` and (`institute_id IS NULL` OR matches Priya's `institute_id` / `program_id`):

| `id` | `context_id` | `field_id` | `institute_id` / `program_id` | `label` | `button_type` | `options_config` (`JSONB`) | `is_visible_to_student` | `sequence` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| `cf-01` | `ctx-pm-01` | `fld-cust` | `NULL` / `NULL` | `User/customer obsession` | `option_button` | `[{"label":"Needs Improvement","score":1},{"label":"Average","score":2},{"label":"Good","score":3},{"label":"Excellent","score":4}]` | **`true`** | `1` |
| `cf-02` | `ctx-pm-01` | `fld-prob` | `NULL` / `NULL` | `Problem solving skills` | `option_button` | `[{"label":"Needs Improvement","score":1}, ..., {"label":"Excellent","score":4}]` | **`true`** | `2` |
| `cf-03` | `ctx-pm-01` | `fld-gtm` | **`IIMB`** / **`EPGP`** | `Enterprise B2B SaaS GTM Strategy` | `option_button` | `[{"label":"Needs Improvement","score":1}, ..., {"label":"Excellent","score":4}]` | **`true`** | `3` |
| `cf-04` | `ctx-pm-01` | `fld-act` | `NULL` / `NULL` | `Action Point` | `textarea` | `null` | **`true`** | `4` |
| `cf-05` | `ctx-im3-02` | `fld-comp` | `NULL` / `NULL` | `Any feedback for the company` | `textarea` | `null` | **`false`** | `12` |

> **Why this works:** `cf-03` appears **only** for IIMB EPGP students; B2C or IIMA students under `Product Management` only see `cf-01`, `cf-02`, and `cf-04`. Meanwhile `cf-05` (from Internship Session 3) is automatically hidden from students because `is_visible_to_student = false`.

---

## Step 5: Submitted Evaluation Header (`evaluations`)

Rahul rates Priya: `User/customer obsession` = **Excellent (`4`)**, `Problem solving skills` = **Good (`3`)**, `Enterprise B2B SaaS GTM Strategy` = **Excellent (`4`)**, types an Action Point, and checks **Is Red Flag**.

| `id` | `appointment_id` | `context_id` | `mentor_id` | `overall_score` | `status` | `submitted_at` |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `eval-500` | `A-101` | `ctx-pm-01` | `mentor-rahul` | **`3.67`** *(avg of 4, 3, 4)* | `submitted` | `2026-12-11T08:40:00Z` |

---

## Step 6: Individual Answers (`evaluation_responses`)

| `id` | `evaluation_id` | `context_field_id` | `field_id` | `selected_option` | `numeric_score` | `text_value` | `boolean_value` |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| `901` | `eval-500` | `cf-01` | `fld-cust` | `'Excellent'` | `4.00` | `null` | `null` |
| `902` | `eval-500` | `cf-02` | `fld-prob` | `'Good'` | `3.00` | `null` | `null` |
| `903` | `eval-500` | `cf-03` | `fld-gtm` | `'Excellent'` | `4.00` | `null` | `null` |
| `904` | `eval-500` | `cf-04` | `fld-act` | `null` | `null` | `'Practice RCA & B2B SaaS pricing cases.'` | `null` |

---

## Step 7: ISO 27001 Isolated Red Flag Vault (`evaluation_red_flags`)

Because `enable_red_flag = true`, checking `Is Red Flag` writes **only** to `evaluation_red_flags`—never to `evaluation_responses`:

| `id` | `evaluation_id` | `appointment_id` | `is_red_flag` | `private_notes` | `escalated_to_institute` | `resolution_notes` | `status` |
| :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `rf-77` | `eval-500` | `A-101` | `true` | `'Joined 20 mins late; camera off.'` | `false` *(until Ops approves)* | `null` | `open` |

### What Each Persona Sees on Screen
* **Student (Priya):** Sees `overall_score = 3.67`, the 3 skill ratings (`cf-01`..`cf-03`), and `Action Point` (`cf-04`). Zero access to `evaluation_red_flags` or any field where `is_visible_to_student = false`.
* **GCI Ops Admin:** Sees everything above **plus** `rf-77` (`open`), and can review and flip `escalated_to_institute = true` to notify the IIMB Placement Director.
