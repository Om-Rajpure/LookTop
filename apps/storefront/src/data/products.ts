// LookTop Curated Product Catalog Specification
// Compliant with Phase 4 (Catalog & Collections), Document 17, and Approved Image Guidelines

export interface ProductVariant {
  id: string;
  title: string;
  sku: string;
  price: number;
  originalPrice: number;
  inventoryQuantity: number;
  attributes: Record<string, string>;
}

export interface LookTopProduct {
  id: string;
  variantId: string;
  title: string;
  handle: string;
  category: string;
  categoryHandle: string;
  price: number;
  originalPrice: number;
  image: string;
  gallery: string[];
  variantTitle: string;
  rating: number;
  reviews: number;
  badge?: string;
  inStock: boolean;
  stockCount: number;
  variants: ProductVariant[];
  specs: {
    label: string;
    value: string;
  }[];
  attributes: {
    key: string;
    name: string;
    value: string;
  }[];
  legalMetrology: {
    mrp: string;
    netQuantity: string;
    countryOfOrigin: string;
    manufacturer: string;
    packer: string;
    customerCare: string;
    hsnCode: string;
    gstRate: string;
  };
}

export const FEATURED_PRODUCTS: LookTopProduct[] = [
  // ----------------------------------------------------
  // 1. WATCHES
  // ----------------------------------------------------
  {
    id: 'prod_watch_01',
    variantId: 'var_watch_01_silver',
    title: 'Heritage Minimalist Chronograph Watch',
    handle: 'heritage-minimalist-chronograph-watch',
    category: 'Watches',
    categoryHandle: 'watches',
    price: 3499,
    originalPrice: 4999,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Silver Mesh / 40mm / Japanese Quartz',
    rating: 4.9,
    reviews: 128,
    badge: 'Best Seller',
    inStock: true,
    stockCount: 14,
    variants: [
      { id: 'var_watch_01_silver', title: 'Silver Mesh / 40mm', sku: 'LT-WAT-CHR-01-SLV', price: 3499, originalPrice: 4999, inventoryQuantity: 14, attributes: { strap: 'Silver Mesh', dial: 'White Sunray', size: '40mm' } },
      { id: 'var_watch_01_leather', title: 'Black Leather / 40mm', sku: 'LT-WAT-CHR-01-BLK', price: 3499, originalPrice: 4999, inventoryQuantity: 9, attributes: { strap: 'Black Leather', dial: 'White Sunray', size: '40mm' } },
    ],
    specs: [
      { label: 'Movement', value: 'Miyota Japanese Quartz Chronograph' },
      { label: 'Case Diameter', value: '40 mm (316L Surgical Stainless Steel)' },
      { label: 'Glass', value: 'Sapphire Crystal (Scratch-Resistant)' },
      { label: 'Water Resistance', value: '5 ATM / 50 Metres' },
      { label: 'Warranty', value: '2 Years Manufacturer Warranty' },
    ],
    attributes: [
      { key: 'movement', name: 'Movement Type', value: 'Quartz Chronograph' },
      { key: 'strap_material', name: 'Strap Material', value: '316L Stainless Steel' },
      { key: 'case_size', name: 'Case Size', value: '40mm' },
    ],
    legalMetrology: {
      mrp: '₹4,999 (incl. of all taxes)',
      netQuantity: '1 Unit (Watch, User Manual, Warranty Card)',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '9102',
      gstRate: '18%',
    },
  },
  {
    id: 'prod_watch_02',
    variantId: 'var_watch_02_rosegold',
    title: 'Royal Rose Gold Precision Diver Watch',
    handle: 'royal-rose-gold-precision-diver',
    category: 'Watches',
    categoryHandle: 'watches',
    price: 4299,
    originalPrice: 5999,
    image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Rose Gold / Rotating Ceramic Bezel',
    rating: 4.8,
    reviews: 64,
    badge: 'Limited Edition',
    inStock: true,
    stockCount: 8,
    variants: [
      { id: 'var_watch_02_rosegold', title: 'Rose Gold / 42mm', sku: 'LT-WAT-DVR-02-RSG', price: 4299, originalPrice: 5999, inventoryQuantity: 8, attributes: { strap: 'Oyster Link Rose Gold', dial: 'Deep Emerald', size: '42mm' } },
    ],
    specs: [
      { label: 'Movement', value: 'Seiko NH35 Automatic Mechanical' },
      { label: 'Case Diameter', value: '42 mm (Rose Gold PVD coated 316L)' },
      { label: 'Bezel', value: '120-Click Unidirectional Ceramic Bezel' },
      { label: 'Water Resistance', value: '10 ATM / 100 Metres' },
      { label: 'Luminescence', value: 'Super-LumiNova BGW9 Hands & Indices' },
    ],
    attributes: [
      { key: 'movement', name: 'Movement Type', value: 'Automatic Mechanical' },
      { key: 'strap_material', name: 'Strap Material', value: 'Rose Gold PVD' },
      { key: 'case_size', name: 'Case Size', value: '42mm' },
    ],
    legalMetrology: {
      mrp: '₹5,999 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '9102',
      gstRate: '18%',
    },
  },
  {
    id: 'prod_watch_03',
    variantId: 'var_watch_03_black',
    title: 'Aviation Pilot Dual-Time Quartz Watch',
    handle: 'aviation-pilot-dual-time-quartz',
    category: 'Watches',
    categoryHandle: 'watches',
    price: 2999,
    originalPrice: 4499,
    image: 'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Matte Gunmetal / Suede Strap',
    rating: 4.7,
    reviews: 51,
    badge: 'Field Edition',
    inStock: true,
    stockCount: 19,
    variants: [
      { id: 'var_watch_03_black', title: 'Matte Gunmetal / Tan Suede', sku: 'LT-WAT-AVT-03-PLT', price: 2999, originalPrice: 4499, inventoryQuantity: 19, attributes: { strap: 'Genuine Suede Leather', dial: 'Matte Charcoal', size: '41mm' } },
    ],
    specs: [
      { label: 'Movement', value: 'Dual-Time Swiss Quartz Movement' },
      { label: 'Case Diameter', value: '41 mm (Bead-Blasted Gunmetal)' },
      { label: 'Dial Type', value: 'High-Contrast High-Visibility Pilot Dial' },
      { label: 'Water Resistance', value: '5 ATM / 50 Metres' },
    ],
    attributes: [
      { key: 'movement', name: 'Movement Type', value: 'Swiss Quartz' },
      { key: 'strap_material', name: 'Strap Material', value: 'Genuine Suede' },
      { key: 'case_size', name: 'Case Size', value: '41mm' },
    ],
    legalMetrology: {
      mrp: '₹4,499 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '9102',
      gstRate: '18%',
    },
  },

  // ----------------------------------------------------
  // 2. SUNGLASSES
  // ----------------------------------------------------
  {
    id: 'prod_sunglasses_01',
    variantId: 'var_sunglasses_01_black',
    title: 'Milano Acetate Square Sunglasses',
    handle: 'milano-acetate-square-sunglasses',
    category: 'Sunglasses',
    categoryHandle: 'sunglasses',
    price: 1899,
    originalPrice: 2499,
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Matte Black / UV400 Polarized',
    rating: 4.8,
    reviews: 94,
    badge: 'Popular',
    inStock: true,
    stockCount: 22,
    variants: [
      { id: 'var_sunglasses_01_black', title: 'Matte Black / Smoke Grey Lens', sku: 'LT-SUN-MLN-01-BLK', price: 1899, originalPrice: 2499, inventoryQuantity: 22, attributes: { frame: 'Cellulose Acetate', lens: 'TAC Polarized UV400' } },
    ],
    specs: [
      { label: 'Frame Material', value: 'Mazzucchelli Bio-Cellulose Acetate' },
      { label: 'Lens Specification', value: 'TAC Polarized Category 3 (UV400 Protection)' },
      { label: 'Hinges', value: 'German 5-Barrel OBE Precision Hinges' },
      { label: 'Dimensions', value: '52-19-145 mm (Medium Fit)' },
    ],
    attributes: [
      { key: 'frame_shape', name: 'Frame Shape', value: 'Square' },
      { key: 'frame_material', name: 'Frame Material', value: 'Italian Acetate' },
      { key: 'polarization', name: 'Polarization', value: 'UV400 Polarized' },
    ],
    legalMetrology: {
      mrp: '₹2,499 (incl. of all taxes)',
      netQuantity: '1 Unit (Sunglasses, Hard Case, Microfiber Cloth)',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '9004',
      gstRate: '12%',
    },
  },
  {
    id: 'prod_sunglasses_02',
    variantId: 'var_sunglasses_02_gold',
    title: 'Amalfi Titanium Aviator Sunglasses',
    handle: 'amalfi-titanium-aviator-sunglasses',
    category: 'Sunglasses',
    categoryHandle: 'sunglasses',
    price: 2299,
    originalPrice: 3199,
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Gold Titanium / Forest Green Lens',
    rating: 4.9,
    reviews: 73,
    badge: 'Ultralight 18g',
    inStock: true,
    stockCount: 15,
    variants: [
      { id: 'var_sunglasses_02_gold', title: 'Brushed Gold / G15 Green', sku: 'LT-SUN-AMF-02-GLD', price: 2299, originalPrice: 3199, inventoryQuantity: 15, attributes: { frame: 'Aerospace Titanium', lens: 'G15 Polarized UV400' } },
    ],
    specs: [
      { label: 'Frame Material', value: 'Grade-5 Aerospace Beta-Titanium' },
      { label: 'Weight', value: '18 grams (Featherweight comfort)' },
      { label: 'Nose Pads', value: 'Hypoallergenic Medical-Grade Silicone' },
      { label: 'Lens Specification', value: 'Polarized Anti-Reflective Hydrophobic' },
    ],
    attributes: [
      { key: 'frame_shape', name: 'Frame Shape', value: 'Aviator' },
      { key: 'frame_material', name: 'Frame Material', value: 'Beta Titanium' },
      { key: 'polarization', name: 'Polarization', value: 'UV400 Polarized' },
    ],
    legalMetrology: {
      mrp: '₹3,199 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '9004',
      gstRate: '12%',
    },
  },
  {
    id: 'prod_sunglasses_03',
    variantId: 'var_sunglasses_03_tortoise',
    title: 'Riviera Tortoise Hexagonal Shades',
    handle: 'riviera-tortoise-hexagonal-shades',
    category: 'Sunglasses',
    categoryHandle: 'sunglasses',
    price: 1999,
    originalPrice: 2799,
    image: 'https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Amber Tortoiseshell / Warm Bronze Lens',
    rating: 4.8,
    reviews: 47,
    badge: 'Editorial Pick',
    inStock: true,
    stockCount: 11,
    variants: [
      { id: 'var_sunglasses_03_tortoise', title: 'Amber Tortoise / Warm Bronze', sku: 'LT-SUN-RVR-03-TRT', price: 1999, originalPrice: 2799, inventoryQuantity: 11, attributes: { frame: 'Hand-polished Tortoise Acetate', lens: 'Gradient Amber UV400' } },
    ],
    specs: [
      { label: 'Frame Material', value: 'Hand-Finished Havana Acetate' },
      { label: 'Lens Specification', value: 'High-Clarity Polycarbonate Polarized' },
      { label: 'Profile', value: 'Modern Geometric Hexagonal Silhouette' },
    ],
    attributes: [
      { key: 'frame_shape', name: 'Frame Shape', value: 'Hexagonal' },
      { key: 'frame_material', name: 'Frame Material', value: 'Italian Acetate' },
      { key: 'polarization', name: 'Polarization', value: 'UV400 Polarized' },
    ],
    legalMetrology: {
      mrp: '₹2,799 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '9004',
      gstRate: '12%',
    },
  },

  // ----------------------------------------------------
  // 3. BELTS
  // ----------------------------------------------------
  {
    id: 'prod_belt_01',
    variantId: 'var_belt_01_black_brown',
    title: 'Reversible Dual-Tone Full-Grain Leather Belt',
    handle: 'reversible-dual-tone-leather-belt',
    category: 'Belts',
    categoryHandle: 'belts',
    price: 1299,
    originalPrice: 1799,
    image: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1520975661595-6453be3f7070?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Black & Cognac Brown / Gunmetal Twist Buckle',
    rating: 4.9,
    reviews: 76,
    badge: 'Handcrafted',
    inStock: true,
    stockCount: 30,
    variants: [
      { id: 'var_belt_01_32', title: 'Size 32 (30-32" Waist)', sku: 'LT-BLT-REV-01-32', price: 1299, originalPrice: 1799, inventoryQuantity: 10, attributes: { size: '32', width: '35mm' } },
      { id: 'var_belt_01_34', title: 'Size 34 (32-34" Waist)', sku: 'LT-BLT-REV-01-34', price: 1299, originalPrice: 1799, inventoryQuantity: 12, attributes: { size: '34', width: '35mm' } },
      { id: 'var_belt_01_36', title: 'Size 36 (34-36" Waist)', sku: 'LT-BLT-REV-01-36', price: 1299, originalPrice: 1799, inventoryQuantity: 8, attributes: { size: '36', width: '35mm' } },
    ],
    specs: [
      { label: 'Leather Grade', value: '100% Full-Grain Vegetable-Tanned Buffalo Hide' },
      { label: 'Buckle', value: 'Rotational 360° Solid Zinc Alloy with Matte Gunmetal Finish' },
      { label: 'Strap Width', value: '35 mm (1.38 inches)' },
      { label: 'Edge Finish', value: 'Hand-Beveled & Wax-Sealed Burnished Edges' },
    ],
    attributes: [
      { key: 'leather_grade', name: 'Leather Grade', value: 'Full-Grain Vegetable Tanned' },
      { key: 'buckle_type', name: 'Buckle Type', value: '360° Reversible Twist' },
      { key: 'width', name: 'Strap Width', value: '35mm' },
    ],
    legalMetrology: {
      mrp: '₹1,799 (incl. of all taxes)',
      netQuantity: '1 Unit (Leather Belt, Punch Tool, Storage Pouch)',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '4203',
      gstRate: '12%',
    },
  },
  {
    id: 'prod_belt_02',
    variantId: 'var_belt_02_tan',
    title: 'Formal Tan Italian Veg-Tan Belt',
    handle: 'formal-tan-italian-veg-tan-belt',
    category: 'Belts',
    categoryHandle: 'belts',
    price: 1499,
    originalPrice: 1999,
    image: 'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1520975661595-6453be3f7070?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'English Tan / Brushed Brass Buckle',
    rating: 4.8,
    reviews: 52,
    badge: 'Artisan Crafted',
    inStock: true,
    stockCount: 18,
    variants: [
      { id: 'var_belt_02_32', title: 'Size 32 (30-32" Waist)', sku: 'LT-BLT-FRM-02-32', price: 1499, originalPrice: 1999, inventoryQuantity: 8, attributes: { size: '32', width: '32mm' } },
      { id: 'var_belt_02_34', title: 'Size 34 (32-34" Waist)', sku: 'LT-BLT-FRM-02-34', price: 1499, originalPrice: 1999, inventoryQuantity: 10, attributes: { size: '34', width: '32mm' } },
    ],
    specs: [
      { label: 'Leather Grade', value: 'Italian Full-Grain Vegetable-Tanned Cowhide' },
      { label: 'Buckle', value: 'Solid Brass with Satin Brushed Coat' },
      { label: 'Strap Width', value: '32 mm (Formal Dress Profile)' },
    ],
    attributes: [
      { key: 'leather_grade', name: 'Leather Grade', value: 'Italian Veg-Tan Cowhide' },
      { key: 'buckle_type', name: 'Buckle Type', value: 'Solid Brass Single Prong' },
      { key: 'width', name: 'Strap Width', value: '32mm' },
    ],
    legalMetrology: {
      mrp: '₹1,999 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '4203',
      gstRate: '12%',
    },
  },
  {
    id: 'prod_belt_03',
    variantId: 'var_belt_03_charcoal',
    title: 'Matte Gunmetal Casual Dress Belt',
    handle: 'matte-gunmetal-casual-dress-belt',
    category: 'Belts',
    categoryHandle: 'belts',
    price: 1199,
    originalPrice: 1599,
    image: 'https://images.unsplash.com/photo-1520975661595-6453be3f7070?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1520975661595-6453be3f7070?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Midnight Black / Minimalist Box Buckle',
    rating: 4.7,
    reviews: 39,
    badge: 'Everyday Classic',
    inStock: true,
    stockCount: 24,
    variants: [
      { id: 'var_belt_03_34', title: 'Size 34 (32-34" Waist)', sku: 'LT-BLT-CSL-03-34', price: 1199, originalPrice: 1599, inventoryQuantity: 24, attributes: { size: '34', width: '38mm' } },
    ],
    specs: [
      { label: 'Leather Grade', value: 'Top-Grain Milled Leather' },
      { label: 'Strap Width', value: '38 mm (Rugged Casual Profile)' },
    ],
    attributes: [
      { key: 'leather_grade', name: 'Leather Grade', value: 'Top-Grain Leather' },
      { key: 'buckle_type', name: 'Buckle Type', value: 'Matte Gunmetal Box' },
      { key: 'width', name: 'Strap Width', value: '38mm' },
    ],
    legalMetrology: {
      mrp: '₹1,599 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '4203',
      gstRate: '12%',
    },
  },

  // ----------------------------------------------------
  // 4. PURSES & BAGS
  // ----------------------------------------------------
  {
    id: 'prod_purse_01',
    variantId: 'var_purse_01_taupe',
    title: 'Structured Saffiano Leather Crossbody Purse',
    handle: 'structured-saffiano-leather-crossbody-purse',
    category: 'Purses & Bags',
    categoryHandle: 'purses',
    price: 2799,
    originalPrice: 3899,
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Warm Taupe / Dual Compartment',
    rating: 5.0,
    reviews: 112,
    badge: 'Trending',
    inStock: true,
    stockCount: 16,
    variants: [
      { id: 'var_purse_01_taupe', title: 'Warm Taupe', sku: 'LT-BAG-SAF-01-TPE', price: 2799, originalPrice: 3899, inventoryQuantity: 16, attributes: { color: 'Warm Taupe', style: 'Crossbody' } },
    ],
    specs: [
      { label: 'Material', value: 'Saffiano Textured Full-Grain Leather (Water-Repellent)' },
      { label: 'Hardware', value: 'Custom Light-Gold Plated Zinc Alloy' },
      { label: 'Lining', value: 'Heavyweight Cotton Twill with Zippered Security Pocket' },
      { label: 'Dimensions', value: '24 cm (L) x 16 cm (H) x 8 cm (W)' },
      { label: 'Strap', value: 'Detachable & Adjustable Leather Shoulder Strap (110 - 125 cm)' },
    ],
    attributes: [
      { key: 'bag_type', name: 'Bag Type', value: 'Crossbody Purse' },
      { key: 'material_finish', name: 'Material Finish', value: 'Saffiano Leather' },
      { key: 'closure', name: 'Closure Type', value: 'Magnetic Flap & YKK Zip' },
    ],
    legalMetrology: {
      mrp: '₹3,899 (incl. of all taxes)',
      netQuantity: '1 Unit (Purse, Adjustable Strap, Satin Dust Bag)',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '4202',
      gstRate: '18%',
    },
  },
  {
    id: 'prod_purse_02',
    variantId: 'var_purse_02_camel',
    title: 'Florence Minimalist Leather Tote',
    handle: 'florence-minimalist-leather-tote',
    category: 'Purses & Bags',
    categoryHandle: 'purses',
    price: 3499,
    originalPrice: 4799,
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Camel Tan / Accommodates 14" Laptop',
    rating: 4.9,
    reviews: 68,
    badge: 'Work Essential',
    inStock: true,
    stockCount: 12,
    variants: [
      { id: 'var_purse_02_camel', title: 'Camel Tan Tote', sku: 'LT-BAG-TOT-02-CML', price: 3499, originalPrice: 4799, inventoryQuantity: 12, attributes: { color: 'Camel Tan', style: 'Tote Bag' } },
    ],
    specs: [
      { label: 'Capacity', value: 'Padded Compartment holds up to 14" MacBook Pro' },
      { label: 'Leather', value: 'Semi-Vegetable Tanned Supple Grain Leather' },
      { label: 'Dimensions', value: '38 cm (L) x 28 cm (H) x 12 cm (W)' },
    ],
    attributes: [
      { key: 'bag_type', name: 'Bag Type', value: 'Structured Tote' },
      { key: 'material_finish', name: 'Material Finish', value: 'Supple Grain Leather' },
      { key: 'closure', name: 'Closure Type', value: 'Top Zip' },
    ],
    legalMetrology: {
      mrp: '₹4,799 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '4202',
      gstRate: '18%',
    },
  },
  {
    id: 'prod_purse_03',
    variantId: 'var_purse_03_burgundy',
    title: 'Compact Accordion Evening Clutch',
    handle: 'compact-accordion-evening-clutch',
    category: 'Purses & Bags',
    categoryHandle: 'purses',
    price: 1999,
    originalPrice: 2899,
    image: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Deep Burgundy / Gold Chain Strap',
    rating: 4.8,
    reviews: 43,
    badge: 'Occasion',
    inStock: true,
    stockCount: 9,
    variants: [
      { id: 'var_purse_03_burgundy', title: 'Deep Burgundy Clutch', sku: 'LT-BAG-CLT-03-BGD', price: 1999, originalPrice: 2899, inventoryQuantity: 9, attributes: { color: 'Burgundy', style: 'Clutch' } },
    ],
    specs: [
      { label: 'Material', value: 'Croc-Embossed Vegan Leather' },
      { label: 'Compartments', value: '3 Expandable Accordion Sections with 6 Card Slots' },
    ],
    attributes: [
      { key: 'bag_type', name: 'Bag Type', value: 'Evening Clutch' },
      { key: 'material_finish', name: 'Material Finish', value: 'Croc Embossed' },
      { key: 'closure', name: 'Closure Type', value: 'Turn-Lock Clasp' },
    ],
    legalMetrology: {
      mrp: '₹2,899 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '4202',
      gstRate: '18%',
    },
  },

  // ----------------------------------------------------
  // 5. HOODIES
  // ----------------------------------------------------
  {
    id: 'prod_hoodie_01',
    variantId: 'var_hoodie_01_charcoal',
    title: 'Heavyweight Loopback Terry Hoodie (420 GSM)',
    handle: 'heavyweight-loopback-terry-hoodie',
    category: 'Hoodies',
    categoryHandle: 'hoodies',
    price: 2499,
    originalPrice: 3299,
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Washed Charcoal / Relaxed Fit',
    rating: 4.9,
    reviews: 142,
    badge: '100% Combed Cotton',
    inStock: true,
    stockCount: 25,
    variants: [
      { id: 'var_hoodie_01_m', title: 'Size M (Chest 40-42")', sku: 'LT-APP-HOD-01-CHR-M', price: 2499, originalPrice: 3299, inventoryQuantity: 10, attributes: { size: 'M', fit: 'Relaxed Oversized' } },
      { id: 'var_hoodie_01_l', title: 'Size L (Chest 42-44")', sku: 'LT-APP-HOD-01-CHR-L', price: 2499, originalPrice: 3299, inventoryQuantity: 15, attributes: { size: 'L', fit: 'Relaxed Oversized' } },
    ],
    specs: [
      { label: 'Fabric Composition', value: '100% Combed Long-Staple Indian Organic Cotton' },
      { label: 'Fabric Weight', value: '420 GSM French Loopback Terry (Pre-shrunk)' },
      { label: 'Ribbing', value: 'Heavy 2x2 Cotton Spandex Rib Hem & Cuffs' },
      { label: 'Hood Construction', value: 'Double-Layered Self-Fabric Ergonomic Hood (No Drawstring)' },
      { label: 'Care Instructions', value: 'Machine wash cold inside out, dry flat in shade' },
    ],
    attributes: [
      { key: 'fabric_weight', name: 'Fabric Weight', value: '420 GSM Heavyweight' },
      { key: 'fit', name: 'Fit Type', value: 'Relaxed Oversized' },
      { key: 'material', name: 'Material', value: '100% Organic Cotton' },
    ],
    legalMetrology: {
      mrp: '₹3,299 (incl. of all taxes)',
      netQuantity: '1 Unit (Sweatshirt / Hoodie)',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '6110',
      gstRate: '12%',
    },
  },
  {
    id: 'prod_hoodie_02',
    variantId: 'var_hoodie_02_grey',
    title: 'Washed Mineral Grey Oversized Hoodie (450 GSM)',
    handle: 'washed-mineral-grey-oversized-hoodie',
    category: 'Hoodies',
    categoryHandle: 'hoodies',
    price: 2699,
    originalPrice: 3499,
    image: 'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Mineral Stone Grey / Drop-Shoulder',
    rating: 4.8,
    reviews: 86,
    badge: 'Heavyweight 450 GSM',
    inStock: true,
    stockCount: 14,
    variants: [
      { id: 'var_hoodie_02_m', title: 'Size M (Chest 40-42")', sku: 'LT-APP-HOD-02-GRY-M', price: 2699, originalPrice: 3499, inventoryQuantity: 6, attributes: { size: 'M', fit: 'Boxy Drop-Shoulder' } },
      { id: 'var_hoodie_02_l', title: 'Size L (Chest 42-44")', sku: 'LT-APP-HOD-02-GRY-L', price: 2699, originalPrice: 3499, inventoryQuantity: 8, attributes: { size: 'L', fit: 'Boxy Drop-Shoulder' } },
    ],
    specs: [
      { label: 'Fabric Composition', value: '100% Combed Compact Cotton' },
      { label: 'Fabric Weight', value: '450 GSM Ultra-Dense French Terry' },
      { label: 'Wash Treatment', value: 'Acid Mineral Wash for Distinctive Vintage Patina' },
    ],
    attributes: [
      { key: 'fabric_weight', name: 'Fabric Weight', value: '450 GSM Ultra-Dense' },
      { key: 'fit', name: 'Fit Type', value: 'Boxy Drop-Shoulder' },
      { key: 'material', name: 'Material', value: '100% Organic Cotton' },
    ],
    legalMetrology: {
      mrp: '₹3,499 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '6110',
      gstRate: '12%',
    },
  },
  {
    id: 'prod_hoodie_03',
    variantId: 'var_hoodie_03_black',
    title: 'Essential French Terry Full-Zip Hoodie (380 GSM)',
    handle: 'essential-french-terry-zip-hoodie',
    category: 'Hoodies',
    categoryHandle: 'hoodies',
    price: 2299,
    originalPrice: 2999,
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Jet Black / Two-Way YKK Metal Zipper',
    rating: 4.7,
    reviews: 58,
    badge: 'Two-Way Zip',
    inStock: true,
    stockCount: 19,
    variants: [
      { id: 'var_hoodie_03_m', title: 'Size M (Chest 40-42")', sku: 'LT-APP-HOD-03-BLK-M', price: 2299, originalPrice: 2999, inventoryQuantity: 10, attributes: { size: 'M', fit: 'Tailored Athletic' } },
      { id: 'var_hoodie_03_l', title: 'Size L (Chest 42-44")', sku: 'LT-APP-HOD-03-BLK-L', price: 2299, originalPrice: 2999, inventoryQuantity: 9, attributes: { size: 'L', fit: 'Tailored Athletic' } },
    ],
    specs: [
      { label: 'Fabric Composition', value: '100% Cotton Fleece' },
      { label: 'Zipper', value: 'Two-Way Antiqued Matte Silver YKK Metal Zipper' },
      { label: 'Fabric Weight', value: '380 GSM Mid-Heavyweight' },
    ],
    attributes: [
      { key: 'fabric_weight', name: 'Fabric Weight', value: '380 GSM Mid-Heavyweight' },
      { key: 'fit', name: 'Fit Type', value: 'Tailored Athletic' },
      { key: 'material', name: 'Material', value: '100% Organic Cotton' },
    ],
    legalMetrology: {
      mrp: '₹2,999 (incl. of all taxes)',
      netQuantity: '1 Unit',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '6110',
      gstRate: '12%',
    },
  },

  // ----------------------------------------------------
  // 6. SPORTS SHOES
  // ----------------------------------------------------
  {
    id: 'prod_shoes_01',
    variantId: 'var_shoes_01_white',
    title: 'Strata High-Rebound Road Running Shoes',
    handle: 'strata-high-rebound-road-running-shoes',
    category: 'Sports Shoes',
    categoryHandle: 'sports-shoes',
    price: 2999,
    originalPrice: 4299,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Chalk White & Crimson / Responsive EVA',
    rating: 4.8,
    reviews: 88,
    badge: 'Engineered Mesh',
    inStock: true,
    stockCount: 16,
    variants: [
      { id: 'var_shoes_01_uk8', title: 'Size UK 8 (EU 42)', sku: 'LT-FTW-RUN-01-UK8', price: 2999, originalPrice: 4299, inventoryQuantity: 8, attributes: { size: 'UK 8', color: 'Crimson / White' } },
      { id: 'var_shoes_01_uk9', title: 'Size UK 9 (EU 43)', sku: 'LT-FTW-RUN-01-UK9', price: 2999, originalPrice: 4299, inventoryQuantity: 8, attributes: { size: 'UK 9', color: 'Crimson / White' } },
    ],
    specs: [
      { label: 'Midsole Technology', value: 'High-Rebound Supercritical Nitrogen-Infused EVA Foam' },
      { label: 'Upper', value: 'Breathable Seamless Engineered Jacquard Mesh' },
      { label: 'Outsole', value: 'High-Abrasion Rubber Zoned Traction (Wet & Dry grip)' },
      { label: 'Heel-to-Toe Drop', value: '8 mm (Optimal for Daily 5k - 21k Road Running)' },
      { label: 'Weight', value: '235 grams (Single shoe, UK 8)' },
    ],
    attributes: [
      { key: 'shoe_type', name: 'Shoe Type', value: 'Road Running' },
      { key: 'cushioning', name: 'Cushioning Level', value: 'Responsive High-Rebound' },
      { key: 'upper_material', name: 'Upper Material', value: 'Engineered Mesh' },
    ],
    legalMetrology: {
      mrp: '₹4,299 (incl. of all taxes)',
      netQuantity: '1 Pair (Footwear)',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '6404',
      gstRate: '18%',
    },
  },
  {
    id: 'prod_shoes_02',
    variantId: 'var_shoes_02_green',
    title: 'AeroPulse Lightweight Carbon-Plate Trainer',
    handle: 'aeropulse-lightweight-carbon-plate-trainer',
    category: 'Sports Shoes',
    categoryHandle: 'sports-shoes',
    price: 3799,
    originalPrice: 5499,
    image: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Volt Lime & Emerald / Full Carbon Fiber Plate',
    rating: 4.9,
    reviews: 57,
    badge: 'Carbon Race',
    inStock: true,
    stockCount: 11,
    variants: [
      { id: 'var_shoes_02_uk8', title: 'Size UK 8 (EU 42)', sku: 'LT-FTW-CRB-02-UK8', price: 3799, originalPrice: 5499, inventoryQuantity: 5, attributes: { size: 'UK 8', color: 'Volt Lime' } },
      { id: 'var_shoes_02_uk9', title: 'Size UK 9 (EU 43)', sku: 'LT-FTW-CRB-02-UK9', price: 3799, originalPrice: 5499, inventoryQuantity: 6, attributes: { size: 'UK 9', color: 'Volt Lime' } },
    ],
    specs: [
      { label: 'Plate', value: 'Full-Length 3D Curved Carbon Fiber Propulsion Plate' },
      { label: 'Foam', value: 'Pebax Ultra-Light Kinetic Foam (85% Energy Return)' },
      { label: 'Weight', value: '198 grams (Ultralight Marathon Racer)' },
    ],
    attributes: [
      { key: 'shoe_type', name: 'Shoe Type', value: 'Carbon Plate Racer' },
      { key: 'cushioning', name: 'Cushioning Level', value: 'Max Energy Return' },
      { key: 'upper_material', name: 'Upper Material', value: 'Translucent Monomesh' },
    ],
    legalMetrology: {
      mrp: '₹5,499 (incl. of all taxes)',
      netQuantity: '1 Pair',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '6404',
      gstRate: '18%',
    },
  },
  {
    id: 'prod_shoes_03',
    variantId: 'var_shoes_03_blue',
    title: 'Apex All-Terrain Cushion Trail Runner',
    handle: 'apex-all-terrain-cushion-trail-runner',
    category: 'Sports Shoes',
    categoryHandle: 'sports-shoes',
    price: 3299,
    originalPrice: 4699,
    image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
    ],
    variantTitle: 'Pacific Blue & Stone / Vibram MegaGrip Lug Outsole',
    rating: 4.8,
    reviews: 49,
    badge: 'Trail & Outdoor',
    inStock: true,
    stockCount: 14,
    variants: [
      { id: 'var_shoes_03_uk8', title: 'Size UK 8 (EU 42)', sku: 'LT-FTW-TRL-03-UK8', price: 3299, originalPrice: 4699, inventoryQuantity: 7, attributes: { size: 'UK 8', color: 'Pacific Blue' } },
      { id: 'var_shoes_03_uk9', title: 'Size UK 9 (EU 43)', sku: 'LT-FTW-TRL-03-UK9', price: 3299, originalPrice: 4699, inventoryQuantity: 7, attributes: { size: 'UK 9', color: 'Pacific Blue' } },
    ],
    specs: [
      { label: 'Lugs', value: '5 mm Deep Multi-Directional Traction Lugs' },
      { label: 'Rock Plate', value: 'Flexible TPU Forefoot Stone Shield' },
      { label: 'Water Protection', value: 'DWR Water-Resistant Ripstop Shield' },
    ],
    attributes: [
      { key: 'shoe_type', name: 'Shoe Type', value: 'Trail Running' },
      { key: 'cushioning', name: 'Cushioning Level', value: 'Max Trail Protection' },
      { key: 'upper_material', name: 'Upper Material', value: 'Ripstop Cordura' },
    ],
    legalMetrology: {
      mrp: '₹4,699 (incl. of all taxes)',
      netQuantity: '1 Pair',
      countryOfOrigin: 'India',
      manufacturer: 'LookTop Lifestyle Private Limited, Sector 62, Noida, UP - 201309',
      packer: 'LookTop Fulfilment Hub, Warehouse 4B, Bhiwandi, Maharashtra - 421302',
      customerCare: 'Email: support@looktop.in | Tel: +91 98765 43210',
      hsnCode: '6404',
      gstRate: '18%',
    },
  },
];

// Curated Category Banners with 3:4 portrait ratios
export const CATEGORY_CARDS = [
  {
    handle: 'watches',
    name: 'Watches',
    subtitle: 'Precision Timepieces',
    image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
    itemCount: '3 Models',
  },
  {
    handle: 'sunglasses',
    name: 'Sunglasses',
    subtitle: 'UV400 Polarized',
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    itemCount: '3 Models',
  },
  {
    handle: 'belts',
    name: 'Belts',
    subtitle: 'Full-Grain Leather',
    image: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=800&q=80',
    itemCount: '3 Models',
  },
  {
    handle: 'purses',
    name: 'Purses & Bags',
    subtitle: 'Structured Totes',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
    itemCount: '3 Models',
  },
  {
    handle: 'hoodies',
    name: 'Hoodies',
    subtitle: '420 GSM Terry',
    image: 'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80',
    itemCount: '3 Models',
  },
  {
    handle: 'sports-shoes',
    name: 'Sports Shoes',
    subtitle: 'Responsive Cushioned',
    image: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
    itemCount: '3 Models',
  },
];
