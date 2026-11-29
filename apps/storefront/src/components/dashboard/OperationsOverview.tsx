'use client';

import React from 'react';
import {
  PackageCheck,
  Truck,
  AlertCircle,
  Boxes,
  ClipboardList,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

export default function OperationsOverview() {
  const pendingOrders = [
    {
      id: 'LT-8493',
      items: 'Classic Minimalist Watch (Silver Mesh) × 1',
      city: 'Mumbai, Maharashtra',
      payment: 'PREPAID_UPI',
      status: 'AWAITING_PICK',
      ageing: '2h 15m',
    },
    {
      id: 'LT-8492',
      items: 'Heavyweight Loopback Hoodie (Charcoal / L) × 1',
      city: 'Bengaluru, Karnataka',
      payment: 'COD_VERIFIED',
      status: 'PACKED_READY_FOR_AWB',
      ageing: '4h 00m',
    },
    {
      id: 'LT-8491',
      items: 'Full-Grain Reversible Leather Belt × 1',
      city: 'New Delhi, Delhi',
      payment: 'PREPAID_CARD',
      status: 'IN_TRANSIT',
      ageing: '1d 04h',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Banner */}
      <div className="bg-looktop-white p-6 rounded-xl border border-looktop-stone shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800">
              Operations Workspace
            </span>
            <span className="text-xs text-looktop-slate">
              Active Context: Warehousing, Fulfilment & Inventory
            </span>
          </div>
          <h1 className="text-xl font-display font-bold text-looktop-black mt-2">
            Fulfilment & Inventory Operations
          </h1>
          <p className="text-xs text-looktop-slate mt-0.5">
            Manage physical stock, pick/pack verification, courier shipments, and NDR/RTO delivery exceptions.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            className="px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
          >
            Generate Batch Manifest
          </button>
        </div>
      </div>

      {/* Operations Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Orders to Fulfil</span>
            <PackageCheck className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">12</p>
          <p className="text-[11px] text-amber-600 font-medium mt-1">4 awaiting pick list</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">In Transit (Shiprocket)</span>
            <Truck className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">34</p>
          <p className="text-[11px] text-green-700 font-medium mt-1">On schedule</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">NDR Exceptions</span>
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">3</p>
          <p className="text-[11px] text-red-600 font-medium mt-1">Customer re-attempt</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Low Stock Alerts</span>
            <Boxes className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">2</p>
          <p className="text-[11px] text-amber-700 font-medium mt-1">Sunglasses below 5 units</p>
        </div>
      </div>

      {/* Orders Fulfilment Queue */}
      <div className="bg-looktop-white rounded-xl border border-looktop-stone shadow-sm overflow-hidden">
        <div className="p-5 border-b border-looktop-stone flex justify-between items-center">
          <h3 className="font-display font-bold text-sm text-looktop-black">
            Active Fulfilment Queue
          </h3>
          <span className="text-xs text-looktop-slate">Sorted by dispatch SLA</span>
        </div>

        <div className="divide-y divide-looktop-stone/60">
          {pendingOrders.map((o) => (
            <div key={o.id} className="p-5 hover:bg-looktop-ivory/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-looktop-black">{o.id}</span>
                  <span className="text-xs text-looktop-slate">• {o.city}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-looktop-stone text-looktop-black">
                    {o.payment}
                  </span>
                </div>
                <p className="text-xs font-semibold text-looktop-black mt-1">{o.items}</p>
                <p className="text-[11px] text-looktop-slate mt-0.5">Order Age: {o.ageing}</p>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  {o.status}
                </span>
                <button
                  type="button"
                  className="px-3 py-1.5 bg-looktop-black text-looktop-ivory text-xs font-semibold rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
                >
                  Confirm Pack & AWB
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Operations Boundaries Notice */}
      <div className="p-4 rounded-xl border border-looktop-stone bg-looktop-ivory/80 flex items-start space-x-3 text-xs text-looktop-slate">
        <ShieldAlert className="w-5 h-5 text-looktop-champagne flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-looktop-black">Operations Workspace Authority:</p>
          <p className="mt-0.5">
            Operations staff manage physical goods receipt, stock adjustment submissions, picking, packing, and courier logistics. Managing platform settings, payment gateway keys, customer refund policies, and staff role assignments requires Admin role context.
          </p>
        </div>
      </div>
    </div>
  );
}
