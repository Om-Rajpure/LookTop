import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';

/**
 * Legacy COD OTP endpoint deprecated in favor of Storefront BFF verified ₹100 COD advance
 * and verified OTP challenge pipeline (/api/store/track/verify-otp).
 * Never accepts arbitrary 6-digit strings or hardcoded '123456' test codes.
 */
export const POST = async (_req: MedusaRequest, res: MedusaResponse) => {
  return res.status(410).json({
    error: {
      code: 'ENDPOINT_DEPRECATED',
      message:
        'COD orders require ₹100 advance UPI payment verification via /api/store/orders.',
    },
  });
};
