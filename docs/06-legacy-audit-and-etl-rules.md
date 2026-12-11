# GoCrackIt (GCI) Legacy Database & Codebase Audit Report
### Semantic Column Mismatches, Unmapped Fields & ETL Cleanup Findings for Team Review

> [!IMPORTANT]
> **Purpose of This Document:** Before modifying the v3.0 PostgreSQL schema ([gci_database_architecture_v3_detailed.md](file:///C:/Users/admin/.gemini/antigravity/brain/dc857edc-1c48-4ddb-a24a-06f0969d09ab/gci_database_architecture_v3_detailed.md)), this report documents every case where legacy MySQL column names do **not** match their actual meaning or data format in `GCI DB` (`d:\GCI\Old Code Base\GCI DB`) and the Flutter / Next.js codebases (`d:\GCI\Old Code Base\gocrackit-gocrackit-67be1c758102`).

---

## 1. Misleading Legacy Columns (Column Name ≠ Actual Meaning)

| Legacy `Table.Column` | Literal / Assumed Meaning | Actual Meaning in Codebase & Production Data | Evidence (Code & SQL Data) | Proposed Change to v3.0 Schema |
| :--- | :--- | :--- | :--- | :--- |
| **`mentor.headline`** | Short 1-line professional tagline | **Full "About Me" section** (multi-paragraph biography, up to 7 paragraphs). | Flutter `edit_personal_info.dart:70,365` (`aboutMeController`, hint: *"Write something about yourself"*); sent as `"about"` in `api_services.dart:288`. | Map `mentor.headline` → **`mentor_profiles.bio`**. Keep `headline` as a *New* optional short tagline. |
| **`mentor.description`** | Mentor biography ("About Me") | **"Why I want to be a mentor at GoCrackIt"** (motivation essay). | Flutter `edit_personal_info.dart:71,395` (`whyMentorController`); `mentor.sql` contains *"Want to help students."* etc. | Add **`mentor_profiles.why_mentor TEXT`** mapped from `mentor.description`. |
| **`mentor.adhoc`** | Completed sessions count | **Unused `0.0` float** dumped in payment report models; not a session count. | `mentor.sql` stores `0.0`; `mentor_payment_summary_model.dart:146`. Actual counts come from `appointments` (`total_sessions` in `api_mentor_rating.php`). | Remove `mentor.adhoc` as source; compute `completed_sessions_count` directly from `appointments`. |
| **`mentor.location` vs `current_location`** | `current_location` as primary | Flutter actively uses **`mentor.location`**; `mentor.current_location` is unused in both apps. | `edit_personal_info.dart:72,424` labels `location` as *"Your current Location"*. | Map `mentor.location` → **`mentor_profiles.current_location`** (ignore unused `mentor.current_location`). |
| **`candidate_boarding.cand_identifier`** | Candidate ID | **Institute / Cohort Code** (e.g., `IIMB_EPGP_2020_21`). | `api_services.dart:1450` sends `"cand_identifier": institute`; `mentor_payment_report_screen.dart:123`. | ETL resolves via `cohorts.cohort_code` → `institute_id` (not `users`). |
| **`mentor_expenses.institute`** | Institute display name | **Cohort Code** (e.g., `IIM_Shillong_PGP1_2024_26`, `IIML_IPMX_2025_26`). | `mentor_expenses.sql` rows store canonical `cand_identifier` batch codes. | ETL resolves via `cohorts.cohort_code` → `institutes.id`. |
| **`candidate_boarding.class`** | Class / Section | **Academic Program / Degree Code** (`epgp`, `PGP`, `B.Tech`, `IPMX`). | `candidate_boarding.sql` rows store degree codes. | Map to `master_programs.program_code` (already aligned; confirms ETL rule). |
| **`mentor_availability.time_from` & `time_to`** | Time of day | **`YYYY-MM-DD` Date Range** (`'2023-04-05'` to `'2023-04-30'`). | `mentor_availability.sql` (`time_start`/`time_end` are `HH:MM`, `time_from`/`time_to` are dates). | Already mapped to `effective_from DATE` / `effective_to DATE` (no schema change). |
| **`hangouts.hangouts_link`** | Google Hangouts URL | **Google Meet URL** (`https://meet.google.com/...`). | `hangouts.sql`; labeled *"Meet Link"* in `appointment_report_screen.dart:1118`. | Keep mapped to `appointments.meeting_url` (no schema change). |
| **`mentor_complete_data_experience.year_start` / `year_end`** | Integer year (`2017`) | **Month + Year strings** (`'May 2017'`, `'Present'`). *(Contrast with `user_designation.year_end`, which uses `-1` for Present).* | `mentor_complete_data_experience.sql` vs `user_designation.sql`. | Keep `DATE` + `is_current BOOLEAN` in `work_experiences`; ETL parses both formats. |

---

## 2. Missing / Unmapped Columns Needed in the New Schema

| Target Table (v3.0) | Proposed Addition | Why It Is Needed (Code & Data Evidence) |
| :--- | :--- | :--- |
| **`mentor_profiles`** | **`rating_count INTEGER NOT NULL DEFAULT 0`** | Flutter (`mentor_rating_component.dart:148`) displays both `mentor_rating` (`4.7`) and `number_of_rating` (`"(12 ratings)"`). |
| **`mentor_profiles`** | **`mentoring_skills TEXT[]`** *(or `mentor_skills` table)* | `mentor.mentoring_skills` actively stores newline-separated skills (e.g., `Management Consulting\nBusiness Strategy`) with no target column in v3.0. |
| **`mentor_profiles`** | **`preferred_delivery_modes TEXT[]`** | `mentor.method` stores `'Video,Phone'`, currently unmapped in v3.0. |
| **`mentor_profiles`** | **`is_featured BOOLEAN DEFAULT false`** *(optional)* | `mentor.always_recomented` flag exists in legacy DB for discovery boosting. |
| **`appointments`** | **`context_description TEXT`** & **`additional_notes TEXT`** | `book_appointment_screen.dart:1209` and `wp_ea_fields` (`field_id = 10, 11`) capture pre-session agenda/context notes at booking time—distinct from `chat_messages`. |
| **`evaluation_scores`** | **`score_label VARCHAR(50)`** | `feedbacks.sql` stores **text enum ratings** (`'Need significant improvement'`, `'Average'`, `'Good'`, `'Excellent'`, `'Not Tested'`), not `1–5` numbers. Adding `score_label` alongside `score_value NUMERIC(4,2)` supports both. |
| **`notifications_log`** | Add **`'push'`** to `channel` *(+ `user_devices` / `fcm_token` if needed)* | `master_users.fcm_token` is actively populated for mobile/web push notifications. |
| **`work_experiences` & `career_transitions`** | ETL mapping update (no new column needed) | Prefer `user_designation.cleaned_company` / `cleaned_position` over raw scraped values; map `user_designation.career_story` into `career_transitions.how_i_cracked_it`. |

---

## 3. Cross-App Discrepancies (Flutter vs Next.js Bugs Found)

> [!WARNING]
> While auditing the codebase, we found **live bugs in the legacy Next.js app** caused by these misleading column names. The new backend/API should enforce the true Flutter/DB meanings so these bugs are not carried forward:

1. **`mentor.headline` vs `mentor.description`:**
   - **Flutter** (`edit_personal_info.dart:70-71`) treats `headline` as **About Me** and `description` as **Why I want to mentor**.
   - **Next.js** (`gocrackit-nextjs/src/app/mentors/[id]/page.tsx:178-180`) renders `mentor?.description` under the heading **"About Me"** and ignores `headline`.
2. **`mentor.total_experience`:**
   - **Flutter** (`edit_personal_info.dart:68-69,333`) treats `total_experience` as **Total years of experience**.
   - **Next.js** (`gocrackit-nextjs/src/app/mentors/[id]/page.tsx:71`) renders `({mentor?.total_experience || "0"} Reviews)`.
3. **`user_designation` / `user_education` JSON keys:**
   - **Flutter** uses `year_start`/`year_end` and `start`/`end`; **Next.js** (`src/app/profile/page.tsx:184,215`) expects `start_date`/`end_date` and `start_year`/`end_year`.

---

## 4. Critical Data & ETL Cleanup Rules (No Schema Change Needed)

These data quality issues were observed directly in `GCI DB` and must be handled by the migration/ETL scripts:

1. **Multi-File Delimiter in `appointment_files.file_name`:**
   - Stores full HTTP URLs (`http://www.gocrackit.com/wp-content/uploads/...`) AND **semicolon-separated (`;`) multiple URLs in a single row** (e.g., `app_id=5244` has `CV.pdf;Profile.docx`).
   - *ETL Rule:* Split on `;` and insert one `appointment_files` row per file.
2. **String-Encoded Uploader in `appointment_files_revised.uploaded_by`:**
   - Stores `'Name( Mentor )'` or `'Name( Candidate )'` instead of a user ID.
   - *ETL Rule:* Parse role suffix and resolve to `appointments.mentor_user_id` or `mentee_user_id`.
3. **Email-Based Chat Participants in `appointment_notes`:**
   - `from` and `to` store email addresses (not user IDs).
   - *ETL Rule:* Join against `users.email` to resolve `sender_user_id`, `mentee_user_id`, and `mentor_user_id`.
4. **Dirty Whitespace & Zero-Dates:**
   - `admin_user_identifier.email` has trailing `\n` newlines (must `TRIM()`).
   - `area_of_interest.name` has trailing spaces (`'Analytics '`).
   - `mentor.secondary_area_of_interest` has leading commas (`',Real Estate'`).
   - `candidate_boarding.other_note` has heavy leading tab padding (`'\t\t\t...'`), and 2026 `name` rows append roll numbers or `(null)`.
   - `mentor.approved_on`, `reflection.created`, and `reflection_all.interview_date` contain MySQL zero-dates (`'0000-00-00 00:00:00'`), which PostgreSQL rejects (must convert to `NULL`).
5. **Truncated & Mixed-Type Legacy Fields:**
   - `candidate_target.target_company` appears truncated at 20 characters (`'Indian Oil Corporati'`, `'Microsoft, Infosys T'`).
   - `reflection` stores `interview_helpful` and `mentor_rating` as strings (`'5'`), whereas `reflection_all` stores integers (`5`), and some rows have `MM/DD` date swaps (`2018-10-05` vs `2018-05-10`).
   - `feedback_fields.label` uses `$` and `*` delimiters (`Title1*Desc1$Title2*Desc2`).
   - `candidate_professionals.before_mba_profile` & `after_mba_profile` are JSON strings (including a trailing space in `"Career outcome "`) with UTF-8 mojibake (`â€“`, `â€œ`).
   - `mentor_payment` occasionally logs a bulk settlement (`amount_promised=300, amount_paid=18150`) against a single `app_id`.


