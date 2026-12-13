import { NextResponse } from 'next/server';
import {
  createTrackOtpChallenge,
  normalizeOrderRef,
} from '@/lib/guest-order-session';
import { findMatchingOrderForGuestOtp } from '@/lib/payment-engine';
import {
  extractClientIp,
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

  let body: { order_reference?: string; phone?: string };
  try {
    body = (await request.json()) as { order_reference?: string; phone?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid OTP request payload.' } },
      { status: 400 }
    );
  }

  const orderRef = normalizeOrderRef(body.order_reference || '');
  const parsedPhone = parseCanonicalIndianMobile(body.phone || '');

  if (!orderRef || !parsedPhone.ok) {
    return NextResponse.json(
      {
        error: {
          code: parsedPhone.ok ? 'INVALID_ORDER_REF' : parsedPhone.code,
          message: parsedPhone.ok
            ? 'Enter your LookTop Order Reference (e.g. LT-XXXXXXXX-XXXX).'
            : parsedPhone.message,
        },
      },
      { status: 400 }
    );
  }

  const match = await findMatchingOrderForGuestOtp(orderRef, parsedPhone.mobile10);
  if (!match.matched) {
    return NextResponse.json(
      {
        error: {
          code: 'ORDER_PHONE_MISMATCH',
          message: 'Order reference and mobile number did not match an existing LookTop order.',
        },
      },
      { status: 403 }
    );
  }

  const challenge = await createTrackOtpChallenge({
    orderNumber: match.orderNumber,
    phone: match.phone,
    ipAddress: extractClientIp(request),
  });

  if (!challenge.ok) {
    const errRes = NextResponse.json(
      { error: { code: challenge.code, message: challenge.message } },
      { status: challenge.status, headers: { 'Cache-Control': 'no-store' } }
    );
    if (challenge.retryAfterSeconds) {
      errRes.headers.set('Retry-After', String(challenge.retryAfterSeconds));
    }
    return errRes;
  }

  return NextResponse.json(
    {
      ok: true,
      orderNumber: match.orderNumber,
      maskedPhone: challenge.maskedPhone,
      expiresInSeconds: challenge.expiresInSeconds,
      expiresInMinutes: challenge.expiresInMinutes,
      retryAfterSeconds: challenge.retryAfterSeconds,
      message: `A 6-digit verification OTP has been sent to ${challenge.maskedPhone} (valid for ${challenge.expiresInMinutes} minutes).`,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
