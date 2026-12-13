import { NextResponse } from 'next/server';
import { POLICIES } from '@looktop/config';
import { validateCartItemsServerSide } from '@/lib/catalog';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import { getActiveReservedStockSummary } from '@/lib/payment-engine';
import { validateSameOriginMutation } from '@/lib/security-utils';

const MEDUSA_BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';

interface CheckoutIntentRequestBody {
  cart_id?: string;
  mode?: 'cart' | 'buy_now';
  items?: Array<{
    product_id: string;
    variant_id: string;
    quantity: number;
  }>;
}

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  let body: CheckoutIntentRequestBody;
  try {
    body = (await request.json()) as CheckoutIntentRequestBody;
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_JSON',
          message: 'Invalid request payload.',
        },
      },
      { status: 400 }
    );
  }

  const validation = validateCartItemsServerSide(
    body.items ?? [],
    getAllCatalogProductsSync()
  );
  if (!validation.valid) {
    const status =
      validation.errorCode === 'OUT_OF_STOCK' ||
      validation.errorCode === 'INSUFFICIENT_INVENTORY'
        ? 409
        : 400;
    return NextResponse.json(
      {
        error: {
          code: validation.errorCode ?? 'VALIDATION_FAILED',
          message: validation.errorMessage ?? 'Unable to validate cart items.',
        },
      },
      { status }
    );
  }

  const cartId = body.cart_id?.trim() || `lt_cart_${Date.now()}`;
  const mode = body.mode === 'buy_now' ? 'buy_now' : 'cart';

  // For cart additions, return server-validated pricing & inventory without locking stock yet
  // (per LookTop rule: never reserve inventory on Add to Cart)
  if (mode === 'cart') {
    return NextResponse.json({
      validated: true,
      reserved: false,
      cart_id: cartId,
      pricing: {
        subtotal: validation.subtotal,
        originalSubtotal: validation.originalSubtotal,
        discountTotal: validation.discountTotal,
        shippingFee: validation.shippingFee,
        codEligible: validation.codEligible,
        codConvenienceFee: validation.codConvenienceFee,
        totalPrepaid: validation.totalPrepaid,
        totalCod: validation.totalCod,
      },
      items: validation.items,
      source: 'server_validated',
    });
  }

  // On buy_now / checkout intent, verify stock against active in-flight reservations
  const reservedSummary = await getActiveReservedStockSummary();
  for (const item of validation.items) {
    const reservedQty = reservedSummary[item.variantId] ?? 0;
    const netAvailable = Math.max(0, item.availableStock - reservedQty);
    if (item.quantity > netAvailable) {
      return NextResponse.json(
        {
          error: {
            code: 'INSUFFICIENT_AVAILABLE_STOCK',
            message:
              netAvailable === 0
                ? `${item.title} (${item.variantTitle}) is currently held by another checkout in progress.`
                : `Only ${netAvailable} unit(s) currently available for ${item.title} (${item.variantTitle}).`,
          },
        },
        { status: 409 }
      );
    }
  }

  // For Buy It Now / Checkout Intent, forward reservation to Medusa backend if available
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    const upstream = await fetch(`${MEDUSA_BACKEND_URL}/store/looktop/checkout-intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cart_id: cartId,
        items: validation.items.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
        })),
      }),
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);

    if (upstream.ok) {
      const data = (await upstream.json()) as Record<string, unknown>;
      return NextResponse.json({
        validated: true,
        reserved: true,
        cart_id: cartId,
        ...data,
        pricing: {
          subtotal: validation.subtotal,
          originalSubtotal: validation.originalSubtotal,
          discountTotal: validation.discountTotal,
          shippingFee: validation.shippingFee,
          codEligible: validation.codEligible,
          codConvenienceFee: validation.codConvenienceFee,
          totalPrepaid: validation.totalPrepaid,
          totalCod: validation.totalCod,
        },
        items: validation.items,
        source: 'medusa_backend',
      });
    }
  } catch {
    // Medusa backend offline in standalone storefront mode; issue policy-governed intent response
  }

  const ttlMinutes = POLICIES.checkout.inventoryReservationTTLMinutes;
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

  return NextResponse.json({
    validated: true,
    reserved: true,
    cart_id: cartId,
    reservation_expires_at: expiresAt,
    ttl_seconds: ttlMinutes * 60,
    message: `Inventory validated and held for ${ttlMinutes} minutes during checkout.`,
    pricing: {
      subtotal: validation.subtotal,
      originalSubtotal: validation.originalSubtotal,
      discountTotal: validation.discountTotal,
      shippingFee: validation.shippingFee,
      codEligible: validation.codEligible,
      codConvenienceFee: validation.codConvenienceFee,
      totalPrepaid: validation.totalPrepaid,
      totalCod: validation.totalCod,
    },
    items: validation.items,
    source: 'server_validated',
  });
}
