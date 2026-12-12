import { NextResponse } from 'next/server';
import {
  authorizeStaffRequest,
  requestPaymentInfoByAdmin,
} from '@/lib/payment-engine';

export async function POST(
  request: Request,
  context: { params: Promise<{ paymentRequestId: string }> }
) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'payments:verify',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { paymentRequestId } = await context.params;
  let body: { message?: string };
  try {
    body = (await request.json()) as { message?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid payload.' } },
      { status: 400 }
    );
  }

  const result = await requestPaymentInfoByAdmin({
    paymentRequestId,
    message: body.message ?? '',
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
