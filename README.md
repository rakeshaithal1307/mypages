# GoCrackIt (GCI) Target PostgreSQL Database Architecture (v4.0)

> **Live Interactive Documentation Portal:** **[https://rakeshaithal1307.github.io/mypages/](https://rakeshaithal1307.github.io/mypages/)**

Comprehensive technical data dictionary, plain-English table & column reference guide, legacy MySQL-to-PostgreSQL mapping, and interactive Entity-Relationship (ER) diagrams for the GoCrackIt (GCI) platform (**47 Core Platform Tables + 27 Additional Backup/Phase-2 Tables = 74 Total Tables**).

---

## Interactive GitHub Pages Features

Open **[https://rakeshaithal1307.github.io/mypages/](https://rakeshaithal1307.github.io/mypages/)** for:
- **Core vs. Additional Quick Filter:** View just the **47 Core Phase-1 Platform Tables** in one click, or browse all **74 tables** with the 27 Legacy Backup / Phase-2 ("Migrate As-Is") tables cleanly separated at the end.
- **Instant Global Search (`/`):** Filter across all 74 table names, column names, data types, plain-English explanations, and legacy MySQL `table.column` sources.
- **Unified Schema + Plain-English Guide:** Every table card displays **why the table exists** alongside its full PostgreSQL column definitions, `PK`/`FK`/`UNIQUE`/`CHECK` constraints, clickable Foreign Key cross-links, and legacy MySQL origins.
- **Interactive Visual ER Diagrams:** Focused ER diagrams for the **47-Table Core Blueprint**, each individual module, the Additional Tables, and the full 74-table master blueprint with zoom & drag-to-pan controls.
- **Light & Dark Theme Toggle** + collapsible UTC Audit Column rows.

---

## Modular Markdown Documentation (`/docs`)

If browsing directly on GitHub, the documentation is organized into **4 Core Platform Modules** followed by **Additional Tables** at the end:

| Document | Scope | Classification | Tables |
| :--- | :--- | :---: | :---: |
| **[Module 1: Identity, RBAC, Preferences & Tenants](docs/01-module-1.md)** | `users`, `user_account_statuses`, `user_details`, `roles`, `user_roles`, `user_preferences`, `institutes`, `institute_preferences`, `master_programs`, `cohorts` | **Core Scope** | 10 |
| **[Module 2: Profiles, Internal Vetting, Taxonomies, Badges & Availability](docs/02-module-2.md)** | `mentee_profiles`, `mentor_profiles`, `mentor_admin_details`, `master_domains`, `mentor_domains`, `master_ic_igc_codes`, `services` (`SMALLINT`), `service_pricing`, `mentor_services`, `mentor_badges`, `mentor_badges_assigned`, `work_experiences`, `educations`, `career_transitions`, `profile_other_details`, `mentor_availability_rules` (IST), `mentee_resumes` | **Core Scope** | 17 |
| **[Module 3: Operations, Group Webinars, Chat & Reflections](docs/03-module-3.md)** | `appointments`, `appointment_mentors`, `appointment_attendees`, `chat_threads`, `chat_messages`, `appointment_files`, `reflections` | **Core Scope** | 7 |
| **[Module 4: Dynamic Multi-Institute Rubrics & Evaluations](docs/04-module-4.md)** | `service_contexts`, `service_context_scopes`, `master_feedback_fields`, `context_feedback_fields`, `evaluations`, `evaluation_responses`, `evaluation_red_flags` | **Core Scope** | 7 |
| **[Module 5: Financial Operations, Notifications & Graph Sync](docs/05-module-5.md)** | `payments`, `mentor_session_commitments`, `mentor_payouts`, `mentor_expenses`, `notifications_log`, `graph_sync_outbox` | **Core Scope** | 6 |
| **[Section 6: Additional Tables (Legacy Backup, Retention & Phase-2 As-Is)](docs/06-additional-tables.md)** | SAF & CDP (`saf_forms`, `cdp_*`), Legacy Drive Resources & Transcripts (`candidate_*_resources`, `session_*`), Historical Offline Feedbacks (`gd_feedbacks`, `workshop_feedbacks`, `resume_scores`), Question Bank (`questionbank_*`), Platform Quizzes (`quiz_*`, excluding 35 GoWin `q_*` tables), Static CMS & Leads (`case_studies`, `gocrackit_announcements`, `terms_and_conditions`, `contacts`, `hubspot_registrations`) | *Additional / As-Is* | 27 |
| **[Legacy DB & Codebase Audit + ETL Rules](docs/07-legacy-audit-and-etl-rules.md)** | Misleading legacy column names, Flutter vs. Next.js discrepancies, and ETL sanitization rules | Reference | — |
| **[Complete Single-File Architecture Spec (v4.0)](docs/08-complete-v4-architecture.md)** | Full technical DDL specification & Master Mermaid ER Diagram in one file | Reference | 74 |
| **[Plain-English Reference Guide (v4.0)](docs/09-explained-reference-guide.md)** | Narrative guide explaining why every table exists and what every column stores | Reference | 74 |
| **[Dynamic Rubrics Walkthrough (With Mock Data)](docs/10-dynamic-rubrics-walkthrough.md)** | End-to-end mock data example across all 7 rubric & evaluation tables | Guide | 7 |

---

## Core Architectural Standards (v4.0)

1. **Auto-Managed UTC Audit Columns:** Every table includes `created_by`, `created_at`, `updated_by`, and `updated_at` (`TIMESTAMPTZ` in **UTC**), auto-filled via database triggers and never accepted from API payloads.
2. **IST Recurring Mentor Availability:** While transactional timestamps (`appointments.session_start`, `session_end`, etc.) use strict UTC, `mentor_availability_rules` keeps recurring weekly windows anchored in **IST (`Asia/Kolkata`)** so early-morning slots never shift weekdays across midnight.
3. **Preserved Service IDs:** `services.id` uses `SMALLINT` (`1 = Career Conversations`, `2 = Resume Reviews`, `3 = Mock Interviews`, `4 = Internship Mentoring`) for seamless Operations continuity.
4. **Confidential Isolation:** Internal Ops vetting (`mentor_admin_details`) and student red-flag escalations (`evaluation_red_flags`) are physically separated from public/student profile and evaluation tables.
5. **Constrained Multi-Value Statuses:** Boolean `is_active` flags are replaced with PostgreSQL `CHECK`-constrained `status` columns, and `display_order` is standardized to `sequence`.
