import { NextResponse } from 'next/server';
import {
  verifyPaymentAuthoritatively,
  verifyWebhookSignature,
} from '@/lib/payment-engine';

interface WebhookPayload {
  event_id?: string;
  payment_request_id?: string;
  order_id?: string;
  utr?: string;
  amount_inr?: number;
  beneficiary_ref?: string;
  direction?: 'CREDIT' | 'DEBIT';
  status?: 'SUCCESS' | 'FAILED';
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-looktop-signature');

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_WEBHOOK_SIGNATURE',
          message: 'Webhook signature missing or invalid.',
        },
      },
      { status: 401 }
    );
  }

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid webhook JSON.' } },
      { status: 400 }
    );
  }

  if (!payload.event_id || !payload.utr || typeof payload.amount_inr !== 'number') {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_WEBHOOK_FIELDS',
          message: 'event_id, utr, and amount_inr are required.',
        },
      },
      { status: 400 }
    );
  }

  const result = await verifyPaymentAuthoritatively({
    paymentRequestId: payload.payment_request_id,
    orderId: payload.order_id,
    utr: payload.utr,
    amountInr: payload.amount_inr,
    beneficiaryRef: payload.beneficiary_ref ?? null,
    direction: payload.direction === 'DEBIT' ? 'DEBIT' : 'CREDIT',
    status: payload.status === 'FAILED' ? 'FAILED' : 'SUCCESS',
    source: 'WEBHOOK',
    actorId: 'authorized_webhook',
    actorRole: 'SYSTEM_WEBHOOK',
    webhookEventId: payload.event_id,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status }
    );
  }

  return NextResponse.json(result);
}
