import { NextResponse } from 'next/server';
import {
  authorizeStaffRequest,
  verifyPaymentAuthoritatively,
} from '@/lib/payment-engine';

export async function POST(
  request: Request,
  context: { params: Promise<{ paymentRequestId: string }> }
) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'payments:verify',
    requireStepUp: true,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { paymentRequestId } = await context.params;
  let body: {
    utr?: string;
    amount_inr?: number;
    source?: 'ADMIN_MANUAL' | 'STATEMENT_RECONCILIATION';
    allow_partial?: boolean;
    idempotency_key?: string;
    note?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid verification payload.' } },
      { status: 400 }
    );
  }

  if (typeof body.amount_inr !== 'number' || !body.utr) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_FIELDS',
          message: 'utr and numeric amount_inr are required for payment verification.',
        },
      },
      { status: 400 }
    );
  }

  const headerIdemp = request.headers.get('idempotency-key')?.trim();
  const idempotencyKey = headerIdemp || body.idempotency_key?.trim() || null;

  const result = await verifyPaymentAuthoritatively({
    paymentRequestId,
    utr: body.utr,
    amountInr: body.amount_inr,
    direction: 'CREDIT',
    status: 'SUCCESS',
    source:
      body.source === 'STATEMENT_RECONCILIATION'
        ? 'STATEMENT_RECONCILIATION'
        : 'ADMIN_MANUAL',
    actorId: auth.staffId,
    actorRole: auth.activeRole,
    idempotencyKey,
    allowPartial: body.allow_partial === true,
    note: body.note ?? null,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status }
    );
  }

  return NextResponse.json(result);
}
