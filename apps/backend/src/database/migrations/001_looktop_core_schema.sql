-- LookTop PostgreSQL Core Extension Schema Migration
-- Source: LookTop Document 05 — Database Design and Data Model Specification v1.0

-- 1. Checkout Intent Table
CREATE TABLE IF NOT EXISTS looktop_checkout_intent (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id TEXT NOT NULL,
    session_ref_hash TEXT,
    state VARCHAR(50) NOT NULL DEFAULT 'OPEN' CHECK (state IN ('OPEN', 'PROCESSING', 'COMPLETED', 'FAILED', 'UNKNOWN_RECONCILIATION', 'EXPIRED')),
    order_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_checkout_intent_cart ON looktop_checkout_intent(cart_id);
CREATE INDEX IF NOT EXISTS idx_checkout_intent_state ON looktop_checkout_intent(state);

-- 2. Checkout Idempotency Table
CREATE TABLE IF NOT EXISTS looktop_checkout_idempotency (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope VARCHAR(100) NOT NULL,
    key_hash VARCHAR(128) NOT NULL,
    request_hash VARCHAR(128) NOT NULL,
    state VARCHAR(50) NOT NULL DEFAULT 'PROCESSING' CHECK (state IN ('PROCESSING', 'SUCCEEDED', 'FAILED_FINAL', 'UNKNOWN_RECONCILIATION')),
    result_ref TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_idempotency_scope_key UNIQUE(scope, key_hash)
);
CREATE INDEX IF NOT EXISTS idx_idempotency_lookup ON looktop_checkout_idempotency(scope, key_hash);

-- 3. Webhook Inbox Table (Deduplication & Replay Protection)
CREATE TABLE IF NOT EXISTS looktop_webhook_inbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL,
    provider_event_id VARCHAR(150) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    signature_valid BOOLEAN NOT NULL DEFAULT FALSE,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    payload JSONB,
    processing_state VARCHAR(50) NOT NULL DEFAULT 'RECEIVED' CHECK (processing_state IN ('RECEIVED', 'VERIFIED', 'PROCESSING', 'PROCESSED', 'RETRY', 'REJECTED', 'DEAD_LETTER')),
    processed_at TIMESTAMPTZ,
    last_error_code VARCHAR(100),
    CONSTRAINT uq_webhook_provider_event UNIQUE(provider, provider_event_id)
);
CREATE INDEX IF NOT EXISTS idx_webhook_inbox_state ON looktop_webhook_inbox(processing_state, received_at);

-- 4. Transactional Outbox Event Table
CREATE TABLE IF NOT EXISTS looktop_outbox_event (
    event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type VARCHAR(50) NOT NULL,
    aggregate_id VARCHAR(100) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    next_attempt_at TIMESTAMPTZ,
    last_error_code VARCHAR(100)
);
CREATE INDEX IF NOT EXISTS idx_outbox_publish ON looktop_outbox_event(published_at, next_attempt_at);

-- 5. Cash on Delivery (COD) Verification Table
CREATE TABLE IF NOT EXISTS looktop_cod_verification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id VARCHAR(100) NOT NULL,
    channel VARCHAR(50) NOT NULL DEFAULT 'WHATSAPP_SMS',
    challenge_hash VARCHAR(128) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'VERIFIED', 'FAILED', 'EXPIRED')),
    attempts_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_cod_verif_order ON looktop_cod_verification(order_id);

-- 6. COD Reconciliation Table
CREATE TABLE IF NOT EXISTS looktop_cod_reconciliation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id VARCHAR(100) NOT NULL,
    carrier_ref VARCHAR(100) NOT NULL,
    expected_amount DECIMAL(12, 2) NOT NULL,
    collected_amount DECIMAL(12, 2) DEFAULT 0.00,
    remitted_amount DECIMAL(12, 2) DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'MATCHED', 'MISMATCH', 'DISPUTED')),
    reconciled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cod_reconcile_order ON looktop_cod_reconciliation(order_id);

-- 7. Consent Ledger (DPDP Act 2023 Compliance)
CREATE TABLE IF NOT EXISTS looktop_consent_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_ref VARCHAR(100) NOT NULL,
    purpose VARCHAR(100) NOT NULL,
    channel VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'GRANTED' CHECK (status IN ('GRANTED', 'WITHDRAWN')),
    source VARCHAR(100) NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    withdrawn_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_consent_subject ON looktop_consent_ledger(subject_ref, purpose);

-- 8. Risk Flag Table (RTO & Abuse Protection)
CREATE TABLE IF NOT EXISTS looktop_risk_flag (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_ref VARCHAR(100) NOT NULL,
    reason_code VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    source VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    reviewed_by VARCHAR(100)
);
CREATE INDEX IF NOT EXISTS idx_risk_subject ON looktop_risk_flag(subject_ref);

-- 9. Tamper-Evident Admin Audit Event Table
CREATE TABLE IF NOT EXISTS looktop_admin_audit_event (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(100) NOT NULL,
    target_id VARCHAR(100) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    request_metadata JSONB
);
CREATE INDEX IF NOT EXISTS idx_audit_occurred ON looktop_admin_audit_event(occurred_at DESC);

-- 10. Product Attribute Value Table (Six Categories Specific Attributes)
CREATE TABLE IF NOT EXISTS looktop_product_attribute_value (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id VARCHAR(100) NOT NULL,
    category_id VARCHAR(50) NOT NULL,
    attribute_key VARCHAR(100) NOT NULL,
    attribute_value TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_product_attr UNIQUE(product_id, category_id, attribute_key)
);
CREATE INDEX IF NOT EXISTS idx_product_attr_lookup ON looktop_product_attribute_value(product_id, category_id);
