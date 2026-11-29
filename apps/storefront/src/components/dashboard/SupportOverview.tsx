'use client';

import React from 'react';
import {
  MessageSquare,
  AlertTriangle,
  RotateCcw,
  Clock,
  CheckCircle,
  Search,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

export default function SupportOverview() {
  const sampleTickets = [
    {
      id: 'TCK-1042',
      customer: 'Ananya Deshmukh',
      issue: 'Inquiring on expected delivery date for Order #LT-8492',
      category: 'Delivery ETA',
      status: 'OPEN',
      priority: 'NORMAL',
      time: '12 mins ago',
    },
    {
      id: 'TCK-1041',
      customer: 'Kabir Singhania',
      issue: 'Requested size exchange for Heavyweight Terry Hoodie (L to XL)',
      category: 'Exchange Intake',
      status: 'PENDING_OPS',
      priority: 'HIGH',
      time: '45 mins ago',
    },
    {
      id: 'TCK-1039',
      customer: 'Meera Patel',
      issue: 'Pincode 380015 serviceability check for Cash on Delivery',
      category: 'Pre-purchase',
      status: 'RESOLVED',
      priority: 'LOW',
      time: '2 hours ago',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Banner */}
      <div className="bg-looktop-white p-6 rounded-xl border border-looktop-stone shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-sky-100 text-sky-800">
              Support Workspace
            </span>
            <span className="text-xs text-looktop-slate">
              Active Context: Customer Care & Escalations
            </span>
          </div>
          <h1 className="text-xl font-display font-bold text-looktop-black mt-2">
            Customer Support Overview
          </h1>
          <p className="text-xs text-looktop-slate mt-0.5">
            Resolve customer queries, manage exchange/return intakes, and track resolution SLAs.
          </p>
        </div>

        {/* Quick Customer Lookup Search */}
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-looktop-slate" />
            <input
              type="text"
              placeholder="Lookup Order # or Phone..."
              className="pl-9 pr-4 py-2 bg-looktop-ivory border border-looktop-stone rounded-lg text-xs font-medium focus:outline-none focus:border-looktop-champagne w-64"
            />
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Open Tickets</span>
            <MessageSquare className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">5</p>
          <p className="text-[11px] text-green-700 font-medium mt-1">2 assigned to you</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Avg Response Time</span>
            <Clock className="w-4 h-4 text-looktop-champagne" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">14m</p>
          <p className="text-[11px] text-green-700 font-medium mt-1">Within 30m target</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Exchange Intakes</span>
            <RotateCcw className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">3</p>
          <p className="text-[11px] text-looktop-slate mt-1">Awaiting inspection</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Escalated Cases</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">1</p>
          <p className="text-[11px] text-red-600 font-medium mt-1">Logistics delay</p>
        </div>
      </div>

      {/* Active Tickets Table */}
      <div className="bg-looktop-white rounded-xl border border-looktop-stone shadow-sm overflow-hidden">
        <div className="p-5 border-b border-looktop-stone flex justify-between items-center">
          <h3 className="font-display font-bold text-sm text-looktop-black">
            Priority Inquiries & Tickets
          </h3>
          <span className="text-xs text-looktop-slate">Showing latest 3 of 5</span>
        </div>

        <div className="divide-y divide-looktop-stone/60">
          {sampleTickets.map((t) => (
            <div key={t.id} className="p-5 hover:bg-looktop-ivory/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-looktop-black">{t.id}</span>
                  <span className="text-xs font-semibold text-looktop-black">• {t.customer}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-looktop-stone text-looktop-black">
                    {t.category}
                  </span>
                </div>
                <p className="text-xs text-looktop-slate mt-1">{t.issue}</p>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-[11px] text-looktop-slate">{t.time}</span>
                <button
                  type="button"
                  className="px-3 py-1.5 bg-looktop-black text-looktop-ivory text-xs font-semibold rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
                >
                  Reply & Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Permissions Boundary Notice (Document v1.2 Compliance) */}
      <div className="p-4 rounded-xl border border-looktop-stone bg-looktop-ivory/80 flex items-start space-x-3 text-xs text-looktop-slate">
        <ShieldAlert className="w-5 h-5 text-looktop-champagne flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-looktop-black">Support Workspace Restrictions Enforced:</p>
          <p className="mt-0.5">
            Support staff can view minimum order/customer data to resolve inquiries. Direct price editing, stock write-offs, shipment dispatch, integration secrets, and unrestricted exports are restricted to Operations and Admin roles.
          </p>
        </div>
      </div>
    </div>
  );
}
