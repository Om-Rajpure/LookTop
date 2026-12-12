import { NextResponse } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin-auth';
import { listAllAdminPaymentRecords } from '@/lib/payment-engine';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'orders:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get('status')?.toUpperCase() || 'ALL';
  const data = await listAllAdminPaymentRecords();

  const orders =
    statusFilter === 'ALL'
      ? data.orders
      : statusFilter === 'RETURNS'
      ? data.orders.filter(
          (o) =>
            o.orderStatus === 'RETURNED' ||
            o.paymentStatus === 'REFUND_PENDING' ||
            o.paymentStatus === 'PARTIALLY_REFUNDED' ||
            o.paymentStatus === 'REFUNDED'
        )
      : data.orders.filter((o) => o.orderStatus === statusFilter);

  return NextResponse.json({
    orders,
    paymentRequests: data.paymentRequests,
    ledger: data.ledger,
    auditEvents: data.auditEvents,
  });
}
