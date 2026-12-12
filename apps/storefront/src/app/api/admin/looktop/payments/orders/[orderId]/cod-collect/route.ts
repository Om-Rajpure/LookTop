import { NextResponse } from 'next/server';
import {
  authorizeStaffRequest,
  recordCodDeliveryCollection,
} from '@/lib/payment-engine';

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'payments:cod_collect',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { orderId } = await context.params;
  let body: { collected_amount_inr?: number; collection_ref?: string };
  try {
    body = (await request.json()) as {
      collected_amount_inr?: number;
      collection_ref?: string;
    };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid COD collection payload.' } },
      { status: 400 }
    );
  }

  if (typeof body.collected_amount_inr !== 'number') {
    return NextResponse.json(
      {
        error: {
          code: 'AMOUNT_REQUIRED',
          message: 'collected_amount_inr is required.',
        },
      },
      { status: 400 }
    );
  }

  const result = await recordCodDeliveryCollection({
    orderId,
    collectedAmountInr: body.collected_amount_inr,
    collectionRef: body.collection_ref ?? null,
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
