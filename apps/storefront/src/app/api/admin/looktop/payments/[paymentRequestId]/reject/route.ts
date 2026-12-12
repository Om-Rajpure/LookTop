import { NextResponse } from 'next/server';
import { authorizeStaffRequest, rejectPaymentByAdmin } from '@/lib/payment-engine';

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
  let body: { reason?: string };
  try {
    body = (await request.json()) as { reason?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid rejection payload.' } },
      { status: 400 }
    );
  }

  const result = await rejectPaymentByAdmin({
    paymentRequestId,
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
