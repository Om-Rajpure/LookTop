-- LookTop Migration 008: Order Lifecycle Synchronization, Verification Idempotency & Outbox Support
-- Ensures one canonical backend state shared across Payment Verification, Admin Orders, Inventory, and Customer History.

-- 1. Extend looktop_order with canonical payment-to-order sync columns & timeline
ALTER TABLE looktop_order
    ADD COLUMN IF NOT EXISTS amount_paid_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS amount_remaining_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS payment_confirmed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS verified_utr VARCHAR(64),
    ADD COLUMN IF NOT EXISTS verification_source VARCHAR(48),
    ADD COLUMN IF NOT EXISTS verified_by_staff_id VARCHAR(100),
    ADD COLUMN IF NOT EXISTS inventory_committed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS inventory_restored_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS requires_payment_review BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS courier_partner VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(120),
    ADD COLUMN IF NOT EXISTS status_timeline JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Expand order_status CHECK to include request states cleanly without breaking existing statuses
ALTER TABLE looktop_order DROP CONSTRAINT IF EXISTS looktop_order_order_status_check;
ALTER TABLE looktop_order
    ADD CONSTRAINT looktop_order_order_status_check CHECK (order_status IN (
        'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED',
        'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLATION_REQUESTED',
        'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'
    ));

-- Backfill canonical paid/remaining amounts for any existing rows
UPDATE looktop_order
SET
    amount_paid_inr = CASE
        WHEN payment_status = 'PAID' THEN total_amount_inr
        WHEN payment_method = 'COD_ADVANCE' THEN COALESCE(cod_advance_paid_inr, 0) + COALESCE(cod_collected_at_delivery_inr, 0)
        ELSE COALESCE(amount_paid_inr, 0)
    END,
    amount_remaining_inr = CASE
        WHEN payment_status = 'PAID' THEN 0.00
        WHEN payment_method = 'COD_ADVANCE' THEN COALESCE(cod_remaining_due_inr, total_amount_inr)
        ELSE GREATEST(0.00, total_amount_inr - COALESCE(amount_paid_inr, 0))
    END
WHERE amount_paid_inr = 0 AND amount_remaining_inr = 0;

-- 2. Extend ledger entry types to capture cumulative partial payments explicitly
ALTER TABLE looktop_payment_ledger DROP CONSTRAINT IF EXISTS looktop_payment_ledger_entry_type_check;
ALTER TABLE looktop_payment_ledger
    ADD CONSTRAINT looktop_payment_ledger_entry_type_check CHECK (entry_type IN (
        'ADVANCE_COLLECTED', 'PARTIAL_PAYMENT_COLLECTED', 'FULL_PAYMENT_COLLECTED',
        'COD_BALANCE_COLLECTED', 'REFUND_DUE', 'REFUND_COMPLETED', 'ADJUSTMENT'
    ));

-- 3. Payment Verification Idempotency Table (prevents duplicate verifications on double-click/concurrency)
CREATE TABLE IF NOT EXISTS looktop_payment_verification_idempotency (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_request_id UUID NOT NULL REFERENCES looktop_payment_request(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES looktop_order(id) ON DELETE CASCADE,
    idempotency_key VARCHAR(128) NOT NULL,
    utr_reference VARCHAR(64) NOT NULL,
    amount_inr DECIMAL(12, 2) NOT NULL CHECK (amount_inr >= 0),
    resulting_payment_status VARCHAR(32) NOT NULL,
    resulting_order_status VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payment_verif_idemp UNIQUE (payment_request_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_payment_verif_idemp_order
    ON looktop_payment_verification_idempotency(order_id, created_at DESC);

-- 4. Track idempotency key on audit events & unique outbox event keys
ALTER TABLE looktop_payment_audit_event
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

CREATE UNIQUE INDEX IF NOT EXISTS uq_outbox_aggregate_event_type
    ON looktop_outbox_event(aggregate_type, aggregate_id, event_type);
