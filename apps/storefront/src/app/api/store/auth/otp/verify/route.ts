import { NextResponse } from 'next/server';
import { authenticateCustomerWithVerifiedOtp } from '@/lib/customer-auth';
import {
  GUEST_SID_COOKIE,
  mergeGuestCartIntoCustomer,
  verifySignedGuestSidToken,
} from '@/lib/customer-data-store';
import {
  CUSTOMER_SESSION_COOKIE,
  getAuthenticatedCustomerSession,
} from '@/lib/customer-session';
import { verifyOtpChallenge } from '@/lib/otp-service';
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
    otp?: string;
    mode?: 'LOGIN' | 'REGISTER';
    name?: string;
    email?: string;
    password?: string;
    guestWishlist?: Array<{ product_id: string; variant_id?: string }>;
    guestCart?: Array<{ product_id: string; variant_id: string; quantity: number }>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid verification payload.' } },
      { status: 400 }
    );
  }

  const mode = body.mode === 'REGISTER' ? 'REGISTER' : 'LOGIN';
  const otpCheck = await verifyOtpChallenge({
    phoneRaw: body.phone ?? '',
    purpose: mode === 'REGISTER' ? 'CUSTOMER_REGISTER' : 'CUSTOMER_LOGIN',
    otp: body.otp ?? '',
  });

  if (!otpCheck.ok) {
    return NextResponse.json(
      { error: { code: otpCheck.code, message: otpCheck.message } },
      { status: otpCheck.status, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const existingSession = await getAuthenticatedCustomerSession();
  const authRes = await authenticateCustomerWithVerifiedOtp({
    phone10: otpCheck.phone10,
    mode,
    name: body.name,
    email: body.email,
    password: body.password,
    previousSid: existingSession?.sessionId ?? null,
  });

  if (!authRes.ok) {
    return NextResponse.json(
      { error: { code: authRes.code, message: authRes.message } },
      { status: authRes.status, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const guestSid = verifySignedGuestSidToken(
    parseCookieValue(request.headers.get('cookie'), GUEST_SID_COOKIE)
  );

  const [wishlistItems, cartItems] = await Promise.all([
    mergeCustomerWishlistItems(
      authRes.customer.id,
      Array.isArray(body.guestWishlist)
        ? body.guestWishlist.map((w) => ({
            productId: w.product_id,
            variantId: w.variant_id,
          }))
        : []
    ),
    mergeGuestCartIntoCustomer({
      customerId: authRes.customer.id,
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
      customer: authRes.customer,
      wishlistItems,
      cartItems,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  response.cookies.set(CUSTOMER_SESSION_COOKIE, authRes.sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
