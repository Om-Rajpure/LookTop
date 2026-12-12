import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { POLICIES } from '@looktop/config';

interface CheckoutIntentItemInput {
  product_id: string;
  variant_id: string;
  quantity: number;
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { cart_id, items } = req.body as {
    cart_id?: string;
    items?: CheckoutIntentItemInput[];
  };

  if (!cart_id) {
    return res.status(400).json({
      error: {
        code: 'MISSING_CART_ID',
        message: 'Cart ID is required to initiate checkout intent.',
      },
    });
  }

  if (Array.isArray(items)) {
    for (const item of items) {
      if (!item.product_id || !item.variant_id || !Number.isInteger(item.quantity) || item.quantity < 1) {
        return res.status(400).json({
          error: {
            code: 'INVALID_CART_ITEM',
            message: 'Each item must include a valid product_id, variant_id, and positive integer quantity.',
          },
        });
      }
    }
  }

  const looktopService = req.scope.resolve('looktopModuleService') as {
    createCheckoutIntent: (cartId: string) => Promise<{ expires_at: Date | string }>;
  };
  const intent = await looktopService.createCheckoutIntent(cart_id);

  return res.status(200).json({
    checkout_intent: intent,
    reservation_expires_at: intent.expires_at,
    ttl_seconds: POLICIES.checkout.inventoryReservationTTLMinutes * 60,
    message: `Inventory reserved for ${POLICIES.checkout.inventoryReservationTTLMinutes} minutes during checkout.`,
  });
};
