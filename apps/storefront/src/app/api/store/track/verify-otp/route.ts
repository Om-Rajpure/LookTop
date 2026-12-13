import { NextResponse } from 'next/server';
import {
  GUEST_ORDERS_COOKIE,
  GUEST_VERIFIED_PHONE_COOKIE,
  buildUpdatedGuestOrdersToken,
  createVerifiedGuestPhoneToken,
  normalizeIndianPhone,
  normalizeOrderRef,
  verifyTrackOtpChallenge,
} from '@/lib/guest-order-session';
import {
  findMatchingOrderForGuestOtp,
  getAuthorizedOrderSnapshot,
  listAuthorizedOrdersForCaller,
} from '@/lib/payment-engine';
import {
  isHttpsRequest,
  parseCanonicalIndianMobile,
  validateSameOriginMutation,
} from '@/lib/security-utils';

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  let body: { order_reference?: string; phone?: string; otp?: string };
  try {
    body = (await request.json()) as {
      order_reference?: string;
      phone?: string;
      otp?: string;
    };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid OTP verification payload.' } },
      { status: 400 }
    );
  }

  const orderRef = normalizeOrderRef(body.order_reference || '');
  const parsedPhone = parseCanonicalIndianMobile(body.phone || '');
  const otp = (body.otp || '').trim();

  if (!orderRef || !parsedPhone.ok || !otp) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_FIELDS',
          message: !parsedPhone.ok
            ? parsedPhone.message
            : 'Order reference, 10-digit mobile number, and 6-digit OTP are required.',
        },
      },
      { status: 400 }
    );
  }

  const phone = parsedPhone.mobile10;

  const match = await findMatchingOrderForGuestOtp(orderRef, phone);
  if (!match.matched) {
    return NextResponse.json(
      {
        error: {
          code: 'ORDER_PHONE_MISMATCH',
          message: 'Order reference and mobile number did not match our records.',
        },
      },
      { status: 403 }
    );
  }

  const verified = await verifyTrackOtpChallenge({
    orderNumber: match.orderNumber,
    phone: match.phone,
    otp,
  });

  if (!verified.ok) {
    return NextResponse.json(
      { error: { code: verified.code, message: verified.message } },
      { status: 401 }
    );
  }

  const verifiedPhoneToken = createVerifiedGuestPhoneToken(match.phone, match.orderNumber);
  const auth = { verifiedGuestPhone: match.phone };
  const [orders, selected] = await Promise.all([
    listAuthorizedOrdersForCaller(auth),
    getAuthorizedOrderSnapshot(match.orderNumber, auth),
  ]);

  const guestOrdersToken = await buildUpdatedGuestOrdersToken(
    orders.map((item) => item.order.orderNumber)
  );

  const response = NextResponse.json(
    {
      ok: true,
      verifiedPhone: `••••••${match.phone.slice(-4)}`,
      orders,
      selectedOrder: selected.status === 'OK' ? selected.order : orders[0]?.order ?? null,
      selectedPaymentRequest:
        selected.status === 'OK'
          ? selected.paymentRequests[0] ?? null
          : orders[0]?.paymentRequest ?? null,
      trackingSteps:
        selected.status === 'OK'
          ? selected.trackingSteps
          : orders[0]?.trackingSteps ?? [],
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  const secure = isHttpsRequest(request);
  response.cookies.set(GUEST_VERIFIED_PHONE_COOKIE, verifiedPhoneToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 24 * 60 * 60,
  });
  response.cookies.set(GUEST_ORDERS_COOKIE, guestOrdersToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
