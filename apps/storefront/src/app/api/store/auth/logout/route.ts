import { NextResponse } from 'next/server';
import {
  CUSTOMER_SESSION_COOKIE,
  revokeCurrentCustomerSession,
} from '@/lib/customer-session';
import { GUEST_SID_COOKIE } from '@/lib/customer-data-store';
import {
  GUEST_ORDERS_COOKIE,
  GUEST_VERIFIED_PHONE_COOKIE,
} from '@/lib/guest-order-session';
import { isHttpsRequest, validateSameOriginMutation } from '@/lib/security-utils';

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  await revokeCurrentCustomerSession();

  const secure = isHttpsRequest(request);
  const response = NextResponse.json(
    { loggedOut: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  for (const cookieName of [
    CUSTOMER_SESSION_COOKIE,
    GUEST_ORDERS_COOKIE,
    GUEST_VERIFIED_PHONE_COOKIE,
    GUEST_SID_COOKIE,
  ]) {
    response.cookies.set(cookieName, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });
  }

  return response;
}
