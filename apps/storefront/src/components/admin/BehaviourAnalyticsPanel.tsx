'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@looktop/config';
import { adminFetch } from '@/lib/admin-client';
import type { DatePreset } from '@/lib/analytics-store';
import type { LookTopOrder } from '@/lib/payment-engine';
import {
  Activity,
  RefreshCw,
  Filter,
  ShoppingCart,
  Eye,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

interface BehaviourReport {
  totalEventsCollected: number;
  uniqueSessions: number;
  uniqueVisitors: number;
  funnel: Array<{
    id: string;
    label: string;
    events: number;
    sessions: number;
    visitors: number;
    conversionFromPrevPct: number;
    dropOffPct: number;
  }>;
  previousFunnelSessions: Array<{ id: string; sessions: number }>;
  productInterest: Array<{
    productId: string;
    title: string;
    handle: string;
    category: string;
    categoryHandle: string;
    price: number;
    pageViews: number;
    uniqueViewers: number;
    wishlistAdds: number;
    addToCarts: number;
    checkoutInitiated: number;
    ordersCompleted: number;
    conversionRatePct: number;
    wishlistToPurchasePct: number;
    cartToPurchasePct: number;
    exitRatePct: number;
    insightTag: string;
  }>;
  abandonedCarts: {
    abandonedSessions: Array<{
      sessionId: string;
      stage: 'CART_ONLY' | 'CHECKOUT_STARTED';
      cartValueInr: number;
      itemsCount: number;
      itemsSummary: string;
      lastActivityAt: string;
      deviceType: string;
    }>;
    pendingPaymentOrders: LookTopOrder[];
    expiredReservationOrders: LookTopOrder[];
  };
  trafficSources: Array<{ source: string; count: number }>;
  deviceCounts: { mobile: number; tablet: number; desktop: number };
}

export default function BehaviourAnalyticsPanel({
  mode = 'interest',
}: {
  mode?: 'interest' | 'funnel' | 'abandoned' | 'traffic' | 'wishlist';
}) {
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [categoryHandle, setCategoryHandle] = useState('ALL');
  const [report, setReport] = useState<BehaviourReport | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBehaviour = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({ preset, category: categoryHandle });
      const res = await adminFetch(`/api/admin/analytics/behaviour?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to load customer behaviour analytics.');
        return;
      }
      setReport(data as BehaviourReport);
    } catch {
      setErrorMsg('Network error loading behaviour analytics.');
    } finally {
      setLoading(false);
    }
  }, [preset, categoryHandle]);

  useEffect(() => {
    loadBehaviour();
  }, [loadBehaviour]);

  const selectedStage = report?.funnel.find((s) => s.id === selectedStageId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-looktop-orange" />
            <span>
              {mode === 'funnel'
                ? 'Interactive Conversion Funnel'
                : mode === 'abandoned'
                ? 'Abandoned Carts & Checkout Drop-offs'
                : mode === 'traffic'
                ? 'Traffic Sources & Device Insights'
                : mode === 'wishlist'
                ? 'Wishlist Intent & Conversion Analytics'
                : 'Product Interest & Missed Conversions'}
            </span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Privacy-safe session telemetry distinguishing raw event counts, anonymous sessions, and
            unique visitors.
          </p>
        </div>

        <button
          type="button"
          onClick={loadBehaviour}
          className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] text-xs font-semibold text-stone-200 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-looktop-orange" />
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as DatePreset)}
            className="bg-black border border-stone-800 rounded-xl px-3 py-1.5 text-white"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>

        <select
          value={categoryHandle}
          onChange={(e) => setCategoryHandle(e.target.value)}
          className="bg-black border border-stone-800 rounded-xl px-3 py-1.5 text-white"
        >
          <option value="ALL">All Categories (Watches, Sunglasses, etc.)</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.handle}>
              {c.name}
            </option>
          ))}
        </select>

        {report && (
          <div className="ml-auto flex items-center gap-4 text-stone-400">
            <span>
              Events: <strong className="text-white">{report.totalEventsCollected}</strong>
            </span>
            <span>
              Sessions: <strong className="text-white">{report.uniqueSessions}</strong>
            </span>
            <span>
              Unique Visitors: <strong className="text-white">{report.uniqueVisitors}</strong>
            </span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {report && report.totalEventsCollected === 0 && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 text-xs text-stone-300 space-y-1">
          <p className="font-bold text-white">Event Collection Active — No Storefront Events Yet</p>
          <p className="text-stone-400">
            LookTop never displays fabricated historical analytics. Browse the live storefront (open
            homepage, categories, product pages, wishlist, cart, or checkout) to populate real-time
            customer behaviour metrics below.
          </p>
        </div>
      )}

      {/* CONVERSION FUNNEL */}
      {report && (mode === 'funnel' || mode === 'interest') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">
            7-Stage Customer Conversion Funnel (Click stage to inspect counts vs sessions)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 text-xs">
            {report.funnel.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStageId(st.id)}
                className={`p-3 rounded-xl border text-left transition-colors space-y-1 ${
                  selectedStageId === st.id
                    ? 'bg-looktop-orange/15 border-looktop-orange'
                    : 'bg-black border-stone-800 hover:border-stone-600'
                }`}
              >
                <span className="text-[10px] text-stone-400 block">Step {idx + 1}</span>
                <p className="font-bold text-white leading-tight">{st.label}</p>
                <p className="text-lg font-extrabold text-looktop-orange pt-1">{st.sessions}</p>
                <p className="text-[10px] text-stone-400">
                  {idx === 0 ? 'Baseline sessions' : `${st.conversionFromPrevPct}% conv • ${st.dropOffPct}% drop`}
                </p>
              </button>
            ))}
          </div>

          {selectedStage && (
            <div className="bg-black border border-stone-800 rounded-xl p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-white">{selectedStage.label} — Breakdown</p>
                <p className="text-stone-400">
                  Raw Events: <strong className="text-white">{selectedStage.events}</strong> •
                  Unique Sessions: <strong className="text-white">{selectedStage.sessions}</strong>{' '}
                  • Unique Visitors: <strong className="text-white">{selectedStage.visitors}</strong>
                </p>
              </div>
              <span className="text-stone-400">
                Prev Period Sessions:{' '}
                <strong className="text-white">
                  {report.previousFunnelSessions.find((s) => s.id === selectedStage.id)?.sessions ??
                    0}
                </strong>
              </span>
            </div>
          )}
        </div>
      )}

      {/* PRODUCT INTEREST & MISSED CONVERSIONS */}
      {report && (mode === 'interest' || mode === 'wishlist') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[#18181b] border-b border-stone-800 flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-looktop-orange" />
              <span>PRODUCT INTEREST &amp; MISSED CONVERSIONS</span>
            </span>
            <span className="text-[11px] text-stone-400">
              Identifies watches &amp; SKUs with views but missed purchases
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[880px]">
              <thead>
                <tr className="bg-black/40 border-b border-stone-800 text-stone-400">
                  <th className="p-3 font-bold">Product</th>
                  <th className="p-3 font-bold">Page Views</th>
                  <th className="p-3 font-bold">Unique Viewers</th>
                  <th className="p-3 font-bold">Wishlist</th>
                  <th className="p-3 font-bold">Add to Cart</th>
                  <th className="p-3 font-bold">Checkouts</th>
                  <th className="p-3 font-bold">Orders</th>
                  <th className="p-3 font-bold">Exit / Conv</th>
                  <th className="p-3 font-bold">Actionable Insight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/70">
                {report.productInterest.map((row) => (
                  <tr key={row.productId} className="hover:bg-white/[0.02]">
                    <td className="p-3">
                      <Link
                        href={`/products/${row.handle}`}
                        target="_blank"
                        className="font-bold text-white hover:text-looktop-orange inline-flex items-center gap-1"
                      >
                        <span className="truncate max-w-[180px]">{row.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                      <p className="text-[10px] text-stone-400">
                        {row.category} • ₹{row.price.toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="p-3 font-semibold text-white">{row.pageViews}</td>
                    <td className="p-3 text-stone-300">{row.uniqueViewers}</td>
                    <td className="p-3 text-stone-300">
                      {row.wishlistAdds} ({row.wishlistToPurchasePct}% conv)
                    </td>
                    <td className="p-3 text-stone-300">
                      {row.addToCarts} ({row.cartToPurchasePct}% conv)
                    </td>
                    <td className="p-3 text-stone-300">{row.checkoutInitiated}</td>
                    <td className="p-3 font-bold text-emerald-400">{row.ordersCompleted}</td>
                    <td className="p-3 text-[11px] text-stone-300">
                      Exit {row.exitRatePct}% • Conv {row.conversionRatePct}%
                    </td>
                    <td className="p-3 text-[11px] text-looktop-orange font-semibold">
                      {row.insightTag}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABANDONED CARTS & CHECKOUTS */}
      {report && (mode === 'abandoned' || mode === 'interest') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-looktop-orange" />
            <span>Abandoned Carts vs Pending Payment Orders</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-black border border-stone-800 rounded-xl p-3.5">
              <span className="text-stone-400 block">Unfinished Cart / Checkout Sessions</span>
              <strong className="text-xl text-looktop-orange">
                {report.abandonedCarts.abandonedSessions.length}
              </strong>
            </div>
            <div className="bg-black border border-stone-800 rounded-xl p-3.5">
              <span className="text-stone-400 block">Pending Payment Verification</span>
              <strong className="text-xl text-sky-400">
                {report.abandonedCarts.pendingPaymentOrders.length}
              </strong>
            </div>
            <div className="bg-black border border-stone-800 rounded-xl p-3.5">
              <span className="text-stone-400 block">Expired 15-Min Reservations</span>
              <strong className="text-xl text-red-400">
                {report.abandonedCarts.expiredReservationOrders.length}
              </strong>
            </div>
          </div>

          {report.abandonedCarts.abandonedSessions.length === 0 ? (
            <p className="text-xs text-stone-400">
              No unfinished cart or checkout sessions recorded in this period.
            </p>
          ) : (
            <div className="overflow-x-auto border border-stone-800 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-black/40 border-b border-stone-800 text-stone-400">
                    <th className="p-3 font-bold">Session ID</th>
                    <th className="p-3 font-bold">Stage</th>
                    <th className="p-3 font-bold">Items</th>
                    <th className="p-3 font-bold">Cart Value</th>
                    <th className="p-3 font-bold">Device / Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800/70">
                  {report.abandonedCarts.abandonedSessions.map((s) => (
                    <tr key={s.sessionId}>
                      <td className="p-3 font-mono text-stone-300">{s.sessionId}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-700/60 text-amber-300 text-[10px] font-bold">
                          {s.stage === 'CHECKOUT_STARTED' ? 'Checkout Started' : 'Cart Only'}
                        </span>
                      </td>
                      <td className="p-3 text-white">{s.itemsSummary}</td>
                      <td className="p-3 font-bold text-looktop-orange">
                        ₹{s.cartValueInr.toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 text-stone-400">
                        {s.deviceType} • {new Date(s.lastActivityAt).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TRAFFIC & DEVICES */}
      {report && (mode === 'traffic' || mode === 'interest') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#111114] border border-stone-800 rounded-2xl p-4 space-y-2">
            <p className="font-bold text-white">Traffic Sources (Referrer / UTM)</p>
            {report.trafficSources.length === 0 ? (
              <p className="text-stone-400">No referrer telemetry recorded yet.</p>
            ) : (
              report.trafficSources.map((src) => (
                <div key={src.source} className="flex justify-between text-stone-300 py-1 border-b border-stone-800/50">
                  <span>{src.source}</span>
                  <strong className="text-white">{src.count}</strong>
                </div>
              ))
            )}
          </div>
          <div className="bg-[#111114] border border-stone-800 rounded-2xl p-4 space-y-2">
            <p className="font-bold text-white">Device Breakdown</p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="bg-black border border-stone-800 rounded-xl p-2.5 text-center">
                <span className="text-stone-400 block">Mobile</span>
                <strong className="text-white text-base">{report.deviceCounts.mobile}</strong>
              </div>
              <div className="bg-black border border-stone-800 rounded-xl p-2.5 text-center">
                <span className="text-stone-400 block">Tablet</span>
                <strong className="text-white text-base">{report.deviceCounts.tablet}</strong>
              </div>
              <div className="bg-black border border-stone-800 rounded-xl p-2.5 text-center">
                <span className="text-stone-400 block">Desktop</span>
                <strong className="text-white text-base">{report.deviceCounts.desktop}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
