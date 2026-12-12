import { CATEGORIES, POLICIES, type CategoryDefinition } from '@looktop/config';
import { FEATURED_PRODUCTS, type LookTopProduct, type ProductVariant } from '@/data/products';

export interface VariantOptionGroup {
  key: string;
  label: string;
  values: string[];
}

export interface CustomerExperienceItem {
  id: string;
  productId: string;
  type: 'whatsapp_screenshot' | 'delivery_photo' | 'customer_photo' | 'written_review';
  imageUrl?: string;
  caption: string;
  quote?: string;
  authorDisplayName: string;
  city?: string;
  dateLabel?: string;
  rating?: number;
  verifiedPurchase: boolean;
  approved: boolean;
  permissionGranted: boolean;
  piiRedacted: boolean;
}

export interface ValidatedLineItem {
  productId: string;
  variantId: string;
  handle: string;
  title: string;
  variantTitle: string;
  category: string;
  image: string;
  unitPrice: number;
  originalUnitPrice: number;
  discountPercent: number;
  quantity: number;
  availableStock: number;
  lineTotal: number;
  lineSavings: number;
}

export interface CartValidationResult {
  valid: boolean;
  errorCode?: string;
  errorMessage?: string;
  items: ValidatedLineItem[];
  subtotal: number;
  originalSubtotal: number;
  discountTotal: number;
  shippingFee: number;
  codEligible: boolean;
  codConvenienceFee: number;
  totalPrepaid: number;
  totalCod: number;
}

const ATTRIBUTE_LABELS: Record<string, string> = {
  color: 'Colour',
  colour: 'Colour',
  strap: 'Strap / Bracelet',
  dial: 'Dial',
  size: 'Size',
  fit: 'Fit',
  frame: 'Frame',
  lens: 'Lens',
  style: 'Style',
  width: 'Width',
  capacity: 'Capacity',
  finish: 'Finish',
  material: 'Material',
  packaging: 'Packaging',
};

/**
 * Approved LookTop customer delivery & review records.
 * Only verified, permission-granted, PII-redacted records may be added here.
 */
export const APPROVED_CUSTOMER_EXPERIENCES: CustomerExperienceItem[] = [];

export function getProductByHandle(handle: string): LookTopProduct | undefined {
  const normalized = handle.trim().toLowerCase();
  return FEATURED_PRODUCTS.find((p) => p.handle.toLowerCase() === normalized);
}

export function getCategoryForProduct(product: LookTopProduct): CategoryDefinition | undefined {
  return CATEGORIES.find(
    (c) =>
      c.handle === product.categoryHandle ||
      c.legacyHandles?.includes(product.categoryHandle)
  );
}

/**
 * Returns only genuinely related products in the same category, excluding the current product.
 * Never pads with unrelated categories.
 */
export function getSimilarProducts(product: LookTopProduct, limit = 4): LookTopProduct[] {
  return FEATURED_PRODUCTS.filter(
    (candidate) =>
      candidate.id !== product.id && candidate.categoryHandle === product.categoryHandle
  ).slice(0, limit);
}

/**
 * Extracts distinct variant attribute selectors that actually exist on a product's variants.
 */
export function extractVariantOptionGroups(variants: ProductVariant[]): VariantOptionGroup[] {
  if (!variants || variants.length === 0) return [];

  const keyOrder: string[] = [];
  const valueMap = new Map<string, Set<string>>();

  for (const variant of variants) {
    for (const [rawKey, rawVal] of Object.entries(variant.attributes || {})) {
      const value = rawVal?.trim();
      if (!value) continue;
      if (!valueMap.has(rawKey)) {
        keyOrder.push(rawKey);
        valueMap.set(rawKey, new Set<string>());
      }
      valueMap.get(rawKey)!.add(value);
    }
  }

  return keyOrder.map((key) => ({
    key,
    label:
      ATTRIBUTE_LABELS[key.toLowerCase()] ??
      key
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
    values: Array.from(valueMap.get(key) ?? []),
  }));
}

export function computeDiscountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

/**
 * Filters customer experience entries to strictly approved, consented, PII-safe LookTop records.
 */
export function getApprovedCustomerExperiences(productId: string): CustomerExperienceItem[] {
  return APPROVED_CUSTOMER_EXPERIENCES.filter(
    (entry) =>
      entry.productId === productId &&
      entry.approved &&
      entry.permissionGranted &&
      entry.piiRedacted
  );
}

/**
 * Authoritative server-side validation of product, variant, pricing, discounts, and inventory.
 */
export function validateCartItemsServerSide(
  requestedItems: Array<{ product_id: string; variant_id: string; quantity: number }>
): CartValidationResult {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return {
      valid: false,
      errorCode: 'EMPTY_ITEMS',
      errorMessage: 'At least one product item is required.',
      items: [],
      subtotal: 0,
      originalSubtotal: 0,
      discountTotal: 0,
      shippingFee: 0,
      codEligible: false,
      codConvenienceFee: 0,
      totalPrepaid: 0,
      totalCod: 0,
    };
  }

  const validatedItems: ValidatedLineItem[] = [];

  for (const reqItem of requestedItems) {
    if (!Number.isInteger(reqItem.quantity) || reqItem.quantity < 1) {
      return {
        valid: false,
        errorCode: 'INVALID_QUANTITY',
        errorMessage: 'Quantity must be a positive whole number.',
        items: [],
        subtotal: 0,
        originalSubtotal: 0,
        discountTotal: 0,
        shippingFee: 0,
        codEligible: false,
        codConvenienceFee: 0,
        totalPrepaid: 0,
        totalCod: 0,
      };
    }

    const product = FEATURED_PRODUCTS.find((p) => p.id === reqItem.product_id);
    if (!product) {
      return {
        valid: false,
        errorCode: 'PRODUCT_NOT_FOUND',
        errorMessage: `Product ${reqItem.product_id} could not be found in LookTop catalog.`,
        items: [],
        subtotal: 0,
        originalSubtotal: 0,
        discountTotal: 0,
        shippingFee: 0,
        codEligible: false,
        codConvenienceFee: 0,
        totalPrepaid: 0,
        totalCod: 0,
      };
    }

    const variant =
      product.variants.find((v) => v.id === reqItem.variant_id) ??
      (product.variantId === reqItem.variant_id ? product.variants[0] : undefined);

    if (!variant) {
      return {
        valid: false,
        errorCode: 'VARIANT_NOT_FOUND',
        errorMessage: `Selected variant is not available for ${product.title}.`,
        items: [],
        subtotal: 0,
        originalSubtotal: 0,
        discountTotal: 0,
        shippingFee: 0,
        codEligible: false,
        codConvenienceFee: 0,
        totalPrepaid: 0,
        totalCod: 0,
      };
    }

    if (!product.inStock || variant.inventoryQuantity <= 0) {
      return {
        valid: false,
        errorCode: 'OUT_OF_STOCK',
        errorMessage: `${product.title} (${variant.title}) is currently out of stock.`,
        items: [],
        subtotal: 0,
        originalSubtotal: 0,
        discountTotal: 0,
        shippingFee: 0,
        codEligible: false,
        codConvenienceFee: 0,
        totalPrepaid: 0,
        totalCod: 0,
      };
    }

    if (reqItem.quantity > variant.inventoryQuantity) {
      return {
        valid: false,
        errorCode: 'INSUFFICIENT_INVENTORY',
        errorMessage: `Only ${variant.inventoryQuantity} unit(s) available for ${product.title} (${variant.title}).`,
        items: [],
        subtotal: 0,
        originalSubtotal: 0,
        discountTotal: 0,
        shippingFee: 0,
        codEligible: false,
        codConvenienceFee: 0,
        totalPrepaid: 0,
        totalCod: 0,
      };
    }

    const unitPrice = variant.price;
    const originalUnitPrice = variant.originalPrice ?? product.originalPrice ?? variant.price;
    const discountPercent = computeDiscountPercent(unitPrice, originalUnitPrice);
    const lineTotal = unitPrice * reqItem.quantity;
    const lineSavings = Math.max(0, (originalUnitPrice - unitPrice) * reqItem.quantity);

    validatedItems.push({
      productId: product.id,
      variantId: variant.id,
      handle: product.handle,
      title: product.title,
      variantTitle: variant.title,
      category: product.category,
      image: product.image,
      unitPrice,
      originalUnitPrice,
      discountPercent,
      quantity: reqItem.quantity,
      availableStock: variant.inventoryQuantity,
      lineTotal,
      lineSavings,
    });
  }

  const subtotal = validatedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const originalSubtotal = validatedItems.reduce(
    (sum, item) => sum + item.originalUnitPrice * item.quantity,
    0
  );
  const discountTotal = Math.max(0, originalSubtotal - subtotal);
  const shippingFee =
    subtotal >= POLICIES.shipping.freeShippingThreshold ? 0 : POLICIES.shipping.flatShippingFee;
  const codEligible =
    POLICIES.cashOnDelivery.enabled &&
    subtotal >= POLICIES.cashOnDelivery.minCartValue &&
    subtotal <= POLICIES.cashOnDelivery.maxCartValue;
  const codConvenienceFee = codEligible ? POLICIES.cashOnDelivery.convenienceFee : 0;

  return {
    valid: true,
    items: validatedItems,
    subtotal,
    originalSubtotal,
    discountTotal,
    shippingFee,
    codEligible,
    codConvenienceFee,
    totalPrepaid: subtotal + shippingFee,
    totalCod: subtotal + shippingFee + codConvenienceFee,
  };
}

export function getSupportContactConfig() {
  const rawWhatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/[^0-9]/g, '') ?? '';
  return {
    email: 'support@looktop.in',
    whatsappNumber: rawWhatsapp.length >= 10 ? rawWhatsapp : null,
    hours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
    parentBrand: {
      name: 'OS7',
      url: 'https://os7.in',
    },
  };
}
