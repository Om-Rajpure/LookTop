-- LookTop Migration 004: Direct UPI, Bank Transfer, ₹100 COD Advance & Ledger Schema
-- Separates order fulfillment states from payment states and enforces UTR uniqueness & immutable audit logs.

-- 1. Canonical Orders Table
CREATE TABLE IF NOT EXISTS looktop_order (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(64) NOT NULL UNIQUE,
    idempotency_key VARCHAR(128) UNIQUE,
    customer_id VARCHAR(120),
    customer_email VARCHAR(255),
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    shipping_address JSONB NOT NULL,
    items JSONB NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    subtotal_inr DECIMAL(12, 2) NOT NULL CHECK (subtotal_inr >= 0),
    shipping_fee_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_fee_inr >= 0),
    discount_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (discount_inr >= 0),
    total_amount_inr DECIMAL(12, 2) NOT NULL CHECK (total_amount_inr >= 0),
    payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('UPI_FULL', 'BANK_TRANSFER', 'COD_ADVANCE')),
    order_status VARCHAR(32) NOT NULL DEFAULT 'PENDING' CHECK (order_status IN (
        'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED',
        'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED'
    )),
    payment_status VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (payment_status IN (
        'CREATED', 'PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'UNDER_VERIFICATION',
        'PAID', 'PARTIALLY_PAID', 'PAYMENT_FAILED', 'EXPIRED',
        'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'
    )),
    cod_advance_required_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    cod_advance_paid_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    cod_remaining_due_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    cod_collected_at_delivery_inr DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    reservation_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_looktop_order_status ON looktop_order(order_status, payment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_looktop_order_customer ON looktop_order(customer_id);

-- 2. Payment Requests Table (supports full order, ₹100 COD advance, and COD balance collection)
CREATE TABLE IF NOT EXISTS looktop_payment_request (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES looktop_order(id) ON DELETE CASCADE,
    purpose VARCHAR(32) NOT NULL CHECK (purpose IN ('FULL_ORDER', 'COD_ADVANCE', 'COD_BALANCE')),
    method VARCHAR(32) NOT NULL CHECK (method IN ('UPI_FULL', 'BANK_TRANSFER', 'COD_ADVANCE')),
    provider_mode VARCHAR(32) NOT NULL DEFAULT 'personal_direct',
    expected_amount_inr DECIMAL(12, 2) NOT NULL CHECK (expected_amount_inr >= 0),
    beneficiary_ref VARCHAR(150),
    qr_payload TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (status IN (
        'CREATED', 'PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'UNDER_VERIFICATION',
        'PAID', 'PARTIALLY_PAID', 'PAYMENT_FAILED', 'EXPIRED',
        'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'
    )),
    submitted_utr VARCHAR(64),
    screenshot_ref TEXT,
    submitted_at TIMESTAMPTZ,
    verified_amount_inr DECIMAL(12, 2),
    verified_utr VARCHAR(64) UNIQUE,
    verification_source VARCHAR(48) CHECK (verification_source IN (
        'WEBHOOK', 'STATEMENT_RECONCILIATION', 'ADMIN_MANUAL', 'DELIVERY_COLLECTION'
    )),
    verified_by_staff_id VARCHAR(100),
    verified_at TIMESTAMPTZ,
    rejection_reason TEXT,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payment_req_order ON looktop_payment_request(order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_req_submitted_utr
    ON looktop_payment_request(UPPER(submitted_utr))
    WHERE submitted_utr IS NOT NULL;

-- 3. Immutable Payment Ledger Table
CREATE TABLE IF NOT EXISTS looktop_payment_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES looktop_order(id) ON DELETE RESTRICT,
    payment_request_id UUID REFERENCES looktop_payment_request(id) ON DELETE RESTRICT,
    entry_type VARCHAR(48) NOT NULL CHECK (entry_type IN (
        'ADVANCE_COLLECTED', 'FULL_PAYMENT_COLLECTED', 'COD_BALANCE_COLLECTED',
        'REFUND_DUE', 'REFUND_COMPLETED', 'ADJUSTMENT'
    )),
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('CREDIT', 'DEBIT')),
    amount_inr DECIMAL(12, 2) NOT NULL CHECK (amount_inr >= 0),
    utr_reference VARCHAR(64),
    verification_source VARCHAR(48),
    actor_id VARCHAR(100) NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payment_ledger_order ON looktop_payment_ledger(order_id, created_at ASC);

-- 4. Immutable Payment Verification & Admin Audit Trail
CREATE TABLE IF NOT EXISTS looktop_payment_audit_event (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES looktop_order(id) ON DELETE RESTRICT,
    payment_request_id UUID REFERENCES looktop_payment_request(id) ON DELETE RESTRICT,
    staff_id VARCHAR(100) NOT NULL,
    staff_role VARCHAR(32) NOT NULL,
    action VARCHAR(64) NOT NULL,
    previous_status VARCHAR(32),
    new_status VARCHAR(32),
    transaction_reference VARCHAR(64),
    reason TEXT,
    metadata JSONB,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payment_audit_order ON looktop_payment_audit_event(order_id, occurred_at DESC);

-- 5. Admin-Configurable COD Advance Refund & Cancellation Policy
CREATE TABLE IF NOT EXISTS looktop_cod_policy_config (
    id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
    configured BOOLEAN NOT NULL DEFAULT FALSE,
    advance_amount_inr DECIMAL(12, 2) NOT NULL DEFAULT 100.00,
    advance_refundable BOOLEAN,
    refund_conditions TEXT,
    customer_cancellation_policy TEXT,
    seller_cancellation_policy TEXT,
    failed_delivery_handling TEXT,
    customer_unavailable_handling TEXT,
    returned_shipment_handling TEXT,
    updated_by_staff_id VARCHAR(100),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO looktop_cod_policy_config (id, configured, advance_amount_inr)
VALUES ('default', FALSE, 100.00)
ON CONFLICT (id) DO NOTHING;
