import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { hasVerifiedInternalBffAccess } from '../../../../lib/internal-auth';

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
  deleteCustomerWishlists: (ids: string[]) => Promise<void>;
}

function resolveAuthenticatedCustomerId(req: MedusaRequest): string | null {
  const actorId = (req as { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (actorId) return actorId;

  // Accept internal BFF header ONLY when verified with LOOKTOP_INTERNAL_API_SECRET
  if (!hasVerifiedInternalBffAccess(req)) {
    return null;
  }
  const customerIdHeader = req.headers['x-looktop-customer-id'];
  if (typeof customerIdHeader === 'string' && customerIdHeader.trim().length > 0) {
    return customerIdHeader.trim();
  }
  return null;
}

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const customerId = resolveAuthenticatedCustomerId(req);
  if (!customerId) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Customer authentication is required to access account wishlist.',
      },
    });
  }

  const looktopService = req.scope.resolve('looktopModuleService') as LookTopWishlistService;
  const items = await looktopService.listCustomerWishlists({ customer_id: customerId });

  return res.status(200).json({
    customer_id: customerId,
    items,
  });
};

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const customerId = resolveAuthenticatedCustomerId(req);
  if (!customerId) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Customer authentication is required to update account wishlist.',
      },
    });
  }

  const { product_id, variant_id } = req.body as {
    product_id?: string;
    variant_id?: string;
  };

  if (!product_id || typeof product_id !== 'string') {
    return res.status(400).json({
      error: {
        code: 'MISSING_PRODUCT_ID',
        message: 'A valid product_id is required.',
      },
    });
  }

  const looktopService = req.scope.resolve('looktopModuleService') as LookTopWishlistService;
  const existing = await looktopService.listCustomerWishlists({ customer_id: customerId });
  const duplicate = existing.find((entry) => entry.product_id === product_id);

  if (!duplicate) {
    await looktopService.createCustomerWishlists({
      customer_id: customerId,
      product_id,
      variant_id: variant_id ?? null,
      added_at: new Date(),
    });
  }

  const items = await looktopService.listCustomerWishlists({ customer_id: customerId });
  return res.status(200).json({
    customer_id: customerId,
    items,
  });
};

export const DELETE = async (req: MedusaRequest, res: MedusaResponse) => {
  const customerId = resolveAuthenticatedCustomerId(req);
  if (!customerId) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Customer authentication is required to remove wishlist items.',
      },
    });
  }

  const { product_id } = (req.body || req.query) as { product_id?: string };
  if (!product_id || typeof product_id !== 'string') {
    return res.status(400).json({
      error: {
        code: 'MISSING_PRODUCT_ID',
        message: 'A valid product_id is required.',
      },
    });
  }

  const looktopService = req.scope.resolve('looktopModuleService') as LookTopWishlistService;
  const existing = await looktopService.listCustomerWishlists({ customer_id: customerId });
  const matchingIds = existing
    .filter((entry) => entry.product_id === product_id)
    .map((entry) => entry.id);

  if (matchingIds.length > 0) {
    await looktopService.deleteCustomerWishlists(matchingIds);
  }

  const items = await looktopService.listCustomerWishlists({ customer_id: customerId });
  return res.status(200).json({
    customer_id: customerId,
    items,
  });
};
