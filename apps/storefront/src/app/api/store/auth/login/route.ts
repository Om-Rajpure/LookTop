import { NextResponse } from 'next/server';
import {
  CUSTOMER_SESSION_COOKIE,
  createSignedSessionToken,
  deriveCustomerIdFromEmail,
} from '@/lib/customer-session';
import { getVerifiedGuestTrackingPhone } from '@/lib/guest-order-session';

export async function POST(request: Request) {
  let body: { email?: string; name?: string };
  try {
    body = (await request.json()) as { email?: string; name?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid login payload.' } },
      { status: 400 }
    );
  }

  const email = body.email?.trim().toLowerCase() ?? '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: { code: 'INVALID_EMAIL', message: 'Please enter a valid email address.' } },
      { status: 400 }
    );
  }

  const defaultName = email.split('@')[0].replace(/[._-]+/g, ' ');
  const name = (body.name?.trim() || defaultName || 'LookTop Customer').slice(0, 80);
  const customerId = deriveCustomerIdFromEmail(email);
  const verifiedPhone = await getVerifiedGuestTrackingPhone();

  const token = createSignedSessionToken({
    customerId,
    email,
    name,
    verifiedPhone,
  });
  const response = NextResponse.json({
    customer: {
      id: customerId,
      email,
      name,
      verifiedPhone,
    },
  });

  response.cookies.set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
