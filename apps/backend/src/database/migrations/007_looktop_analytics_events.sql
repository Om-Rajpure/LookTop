-- LookTop Migration 007: Storefront Customer Behaviour Event Tracking & Abandoned Cart Telemetry

CREATE TABLE IF NOT EXISTS looktop_analytics_event (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id VARCHAR(120) UNIQUE NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    session_id VARCHAR(120) NOT NULL,
    visitor_id VARCHAR(120) NOT NULL,
    product_id VARCHAR(80),
    category_handle VARCHAR(64),
    cart_value_inr DECIMAL(12, 2),
    device_type VARCHAR(24),
    referrer TEXT,
    utm_source VARCHAR(100),
    utm_campaign VARCHAR(100),
    metadata JSONB,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type_time ON looktop_analytics_event(event_type, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_product ON looktop_analytics_event(product_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_session ON looktop_analytics_event(session_id, occurred_at DESC);
