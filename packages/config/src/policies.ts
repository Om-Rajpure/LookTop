/**
 * LookTop Commercial & Operational Policy Defaults
 * Source: LookTop PRD v1.1, Approved Founder Decisions & Direct UPI/COD Advance Architecture
 */

export const PAYMENT_STATUSES = [
  'CREATED',
  'PENDING_PAYMENT',
  'PAYMENT_SUBMITTED',
  'UNDER_VERIFICATION',
  'PAID',
  'PARTIALLY_PAID',
  'PAYMENT_FAILED',
  'EXPIRED',
  'REFUND_PENDING',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = [
  'UPI_FULL',
  'BANK_TRANSFER',
  'COD_ADVANCE',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const POLICIES = {
  currency: 'INR',
  currencySymbol: '₹',

  shipping: {
    freeShippingThreshold: 999, // INR
    flatShippingFee: 79, // INR for orders under threshold
    estimatedDeliveryDaysMin: 3,
    estimatedDeliveryDaysMax: 6,
  },

  cashOnDelivery: {
    enabled: true,
    convenienceFee: 49, // Legacy surcharge baseline (kept for backward compatibility)
    advanceAmount: 100, // Fixed ₹100 online advance per order, deducted from final COD payable
    minCartValue: 499, // Orders below this cannot select COD
    maxCartValue: 100000, // Upper limit with mandatory ₹100 online advance
    otpVerificationRequired: true,
    otpTimeoutSeconds: 600, // 10 minutes
  },

  checkout: {
    inventoryReservationTTLMinutes: 15, // 15-minute reservation during checkout intent
    guestCheckoutAllowed: true,
  },

  returns: {
    windowDays: 7,
    conditions: 'Unworn, unwashed, with all original tags and packaging intact.',
    reversePickupFee: 0, // Free reverse pickup for valid returns/exchanges
  },

  tax: {
    pricesInclusiveOfGST: true, // Display prices always include GST
  },
} as const;
