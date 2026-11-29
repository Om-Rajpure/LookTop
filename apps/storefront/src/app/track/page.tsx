'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  MessageCircle,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const paramOrderId = searchParams.get('orderId') || '#LL12873946';

  const [orderId, setOrderId] = useState(paramOrderId);

  // Milestone timeline matching Screen 9 in Master Design
  const timeline = [
    {
      title: 'Order Confirmed',
      time: '10 Dec, 2026 • 11:24 AM',
      status: 'completed',
    },
    {
      title: 'Packed',
      time: '11 Dec, 2026 • 02:10 PM',
      status: 'completed',
    },
    {
      title: 'Shipped',
      time: '12 Dec, 2026 • 09:30 AM',
      note: 'Delivery via #DLV7823904531',
      status: 'completed',
    },
    {
      title: 'Out for Delivery',
      time: 'Expected: 14 Dec, 2026',
      status: 'pending',
    },
    {
      title: 'Delivered',
      time: 'Expected: 15 Dec, 2026',
      status: 'pending',
    },
  ];

  return (
    <div className="max-w-md mx-auto px-4 py-4 sm:py-8 space-y-5 bg-white min-h-screen pb-24">
      {/* Header Row (Screen 9 in Master Design) */}
      <div className="flex items-center justify-between pb-2 border-b border-stone-200">
        <Link
          href="/"
          className="flex items-center text-xs font-bold text-looktop-black hover:text-looktop-orange transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>Track Order</span>
        </Link>
        <span className="text-xs font-bold text-looktop-orange">Active</span>
      </div>

      {/* Order Item Card (Screen 9 in Master Design) */}
      <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 flex items-center space-x-3">
        {/* Watch Thumbnail */}
        <div className="relative w-14 h-16 rounded-xl overflow-hidden bg-white border border-stone-200 flex-shrink-0">
          <Image
            src="https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=200&q=80"
            alt="Order item thumbnail"
            fill
            className="object-cover"
            sizes="56px"
          />
        </div>

        <div className="space-y-0.5 min-w-0 flex-1">
          <h2 className="font-bold text-xs text-looktop-black">
            Order {orderId}
          </h2>
          <p className="text-[11px] text-stone-500 font-price">
            ₹16,497 • 3 items
          </p>
        </div>
      </div>

      {/* Vertical Milestone Progress Timeline (Screen 9 in Master Design) */}
      <div className="p-4 bg-white rounded-2xl border border-stone-200 space-y-4">
        {timeline.map((step, idx) => {
          const isDone = step.status === 'completed';
          const isLast = idx === timeline.length - 1;

          return (
            <div key={idx} className="flex items-start space-x-3 relative">
              {/* Vertical connector line */}
              {!isLast && (
                <div
                  className={`absolute left-3 top-5 bottom-0 w-0.5 ${
                    isDone ? 'bg-green-500' : 'bg-stone-200'
                  }`}
                  style={{ transform: 'translateX(-50%)' }}
                />
              )}

              {/* Status Circle / Checkmark */}
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${
                  isDone
                    ? 'bg-green-100 text-green-600'
                    : 'bg-stone-100 text-stone-400 border border-stone-300'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 fill-green-600 text-white" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-stone-300" />
                )}
              </div>

              {/* Step Details */}
              <div className="space-y-0.5 pt-0.5 text-xs">
                <p
                  className={`font-bold ${
                    isDone ? 'text-looktop-black' : 'text-stone-400'
                  }`}
                >
                  {step.title}
                </p>
                <p className="text-[11px] text-stone-500">{step.time}</p>
                {step.note && (
                  <p className="text-[10px] text-looktop-orange font-semibold">
                    {step.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Support Help Button (Screen 9 in Master Design) */}
      <div className="pt-2">
        <a
          href="https://wa.me/919876543210?text=Hello%20LookTop%20Support%2C%20I%20need%20help%20with%20Order%20%23LL12873946"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3 bg-white border border-stone-300 text-looktop-black text-xs font-bold rounded-xl hover:bg-stone-50 hover:border-looktop-orange transition-colors flex items-center justify-center space-x-2"
        >
          <MessageCircle className="w-4 h-4 text-looktop-orange" />
          <span>Need Help? Contact Support</span>
        </a>
      </div>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs">Loading order tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
