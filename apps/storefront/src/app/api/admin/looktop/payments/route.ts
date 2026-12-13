import { NextResponse } from 'next/server';
import { roleHasPermission } from '@/lib/admin-rbac';
import {
  authorizeStaffRequest,
  listAllAdminPaymentRecords,
} from '@/lib/payment-engine';

function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return '••••';
  return `••••••${phone.slice(-4)}`;
}

export async function GET(request: Request) {
  const auth = await authorizeStaffRequest(request, {
    requiredPermission: 'payments:read',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const data = await listAllAdminPaymentRecords();
  const canViewPii = roleHasPermission(auth.activeRole, 'customers:pii');
  const canManagePolicy = roleHasPermission(auth.activeRole, 'payments:policy');

  return NextResponse.json({
    orders: canViewPii
      ? data.orders
      : data.orders.map((ord) => ({
          ...ord,
          customerEmail: ord.customerEmail ? '•••@•••' : null,
          customerPhone: maskPhone(ord.customerPhone),
          shippingAddress: {
            ...ord.shippingAddress,
            phone: maskPhone(ord.shippingAddress.phone),
            addressLine: '[Restricted to Admin]',
          },
        })),
    paymentRequests: data.paymentRequests,
    ledger: data.ledger,
    auditEvents: data.auditEvents,
    codPolicy: data.codPolicy,
    beneficiary: canManagePolicy
      ? data.beneficiary
      : {
          ...data.beneficiary,
          bankDetails: null,
        },
  });
}
