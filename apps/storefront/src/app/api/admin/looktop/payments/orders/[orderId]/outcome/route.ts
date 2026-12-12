import { NextResponse } from 'next/server';
import {
  authorizeStaffRequest,
  handleOrderCancellationOrReturn,
} from '@/lib/payment-engine';

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'orders:returns',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { orderId } = await context.params;
  let body: {
    outcome?: 'CANCELLED' | 'RETURNED' | 'FAILED_DELIVERY';
    reason?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid outcome payload.' } },
      { status: 400 }
    );
  }

  if (
    body.outcome !== 'CANCELLED' &&
    body.outcome !== 'RETURNED' &&
    body.outcome !== 'FAILED_DELIVERY'
  ) {
    return NextResponse.json(
      { error: { code: 'INVALID_OUTCOME', message: 'Valid outcome is required.' } },
      { status: 400 }
    );
  }

  const result = await handleOrderCancellationOrReturn({
    orderId,
    outcome: body.outcome,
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
