import { NextResponse } from 'next/server';
import {
  GUEST_SID_COOKIE,
  getCartForOwner,
  getOrResolveGuestSid,
  setCartForOwner,
} from '@/lib/customer-data-store';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import { isHttpsRequest, validateSameOriginMutation } from '@/lib/security-utils';

function attachGuestCookieIfNeeded(
  response: NextResponse,
  signedToken: string | null,
  secure: boolean
) {
  if (!signedToken) return;
  response.cookies.set(GUEST_SID_COOKIE, signedToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
}

export async function GET(request: Request) {
  const session = await getAuthenticatedCustomerSession();
  if (session) {
    const items = await getCartForOwner(session.customerId);
    return NextResponse.json(
      { scope: 'customer', items },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { sid, signedToken } = await getOrResolveGuestSid();
  const items = await getCartForOwner(sid);
  const res = NextResponse.json(
    { scope: 'guest', items },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  attachGuestCookieIfNeeded(res, signedToken, isHttpsRequest(request));
  return res;
}

export async function PUT(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  let body: { items?: Array<{ product_id: string; variant_id: string; quantity: number }> };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid cart payload.' } },
      { status: 400 }
    );
  }

  const incoming = Array.isArray(body.items)
    ? body.items.slice(0, 50).map((i) => ({
        productId: i.product_id,
        variantId: i.variant_id,
        quantity: i.quantity,
      }))
    : [];

  const session = await getAuthenticatedCustomerSession();
  if (session) {
    const items = await setCartForOwner(session.customerId, incoming);
    return NextResponse.json({ scope: 'customer', items });
  }

  const { sid, signedToken } = await getOrResolveGuestSid();
  const items = await setCartForOwner(sid, incoming);
  const res = NextResponse.json({ scope: 'guest', items });
  attachGuestCookieIfNeeded(res, signedToken, isHttpsRequest(request));
  return res;
}

export async function DELETE(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  const session = await getAuthenticatedCustomerSession();
  if (session) {
    await setCartForOwner(session.customerId, []);
    return NextResponse.json({ scope: 'customer', items: [] });
  }

  const { sid, signedToken } = await getOrResolveGuestSid();
  await setCartForOwner(sid, []);
  const res = NextResponse.json({ scope: 'guest', items: [] });
  attachGuestCookieIfNeeded(res, signedToken, isHttpsRequest(request));
  return res;
}
