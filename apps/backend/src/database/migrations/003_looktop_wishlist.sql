-- LookTop Migration 003: Customer-Specific Wishlist Persistence
-- Enforces unique saved product per customer account

CREATE TABLE IF NOT EXISTS looktop_customer_wishlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id VARCHAR(120) NOT NULL,
    product_id VARCHAR(100) NOT NULL,
    variant_id VARCHAR(100),
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_customer_wishlist_item UNIQUE(customer_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_wishlist_lookup
    ON looktop_customer_wishlist(customer_id, added_at DESC);
