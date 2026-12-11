# GoCrackIt (GCI) Target PostgreSQL Database Architecture (v4.0)

> **Live Interactive Documentation Portal:** **[https://rakeshaithal1307.github.io/mypages/](https://rakeshaithal1307.github.io/mypages/)**

Comprehensive technical data dictionary, plain-English table & column reference guide, legacy MySQL-to-PostgreSQL mapping, and interactive Entity-Relationship (ER) diagrams for the GoCrackIt (GCI) platform (**70 Tables across 6 Modules**).

---

## Interactive GitHub Pages Features

Open **[https://rakeshaithal1307.github.io/mypages/](https://rakeshaithal1307.github.io/mypages/)** for:
- **Instant Global Search (`/`):** Filter across all 70 table names, column names, data types, plain-English explanations, and legacy MySQL `table.column` sources.
- **Unified Schema + Plain-English Guide:** Every table card displays **why the table exists** alongside its full PostgreSQL column definitions, `PK`/`FK`/`UNIQUE`/`CHECK` constraints, clickable Foreign Key cross-links, and legacy MySQL origins.
- **Interactive Visual ER Diagrams:** Dedicated focused ER diagrams for each of the 6 modules plus the full 70-table master blueprint with zoom & drag-to-pan controls.
- **Light & Dark Theme Toggle** + collapsible UTC Audit Column rows.

---

## Modular Markdown Documentation (`/docs`)

If browsing directly on GitHub, the documentation is organized into clean, modular Markdown files:

| Document | Scope | Tables |
| :--- | :--- | :---: |
| **[Module 1: Identity, RBAC, Preferences & Tenants](docs/01-module-1.md)** | `users`, `user_account_statuses`, `user_details`, `roles`, `user_roles`, `user_preferences`, `institutes`, `institute_preferences`, `master_programs`, `cohorts` | 10 |
| **[Module 2: Profiles, Internal Vetting, Taxonomies, Badges & Availability](docs/02-module-2.md)** | `mentee_profiles`, `mentor_profiles`, `mentor_admin_details`, `master_domains`, `mentor_domains`, `master_ic_igc_codes`, `services` (`SMALLINT`), `mentor_services`, `mentor_badges`, `mentor_badges_assigned`, `work_experiences`, `educations`, `career_transitions`, `profile_other_details`, `mentor_availability_rules` (IST) | 15 |
| **[Module 3: Operations, Group Webinars, Chat, Rubrics & Evaluations](docs/03-module-3.md)** | `service_contexts`, `service_context_scopes`, `appointments`, `appointment_attendees`, `chat_threads`, `chat_messages`, `appointment_files`, `master_feedback_fields`, `context_feedback_fields`, `evaluations`, `evaluation_responses`, `evaluation_red_flags`, `reflections`, `gd_feedbacks`, `workshop_feedbacks`, `resume_scores` | 16 |
| **[Module 4: Candidate Roadmaps (SAF, CDP), Resources & Transcripts](docs/04-module-4.md)** | `saf_forms`, `cdp_master_goals`, `cdp_categories`, `cdp_candidate_goals`, `cdp_plans`, `cdp_sample_plans`, `candidate_one_to_one_resources`, `candidate_resources`, `session_transcripts`, `session_insights` | 10 |
| **[Module 5: Question Bank, Quizzes, CMS & Lead Capture](docs/05-module-5.md)** | `questionbank_*` (3 tables), `quiz_*` (6 platform tables, excluding all 35 GoWin `q_*` tables), `case_studies`, `gocrackit_announcements`, `terms_and_conditions`, `contacts`, `hubspot_registrations` | 14 |
| **[Module 6: Financial Operations, Notifications & Graph Sync](docs/06-module-6.md)** | `payments`, `mentor_payouts`, `mentor_expenses`, `notifications_log`, `graph_sync_outbox` | 5 |
| **[Legacy DB & Codebase Audit + ETL Rules](docs/07-legacy-audit-and-etl-rules.md)** | Misleading legacy column names, Flutter vs. Next.js discrepancies, and ETL sanitization rules | — |
| **[Complete Single-File Architecture Spec (v4.0)](docs/08-complete-v4-architecture.md)** | Full technical DDL specification & Master Mermaid ER Diagram in one file | 70 |
| **[Plain-English Reference Guide (v4.0)](docs/09-explained-reference-guide.md)** | Narrative guide explaining why every table exists and what every column stores | 70 |

---

## Core Architectural Standards (v4.0)

1. **Auto-Managed UTC Audit Columns:** Every table includes `created_by`, `created_at`, `updated_by`, and `updated_at` (`TIMESTAMPTZ` in **UTC**), auto-filled via database triggers and never accepted from API payloads.
2. **IST Recurring Mentor Availability:** While transactional timestamps (`appointments.session_start`, `session_end`, etc.) use strict UTC, `mentor_availability_rules` keeps recurring weekly windows anchored in **IST (`Asia/Kolkata`)** so early-morning slots never shift weekdays across midnight.
3. **Preserved Service IDs:** `services.id` uses `SMALLINT` (`1 = Career Conversations`, `2 = Resume Reviews`, `3 = Mock Interviews`, `4 = Internship Mentoring`) for seamless Operations continuity.
4. **Confidential Isolation:** Internal Ops vetting (`mentor_admin_details`) and student red-flag escalations (`evaluation_red_flags`) are physically separated from public/student profile and evaluation tables.
5. **Constrained Multi-Value Statuses:** Boolean `is_active` flags are replaced with PostgreSQL `CHECK`-constrained `status` columns, and `display_order` is standardized to `sequence`.
