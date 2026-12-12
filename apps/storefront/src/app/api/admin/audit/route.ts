import { NextResponse } from 'next/server';
import { authorizeAdminRequest, listAdminAuditLogs } from '@/lib/admin-auth';
import { listAllAdminPaymentRecords } from '@/lib/payment-engine';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'audit:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const [securityLogs, paymentData] = await Promise.all([
    listAdminAuditLogs(200),
    listAllAdminPaymentRecords(),
  ]);

  return NextResponse.json({
    securityLogs,
    paymentAuditEvents: paymentData.auditEvents.slice(0, 100),
  });
}
