import { NextResponse } from 'next/server';
import { POLICIES } from '@looktop/config';

const MEDUSA_BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';

export async function POST(request: Request) {
  let body: { postal_code?: string; order_value?: number };
  try {
    body = (await request.json()) as { postal_code?: string; order_value?: number };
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

  const rawPin = body.postal_code?.trim() ?? '';
  if (!/^[1-9][0-9]{5}$/.test(rawPin)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_POSTAL_CODE',
          message: 'Please enter a valid 6-digit Indian PIN code (cannot start with 0).',
        },
      },
      { status: 400 }
    );
  }

  const orderValue = typeof body.order_value === 'number' ? body.order_value : undefined;
  const codAllowedByValue =
    POLICIES.cashOnDelivery.enabled &&
    (orderValue === undefined ||
      (orderValue >= POLICIES.cashOnDelivery.minCartValue &&
        orderValue <= POLICIES.cashOnDelivery.maxCartValue));

  // Attempt live Medusa backend check first
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    const upstream = await fetch(`${MEDUSA_BACKEND_URL}/store/looktop/delivery-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postal_code: rawPin }),
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);

    if (upstream.ok) {
      const data = (await upstream.json()) as Record<string, unknown>;
      return NextResponse.json({
        ...data,
        cod_eligible_for_order: Boolean(data.cod_available) && codAllowedByValue,
        cod_fee: POLICIES.cashOnDelivery.convenienceFee,
        free_shipping_threshold: POLICIES.shipping.freeShippingThreshold,
        flat_shipping_fee: POLICIES.shipping.flatShippingFee,
        source: 'medusa_backend',
      });
    }
  } catch {
    // Medusa backend unreachable in standalone storefront mode; use shared policy rules below
  }

  const isApoFpo = /^9[0-9]/.test(rawPin);
  if (isApoFpo) {
    return NextResponse.json({
      postal_code: rawPin,
      serviceable: false,
      cod_available: false,
      cod_eligible_for_order: false,
      standard_delivery_days: null,
      express_delivery_days: null,
      cutoff_time: '14:00 IST',
      cod_fee: POLICIES.cashOnDelivery.convenienceFee,
      free_shipping_threshold: POLICIES.shipping.freeShippingThreshold,
      flat_shipping_fee: POLICIES.shipping.flatShippingFee,
      message: 'Delivery is currently unavailable for APO/FPO or restricted postal codes.',
      source: 'policy_engine',
    });
  }

  const isMetro = ['11', '40', '56', '60', '70', '50'].some((prefix) =>
    rawPin.startsWith(prefix)
  );
  const standardDays = isMetro
    ? POLICIES.shipping.estimatedDeliveryDaysMin
    : POLICIES.shipping.estimatedDeliveryDaysMax - 1;

  return NextResponse.json({
    postal_code: rawPin,
    serviceable: true,
    cod_available: true,
    cod_eligible_for_order: codAllowedByValue,
    standard_delivery_days: standardDays,
    express_delivery_days: isMetro ? 2 : null,
    cutoff_time: '14:00 IST',
    cod_fee: POLICIES.cashOnDelivery.convenienceFee,
    free_shipping_threshold: POLICIES.shipping.freeShippingThreshold,
    flat_shipping_fee: POLICIES.shipping.flatShippingFee,
    message: `Serviceable PIN ${rawPin} • Estimated delivery in ${standardDays} business days.`,
    source: 'policy_engine',
  });
}
