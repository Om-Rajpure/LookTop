import { NextResponse } from 'next/server';
import {
  ALLOWED_ANALYTICS_EVENTS,
  recordAnalyticsEvent,
  type AnalyticsEventType,
} from '@/lib/analytics-store';

export async function POST(request: Request) {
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
    body = (await request.json()) as typeof body;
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
    cartItems: body.cartItems,
    deviceType: body.deviceType,
    referrer: body.referrer,
    utmSource: body.utmSource,
    utmCampaign: body.utmCampaign,
  });

  return NextResponse.json(res, { status: 202 });
}
