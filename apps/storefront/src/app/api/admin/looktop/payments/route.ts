import { NextResponse } from 'next/server';
import {
  authorizeStaffRequest,
  listAllAdminPaymentRecords,
} from '@/lib/payment-engine';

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
  return NextResponse.json(data);
}
