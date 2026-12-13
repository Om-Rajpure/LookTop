import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import { validateSameOriginMutation } from '@/lib/security-utils';
import {
  addCustomerWishlistItem,
  getCustomerWishlist,
  removeCustomerWishlistItem,
} from '@/lib/wishlist-store';

export async function GET() {
  const session = await getAuthenticatedCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } },
      { status: 401 }
    );
  }

  const items = await getCustomerWishlist(session.customerId);
  return NextResponse.json({ customer_id: session.customerId, items });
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

  let body: { product_id?: string; variant_id?: string };
  try {
    body = (await request.json()) as { product_id?: string; variant_id?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid JSON payload.' } },
      { status: 400 }
    );
  }

  if (!body.product_id) {
    return NextResponse.json(
      { error: { code: 'MISSING_PRODUCT_ID', message: 'product_id is required.' } },
      { status: 400 }
    );
  }

  try {
    const items = await addCustomerWishlistItem(
      session.customerId,
      body.product_id,
      body.variant_id
    );
    return NextResponse.json({ customer_id: session.customerId, items });
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_PRODUCT_ID', message: 'Product not found in LookTop catalog.' } },
      { status: 400 }
    );
  }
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

  let body: { product_id?: string };
  try {
    body = (await request.json()) as { product_id?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid JSON payload.' } },
      { status: 400 }
    );
  }

  if (!body.product_id) {
    return NextResponse.json(
      { error: { code: 'MISSING_PRODUCT_ID', message: 'product_id is required.' } },
      { status: 400 }
    );
  }

  const items = await removeCustomerWishlistItem(session.customerId, body.product_id);
  return NextResponse.json({ customer_id: session.customerId, items });
}
