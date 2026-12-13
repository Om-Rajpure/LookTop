import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { hasVerifiedInternalBffAccess } from '../../../../../lib/internal-auth';

interface WishlistRecord {
  id: string;
  customer_id: string;
  product_id: string;
  variant_id: string | null;
  added_at: string | Date;
}

interface LookTopWishlistService {
  listCustomerWishlists: (filters: { customer_id: string }) => Promise<WishlistRecord[]>;
  createCustomerWishlists: (data: {
    customer_id: string;
    product_id: string;
    variant_id: string | null;
    added_at: Date;
  }) => Promise<WishlistRecord>;
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const actorId = (req as { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  const headerId = hasVerifiedInternalBffAccess(req) ? req.headers['x-looktop-customer-id'] : undefined;
  const customerId = actorId || (typeof headerId === 'string' ? headerId.trim() : '');

  if (!customerId) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Customer authentication is required to merge guest wishlist.',
      },
    });
  }

  const { items: guestItems } = req.body as {
    items?: Array<{ product_id: string; variant_id?: string | null }>;
  };

  if (!Array.isArray(guestItems)) {
    return res.status(400).json({
      error: {
        code: 'INVALID_ITEMS',
        message: 'Guest wishlist items array is required.',
      },
    });
  }

  const looktopService = req.scope.resolve('looktopModuleService') as LookTopWishlistService;
  const existing = await looktopService.listCustomerWishlists({ customer_id: customerId });
  const existingProductIds = new Set(existing.map((entry) => entry.product_id));

  for (const guestItem of guestItems) {
    if (!guestItem?.product_id || existingProductIds.has(guestItem.product_id)) {
      continue;
    }
    existingProductIds.add(guestItem.product_id);
    await looktopService.createCustomerWishlists({
      customer_id: customerId,
      product_id: guestItem.product_id,
      variant_id: guestItem.variant_id ?? null,
      added_at: new Date(),
    });
  }

  const merged = await looktopService.listCustomerWishlists({ customer_id: customerId });
  return res.status(200).json({
    customer_id: customerId,
    items: merged,
  });
};
