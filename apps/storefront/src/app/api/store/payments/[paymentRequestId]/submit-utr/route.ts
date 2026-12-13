import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import {
  getAuthorizedGuestOrderRefs,
  getVerifiedGuestTrackingPhone,
} from '@/lib/guest-order-session';
import { submitCustomerPaymentProof } from '@/lib/payment-engine';
import { checkSlidingWindowRateLimit } from '@/lib/rate-limit';
import { extractClientIp, validateSameOriginMutation } from '@/lib/security-utils';

export async function POST(
  request: Request,
  context: { params: Promise<{ paymentRequestId: string }> }
) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  const ip = extractClientIp(request);
  const rl = checkSlidingWindowRateLimit(`submit_utr:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many payment verification submissions. Please wait a few minutes.',
        },
      },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const { paymentRequestId } = await context.params;
  if (!paymentRequestId || paymentRequestId.length > 100) {
    return NextResponse.json(
      { error: { code: 'INVALID_PAYMENT_REQUEST', message: 'Invalid payment request ID.' } },
      { status: 400 }
    );
  }

  let body: { utr?: string; screenshot_data_url?: string | null };
  try {
    body = (await request.json()) as {
      utr?: string;
      screenshot_data_url?: string | null;
    };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid UTR payload.' } },
      { status: 400 }
    );
  }

  const [session, verifiedGuestPhone, guestOrderRefs] = await Promise.all([
    getAuthenticatedCustomerSession(),
    getVerifiedGuestTrackingPhone(),
    getAuthorizedGuestOrderRefs(),
  ]);

  if (!session && !verifiedGuestPhone && guestOrderRefs.length === 0) {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED_PAYMENT_SUBMISSION',
          message:
            'Your checkout session could not be verified. Place the order from this browser or verify your mobile number on Track Order.',
        },
      },
      { status: 403 }
    );
  }

  const result = await submitCustomerPaymentProof({
    paymentRequestId,
    utr: body.utr ?? '',
    screenshotDataUrl: body.screenshot_data_url ?? null,
    callerAuth: {
      customerId: session?.customerId ?? null,
      customerEmail: session?.email ?? null,
      verifiedCustomerPhone: session?.verifiedPhone ?? null,
      verifiedGuestPhone,
      guestOrderRefs,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status }
    );
  }

  return NextResponse.json({
    order: result.order,
    paymentRequest: result.paymentRequest,
    message:
      'UTR submitted. Payment is under verification and will confirm once the bank credit is matched.',
  });
}
