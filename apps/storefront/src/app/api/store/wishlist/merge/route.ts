import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import { validateSameOriginMutation } from '@/lib/security-utils';
import { mergeCustomerWishlistItems } from '@/lib/wishlist-store';

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }
  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  let body: { items?: Array<{ product_id: string; variant_id?: string }> };
  try {
    body = (await request.json()) as {
      items?: Array<{ product_id: string; variant_id?: string }>;
    };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid JSON payload.' } },
      { status: 400 }
    );
  }

  const items = await mergeCustomerWishlistItems(
    session.customerId,
    Array.isArray(body.items)
      ? body.items.map((item) => ({
          productId: item.product_id,
          variantId: item.variant_id,
        }))
      : []
  );

  return NextResponse.json({ customer_id: session.customerId, items });
}
