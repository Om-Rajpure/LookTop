'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '@/lib/admin-client';
import type { DatePreset } from '@/lib/analytics-store';
import {
  TrendingUp,
  RefreshCw,
  Calendar,
  BarChart2,
  PieChart,
  AlertCircle,
} from 'lucide-react';

interface SalesReport {
  kpis: {
    grossSalesInr: number;
    netSalesInr: number;
    refundAmountInr: number;
    totalOrders: number;
    avgOrderValueInr: number;
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    productsSold: number;
    conversionRatePct: number;
    hasComparisonData: boolean;
    changes: {
      grossSalesPct: number | null;
      ordersPct: number | null;
      aovPct: number | null;
    };
  };
  timeSeries: Array<{ date: string; salesInr: number; orders: number; refundsInr: number }>;
  revenueByCategory: Array<{ category: string; revenueInr: number; units: number }>;
  paymentMethodDistribution: {
    UPI_FULL: number;
    BANK_TRANSFER: number;
    COD_ADVANCE: number;
  };
  codVsPrepaid: {
    codOrders: number;
    prepaidOrders: number;
  };
  productPerformance: Array<{
    productId: string;
    title: string;
    category: string;
    views: number;
    addToCarts: number;
    unitsSold: number;
    revenueInr: number;
  }>;
  hasHistoricalEvents: boolean;
}

const DATE_PRESETS: Array<{ id: DatePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'prev_month', label: 'Prev Month' },
  { id: 'custom', label: 'Custom' },
];

export default function SalesAnalyticsPanel({
  focusTab = 'sales',
}: {
  focusTab?: 'sales' | 'product-perf' | 'campaigns';
}) {
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({ preset });
      if (preset === 'custom' && fromDate && toDate) {
        qs.set('from', fromDate);
        qs.set('to', toDate);
      }
      const res = await adminFetch(`/api/admin/analytics/sales?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to load sales analytics.');
        return;
      }
      setReport(data as SalesReport);
    } catch {
      setErrorMsg('Network error loading analytics.');
    } finally {
      setLoading(false);
    }
  }, [preset, fromDate, toDate]);

  useEffect(() => {
    if (preset === 'custom' && (!fromDate || !toDate)) return;
    loadReport();
  }, [loadReport, preset, fromDate, toDate]);

  const maxDaySales = Math.max(1, ...(report?.timeSeries.map((d) => d.salesInr) ?? [1]));
  const maxCatRevenue = Math.max(
    1,
    ...(report?.revenueByCategory.map((c) => c.revenueInr) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-looktop-orange" />
            <span>
              {focusTab === 'product-perf'
                ? 'Product Revenue & Sales Performance'
                : focusTab === 'campaigns'
                ? 'Campaign & Payment Channel Attribution'
                : 'Sales & Financial Analytics (Verified Records Only)'}
            </span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Computed directly from authoritative LookTop order, payment, and storefront event
            records — zero simulated data.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReport}
          className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] text-xs font-semibold text-stone-200 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Date Filter Pills */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs">
        <Calendar className="w-4 h-4 text-looktop-orange shrink-0" />
        {DATE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPreset(p.id)}
            className={`px-3 py-1.5 rounded-full font-bold transition-colors ${
              preset === p.id
                ? 'bg-looktop-orange text-white'
                : 'bg-black border border-stone-800 text-stone-300 hover:border-stone-600'
            }`}
          >
            {p.label}
          </button>
        ))}

        {preset === 'custom' && (
          <div className="flex items-center gap-2 ml-auto">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-black border border-stone-800 rounded-lg px-2.5 py-1 text-white"
            />
            <span className="text-stone-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-black border border-stone-800 rounded-lg px-2.5 py-1 text-white"
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {report && (
        <>
          {/* 10 Authoritative KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            {[
              {
                label: 'Gross Sales',
                val: `₹${report.kpis.grossSalesInr.toLocaleString('en-IN')}`,
                delta: report.kpis.changes.grossSalesPct,
              },
              {
                label: 'Net Sales (Post-Refund)',
                val: `₹${report.kpis.netSalesInr.toLocaleString('en-IN')}`,
                delta: null,
              },
              {
                label: 'Total Orders',
                val: String(report.kpis.totalOrders),
                delta: report.kpis.changes.ordersPct,
              },
              {
                label: 'Average Order Value',
                val: `₹${report.kpis.avgOrderValueInr.toLocaleString('en-IN')}`,
                delta: report.kpis.changes.aovPct,
              },
              {
                label: 'Conversion Rate',
                val: `${report.kpis.conversionRatePct}%`,
                delta: null,
              },
              {
                label: 'Total Customers',
                val: String(report.kpis.totalCustomers),
                delta: null,
              },
              {
                label: 'New Customers',
                val: String(report.kpis.newCustomers),
                delta: null,
              },
              {
                label: 'Returning Customers',
                val: String(report.kpis.returningCustomers),
                delta: null,
              },
              {
                label: 'Products Sold',
                val: String(report.kpis.productsSold),
                delta: null,
              },
              {
                label: 'Refund Amount',
                val: `₹${report.kpis.refundAmountInr.toLocaleString('en-IN')}`,
                delta: null,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5 space-y-1"
              >
                <span className="text-stone-400 block">{kpi.label}</span>
                <strong className="text-lg text-white block">{kpi.val}</strong>
                {kpi.delta !== null && (
                  <span
                    className={`text-[10px] font-bold ${
                      kpi.delta >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {kpi.delta >= 0 ? `+${kpi.delta}%` : `${kpi.delta}%`} vs prev period
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Interactive Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Daily Sales Trend */}
            <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-looktop-orange" />
                  <span>Daily Sales Trend</span>
                </h3>
                <span className="text-[11px] text-stone-400">
                  {report.timeSeries.length} active day(s)
                </span>
              </div>

              {report.timeSeries.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-400">
                  No orders recorded in this date window yet. Sales bars appear automatically when
                  real orders are placed.
                </div>
              ) : (
                <div className="space-y-2">
                  {report.timeSeries.slice(-14).map((d) => (
                    <div key={d.date} className="space-y-1 text-xs">
                      <div className="flex justify-between text-stone-300">
                        <span className="font-mono">{d.date}</span>
                        <span>
                          ₹{d.salesInr.toLocaleString('en-IN')} ({d.orders} order
                          {d.orders === 1 ? '' : 's'})
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-black border border-stone-800 overflow-hidden">
                        <div
                          className="h-full bg-looktop-orange rounded-full"
                          style={{
                            width: `${Math.max(4, Math.round((d.salesInr / maxDaySales) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Category & Payment Split */}
            <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-5">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-looktop-orange" />
                  <span>Revenue by Category (6 Categories)</span>
                </h3>
                <div className="space-y-2 text-xs">
                  {report.revenueByCategory.map((cat) => (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-stone-300">
                        <span>{cat.category}</span>
                        <span>
                          ₹{cat.revenueInr.toLocaleString('en-IN')} ({cat.units} units)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-black border border-stone-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{
                            width: `${
                              cat.revenueInr > 0
                                ? Math.max(4, Math.round((cat.revenueInr / maxCatRevenue) * 100))
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-stone-800 pt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-black border border-stone-800 rounded-xl p-3">
                  <span className="text-stone-400 block">Payment Split</span>
                  <p className="text-white font-semibold mt-1">
                    UPI: {report.paymentMethodDistribution.UPI_FULL} • Bank:{' '}
                    {report.paymentMethodDistribution.BANK_TRANSFER} • COD ₹100:{' '}
                    {report.paymentMethodDistribution.COD_ADVANCE}
                  </p>
                </div>
                <div className="bg-black border border-stone-800 rounded-xl p-3">
                  <span className="text-stone-400 block">Prepaid vs COD Advance</span>
                  <p className="text-white font-semibold mt-1">
                    Prepaid: {report.codVsPrepaid.prepaidOrders} • COD:{' '}
                    {report.codVsPrepaid.codOrders}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Product Performance Table */}
          <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#18181b] border-b border-stone-800 text-xs font-bold text-white">
              Product Performance Breakdown
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-black/40 border-b border-stone-800 text-stone-400">
                    <th className="p-3 font-bold">Product</th>
                    <th className="p-3 font-bold">Category</th>
                    <th className="p-3 font-bold">Page Views</th>
                    <th className="p-3 font-bold">Add to Cart</th>
                    <th className="p-3 font-bold">Units Sold</th>
                    <th className="p-3 font-bold text-right">Gross Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800/70">
                  {report.productPerformance
                    .sort((a, b) => b.revenueInr - a.revenueInr || b.views - a.views)
                    .map((row) => (
                      <tr key={row.productId} className="hover:bg-white/[0.02]">
                        <td className="p-3 font-semibold text-white">{row.title}</td>
                        <td className="p-3 text-stone-400">{row.category}</td>
                        <td className="p-3 text-stone-300">{row.views}</td>
                        <td className="p-3 text-stone-300">{row.addToCarts}</td>
                        <td className="p-3 font-bold text-white">{row.unitsSold}</td>
                        <td className="p-3 text-right font-bold text-looktop-orange">
                          ₹{row.revenueInr.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
