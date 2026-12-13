import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CATEGORIES } from '@looktop/config';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import { listAllAdminPaymentRecords, type LookTopOrder } from '@/lib/payment-engine';
import { resolveConfiguredDataPath } from '@/lib/security-utils';

export type AnalyticsEventType =
  | 'homepage_viewed'
  | 'category_viewed'
  | 'product_viewed'
  | 'gallery_interacted'
  | 'variant_selected'
  | 'wishlist_added'
  | 'wishlist_removed'
  | 'add_to_cart'
  | 'cart_viewed'
  | 'checkout_started'
  | 'address_submitted'
  | 'payment_method_selected'
  | 'payment_initiated'
  | 'payment_completed'
  | 'order_completed';

export const ALLOWED_ANALYTICS_EVENTS: AnalyticsEventType[] = [
  'homepage_viewed',
  'category_viewed',
  'product_viewed',
  'gallery_interacted',
  'variant_selected',
  'wishlist_added',
  'wishlist_removed',
  'add_to_cart',
  'cart_viewed',
  'checkout_started',
  'address_submitted',
  'payment_method_selected',
  'payment_initiated',
  'payment_completed',
  'order_completed',
];

export interface StoredAnalyticsEvent {
  id: string;
  eventId: string;
  eventType: AnalyticsEventType;
  sessionId: string;
  visitorId: string;
  productId: string | null;
  categoryHandle: string | null;
  cartValueInr: number | null;
  cartItems: Array<{ productId: string; title: string; quantity: number; price: number }>;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  referrer: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  occurredAt: string;
}

interface AnalyticsStoreData {
  events: StoredAnalyticsEvent[];
}

const ANALYTICS_STORE_FILE = path.join(os.tmpdir(), 'looktop-analytics-events.json');

function readAnalyticsSync(): AnalyticsStoreData {
  try {
    const file = resolveConfiguredDataPath('looktop-analytics-events.json', ANALYTICS_STORE_FILE);
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as AnalyticsStoreData;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
    };
  } catch {
    return { events: [] };
  }
}

let analyticsQueue: Promise<unknown> = Promise.resolve();

export async function recordAnalyticsEvent(input: {
  eventId?: string;
  eventType: AnalyticsEventType;
  sessionId: string;
  visitorId: string;
  productId?: string | null;
  categoryHandle?: string | null;
  cartValueInr?: number | null;
  cartItems?: Array<{ productId: string; title: string; quantity: number; price: number }>;
  deviceType?: 'mobile' | 'tablet' | 'desktop';
  referrer?: string | null;
  utmSource?: string | null;
  utmCampaign?: string | null;
}): Promise<{ recorded: boolean; deduplicated: boolean }> {
  if (!ALLOWED_ANALYTICS_EVENTS.includes(input.eventType)) {
    return { recorded: false, deduplicated: false };
  }

  const next = analyticsQueue.then(async () => {
    const store = readAnalyticsSync();
    const now = Date.now();
    const eventId =
      input.eventId?.trim() ||
      `${input.sessionId}:${input.eventType}:${input.productId ?? 'site'}:${Math.floor(now / 1500)}`;

    // Prevent double-counting on duplicate submissions or tight reloads
    if (store.events.some((e) => e.eventId === eventId)) {
      return { recorded: false, deduplicated: true };
    }

    const record: StoredAnalyticsEvent = {
      id: crypto.randomUUID(),
      eventId,
      eventType: input.eventType,
      sessionId: input.sessionId.slice(0, 80),
      visitorId: input.visitorId.slice(0, 80),
      productId: input.productId || null,
      categoryHandle: input.categoryHandle || null,
      cartValueInr:
        typeof input.cartValueInr === 'number' && Number.isFinite(input.cartValueInr)
          ? input.cartValueInr
          : null,
      cartItems: Array.isArray(input.cartItems) ? input.cartItems.slice(0, 20) : [],
      deviceType: input.deviceType || 'desktop',
      referrer: input.referrer ? input.referrer.slice(0, 250) : null,
      utmSource: input.utmSource ? input.utmSource.slice(0, 80) : null,
      utmCampaign: input.utmCampaign ? input.utmCampaign.slice(0, 80) : null,
      occurredAt: new Date(now).toISOString(),
    };

    store.events.unshift(record);
    if (store.events.length > 10000) {
      store.events = store.events.slice(0, 10000);
    }

    const file = resolveConfiguredDataPath('looktop-analytics-events.json', ANALYTICS_STORE_FILE);
    const tmp = `${file}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
    await fsp.rename(tmp, file);
    return { recorded: true, deduplicated: false };
  });

  analyticsQueue = next.catch(() => ({ recorded: false, deduplicated: false }));
  return next as Promise<{ recorded: boolean; deduplicated: boolean }>;
}

export type DatePreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | '90d'
  | 'this_month'
  | 'prev_month'
  | 'custom';

export function resolveDateRange(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string
): { startMs: number; endMs: number; prevStartMs: number; prevEndMs: number } {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();

  let startMs = startOfToday - 29 * 86400000;
  let endMs = endOfToday;

  if (preset === 'today') {
    startMs = startOfToday;
  } else if (preset === 'yesterday') {
    startMs = startOfToday - 86400000;
    endMs = startOfToday - 1;
  } else if (preset === '7d') {
    startMs = startOfToday - 6 * 86400000;
  } else if (preset === '30d') {
    startMs = startOfToday - 29 * 86400000;
  } else if (preset === '90d') {
    startMs = startOfToday - 89 * 86400000;
  } else if (preset === 'this_month') {
    startMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  } else if (preset === 'prev_month') {
    startMs = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    endMs = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
  } else if (preset === 'custom' && customFrom && customTo) {
    const parsedFrom = Date.parse(customFrom);
    const parsedTo = Date.parse(customTo);
    if (!Number.isNaN(parsedFrom) && !Number.isNaN(parsedTo) && parsedTo >= parsedFrom) {
      startMs = parsedFrom;
      endMs = parsedTo + 86399999;
    }
  }

  const span = Math.max(86400000, endMs - startMs + 1);
  return {
    startMs,
    endMs,
    prevStartMs: startMs - span,
    prevEndMs: startMs - 1,
  };
}

function summarizeOrdersWindow(orders: LookTopOrder[]) {
  const nonCancelled = orders.filter(
    (o) => o.orderStatus !== 'CANCELLED' && o.paymentStatus !== 'EXPIRED'
  );
  const grossSalesInr = nonCancelled.reduce((a, o) => a + o.totalAmountInr, 0);
  const refundAmountInr = orders.reduce((a, o) => a + (o.advanceRefundedInr || 0), 0);
  const netSalesInr = Math.max(0, grossSalesInr - refundAmountInr);
  const totalOrders = orders.length;
  const avgOrderValueInr =
    nonCancelled.length > 0 ? Math.round(grossSalesInr / nonCancelled.length) : 0;
  const productsSold = nonCancelled.reduce(
    (a, o) => a + o.items.reduce((ia, item) => ia + item.quantity, 0),
    0
  );

  const customers = new Set(nonCancelled.map((o) => o.customerPhone || o.customerEmail || o.id));
  return {
    grossSalesInr,
    netSalesInr,
    refundAmountInr,
    totalOrders,
    avgOrderValueInr,
    totalCustomers: customers.size,
    productsSold,
  };
}

export async function getSalesAnalyticsReport(input: {
  preset: DatePreset;
  from?: string;
  to?: string;
}) {
  const { startMs, endMs, prevStartMs, prevEndMs } = resolveDateRange(
    input.preset,
    input.from,
    input.to
  );

  const [paymentData, allProducts] = await Promise.all([
    listAllAdminPaymentRecords(),
    Promise.resolve(getAllCatalogProductsSync({ includeUnpublished: true })),
  ]);
  const eventsData = readAnalyticsSync();

  const ordersInRange = paymentData.orders.filter((o) => {
    const t = Date.parse(o.createdAt);
    return t >= startMs && t <= endMs;
  });
  const prevOrders = paymentData.orders.filter((o) => {
    const t = Date.parse(o.createdAt);
    return t >= prevStartMs && t <= prevEndMs;
  });

  const currentKpis = summarizeOrdersWindow(ordersInRange);
  const prevKpis = summarizeOrdersWindow(prevOrders);

  // Returning vs New customers across all historical orders
  const earlierPhones = new Set(
    paymentData.orders
      .filter((o) => Date.parse(o.createdAt) < startMs)
      .map((o) => o.customerPhone)
  );
  const currentPhones = new Set(ordersInRange.map((o) => o.customerPhone));
  let newCustomers = 0;
  let returningCustomers = 0;
  for (const ph of currentPhones) {
    if (earlierPhones.has(ph)) returningCustomers++;
    else newCustomers++;
  }

  const eventsInRange = eventsData.events.filter((e) => {
    const t = Date.parse(e.occurredAt);
    return t >= startMs && t <= endMs;
  });
  const uniqueSessions = new Set(eventsInRange.map((e) => e.sessionId)).size;
  const completedOrdersInWindow = ordersInRange.filter(
    (o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_PAID'
  ).length;
  const conversionRatePct =
    uniqueSessions > 0
      ? Number(((completedOrdersInWindow / uniqueSessions) * 100).toFixed(2))
      : 0;

  const hasComparisonData = prevOrders.length > 0;
  const pctChange = (cur: number, prev: number): number | null => {
    if (!hasComparisonData || prev === 0) return null;
    return Number((((cur - prev) / prev) * 100).toFixed(1));
  };

  // Daily series (real records only)
  const dayBuckets = new Map<string, { date: string; salesInr: number; orders: number; refundsInr: number }>();
  for (const ord of ordersInRange) {
    const day = ord.createdAt.slice(0, 10);
    const existing = dayBuckets.get(day) || { date: day, salesInr: 0, orders: 0, refundsInr: 0 };
    existing.orders += 1;
    if (ord.orderStatus !== 'CANCELLED') existing.salesInr += ord.totalAmountInr;
    existing.refundsInr += ord.advanceRefundedInr || 0;
    dayBuckets.set(day, existing);
  }
  const timeSeries = Array.from(dayBuckets.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Category revenue from real orders
  const catMap = new Map<string, { category: string; revenueInr: number; units: number }>();
  for (const c of CATEGORIES) {
    catMap.set(c.name, { category: c.name, revenueInr: 0, units: 0 });
  }
  const prodRevMap = new Map<string, { productId: string; title: string; category: string; revenueInr: number; unitsSold: number }>();

  for (const ord of ordersInRange) {
    if (ord.orderStatus === 'CANCELLED') continue;
    for (const item of ord.items) {
      const catEntry = catMap.get(item.category) || { category: item.category, revenueInr: 0, units: 0 };
      catEntry.revenueInr += item.lineTotal;
      catEntry.units += item.quantity;
      catMap.set(item.category, catEntry);

      const pEntry = prodRevMap.get(item.productId) || {
        productId: item.productId,
        title: item.title,
        category: item.category,
        revenueInr: 0,
        unitsSold: 0,
      };
      pEntry.revenueInr += item.lineTotal;
      pEntry.unitsSold += item.quantity;
      prodRevMap.set(item.productId, pEntry);
    }
  }

  const paymentMethodDist = {
    UPI_FULL: ordersInRange.filter((o) => o.paymentMethod === 'UPI_FULL').length,
    BANK_TRANSFER: ordersInRange.filter((o) => o.paymentMethod === 'BANK_TRANSFER').length,
    COD_ADVANCE: ordersInRange.filter((o) => o.paymentMethod === 'COD_ADVANCE').length,
  };

  // Combine with view/cart telemetry for product performance table
  const productPerf = allProducts.map((p) => {
    const rev = prodRevMap.get(p.id);
    const pEvents = eventsInRange.filter((e) => e.productId === p.id);
    const views = pEvents.filter((e) => e.eventType === 'product_viewed').length;
    const addToCarts = pEvents.filter((e) => e.eventType === 'add_to_cart').length;
    return {
      productId: p.id,
      title: p.title,
      category: p.category,
      views,
      addToCarts,
      unitsSold: rev?.unitsSold ?? 0,
      revenueInr: rev?.revenueInr ?? 0,
    };
  });

  return {
    range: { startIso: new Date(startMs).toISOString(), endIso: new Date(endMs).toISOString() },
    kpis: {
      ...currentKpis,
      newCustomers,
      returningCustomers,
      conversionRatePct,
      hasComparisonData,
      changes: {
        grossSalesPct: pctChange(currentKpis.grossSalesInr, prevKpis.grossSalesInr),
        ordersPct: pctChange(currentKpis.totalOrders, prevKpis.totalOrders),
        aovPct: pctChange(currentKpis.avgOrderValueInr, prevKpis.avgOrderValueInr),
      },
    },
    timeSeries,
    revenueByCategory: Array.from(catMap.values()),
    paymentMethodDistribution: paymentMethodDist,
    codVsPrepaid: {
      codOrders: paymentMethodDist.COD_ADVANCE,
      prepaidOrders: paymentMethodDist.UPI_FULL + paymentMethodDist.BANK_TRANSFER,
    },
    productPerformance: productPerf,
    hasHistoricalEvents: eventsInRange.length > 0,
  };
}

export async function getBehaviourAndFunnelReport(input: {
  preset: DatePreset;
  categoryHandle?: string;
  from?: string;
  to?: string;
}) {
  const { startMs, endMs, prevStartMs, prevEndMs } = resolveDateRange(
    input.preset,
    input.from,
    input.to
  );

  const [paymentData, allProducts] = await Promise.all([
    listAllAdminPaymentRecords(),
    Promise.resolve(getAllCatalogProductsSync({ includeUnpublished: true })),
  ]);
  const store = readAnalyticsSync();

  const events = store.events.filter((e) => {
    const t = Date.parse(e.occurredAt);
    return t >= startMs && t <= endMs;
  });
  const prevEvents = store.events.filter((e) => {
    const t = Date.parse(e.occurredAt);
    return t >= prevStartMs && t <= prevEndMs;
  });

  // Funnel stages distinguishing eventCount vs uniqueSessions
  const buildFunnel = (evList: StoredAnalyticsEvent[], orders: LookTopOrder[]) => {
    const stageSessions = (types: AnalyticsEventType[]) => {
      const matched = evList.filter((e) => types.includes(e.eventType));
      return {
        events: matched.length,
        sessions: new Set(matched.map((e) => e.sessionId)).size,
        visitors: new Set(matched.map((e) => e.visitorId)).size,
      };
    };

    const s1 = stageSessions(['homepage_viewed']);
    const s2 = stageSessions(['category_viewed']);
    const s3 = stageSessions(['product_viewed']);
    const s4 = stageSessions(['wishlist_added', 'add_to_cart']);
    const s5 = stageSessions(['checkout_started']);
    const s6 = stageSessions(['payment_initiated']);
    const completedOrders = orders.filter(
      (o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_PAID'
    ).length;
    const s7Ev = stageSessions(['payment_completed', 'order_completed']);

    const stages = [
      { id: 'homepage', label: 'Homepage Visitors', ...s1 },
      { id: 'category', label: 'Category Visitors', ...s2 },
      { id: 'product', label: 'Product Viewers', ...s3 },
      { id: 'intent', label: 'Added to Wishlist / Cart', ...s4 },
      { id: 'checkout', label: 'Checkout Started', ...s5 },
      { id: 'pay_init', label: 'Payment Initiated', ...s6 },
      {
        id: 'pay_done',
        label: 'Payment Completed',
        events: Math.max(s7Ev.events, completedOrders),
        sessions: Math.max(s7Ev.sessions, completedOrders),
        visitors: Math.max(s7Ev.visitors, completedOrders),
      },
    ];

    return stages.map((st, idx) => {
      const prev = idx > 0 ? stages[idx - 1].sessions : st.sessions;
      const conversionFromPrevPct =
        idx === 0 || prev === 0 ? 100 : Number(((st.sessions / prev) * 100).toFixed(1));
      const dropOffPct =
        idx === 0 || prev === 0 ? 0 : Number(Math.max(0, 100 - conversionFromPrevPct).toFixed(1));
      return { ...st, conversionFromPrevPct, dropOffPct };
    });
  };

  const ordersInWindow = paymentData.orders.filter((o) => {
    const t = Date.parse(o.createdAt);
    return t >= startMs && t <= endMs;
  });
  const prevOrders = paymentData.orders.filter((o) => {
    const t = Date.parse(o.createdAt);
    return t >= prevStartMs && t <= prevEndMs;
  });

  const funnel = buildFunnel(events, ordersInWindow);
  const prevFunnel = buildFunnel(prevEvents, prevOrders);

  // Product Interest & Missed Conversions per product
  const targetProducts =
    input.categoryHandle && input.categoryHandle !== 'ALL'
      ? allProducts.filter((p) => p.categoryHandle === input.categoryHandle)
      : allProducts;

  const productInterest = targetProducts.map((p) => {
    const pe = events.filter((e) => e.productId === p.id);
    const views = pe.filter((e) => e.eventType === 'product_viewed');
    const uniqueViewers = new Set(views.map((e) => e.visitorId)).size;
    const wishlists = pe.filter((e) => e.eventType === 'wishlist_added');
    const addToCarts = pe.filter((e) => e.eventType === 'add_to_cart');
    const checkouts = pe.filter((e) => e.eventType === 'checkout_started');

    const purchasedUnits = ordersInWindow
      .filter((o) => o.orderStatus !== 'CANCELLED')
      .reduce(
        (a, o) =>
          a + o.items.filter((i) => i.productId === p.id).reduce((s, x) => s + x.quantity, 0),
        0
      );

    const viewSessions = new Set(views.map((e) => e.sessionId));
    const cartOrWishSessions = new Set([...wishlists, ...addToCarts].map((e) => e.sessionId));
    let exitedWithoutAction = 0;
    for (const sid of viewSessions) {
      if (!cartOrWishSessions.has(sid)) exitedWithoutAction++;
    }

    const conversionRatePct =
      uniqueViewers > 0 ? Number(((purchasedUnits / uniqueViewers) * 100).toFixed(2)) : 0;
    const wishlistToPurchasePct =
      wishlists.length > 0 ? Number(((purchasedUnits / wishlists.length) * 100).toFixed(1)) : 0;
    const cartToPurchasePct =
      addToCarts.length > 0 ? Number(((purchasedUnits / addToCarts.length) * 100).toFixed(1)) : 0;
    const exitRatePct =
      viewSessions.size > 0
        ? Number(((exitedWithoutAction / viewSessions.size) * 100).toFixed(1))
        : 0;

    let insightTag = 'Balanced / Normal';
    if (uniqueViewers >= 3 && purchasedUnits === 0) {
      if (addToCarts.length === 0 && wishlists.length === 0) {
        insightTag = 'High views, low engagement — review pricing or photos';
      } else if (wishlists.length > addToCarts.length) {
        insightTag = 'High wishlist, low purchase — consider offer or stock alert';
      } else if (addToCarts.length > purchasedUnits) {
        insightTag = 'High add-to-cart, low completion — check checkout/shipping';
      }
    }

    return {
      productId: p.id,
      title: p.title,
      handle: p.handle,
      category: p.category,
      categoryHandle: p.categoryHandle,
      price: p.price,
      pageViews: views.length,
      uniqueViewers,
      wishlistAdds: wishlists.length,
      addToCarts: addToCarts.length,
      checkoutInitiated: checkouts.length,
      ordersCompleted: purchasedUnits,
      conversionRatePct,
      wishlistToPurchasePct,
      cartToPurchasePct,
      exitRatePct,
      insightTag,
    };
  });

  // Abandoned Carts classification from real session telemetry + orders
  const bySession = new Map<string, StoredAnalyticsEvent[]>();
  for (const ev of events) {
    const arr = bySession.get(ev.sessionId) || [];
    arr.push(ev);
    bySession.set(ev.sessionId, arr);
  }

  const abandonedSessions: Array<{
    sessionId: string;
    stage: 'CART_ONLY' | 'CHECKOUT_STARTED';
    cartValueInr: number;
    itemsCount: number;
    itemsSummary: string;
    lastActivityAt: string;
    deviceType: string;
  }> = [];

  for (const [sid, list] of bySession.entries()) {
    const hasCompleted = list.some(
      (e) => e.eventType === 'order_completed' || e.eventType === 'payment_completed'
    );
    if (hasCompleted) continue;
    const hasCheckout = list.some(
      (e) => e.eventType === 'checkout_started' || e.eventType === 'payment_initiated'
    );
    const cartEvents = list.filter(
      (e) => e.eventType === 'add_to_cart' || e.eventType === 'checkout_started'
    );
    if (cartEvents.length === 0) continue;

    const latest = cartEvents[0];
    const itemsList = latest.cartItems?.length ? latest.cartItems : [];
    abandonedSessions.push({
      sessionId: sid,
      stage: hasCheckout ? 'CHECKOUT_STARTED' : 'CART_ONLY',
      cartValueInr: latest.cartValueInr ?? 0,
      itemsCount: itemsList.reduce((a, i) => a + i.quantity, 0) || cartEvents.length,
      itemsSummary:
        itemsList.map((i) => `${i.title} × ${i.quantity}`).join(', ') ||
        latest.productId ||
        'Cart session',
      lastActivityAt: latest.occurredAt,
      deviceType: latest.deviceType,
    });
  }

  const pendingPaymentOrders = paymentData.orders.filter(
    (o) =>
      o.orderStatus === 'PENDING' &&
      (o.paymentStatus === 'PENDING_PAYMENT' ||
        o.paymentStatus === 'PAYMENT_SUBMITTED' ||
        o.paymentStatus === 'UNDER_VERIFICATION')
  );
  const expiredReservationOrders = paymentData.orders.filter(
    (o) => o.paymentStatus === 'EXPIRED'
  );

  // Traffic & Device Summary
  const sourceCounts = new Map<string, number>();
  const deviceCounts = { mobile: 0, tablet: 0, desktop: 0 };
  for (const e of events) {
    const src = e.utmSource || (e.referrer ? (() => { try { return new URL(e.referrer).hostname; } catch { return 'direct'; } })() : 'direct');
    sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
    deviceCounts[e.deviceType] = (deviceCounts[e.deviceType] || 0) + 1;
  }

  return {
    totalEventsCollected: events.length,
    uniqueSessions: bySession.size,
    uniqueVisitors: new Set(events.map((e) => e.visitorId)).size,
    funnel,
    previousFunnelSessions: prevFunnel.map((s) => ({ id: s.id, sessions: s.sessions })),
    productInterest: productInterest.sort((a, b) => b.pageViews - a.pageViews),
    abandonedCarts: {
      abandonedSessions,
      pendingPaymentOrders,
      expiredReservationOrders,
    },
    trafficSources: Array.from(sourceCounts.entries()).map(([source, count]) => ({
      source,
      count,
    })),
    deviceCounts,
  };
}
