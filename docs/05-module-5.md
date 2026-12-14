# Module 5: Financial Operations, Notifications & Graph Sync

> Part of the **GoCrackIt (GCI) PostgreSQL Database Architecture (v4.0)**. Every table automatically includes UTC trigger-managed audit columns (`created_by`, `created_at`, `updated_by`, `updated_at`).

## 5.1 `payments`

**Why This Table Exists:** Dedicated candidate checkout ledger (`appointment_payment`) supporting multiple payment attempts/retries per booking, Razorpay/Cashfree/Instamojo references, GST/discount breakdowns, and partial refunds.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Transaction ID | *New* |
| `user_id` | `UUID` | Yes | — | `users(id) ON DELETE RESTRICT` | Paying candidate (resolved via app_id if candidate_id=0) | `appointment_payment.candidate_id` |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE SET NULL` | Linked 1:1 / group booking | `appointment_payment.app_id` |
| `payment_gateway` | `VARCHAR(50)` | No | — | — | razorpay, cashfree, instamojo, institutional | *New* |
| `gateway_order_id` | `VARCHAR(255)` | Yes | — | — | Order reference | *New* |
| `gateway_transaction_id` | `VARCHAR(255)` | Yes | `UNIQUE` | — | Gateway payment ID (MOJO..., pay_...) | `appointment_payment.payment_id` |
| `gross_amount` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Base checkout amount before discount | `appointment_payment.amount` |
| `discount_amount` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Coupon / promo discount applied | *New* |
| `tax_amount` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | GST / tax component for invoicing | *New* |
| `amount_paid` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Net settled amount | `appointment_payment.amount` |
| `currency` | `VARCHAR(10)` | No | `DEFAULT 'INR'` | — | Currency code | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'initiated' CHECK (status IN ('initiated','captured','failed','refunded','partially_refunded'))` | — | Payment state | `appointment_payment.status` |
| `gateway_payload` | `JSONB` | Yes | — | — | Raw webhook payload | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `appointment_payment.last_update` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `appointment_payment.last_update` |

---

## 5.2.1 `mentor_session_commitments`

**Why This Table Exists:** Operations pre-start-of-day promise table recording N promised sessions at X promised honorarium before the day begins (completed_sessions_count remains NULL until the day concludes so unrun commitments are distinct from 0).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Unique commitment ID | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Mentor making the commitment | `mentor_per_day_sessions.mentor_id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (for campus drives) | `mentor_per_day_sessions.institute` |
| `cohort_id` | `UUID` | Yes | — | `cohorts(id) ON DELETE SET NULL` | Optional target cohort | `mentor_per_day_sessions.institute` |
| `commitment_type` | `VARCHAR(30)` | No | `DEFAULT 'campus_day_rate' CHECK (commitment_type IN ('campus_day_rate','group_session','bulk_allocation'))` | — | Type of pre-agreed commitment | *New* |
| `session_date` | `DATE` | No | — | — | Scheduled date of the commitment | `mentor_per_day_sessions.session_date` |
| `promised_sessions_count` | `INTEGER` | No | `CHECK (promised_sessions_count >= 1)` | — | Target sessions promised before start of day (e.g., 18) | `mentor_per_day_sessions.no_of_sessions` |
| `completed_sessions_count` | `INTEGER` | Yes | `DEFAULT NULL CHECK (completed_sessions_count IS NULL OR completed_sessions_count >= 0)` | — | Actual sessions achieved (NULL before day runs; filled after completion) | `mentor_per_day_sessions.no_of_sessions` |
| `amount_promised` | `NUMERIC(10,2)` | No | `CHECK (amount_promised >= 0)` | — | Honorarium promised for the commitment (e.g., 4000.00) | `mentor_per_day_sessions.amount_promised` |
| `remarks` | `TEXT` | Yes | — | — | Ops agreement notes | `mentor_per_day_sessions.remarks` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'promised' CHECK (status IN ('promised','in_progress','fulfilled','partially_fulfilled','cancelled'))` | — | Fulfillment lifecycle | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.2.2 `mentor_payouts`

**Why This Table Exists:** Accounts settlement ledger supporting 1:1 session payouts (`mentor_payment`), group workshop payouts (`one_to_many_sessions`), and settlements linked to pre-day promises (`commitment_id` → `mentor_session_commitments`, migrated from `mentor_per_day_sessions`).

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Payout record ID | `mentor_payment.id` |
| `payout_type` | `VARCHAR(30)` | No | `DEFAULT 'per_appointment' CHECK (payout_type IN ('per_appointment','campus_day_rate','group_session'))` | — | Settlement model | *New* |
| `appointment_id` | `UUID` | Yes | `*(Partial unique index where non-null)*` | `appointments(id) ON DELETE RESTRICT` | Linked 1:1/group session (NULL when settled via commitment_id) | `mentor_payment.app_id / one_to_many_sessions` |
| `commitment_id` | `UUID` | Yes | — | `mentor_session_commitments(id) ON DELETE RESTRICT` | Linked pre-day Ops commitment (for campus day-rates / bulk commitments) | *New* |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Beneficiary mentor | `mentor_payment.mentor_id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (for campus day-rates) | `mentor_per_day_sessions.institute` |
| `amount_promised` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Promised honorarium (for 1:1 / direct payouts) | `mentor_payment.amount_promised` |
| `amount_paid` | `NUMERIC(10,2)` | No | `DEFAULT 0.00` | — | Actually settled amount (after TDS / adjustments) | `mentor_payment.amount_paid` |
| `payment_status` | `VARCHAR(30)` | No | `DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','in_processing','paid','disputed'))` | — | Settlement status | `payment_status` |
| `settlement_date` | `TIMESTAMPTZ` | Yes | — | — | UTC settlement date | `payment_date` |
| `remarks` | `TEXT` | Yes | — | — | Accounts notes | `remarks` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `updated_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `updated_date` |

---

## 5.2.3 `mentor_expenses`

**Why This Table Exists:** Tracks mentor travel, hotel, and food reimbursement claims from campus visits.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `UUID` | No | `PRIMARY KEY DEFAULT gen_random_uuid()` | — | Expense ID | `mentor_expenses.id` |
| `mentor_id` | `UUID` | No | — | `mentor_profiles(id) ON DELETE RESTRICT` | Claiming mentor | `mentor_expenses.mentor_id` |
| `institute_id` | `UUID` | Yes | — | `institutes(id) ON DELETE SET NULL` | Sponsoring institute (via cohort_code) | `mentor_expenses.institute` |
| `expense_date` | `DATE` | No | — | — | Expense date | `mentor_expenses.date` |
| `category` | `VARCHAR(50)` | No | — | — | travel, hotel, food, transit | `mentor_expenses.category` |
| `payment_mode` | `VARCHAR(50)` | Yes | — | — | Reimbursement mode | `mentor_expenses.mode_of_payment` |
| `amount` | `NUMERIC(10,2)` | No | — | — | Amount claimed | `mentor_expenses.amount` |
| `bill_receipt_url` | `TEXT` | Yes | — | — | Receipt image URL (Nullable for legacy rows) | `mentor_expenses.link_to_bills` |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (status IN ('pending','approved','reimbursed','rejected'))` | — | Claim status | `expense_payment_status` |
| `remarks` | `TEXT` | Yes | — | — | Notes / rejection reason | `mentor_expenses.remarks` |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | `created_date / updated_date` |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | `created_date / updated_date` |

---

## 5.5.1 `notifications_log`

**Why This Table Exists:** Tracks automated Email and WhatsApp deliveries and links directly to `appointment_id` so 12-hour and 30-minute session reminders are idempotent and never sent twice.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Sequential ID | *New* |
| `recipient_user_id` | `UUID` | No | — | `users(id) ON DELETE CASCADE` | Recipient user | *New* |
| `appointment_id` | `UUID` | Yes | — | `appointments(id) ON DELETE CASCADE` | Linked appointment (for 12h/30m reminder tracking) | `12hr_reminder / 30minutes_reminder` |
| `channel` | `VARCHAR(20)` | No | `CHECK (channel IN ('email','whatsapp'))` | — | Notification channel | *New* |
| `template_code` | `VARCHAR(100)` | No | — | — | Template key (REMINDER_12H, SESSION_BOOKED) | *New* |
| `destination` | `VARCHAR(255)` | No | — | — | Email or phone | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','delivered'))` | — | Dispatch status | *New* |
| `scheduled_for` | `TIMESTAMPTZ` | No | — | — | Scheduled UTC time | *New* |
| `sent_at` | `TIMESTAMPTZ` | Yes | — | — | Actual UTC dispatch time | *New* |
| `error_message` | `TEXT` | Yes | — | — | Gateway error details | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

## 5.5.2 `graph_sync_outbox`

**Why This Table Exists:** Implements the transactional outbox pattern so profile, work experience, and career transition updates in PostgreSQL are reliably synchronized into Memgraph without dual-write inconsistencies.

| Column Name | PostgreSQL Type | Nullable | Constraints & Defaults | Foreign Key | What It Stores & Business Logic | Legacy MySQL Source |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | No | `PRIMARY KEY` | — | Queue ID | *New* |
| `event_type` | `VARCHAR(100)` | No | — | — | USER_UPSERT, EXPERIENCE_SYNC, EDGE_CONNECT | *New* |
| `payload` | `JSONB` | No | — | — | Cypher ingestion payload | *New* |
| `status` | `VARCHAR(30)` | No | `DEFAULT 'pending' CHECK (status IN ('pending','processed','failed'))` | — | Processing status | *New* |
| `retry_count` | `INTEGER` | No | `DEFAULT 0` | — | Retry counter | *New* |
| `last_error` | `TEXT` | Yes | — | — | Sync error message | *New* |
| `processed_at` | `TIMESTAMPTZ` | Yes | — | — | UTC completion time | *New* |
| `created_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who created the record (NULL for system/self-signup) | *New* |
| `created_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-filled UTC creation timestamp (trigger-managed) | *New* |
| `updated_by` | `UUID` | Yes | — | `users(id) ON DELETE SET NULL` | User who last modified the record | *New* |
| `updated_at` | `TIMESTAMPTZ` | No | `DEFAULT (now() AT TIME ZONE 'UTC')` | — | Auto-updated UTC modification timestamp (trigger-managed) | *New* |

---

