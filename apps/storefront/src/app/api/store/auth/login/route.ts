import { NextResponse } from 'next/server';
import { authenticateCustomerWithPassword } from '@/lib/customer-auth';
import {
  GUEST_SID_COOKIE,
  mergeGuestCartIntoCustomer,
  verifySignedGuestSidToken,
} from '@/lib/customer-data-store';
import {
  CUSTOMER_SESSION_COOKIE,
  getAuthenticatedCustomerSession,
} from '@/lib/customer-session';
import {
  isHttpsRequest,
  parseCookieValue,
  validateSameOriginMutation,
} from '@/lib/security-utils';
import { mergeCustomerWishlistItems } from '@/lib/wishlist-store';

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  let body: {
    phone?: string;
    password?: string;
    guestWishlist?: Array<{ product_id: string; variant_id?: string }>;
    guestCart?: Array<{ product_id: string; variant_id: string; quantity: number }>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid login payload.' } },
      { status: 400 }
    );
  }

  const existingSession = await getAuthenticatedCustomerSession();
  const res = await authenticateCustomerWithPassword({
    phoneRaw: body.phone ?? '',
    password: body.password ?? '',
    previousSid: existingSession?.sessionId ?? null,
  });

  if (!res.ok) {
    const errRes = NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status, headers: { 'Cache-Control': 'no-store' } }
    );
    if (res.retryAfterSeconds) {
      errRes.headers.set('Retry-After', String(res.retryAfterSeconds));
    }
    return errRes;
  }

  const guestSid = verifySignedGuestSidToken(
    parseCookieValue(request.headers.get('cookie'), GUEST_SID_COOKIE)
  );

  const [wishlistItems, cartItems] = await Promise.all([
    mergeCustomerWishlistItems(
      res.customer.id,
      Array.isArray(body.guestWishlist)
        ? body.guestWishlist.map((w) => ({
            productId: w.product_id,
            variantId: w.variant_id,
          }))
        : []
    ),
    mergeGuestCartIntoCustomer({
      customerId: res.customer.id,
      guestSid,
      clientItems: Array.isArray(body.guestCart)
        ? body.guestCart.map((c) => ({
            productId: c.product_id,
            variantId: c.variant_id,
            quantity: c.quantity,
          }))
        : [],
    }),
  ]);

  const secure = isHttpsRequest(request);
  const response = NextResponse.json(
    {
      customer: res.customer,
      wishlistItems,
      cartItems,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  response.cookies.set(CUSTOMER_SESSION_COOKIE, res.sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
