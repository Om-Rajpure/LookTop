-- LookTop Migration 005: Admin Authentication, 5-Role Granular RBAC, Sessions, Rate Limits & Immutable Audit Log

-- 1. Staff Accounts Table (supports 5 canonical roles + allowlist + scrypt password hashes + MFA readiness)
CREATE TABLE IF NOT EXISTS looktop_staff_account (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    password_hash TEXT,
    assigned_roles TEXT[] NOT NULL DEFAULT ARRAY['SUPPORT']::TEXT[],
    active_role VARCHAR(32) NOT NULL DEFAULT 'SUPPORT' CHECK (active_role IN (
        'ADMIN', 'OPERATIONS', 'SUPPORT', 'INVENTORY_MANAGER', 'DELIVERY_MANAGER'
    )),
    is_owner_allowlisted BOOLEAN NOT NULL DEFAULT FALSE,
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    mfa_totp_secret_encrypted TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    password_updated_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_looktop_staff_email ON looktop_staff_account(LOWER(email));

-- 2. Server-Side Admin Sessions (supports HttpOnly signed cookie cross-check, expiry, revocation & step-up window)
CREATE TABLE IF NOT EXISTS looktop_admin_session (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id VARCHAR(64) NOT NULL REFERENCES looktop_staff_account(id) ON DELETE CASCADE,
    active_role VARCHAR(32) NOT NULL CHECK (active_role IN (
        'ADMIN', 'OPERATIONS', 'SUPPORT', 'INVENTORY_MANAGER', 'DELIVERY_MANAGER'
    )),
    csrf_secret VARCHAR(128) NOT NULL,
    user_agent_hash VARCHAR(128),
    ip_address VARCHAR(64),
    last_step_up_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_session_staff ON looktop_admin_session(staff_id, revoked_at, expires_at);

-- 3. Login Attempt & Rate-Limit Window Tracking
CREATE TABLE IF NOT EXISTS looktop_admin_login_attempt (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email_normalized VARCHAR(255) NOT NULL,
    ip_address VARCHAR(64) NOT NULL,
    succeeded BOOLEAN NOT NULL DEFAULT FALSE,
    failure_reason VARCHAR(64),
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempt_lookup
    ON looktop_admin_login_attempt(email_normalized, ip_address, attempted_at DESC);

-- 4. Immutable Admin Security & Activity Audit Log
CREATE TABLE IF NOT EXISTS looktop_admin_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_staff_id VARCHAR(64) NOT NULL,
    actor_email VARCHAR(255) NOT NULL,
    actor_role VARCHAR(32) NOT NULL,
    action VARCHAR(80) NOT NULL,
    target_type VARCHAR(64) NOT NULL,
    target_id VARCHAR(128),
    previous_value JSONB,
    updated_value JSONB,
    ip_address VARCHAR(64),
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_occurred ON looktop_admin_audit_log(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_actor ON looktop_admin_audit_log(actor_email, occurred_at DESC);
