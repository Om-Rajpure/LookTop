import { NextResponse } from 'next/server';
import {
  ALLOWED_ANALYTICS_EVENTS,
  recordAnalyticsEvent,
  type AnalyticsEventType,
} from '@/lib/analytics-store';
import { checkSlidingWindowRateLimit } from '@/lib/rate-limit';
import { extractClientIp, validateSameOriginMutation } from '@/lib/security-utils';

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json({ error: originCheck.message }, { status: 403 });
  }

  const ip = extractClientIp(request);
  const rl = checkSlidingWindowRateLimit(`events:${ip}`, 120, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many telemetry events' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  let raw = '';
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ error: 'Invalid telemetry payload' }, { status: 400 });
  }
  if (raw.length > 16_384) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }

  let body: {
    eventId?: string;
    eventType?: AnalyticsEventType;
    sessionId?: string;
    visitorId?: string;
    productId?: string | null;
    categoryHandle?: string | null;
    cartValueInr?: number | null;
    cartItems?: Array<{ productId: string; title: string; quantity: number; price: number }>;
    deviceType?: 'mobile' | 'tablet' | 'desktop';
    referrer?: string | null;
    utmSource?: string | null;
    utmCampaign?: string | null;
  };

  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid telemetry payload' }, { status: 400 });
  }

  if (!body.eventType || !ALLOWED_ANALYTICS_EVENTS.includes(body.eventType)) {
    return NextResponse.json({ error: 'Unsupported eventType' }, { status: 400 });
  }

  if (!body.sessionId || !body.visitorId) {
    return NextResponse.json({ error: 'sessionId and visitorId required' }, { status: 400 });
  }

  const res = await recordAnalyticsEvent({
    eventId: body.eventId,
    eventType: body.eventType,
    sessionId: body.sessionId,
    visitorId: body.visitorId,
    productId: body.productId,
    categoryHandle: body.categoryHandle,
    cartValueInr: body.cartValueInr,
    cartItems: Array.isArray(body.cartItems) ? body.cartItems.slice(0, 25) : undefined,
    deviceType: body.deviceType,
    referrer: body.referrer?.slice(0, 300),
    utmSource: body.utmSource?.slice(0, 80),
    utmCampaign: body.utmCampaign?.slice(0, 80),
  });

  return NextResponse.json(res, { status: 202 });
}
