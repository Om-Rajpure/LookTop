'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminFetch } from '@/lib/admin-client';
import type { InventoryMovementRecord } from '@/lib/catalog-store';
import {
  Boxes,
  RefreshCw,
  AlertCircle,
  Check,
  Search,
  Sliders,
  History,
} from 'lucide-react';

interface InventoryRow {
  productId: string;
  productTitle: string;
  productHandle: string;
  category: string;
  productStatus: string;
  variantId: string;
  variantTitle: string;
  sku: string;
  rawStock: number;
  reservedStock: number;
  sellableStock: number;
  lowStockThreshold: number;
  costPriceInr: number;
  sellingPriceInr: number;
}

interface InventoryManagementPanelProps {
  mode: 'overview' | 'adjustments' | 'low' | 'out' | 'history';
  canAdjust: boolean;
  onStockChanged?: () => void;
}

export default function InventoryManagementPanel({
  mode,
  canAdjust,
  onStockChanged,
}: InventoryManagementPanelProps) {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [movements, setMovements] = useState<InventoryMovementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [adjustTarget, setAdjustTarget] = useState<InventoryRow | null>(null);
  const [newQty, setNewQty] = useState('');
  const [thresholdInput, setThresholdInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/inventory');
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to load inventory records.');
        return;
      }
      setRows(data.rows ?? []);
      setMovements(data.movements ?? []);
    } catch {
      setErrorMsg('Network error loading inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const metrics = useMemo(() => {
    const totalSellable = rows.reduce((a, r) => a + r.sellableStock, 0);
    const totalReserved = rows.reduce((a, r) => a + r.reservedStock, 0);
    const lowStock = rows.filter(
      (r) => r.sellableStock > 0 && r.sellableStock <= r.lowStockThreshold
    ).length;
    const outOfStock = rows.filter((r) => r.sellableStock <= 0).length;
    const totalValueInr = rows.reduce(
      (a, r) => a + r.rawStock * r.costPriceInr,
      0
    );
    return { totalSellable, totalReserved, lowStock, outOfStock, totalValueInr };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (mode === 'low' && (r.sellableStock <= 0 || r.sellableStock > r.lowStockThreshold)) {
        return false;
      }
      if (mode === 'out' && r.sellableStock > 0) {
        return false;
      }
      if (q) {
        return (
          r.productTitle.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.variantTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, mode, searchQuery]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const res = await adminFetch('/api/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          productId: adjustTarget.productId,
          variantId: adjustTarget.variantId,
          newQuantity: Number(newQty),
          lowStockThreshold: thresholdInput ? Number(thresholdInput) : undefined,
          reason: reasonInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Stock adjustment failed.');
        return;
      }
      setStatusMsg(`Updated stock for ${adjustTarget.sku} → ${newQty} units.`);
      setAdjustTarget(null);
      setReasonInput('');
      await loadInventory();
      onStockChanged?.();
    } catch {
      setErrorMsg('Network error saving adjustment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Boxes className="w-5 h-5 text-looktop-orange" />
            <span>
              {mode === 'low'
                ? 'Low Stock Alert Queue'
                : mode === 'out'
                ? 'Out of Stock SKUs'
                : mode === 'history'
                ? 'Stock Movement Audit History'
                : mode === 'adjustments'
                ? 'Inventory Adjustments'
                : 'Inventory Stock Overview'}
            </span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Reserved stock from active 15-minute checkout holds is excluded from sellable stock.
          </p>
        </div>

        <button
          type="button"
          onClick={loadInventory}
          className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] text-xs font-semibold text-stone-200 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5">
          <span className="text-stone-400 block">Total Sellable Stock</span>
          <strong className="text-lg text-white">{metrics.totalSellable} units</strong>
        </div>
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5">
          <span className="text-stone-400 block">Active Reserved</span>
          <strong className="text-lg text-amber-300">{metrics.totalReserved} units</strong>
        </div>
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5">
          <span className="text-stone-400 block">Low Stock SKUs</span>
          <strong className="text-lg text-looktop-orange">{metrics.lowStock}</strong>
        </div>
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5">
          <span className="text-stone-400 block">Out of Stock SKUs</span>
          <strong className="text-lg text-red-400">{metrics.outOfStock}</strong>
        </div>
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5">
          <span className="text-stone-400 block">Inventory Cost Value</span>
          <strong className="text-lg text-emerald-400">
            ₹{metrics.totalValueInr.toLocaleString('en-IN')}
          </strong>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700/60 text-emerald-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {mode !== 'history' && (
        <>
          <div className="relative max-w-md">
            <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter SKU or product name..."
              className="w-full bg-[#111114] border border-stone-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white"
            />
          </div>

          <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[740px]">
                <thead>
                  <tr className="bg-[#18181b] border-b border-stone-800 text-stone-400">
                    <th className="p-3.5 font-bold">SKU / Variant</th>
                    <th className="p-3.5 font-bold">Product</th>
                    <th className="p-3.5 font-bold">Warehouse Qty</th>
                    <th className="p-3.5 font-bold">Reserved</th>
                    <th className="p-3.5 font-bold">Sellable</th>
                    <th className="p-3.5 font-bold">Threshold</th>
                    {canAdjust && <th className="p-3.5 font-bold text-right">Adjust</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800/80">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-stone-400">
                        No SKUs match this inventory queue.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => (
                      <tr key={`${row.productId}-${row.variantId}`} className="hover:bg-white/[0.02]">
                        <td className="p-3.5">
                          <p className="font-mono font-bold text-white">{row.sku}</p>
                          <p className="text-[11px] text-stone-400">{row.variantTitle}</p>
                        </td>
                        <td className="p-3.5">
                          <p className="font-semibold text-white">{row.productTitle}</p>
                          <p className="text-[10px] text-stone-400">{row.category}</p>
                        </td>
                        <td className="p-3.5 font-bold text-stone-200">{row.rawStock}</td>
                        <td className="p-3.5 text-amber-300">{row.reservedStock}</td>
                        <td className="p-3.5">
                          <span
                            className={`font-bold ${
                              row.sellableStock <= 0
                                ? 'text-red-400'
                                : row.sellableStock <= row.lowStockThreshold
                                ? 'text-looktop-orange'
                                : 'text-emerald-400'
                            }`}
                          >
                            {row.sellableStock}
                          </span>
                        </td>
                        <td className="p-3.5 text-stone-400">{row.lowStockThreshold}</td>
                        {canAdjust && (
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              data-testid={`adjust-stock-${row.sku}`}
                              onClick={() => {
                                setAdjustTarget(row);
                                setNewQty(String(row.rawStock));
                                setThresholdInput(String(row.lowStockThreshold));
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-black border border-stone-700 hover:border-looktop-orange font-bold text-white"
                            >
                              <Sliders className="w-3 h-3 text-looktop-orange" />
                              <span>Adjust</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Movement History */}
      {(mode === 'history' || mode === 'overview' || mode === 'adjustments') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[#18181b] border-b border-stone-800 flex items-center gap-2 text-xs font-bold text-white">
            <History className="w-4 h-4 text-looktop-orange" />
            <span>Stock Movement Audit History ({movements.length})</span>
          </div>
          {movements.length === 0 ? (
            <div className="p-6 text-center text-xs text-stone-400">
              No stock adjustments recorded yet. Every warehouse count change logs actor, delta, and
              reason here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-black/40 border-b border-stone-800 text-stone-400">
                    <th className="p-3 font-bold">Time</th>
                    <th className="p-3 font-bold">SKU / Product</th>
                    <th className="p-3 font-bold">Change</th>
                    <th className="p-3 font-bold">Reason</th>
                    <th className="p-3 font-bold">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800/70">
                  {movements.slice(0, 50).map((m) => (
                    <tr key={m.id}>
                      <td className="p-3 text-[11px] text-stone-400 whitespace-nowrap">
                        {new Date(m.occurredAt).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3">
                        <p className="font-mono font-bold text-white">{m.sku}</p>
                        <p className="text-[11px] text-stone-400">{m.productTitle}</p>
                      </td>
                      <td className="p-3 font-mono font-bold">
                        <span className="text-stone-400">{m.previousQuantity}</span> →{' '}
                        <span className="text-white">{m.newQuantity}</span>{' '}
                        <span
                          className={
                            m.delta >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }
                        >
                          ({m.delta >= 0 ? `+${m.delta}` : m.delta})
                        </span>
                      </td>
                      <td className="p-3 text-stone-300">{m.reason}</td>
                      <td className="p-3 font-mono text-[11px] text-stone-400">
                        {m.actorEmail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAdjustSubmit}
            className="w-full max-w-md bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-white">
              Adjust Stock — {adjustTarget.sku}
            </h3>
            <p className="text-stone-400">
              {adjustTarget.productTitle} ({adjustTarget.variantTitle}) • Current Raw Qty:{' '}
              <strong className="text-white">{adjustTarget.rawStock}</strong>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-stone-300 font-semibold mb-1">
                  New Warehouse Quantity *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white font-bold"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-semibold mb-1">
                  Low-Stock Threshold
                </label>
                <input
                  type="number"
                  min={0}
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">
                Audit Reason *
              </label>
              <input
                type="text"
                required
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="e.g. Received restock batch / physical warehouse count"
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-stone-700 text-stone-300 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-looktop-orange text-white font-bold"
              >
                {submitting ? 'Saving...' : 'Commit Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
