'use client';

import type { AnalyticsEventType } from '@/lib/analytics-store';

const SESSION_KEY = 'lt_analytics_sid';
const VISITOR_KEY = 'lt_analytics_vid';

function getOrCreateIds(): { sessionId: string; visitorId: string } {
  if (typeof window === 'undefined') {
    return { sessionId: 'ssr', visitorId: 'ssr' };
  }

  let sessionId = '';
  let visitorId = '';
  try {
    sessionId = window.sessionStorage.getItem(SESSION_KEY) || '';
    if (!sessionId) {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      window.sessionStorage.setItem(SESSION_KEY, sessionId);
    }
    visitorId = window.localStorage.getItem(VISITOR_KEY) || '';
    if (!visitorId) {
      visitorId = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      window.localStorage.setItem(VISITOR_KEY, visitorId);
    }
  } catch {
    sessionId = `sess_${Date.now()}`;
    visitorId = `vis_${Date.now()}`;
  }
  return { sessionId, visitorId };
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function trackLookTopEvent(input: {
  eventType: AnalyticsEventType;
  productId?: string | null;
  categoryHandle?: string | null;
  cartValueInr?: number | null;
  cartItems?: Array<{ productId: string; title: string; quantity: number; price: number }>;
  dedupeKey?: string;
}): void {
  if (typeof window === 'undefined') return;
  const { sessionId, visitorId } = getOrCreateIds();
  const urlParams = new URLSearchParams(window.location.search);

  // Dedupe view events per session+target so refreshes aren't double-counted
  const eventId = input.dedupeKey
    ? `${sessionId}:${input.eventType}:${input.dedupeKey}`
    : `${sessionId}:${input.eventType}:${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const payload = {
    eventId,
    eventType: input.eventType,
    sessionId,
    visitorId,
    productId: input.productId ?? null,
    categoryHandle: input.categoryHandle ?? null,
    cartValueInr: input.cartValueInr ?? null,
    cartItems: input.cartItems ?? [],
    deviceType: detectDeviceType(),
    referrer: document.referrer || null,
    utmSource: urlParams.get('utm_source'),
    utmCampaign: urlParams.get('utm_campaign'),
  };

  fetch('/api/store/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);
}
