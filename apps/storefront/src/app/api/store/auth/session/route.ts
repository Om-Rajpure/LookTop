import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';

export async function GET() {
  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json(
      { customer: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      customer: {
        id: session.customerId,
        phone: session.phone,
        maskedPhone: session.maskedPhone,
        email: session.email,
        name: session.name,
        phoneVerified: session.phoneVerified,
        hasPassword: session.hasPassword,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
