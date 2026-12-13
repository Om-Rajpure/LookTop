'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import type { LookTopOrder } from '@/lib/payment-engine';
import {
  Check,
  Copy,
  Truck,
  Menu,
  Search,
  ShoppingBag,
  Clock,
} from 'lucide-react';

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');

  const [order, setOrder] = useState<LookTopOrder | null>(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/store/orders/${orderId}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.order) setOrder(data.order);
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  const displayOrderNumber = order?.orderNumber ?? '#LT-ORDER';

  const copyToClipboard = () => {
    navigator.clipboard.writeText(displayOrderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <Link
          href="/"
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Home"
        >
          <Menu className="w-6 h-6" />
        </Link>

        <div className="relative h-7 w-36 flex items-center justify-center">
          <Image
            src="/images/logo/looktop-header-dark.png"
            alt="LookTop Official Logo"
            fill
            className="object-contain"
            priority
          />
        </div>

        <div className="flex items-center space-x-2">
          <Link
            href="/collections"
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </Link>
          <Link
            href="/cart"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 sm:p-7 text-black space-y-6 shadow-2xl">
        {loading ? (
          <p className="text-center text-sm text-stone-600 py-10">Loading order details...</p>
        ) : !order ? (
          <div className="text-center space-y-4 py-6">
            <h1 className="text-xl font-extrabold text-black">No Order Selected</h1>
            <p className="text-xs text-stone-600">
              Place an order through checkout to view your verified confirmation.
            </p>
            <Link
              href="/collections"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-looktop-orange text-white text-xs font-bold"
            >
              Explore Collections
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center space-y-2 pt-2">
              <div
                className={`w-16 h-16 rounded-full text-white flex items-center justify-center mx-auto shadow-lg ${
                  order.orderStatus === 'CONFIRMED' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              >
                {order.orderStatus === 'CONFIRMED' ? (
                  <Check className="w-9 h-9 stroke-[3]" />
                ) : (
                  <Clock className="w-8 h-8" />
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-black tracking-tight pt-1">
                {order.orderStatus === 'CONFIRMED'
                  ? 'Order Confirmed!'
                  : 'Order Pending Payment Verification'}
              </h1>
              <p className="text-xs sm:text-sm text-stone-500">
                Thank you for shopping with LookTop.
              </p>
            </div>

            <div className="border border-stone-200 rounded-2xl p-4 bg-stone-50/60 space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-stone-500 font-medium">Order Number</span>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 font-bold text-black hover:text-looktop-orange transition-colors"
                >
                  <span>{order.orderNumber}</span>
                  <Copy className="w-3.5 h-3.5 text-stone-500" />
                  {copied && <span className="text-[10px] text-emerald-600">Copied!</span>}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-stone-500 font-medium">Order Status</span>
                <span className="font-bold text-black">{order.orderStatus}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-stone-500 font-medium">Payment Status</span>
                <span className="font-bold text-black">{order.paymentStatus}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-stone-500 font-medium">Order Total</span>
                <span className="font-extrabold text-black">
                  ₹{order.totalAmountInr.toLocaleString('en-IN')}
                </span>
              </div>

              {order.paymentMethod === 'COD_ADVANCE' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 font-medium">COD Advance Paid</span>
                    <span className="font-bold text-emerald-700">
                      ₹{order.codAdvancePaidInr.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 font-medium">Remaining Payable at Delivery</span>
                    <span className="font-extrabold text-looktop-orange">
                      ₹{order.codRemainingDueInr.toLocaleString('en-IN')}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="bg-[#FFF8F2] border border-orange-200 rounded-2xl p-3.5 flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-orange-100 text-looktop-orange flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-black">Delivery Address</p>
                <p className="text-xs text-stone-600 font-medium">
                  {order.shippingAddress.addressLine}, {order.shippingAddress.city},{' '}
                  {order.shippingAddress.state} – {order.shippingAddress.pincode}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Link
                href={`/track?order_id=${encodeURIComponent(order.orderNumber)}`}
                className="flex items-center justify-center border border-stone-300 hover:border-black text-black font-bold py-3 px-4 rounded-full text-xs sm:text-sm transition-colors text-center"
              >
                Track Order
              </Link>

              <Link
                href="/"
                className="flex items-center justify-center bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3 px-4 rounded-full text-xs sm:text-sm shadow-lg text-center"
              >
                Continue Shopping →
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-white">Loading order...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
