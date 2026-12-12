import { NextResponse } from 'next/server';
import type { OrderStatus } from '@looktop/config';
import { authorizeAdminRequest, extractClientIp, recordAdminAuditEvent } from '@/lib/admin-auth';
import { updateOrderFulfilmentStatus } from '@/lib/payment-engine';

const FULFILMENT_STATUSES: OrderStatus[] = [
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  let body: {
    nextStatus?: OrderStatus;
    courierPartner?: string;
    trackingNumber?: string;
    note?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid fulfilment payload.' } },
      { status: 400 }
    );
  }

  const nextStatus = body.nextStatus;
  if (!nextStatus || !FULFILMENT_STATUSES.includes(nextStatus)) {
    return NextResponse.json(
      { error: { code: 'INVALID_STATUS', message: 'Valid fulfilment target status is required.' } },
      { status: 400 }
    );
  }

  const requiredPermission =
    nextStatus === 'PROCESSING' || nextStatus === 'PACKED'
      ? 'orders:fulfil'
      : 'orders:delivery';

  const auth = await authorizeAdminRequest(request, { requiredPermission });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { orderId } = await context.params;
  const res = await updateOrderFulfilmentStatus({
    orderId,
    nextStatus,
    courierPartner: body.courierPartner,
    trackingNumber: body.trackingNumber,
    note: body.note,
    actorId: auth.context.staffId,
    actorRole: auth.context.activeRole,
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  await recordAdminAuditEvent({
    actorStaffId: auth.context.staffId,
    actorEmail: auth.context.email,
    actorRole: auth.context.activeRole,
    action: 'ORDER_FULFILMENT_UPDATED',
    targetType: 'ORDER',
    targetId: res.order.id,
    previousValue: null,
    updatedValue: {
      orderNumber: res.order.orderNumber,
      orderStatus: res.order.orderStatus,
      trackingNumber: res.order.trackingNumber ?? null,
    },
    ipAddress: extractClientIp(request),
  });

  return NextResponse.json({ order: res.order });
}
