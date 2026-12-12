import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';

export async function GET() {
  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json({ customer: null }, { status: 200 });
  }

  return NextResponse.json({
    customer: {
      id: session.customerId,
      email: session.email,
      name: session.name,
    },
  });
}
