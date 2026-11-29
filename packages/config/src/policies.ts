/**
 * LookTop Commercial & Operational Policy Defaults
 * Source: LookTop PRD v1.1 & Approved Founder Decisions
 */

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
    convenienceFee: 49, // Non-refundable COD handling fee
    minCartValue: 499, // Orders below this cannot select COD
    maxCartValue: 5000, // Orders above this cannot select COD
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
