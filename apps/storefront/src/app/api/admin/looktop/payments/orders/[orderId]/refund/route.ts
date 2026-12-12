import { NextResponse } from 'next/server';
import { authorizeStaffRequest, confirmRefundByAdmin } from '@/lib/payment-engine';

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'payments:refund',
    requireStepUp: true,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { orderId } = await context.params;
  let body: { refund_amount_inr?: number; refund_utr?: string; reason?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid refund payload.' } },
      { status: 400 }
    );
  }

  if (typeof body.refund_amount_inr !== 'number' || !body.refund_utr) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_FIELDS',
          message: 'refund_amount_inr and refund_utr are required.',
        },
      },
      { status: 400 }
    );
  }

  const result = await confirmRefundByAdmin({
    orderId,
    refundAmountInr: body.refund_amount_inr,
    refundUtr: body.refund_utr,
    reason: body.reason ?? '',
    actorId: auth.staffId,
    actorRole: auth.activeRole,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status }
    );
  }

  return NextResponse.json(result);
}
