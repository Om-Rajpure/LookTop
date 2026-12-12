-- =========================================================================
-- LookTop Migration 002: Catalog & Category Attributes Seed
-- Specification: Document 17 (Phase 4), Document 02 (Categories & Products)
-- Covers all 6 launch categories and 18 launch products
-- =========================================================================

-- 1. Watches Attributes
INSERT INTO looktop_product_attribute_value (product_id, category_id, attribute_key, attribute_value) VALUES
('prod_watch_01', 'cat_watches', 'movement', 'Quartz Chronograph'),
('prod_watch_01', 'cat_watches', 'strap_material', '316L Stainless Steel'),
('prod_watch_01', 'cat_watches', 'case_size', '40mm'),
('prod_watch_01', 'cat_watches', 'water_resistance', '5 ATM'),
('prod_watch_02', 'cat_watches', 'movement', 'Automatic Mechanical'),
('prod_watch_02', 'cat_watches', 'strap_material', 'Rose Gold PVD'),
('prod_watch_02', 'cat_watches', 'case_size', '42mm'),
('prod_watch_02', 'cat_watches', 'water_resistance', '10 ATM'),
('prod_watch_03', 'cat_watches', 'movement', 'Swiss Quartz'),
('prod_watch_03', 'cat_watches', 'strap_material', 'Genuine Suede'),
('prod_watch_03', 'cat_watches', 'case_size', '41mm'),
('prod_watch_03', 'cat_watches', 'water_resistance', '5 ATM')
ON CONFLICT (product_id, category_id, attribute_key) DO UPDATE 
SET attribute_value = EXCLUDED.attribute_value, updated_at = NOW();

-- 2. Sunglasses Attributes
INSERT INTO looktop_product_attribute_value (product_id, category_id, attribute_key, attribute_value) VALUES
('prod_sunglasses_01', 'cat_sunglasses', 'frame_shape', 'Square'),
('prod_sunglasses_01', 'cat_sunglasses', 'frame_material', 'Italian Acetate'),
('prod_sunglasses_01', 'cat_sunglasses', 'polarization', 'UV400 Polarized'),
('prod_sunglasses_02', 'cat_sunglasses', 'frame_shape', 'Aviator'),
('prod_sunglasses_02', 'cat_sunglasses', 'frame_material', 'Beta Titanium'),
('prod_sunglasses_02', 'cat_sunglasses', 'polarization', 'UV400 Polarized'),
('prod_sunglasses_03', 'cat_sunglasses', 'frame_shape', 'Hexagonal'),
('prod_sunglasses_03', 'cat_sunglasses', 'frame_material', 'Italian Acetate'),
('prod_sunglasses_03', 'cat_sunglasses', 'polarization', 'UV400 Polarized'),
('prod_sunglasses_04', 'cat_sunglasses', 'frame_shape', 'Wayfarer'),
('prod_sunglasses_04', 'cat_sunglasses', 'frame_material', 'Matte TR90'),
('prod_sunglasses_04', 'cat_sunglasses', 'polarization', 'UV400 Non-Polarized')
ON CONFLICT (product_id, category_id, attribute_key) DO UPDATE 
SET attribute_value = EXCLUDED.attribute_value, updated_at = NOW();

-- 3. Bags & Purses Attributes
INSERT INTO looktop_product_attribute_value (product_id, category_id, attribute_key, attribute_value) VALUES
('prod_purse_01', 'cat_purses', 'bag_type', 'Crossbody Purse'),
('prod_purse_01', 'cat_purses', 'material_finish', 'Saffiano Leather'),
('prod_purse_01', 'cat_purses', 'closure', 'Magnetic Flap & YKK Zip'),
('prod_purse_02', 'cat_purses', 'bag_type', 'Structured Tote'),
('prod_purse_02', 'cat_purses', 'material_finish', 'Supple Grain Leather'),
('prod_purse_02', 'cat_purses', 'closure', 'Top Zip'),
('prod_purse_03', 'cat_purses', 'bag_type', 'Evening Clutch'),
('prod_purse_03', 'cat_purses', 'material_finish', 'Croc Embossed'),
('prod_purse_03', 'cat_purses', 'closure', 'Turn-Lock Clasp')
ON CONFLICT (product_id, category_id, attribute_key) DO UPDATE 
SET attribute_value = EXCLUDED.attribute_value, updated_at = NOW();

-- 4. Hoodies Attributes
INSERT INTO looktop_product_attribute_value (product_id, category_id, attribute_key, attribute_value) VALUES
('prod_hoodie_01', 'cat_hoodies', 'fabric_weight', '420 GSM Heavyweight'),
('prod_hoodie_01', 'cat_hoodies', 'fit', 'Relaxed Oversized'),
('prod_hoodie_01', 'cat_hoodies', 'material', '100% Organic Cotton'),
('prod_hoodie_02', 'cat_hoodies', 'fabric_weight', '450 GSM Ultra-Dense'),
('prod_hoodie_02', 'cat_hoodies', 'fit', 'Boxy Drop-Shoulder'),
('prod_hoodie_02', 'cat_hoodies', 'material', '100% Organic Cotton'),
('prod_hoodie_03', 'cat_hoodies', 'fabric_weight', '380 GSM Mid-Heavyweight'),
('prod_hoodie_03', 'cat_hoodies', 'fit', 'Tailored Athletic'),
('prod_hoodie_03', 'cat_hoodies', 'material', '100% Organic Cotton')
ON CONFLICT (product_id, category_id, attribute_key) DO UPDATE 
SET attribute_value = EXCLUDED.attribute_value, updated_at = NOW();

-- 5. Belts Attributes
INSERT INTO looktop_product_attribute_value (product_id, category_id, attribute_key, attribute_value) VALUES
('prod_belt_01', 'cat_belts', 'leather_grade', 'Full-Grain Vegetable Tanned'),
('prod_belt_01', 'cat_belts', 'buckle_type', '360° Reversible Twist'),
('prod_belt_01', 'cat_belts', 'width', '35mm'),
('prod_belt_02', 'cat_belts', 'leather_grade', 'Italian Veg-Tan Cowhide'),
('prod_belt_02', 'cat_belts', 'buckle_type', 'Solid Brass Single Prong'),
('prod_belt_02', 'cat_belts', 'width', '32mm'),
('prod_belt_03', 'cat_belts', 'leather_grade', 'Top-Grain Leather'),
('prod_belt_03', 'cat_belts', 'buckle_type', 'Matte Gunmetal Box'),
('prod_belt_03', 'cat_belts', 'width', '38mm')
ON CONFLICT (product_id, category_id, attribute_key) DO UPDATE 
SET attribute_value = EXCLUDED.attribute_value, updated_at = NOW();

-- 6. Bottles Attributes
INSERT INTO looktop_product_attribute_value (product_id, category_id, attribute_key, attribute_value) VALUES
('prod_bottle_01', 'cat_bottles', 'capacity', '750 ml'),
('prod_bottle_01', 'cat_bottles', 'insulation', 'Double-Wall Vacuum (24h Cold / 12h Hot)'),
('prod_bottle_01', 'cat_bottles', 'material_grade', '304 Food-Grade Stainless Steel'),
('prod_bottle_02', 'cat_bottles', 'capacity', '500 ml'),
('prod_bottle_02', 'cat_bottles', 'insulation', 'Double-Wall Vacuum (24h Cold / 12h Hot)'),
('prod_bottle_02', 'cat_bottles', 'material_grade', '316 Surgical Stainless Steel'),
('prod_bottle_03', 'cat_bottles', 'capacity', '1000 ml'),
('prod_bottle_03', 'cat_bottles', 'insulation', 'Double-Wall Vacuum (24h Cold / 12h Hot)'),
('prod_bottle_03', 'cat_bottles', 'material_grade', '304 Food-Grade Stainless Steel')
ON CONFLICT (product_id, category_id, attribute_key) DO UPDATE 
SET attribute_value = EXCLUDED.attribute_value, updated_at = NOW();
