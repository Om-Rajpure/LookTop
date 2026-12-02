/**
 * LookTop Official Product Categories & Attribute Schemas
 * Single source of truth for the 6 official LookTop primary categories.
 */

export interface CategoryDefinition {
  id: string;
  name: string;
  handle: string;
  legacyHandles?: string[];
  displayOrder: number;
  tagline: string;
  description: string;
  hsnCode: string; // Indian GST HSN code
  defaultGSTRate: number; // Percentage, e.g. 18 or 12
  attributes: {
    key: string;
    label: string;
    type: 'select' | 'text' | 'number' | 'boolean';
    options?: string[];
    required: boolean;
  }[];
  legalMetrologyRequired: boolean;
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'cat_watches',
    name: 'Watches',
    handle: 'watches',
    displayOrder: 1,
    tagline: 'Precision Timepieces',
    description: 'Precision timepieces blending timeless aesthetics with everyday durability.',
    hsnCode: '9102',
    defaultGSTRate: 18,
    attributes: [
      {
        key: 'movement',
        label: 'Movement',
        type: 'select',
        options: ['Japanese Quartz', 'Automatic', 'Chronograph', 'Digital'],
        required: true,
      },
      {
        key: 'caseDiameter',
        label: 'Case Diameter',
        type: 'select',
        options: ['38mm', '40mm', '42mm', '44mm'],
        required: true,
      },
      {
        key: 'strapMaterial',
        label: 'Strap Material',
        type: 'select',
        options: ['Genuine Leather', 'Stainless Steel Mesh', 'Silicone', 'NATO Nylon'],
        required: true,
      },
      {
        key: 'waterResistance',
        label: 'Water Resistance',
        type: 'select',
        options: ['3 ATM (Splashproof)', '5 ATM (50m)', '10 ATM (100m)'],
        required: true,
      },
    ],
    legalMetrologyRequired: true,
  },
  {
    id: 'cat_sunglasses',
    name: 'Sunglasses',
    handle: 'sunglasses',
    displayOrder: 2,
    tagline: 'UV400 Polarized',
    description: 'Iconic eyewear engineered for complete UV400 protection and effortless style.',
    hsnCode: '9004',
    defaultGSTRate: 18,
    attributes: [
      {
        key: 'frameShape',
        label: 'Frame Shape',
        type: 'select',
        options: ['Aviator', 'Wayfarer', 'Round', 'Square', 'Cat-Eye', 'Hexagonal'],
        required: true,
      },
      {
        key: 'lensProtection',
        label: 'Lens Protection',
        type: 'select',
        options: ['UV400 Polarized', 'UV400 Non-Polarized', 'Gradient UV400'],
        required: true,
      },
      {
        key: 'frameMaterial',
        label: 'Frame Material',
        type: 'select',
        options: ['Italian Acetate', 'Titanium Alloy', 'Matte TR90', 'Stainless Steel'],
        required: true,
      },
    ],
    legalMetrologyRequired: true,
  },
  {
    id: 'cat_purses',
    name: 'Bags & Purses',
    handle: 'bags-purses',
    legacyHandles: ['purses'],
    displayOrder: 3,
    tagline: 'Structured Totes & Silhouettes',
    description: 'Curated structured totes, shoulder bags, and crossbody silhouettes.',
    hsnCode: '4202',
    defaultGSTRate: 18,
    attributes: [
      {
        key: 'bagType',
        label: 'Bag Silhouette',
        type: 'select',
        options: ['Structured Tote', 'Shoulder Bag', 'Crossbody Bag', 'Evening Clutch', 'Satchel'],
        required: true,
      },
      {
        key: 'material',
        label: 'Exterior Material',
        type: 'select',
        options: [
          'Premium Vegan Leather',
          'Full-Grain Calfskin',
          'Textured Saffiano',
          'Canvas & Leather',
        ],
        required: true,
      },
      {
        key: 'compartments',
        label: 'Internal Compartments',
        type: 'select',
        options: [
          'Single with Slip Pocket',
          'Dual Compartment with Center Zip',
          'Multi-pocket Organizer',
        ],
        required: true,
      },
    ],
    legalMetrologyRequired: true,
  },
  {
    id: 'cat_hoodies',
    name: 'Hoodies',
    handle: 'hoodies',
    displayOrder: 4,
    tagline: '420 GSM French Terry',
    description:
      'Heavyweight loopback and fleece hoodies tailored for a relaxed, luxury silhouette.',
    hsnCode: '6110',
    defaultGSTRate: 12,
    attributes: [
      {
        key: 'fit',
        label: 'Fit Style',
        type: 'select',
        options: ['Relaxed Oversized', 'Classic Regular', 'Boxy Drop-Shoulder'],
        required: true,
      },
      {
        key: 'fabricWeight',
        label: 'Fabric Weight',
        type: 'select',
        options: ['380 GSM Heavyweight Terry', '450 GSM French Terry', '320 GSM Brushed Fleece'],
        required: true,
      },
      {
        key: 'composition',
        label: 'Composition',
        type: 'select',
        options: ['100% Combed Cotton', '80% Cotton / 20% Poly Blend'],
        required: true,
      },
    ],
    legalMetrologyRequired: true,
  },
  {
    id: 'cat_belts',
    name: 'Belts',
    handle: 'belts',
    displayOrder: 5,
    tagline: 'Full-Grain Leather',
    description: 'Handcrafted genuine leather belts with custom alloy hardware.',
    hsnCode: '4203',
    defaultGSTRate: 18,
    attributes: [
      {
        key: 'leatherType',
        label: 'Leather Grade',
        type: 'select',
        options: [
          'Full-Grain Leather',
          'Top-Grain Leather',
          'Reversible Dual-Tone',
          'Braided Fabric',
        ],
        required: true,
      },
      {
        key: 'buckleFinish',
        label: 'Buckle Finish',
        type: 'select',
        options: ['Brushed Gunmetal', 'Antique Brass', 'Matte Black', 'Polished Silver'],
        required: true,
      },
      {
        key: 'width',
        label: 'Width',
        type: 'select',
        options: ['32mm (Formal)', '35mm (Casual)', '38mm (Heavy-duty)'],
        required: true,
      },
    ],
    legalMetrologyRequired: true,
  },
  {
    id: 'cat_bottles',
    name: 'Bottles',
    handle: 'bottles',
    displayOrder: 6,
    tagline: 'Insulated Steel Essentials',
    description:
      'Insulated stainless-steel lifestyle bottles crafted for refined everyday hydration.',
    hsnCode: '7323',
    defaultGSTRate: 18,
    attributes: [
      {
        key: 'capacity',
        label: 'Capacity',
        type: 'select',
        options: ['500 ml', '750 ml', '1000 ml'],
        required: true,
      },
      {
        key: 'insulation',
        label: 'Insulation',
        type: 'select',
        options: ['Double-Wall Vacuum (24h Cold / 12h Hot)', 'Single-Wall Steel'],
        required: true,
      },
      {
        key: 'materialGrade',
        label: 'Steel Grade',
        type: 'select',
        options: ['304 Food-Grade Stainless Steel', '316 Surgical Stainless Steel'],
        required: true,
      },
    ],
    legalMetrologyRequired: true,
  },
];

export const ALL_CATEGORIES: CategoryDefinition[] = CATEGORIES;

export function resolveCategoryByHandle(handle: string): CategoryDefinition | undefined {
  const normalized = handle.trim().toLowerCase();
  return CATEGORIES.find(
    (cat) => cat.handle === normalized || cat.legacyHandles?.includes(normalized)
  );
}
