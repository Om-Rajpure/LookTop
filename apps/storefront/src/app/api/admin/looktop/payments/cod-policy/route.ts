import { NextResponse } from 'next/server';
import {
  authorizeStaffRequest,
  updateCodPolicyConfig,
} from '@/lib/payment-engine';

export async function PUT(request: Request) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'payments:policy',
    requireStepUp: true,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: {
    advanceRefundable?: boolean | null;
    refundConditions?: string;
    customerCancellationPolicy?: string;
    sellerCancellationPolicy?: string;
    failedDeliveryHandling?: string;
    customerUnavailableHandling?: string;
    returnedShipmentHandling?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid policy payload.' } },
      { status: 400 }
    );
  }

  const updated = await updateCodPolicyConfig(
    {
      advanceRefundable:
        typeof body.advanceRefundable === 'boolean' ? body.advanceRefundable : null,
      refundConditions: body.refundConditions?.trim() ?? '',
      customerCancellationPolicy: body.customerCancellationPolicy?.trim() ?? '',
      sellerCancellationPolicy: body.sellerCancellationPolicy?.trim() ?? '',
      failedDeliveryHandling: body.failedDeliveryHandling?.trim() ?? '',
      customerUnavailableHandling: body.customerUnavailableHandling?.trim() ?? '',
      returnedShipmentHandling: body.returnedShipmentHandling?.trim() ?? '',
    },
    auth.staffId,
    auth.activeRole
  );

  return NextResponse.json({ codPolicy: updated });
}
