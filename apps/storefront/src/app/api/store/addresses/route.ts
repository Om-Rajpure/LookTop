import { NextResponse } from 'next/server';
import {
  deleteSavedAddress,
  listSavedAddresses,
  saveCustomerAddress,
} from '@/lib/customer-data-store';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import { validateSameOriginMutation } from '@/lib/security-utils';

export async function GET() {
  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  const addresses = await listSavedAddresses(session.customerId);
  return NextResponse.json(
    { addresses },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  let body: {
    label?: string;
    fullName?: string;
    phone?: string;
    addressLine?: string;
    city?: string;
    state?: string;
    pincode?: string;
    isDefault?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid address payload.' } },
      { status: 400 }
    );
  }

  const result = await saveCustomerAddress(session.customerId, {
    label: body.label,
    fullName: body.fullName ?? '',
    phone: body.phone ?? '',
    addressLine: body.addressLine ?? '',
    city: body.city ?? '',
    state: body.state ?? '',
    pincode: body.pincode ?? '',
    isDefault: body.isDefault,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: 400 }
    );
  }

  return NextResponse.json({ addresses: result.addresses }, { status: 201 });
}

export async function DELETE(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  let body: { addressId?: string };
  try {
    body = (await request.json()) as { addressId?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid address ID.' } },
      { status: 400 }
    );
  }

  if (!body.addressId) {
    return NextResponse.json(
      { error: { code: 'ADDRESS_ID_REQUIRED', message: 'addressId is required.' } },
      { status: 400 }
    );
  }

  const addresses = await deleteSavedAddress(session.customerId, body.addressId);
  return NextResponse.json({ addresses });
}
