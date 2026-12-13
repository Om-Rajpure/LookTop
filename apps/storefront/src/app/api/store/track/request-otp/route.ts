import { NextResponse } from 'next/server';
import {
  createTrackOtpChallenge,
  normalizeIndianPhone,
  normalizeOrderRef,
} from '@/lib/guest-order-session';
import { findMatchingOrderForGuestOtp } from '@/lib/payment-engine';

export async function POST(request: Request) {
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
  const phone = normalizeIndianPhone(body.phone || '');

  if (!orderRef || !/^[6-9][0-9]{9}$/.test(phone)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_INPUT',
          message: 'Enter your LookTop Order Reference (e.g. LT-XXXXXXXX-XXXX) and 10-digit Indian mobile number.',
        },
      },
      { status: 400 }
    );
  }

  const match = await findMatchingOrderForGuestOtp(orderRef, phone);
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
  });

  return NextResponse.json(
    {
      ok: true,
      orderNumber: match.orderNumber,
      maskedPhone: challenge.maskedPhone,
      expiresInMinutes: challenge.expiresInMinutes,
      sandboxOtp: challenge.sandboxOtp,
      message: challenge.sandboxOtp
        ? `Sandbox OTP (${challenge.sandboxOtp}) issued for mobile ${challenge.maskedPhone}. Live SMS gateway not configured in dev.`
        : `A 6-digit verification OTP has been sent to ${challenge.maskedPhone}.`,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
