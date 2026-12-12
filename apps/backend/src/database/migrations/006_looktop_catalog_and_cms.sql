-- LookTop Migration 006: Complete Product CMS, Variants, Specifications, Stock History & Storefront CMS

-- 1. Extended Product Catalog Metadata
CREATE TABLE IF NOT EXISTS looktop_cms_product (
    id VARCHAR(80) PRIMARY KEY,
    handle VARCHAR(160) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(255),
    short_description TEXT,
    full_description TEXT,
    category_id VARCHAR(64) NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    category_handle VARCHAR(64) NOT NULL,
    subcategory VARCHAR(100),
    brand VARCHAR(100) NOT NULL DEFAULT 'LookTop',
    sku VARCHAR(100) NOT NULL UNIQUE,
    tags JSONB NOT NULL DEFAULT '[]'::JSONB,
    status VARCHAR(32) NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    selling_price_inr DECIMAL(12, 2) NOT NULL CHECK (selling_price_inr >= 0),
    original_price_inr DECIMAL(12, 2) NOT NULL CHECK (original_price_inr >= 0),
    cost_price_inr DECIMAL(12, 2),
    gst_rate_percent DECIMAL(5, 2) NOT NULL DEFAULT 18.00,
    low_stock_threshold INTEGER NOT NULL DEFAULT 5,
    primary_image TEXT NOT NULL,
    images JSONB NOT NULL DEFAULT '[]'::JSONB,
    variants JSONB NOT NULL DEFAULT '[]'::JSONB,
    specifications JSONB NOT NULL DEFAULT '[]'::JSONB,
    seo_meta_title VARCHAR(255),
    seo_meta_description TEXT,
    scheduled_publish_at TIMESTAMPTZ,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cms_product_status_cat ON looktop_cms_product(status, category_handle);

-- 2. Immutable Inventory Movement Audit History
CREATE TABLE IF NOT EXISTS looktop_inventory_movement (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id VARCHAR(80) NOT NULL,
    variant_id VARCHAR(100) NOT NULL,
    sku VARCHAR(100) NOT NULL,
    previous_quantity INTEGER NOT NULL,
    new_quantity INTEGER NOT NULL,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    actor_staff_id VARCHAR(64) NOT NULL,
    actor_email VARCHAR(255) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_movement_prod ON looktop_inventory_movement(product_id, occurred_at DESC);

-- 3. Storefront Homepage & Store Settings CMS
CREATE TABLE IF NOT EXISTS looktop_store_cms_config (
    id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
    hero_slides JSONB NOT NULL DEFAULT '[]'::JSONB,
    hero_auto_scroll_ms INTEGER NOT NULL DEFAULT 5000,
    promo_banner JSONB NOT NULL DEFAULT '{}'::JSONB,
    trending_collections JSONB NOT NULL DEFAULT '[]'::JSONB,
    new_arrival_product_ids JSONB NOT NULL DEFAULT '[]'::JSONB,
    best_seller_product_ids JSONB NOT NULL DEFAULT '[]'::JSONB,
    section_visibility JSONB NOT NULL DEFAULT '{}'::JSONB,
    shipping_settings JSONB NOT NULL DEFAULT '{}'::JSONB,
    return_policy_settings JSONB NOT NULL DEFAULT '{}'::JSONB,
    contact_settings JSONB NOT NULL DEFAULT '{}'::JSONB,
    updated_by_staff_id VARCHAR(64),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
