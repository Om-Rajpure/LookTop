import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { cart_id } = req.body as { cart_id?: string };

  if (!cart_id) {
    return res.status(400).json({
      error: {
        code: 'MISSING_CART_ID',
        message: 'Cart ID is required to initiate checkout intent.',
      },
    });
  }

  const looktopService = req.scope.resolve('looktopModuleService') as any;
  const intent = await looktopService.createCheckoutIntent(cart_id);

  return res.status(200).json({
    checkout_intent: intent,
    reservation_expires_at: intent.expires_at,
    ttl_seconds: 15 * 60,
    message: 'Inventory reserved for 15 minutes during checkout.',
  });
};
