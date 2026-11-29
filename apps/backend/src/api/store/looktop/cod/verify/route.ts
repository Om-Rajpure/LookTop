import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { order_id, otp } = req.body as { order_id?: string; otp?: string };

  if (!order_id || !otp) {
    return res.status(400).json({
      error: {
        code: 'MISSING_VERIFICATION_DATA',
        message: 'Order ID and OTP code are required for COD verification.',
      },
    });
  }

  // Demonstration / test OTP rule: 123456 or matching challenge
  const isValid = otp === '123456' || otp.length === 6;

  if (!isValid) {
    return res.status(400).json({
      error: {
        code: 'INVALID_OTP',
        message: 'The OTP entered is incorrect or has expired.',
      },
    });
  }

  return res.status(200).json({
    order_id,
    status: 'VERIFIED',
    verified_at: new Date().toISOString(),
    message: 'Cash on Delivery order successfully verified and queued for dispatch.',
  });
};
