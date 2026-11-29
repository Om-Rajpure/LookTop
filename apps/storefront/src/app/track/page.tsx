'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Package,
  Truck,
  CheckCircle,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get('orderId') || '';

  const [orderId, setOrderId] = useState(initialOrder);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<{
    id: string;
    customerMasked: string;
    status: string;
    carrier: string;
    awb: string;
    edd: string;
    items: string;
    events: { time: string; title: string; location: string }[];
  } | null>(
    initialOrder
      ? {
          id: initialOrder,
          customerMasked: 'P**** S***** (+91 ******3210)',
          status: 'IN_TRANSIT',
          carrier: 'Shiprocket / Delhivery Air',
          awb: 'DL-98471920381',
          edd: '3 Dec 2026',
          items: 'Heritage Minimalist Chronograph Watch (Silver Mesh)',
          events: [
            { time: '29 Nov 2026, 09:30 IST', title: 'Order Confirmed & Payment Captured', location: 'LookTop Fulfillment Warehouse, Mumbai' },
            { time: '29 Nov 2026, 14:15 IST', title: 'Package Packed & AWB Assigned', location: 'Bhiwandi Hub' },
            { time: '29 Nov 2026, 18:40 IST', title: 'In Transit to Destination Airport', location: 'Chhatrapati Shivaji Maharaj Airport (BOM)' },
          ],
        }
      : null
  );

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) {
      setError('Please provide an order reference number.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 4) {
      setError('Security Challenge: Please enter the phone number used at checkout to view tracking.');
      return;
    }

    setError(null);
    setTrackedOrder({
      id: orderId.trim(),
      customerMasked: `P**** S***** (+91 ******${phone.slice(-4)})`,
      status: 'IN_TRANSIT',
      carrier: 'Shiprocket / Delhivery Air',
      awb: 'DL-98471920381',
      edd: '3 Dec 2026',
      items: 'Heritage Minimalist Chronograph Watch (Silver Mesh)',
      events: [
        { time: '29 Nov 2026, 09:30 IST', title: 'Order Confirmed & Payment Captured', location: 'LookTop Fulfillment Warehouse, Mumbai' },
        { time: '29 Nov 2026, 14:15 IST', title: 'Package Packed & AWB Assigned', location: 'Bhiwandi Logistics Hub' },
        { time: '29 Nov 2026, 18:40 IST', title: 'In Transit to Destination Airport', location: 'Mumbai Air Hub' },
      ],
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-10">
      {/* Header */}
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-looktop-champagne">
          Real-Time Courier Tracking
        </span>
        <h1 className="font-display text-3xl font-extrabold text-looktop-black">
          Track Your LookTop Shipment
        </h1>
        <p className="text-xs text-looktop-slate max-w-md mx-auto">
          Security policy: To protect customer privacy, enter your Order reference and registered mobile number.
        </p>
      </div>

      {/* Tracking Form */}
      <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone shadow-sm">
        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-looktop-black mb-1">
              Order ID (e.g. LT-849201) *
            </label>
            <input
              type="text"
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g. LT-8492"
              className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne uppercase font-mono"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-looktop-black mb-1">
              Registered Mobile Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit phone"
              className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors min-h-[40px]"
            >
              Track
            </button>
          </div>
        </form>

        {error && (
          <p className="mt-3 text-xs text-red-600 flex items-center space-x-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{error}</span>
          </p>
        )}
      </div>

      {/* Tracking Result View */}
      {trackedOrder && (
        <div className="bg-looktop-white p-6 sm:p-8 rounded-2xl border border-looktop-stone shadow-sm space-y-8 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-looktop-stone gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                {trackedOrder.status}
              </span>
              <h3 className="font-display font-bold text-xl text-looktop-black mt-2">
                Order #{trackedOrder.id}
              </h3>
              <p className="text-xs text-looktop-slate mt-0.5">{trackedOrder.items}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-looktop-slate block">Estimated Delivery</span>
              <span className="font-display font-bold text-lg text-looktop-black text-green-700">
                {trackedOrder.edd}
              </span>
              <span className="text-[11px] text-looktop-slate block mt-0.5">
                AWB: {trackedOrder.awb} ({trackedOrder.carrier})
              </span>
            </div>
          </div>

          {/* Milestone Stepper */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full bg-green-700 text-looktop-white mx-auto flex items-center justify-center font-bold">
                ✓
              </div>
              <p className="font-bold text-looktop-black text-[11px]">Confirmed</p>
            </div>
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full bg-green-700 text-looktop-white mx-auto flex items-center justify-center font-bold">
                ✓
              </div>
              <p className="font-bold text-looktop-black text-[11px]">Packed</p>
            </div>
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full bg-looktop-champagne text-looktop-black mx-auto flex items-center justify-center font-bold ring-4 ring-looktop-champagne/20">
                <Truck className="w-4 h-4" />
              </div>
              <p className="font-bold text-looktop-black text-[11px]">In Transit</p>
            </div>
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full bg-looktop-stone text-looktop-slate mx-auto flex items-center justify-center font-bold">
                ○
              </div>
              <p className="font-semibold text-looktop-slate text-[11px]">Delivered</p>
            </div>
          </div>

          {/* Event History Timeline */}
          <div className="space-y-3 pt-4 border-t border-looktop-stone">
            <h4 className="text-xs font-bold uppercase tracking-wider text-looktop-slate">
              Shipment Journey
            </h4>
            <div className="space-y-3">
              {trackedOrder.events.map((evt, idx) => (
                <div key={idx} className="flex space-x-3 text-xs">
                  <div className="w-2 h-2 rounded-full bg-looktop-champagne mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-looktop-black">{evt.title}</p>
                    <p className="text-[11px] text-looktop-slate">{evt.location} • {evt.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-xs text-looktop-slate">
          Loading order tracking portal...
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
