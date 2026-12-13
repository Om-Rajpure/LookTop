'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PaymentStatus,
} from '@looktop/config';
import { useCart } from '@/context/CartContext';
import type {
  CustomerTrackingStep,
  LookTopOrder,
  LookTopPaymentRequest,
} from '@/lib/payment-engine';
import {
  ChevronLeft,
  Search,
  ShoppingBag,
  Copy,
  Check,
  Truck,
  MapPin,
  Calendar,
  Phone,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Clock,
  XCircle,
  Package,
  CreditCard,
  Lock,
} from 'lucide-react';

interface AuthorizedOrderBundle {
  order: LookTopOrder;
  paymentRequest: LookTopPaymentRequest | null;
  trackingSteps: CustomerTrackingStep[];
}

interface TrackApiResponse {
  authenticated: boolean;
  guestPhoneVerified: boolean;
  maskedGuestPhone: string | null;
  requiresVerification?: boolean;
  orders: AuthorizedOrderBundle[];
  selectedOrder: LookTopOrder | null;
  selectedPaymentRequest: LookTopPaymentRequest | null;
  trackingSteps: CustomerTrackingStep[];
  error?: { code?: string; message?: string };
}

function formatIstTimestamp(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TrackOrderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { itemCount } = useCart();

  const urlOrderId =
    searchParams.get('order_id')?.trim() ||
    searchParams.get('orderId')?.trim() ||
    '';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  const [orders, setOrders] = useState<AuthorizedOrderBundle[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<LookTopOrder | null>(null);
  const [selectedReq, setSelectedReq] = useState<LookTopPaymentRequest | null>(null);
  const [trackingSteps, setTrackingSteps] = useState<CustomerTrackingStep[]>([]);
  const [maskedGuestPhone, setMaskedGuestPhone] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [accessError, setAccessError] = useState<string | null>(null);
  const [showLookupForm, setShowLookupForm] = useState(false);

  // Guest OTP verification form state
  const [lookupOrderRef, setLookupOrderRef] = useState(urlOrderId);
  const [lookupPhone, setLookupPhone] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [sandboxOtpNotice, setSandboxOtpNotice] = useState<string | null>(null);
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);

  useEffect(() => {
    if (urlOrderId) {
      setLookupOrderRef(urlOrderId);
    }
  }, [urlOrderId]);

  const loadTrackData = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const query = urlOrderId
          ? `?order_id=${encodeURIComponent(urlOrderId)}`
          : '';
        const res = await fetch(`/api/store/track${query}`, { cache: 'no-store' });
        const data = (await res.json()) as TrackApiResponse;

        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setIsAuthenticated(Boolean(data.authenticated));
        setMaskedGuestPhone(data.maskedGuestPhone ?? null);

        if (!res.ok) {
          setAccessError(
            data.error?.message || 'Unable to access requested order.'
          );
          setSelectedOrder(null);
          setSelectedReq(null);
          setTrackingSteps([]);
          return;
        }

        setAccessError(null);
        setSelectedOrder(data.selectedOrder ?? null);
        setSelectedReq(data.selectedPaymentRequest ?? null);
        setTrackingSteps(Array.isArray(data.trackingSteps) ? data.trackingSteps : []);
      } catch {
        setAccessError('Network error while checking live order status.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [urlOrderId]
  );

  useEffect(() => {
    loadTrackData(false);
  }, [loadTrackData]);

  // Live refresh on focus and periodic 15s sync when tracking an order
  useEffect(() => {
    const onFocus = () => {
      loadTrackData(true);
    };
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => {
      loadTrackData(true);
    }, 15000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [loadTrackData]);

  const handleSelectOrder = (orderNumber: string) => {
    router.replace(`/track?order_id=${encodeURIComponent(orderNumber)}`);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpSubmitting(true);
    setOtpError(null);
    setSandboxOtpNotice(null);

    try {
      const res = await fetch('/api/store/track/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_reference: lookupOrderRef.trim(),
          phone: lookupPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data?.error?.message || 'Unable to request OTP.');
        return;
      }

      setOtpRequested(true);
      setSandboxOtpNotice(data.message || null);
    } catch {
      setOtpError('Network error requesting verification OTP.');
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpSubmitting(true);
    setOtpError(null);

    try {
      const res = await fetch('/api/store/track/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_reference: lookupOrderRef.trim(),
          phone: lookupPhone.trim(),
          otp: otpInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data?.error?.message || 'OTP verification failed.');
        return;
      }

      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setSelectedOrder(data.selectedOrder ?? null);
      setSelectedReq(data.selectedPaymentRequest ?? null);
      setTrackingSteps(Array.isArray(data.trackingSteps) ? data.trackingSteps : []);
      setMaskedGuestPhone(data.verifiedPhone ?? null);
      setAccessError(null);
      setShowLookupForm(false);
      setOtpRequested(false);
      setOtpInput('');
      setSandboxOtpNotice(null);

      if (data.selectedOrder?.orderNumber) {
        router.replace(
          `/track?order_id=${encodeURIComponent(data.selectedOrder.orderNumber)}`
        );
      }
    } catch {
      setOtpError('Network error verifying OTP.');
    } finally {
      setOtpSubmitting(false);
    }
  };

  const copyOrderNumber = () => {
    if (!selectedOrder) return;
    navigator.clipboard.writeText(selectedOrder.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalUnits = selectedOrder
    ? selectedOrder.items.reduce((acc, item) => acc + item.quantity, 0)
    : 0;
  const amountPaid = selectedOrder
    ? typeof selectedOrder.amountPaidInr === 'number'
      ? selectedOrder.amountPaidInr
      : selectedOrder.paymentMethod === 'COD_ADVANCE'
      ? selectedOrder.codAdvancePaidInr + selectedOrder.codCollectedAtDeliveryInr
      : selectedOrder.paymentStatus === 'PAID'
      ? selectedOrder.totalAmountInr
      : 0
    : 0;
  const amountRemaining = selectedOrder
    ? typeof selectedOrder.amountRemainingInr === 'number'
      ? selectedOrder.amountRemainingInr
      : selectedOrder.paymentMethod === 'COD_ADVANCE'
      ? selectedOrder.codRemainingDueInr
      : Math.max(0, selectedOrder.totalAmountInr - amountPaid)
    : 0;

  const paymentLabel = selectedOrder
    ? PAYMENT_STATUS_LABELS[selectedOrder.paymentStatus as PaymentStatus] ||
      selectedOrder.paymentStatus
    : '';
  const orderLabel = selectedOrder
    ? ORDER_STATUS_LABELS[selectedOrder.orderStatus as OrderStatus] ||
      selectedOrder.orderStatus
    : '';

  const needsVerificationScreen =
    !loading && (Boolean(accessError) || (!selectedOrder && orders.length === 0) || showLookupForm);

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Header Row */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Back"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <Link href="/" className="relative h-7 w-36 flex items-center justify-center">
          <Image
            src="/images/logo/looktop-header-dark.png"
            alt="LookTop Official Logo"
            fill
            className="object-contain"
            priority
          />
        </Link>

        <div className="flex items-center space-x-2">
          <Link
            href="/collections"
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Browse collections"
          >
            <Search className="w-5 h-5" />
          </Link>
          <Link
            href="/cart"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Page Title & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Order Tracking
          </h1>
          <p className="text-[11px] text-stone-400">
            {isAuthenticated
              ? 'Synced to your LookTop account'
              : maskedGuestPhone
              ? `Verified mobile: ${maskedGuestPhone}`
              : 'Live backend payment & fulfilment status'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLookupForm((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-[#141416] border border-stone-800 hover:border-looktop-orange text-[11px] font-bold text-stone-200 transition-colors"
            >
              {showLookupForm ? 'Back to Orders' : 'Verify Another Order'}
            </button>
          )}
          <button
            type="button"
            onClick={() => loadTrackData(true)}
            disabled={refreshing}
            data-testid="track-refresh-btn"
            className="px-3 py-1.5 rounded-full bg-[#141416] border border-stone-800 hover:border-looktop-orange text-[11px] font-bold text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Authorized Order Switcher (Case B: Multiple orders sorted newest first) */}
      {orders.length > 0 && !showLookupForm && (
        <div
          data-testid="track-orders-switcher"
          className="bg-[#111114] border border-stone-800 rounded-2xl p-3 space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] text-stone-400 px-1">
            <span className="font-bold uppercase tracking-wider text-stone-300">
              Your Orders ({orders.length}) — Newest First
            </span>
            <Link href="/account" className="text-looktop-orange hover:underline font-semibold">
              My Account →
            </Link>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {orders.map(({ order }) => {
              const active = selectedOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  data-testid={`track-select-${order.orderNumber}`}
                  onClick={() => handleSelectOrder(order.orderNumber)}
                  className={`shrink-0 text-left rounded-xl px-3 py-2 border transition-all text-xs min-w-[190px] ${
                    active
                      ? 'border-looktop-orange bg-looktop-orange/15 text-white'
                      : 'border-stone-800 bg-black/60 text-stone-300 hover:border-stone-600'
                  }`}
                >
                  <p className="font-mono font-bold truncate">{order.orderNumber}</p>
                  <p className="text-[11px] text-stone-400 truncate">
                    ₹{order.totalAmountInr.toLocaleString('en-IN')} •{' '}
                    {PAYMENT_STATUS_LABELS[order.paymentStatus as PaymentStatus] ||
                      order.paymentStatus}
                  </p>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    {formatIstTimestamp(order.createdAt)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* White Sheet Container matching LookTop Tracking card identity */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
        {loading ? (
          <div className="py-12 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-looktop-orange animate-spin mx-auto" />
            <p className="text-xs sm:text-sm font-medium text-stone-600">
              Loading authoritative order &amp; payment records...
            </p>
          </div>
        ) : needsVerificationScreen ? (
          <div data-testid="track-guest-verification-card" className="space-y-4 py-1">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FFF0E6] text-looktop-orange flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-black">
                  Track Your LookTop Order
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  Enter your Order Reference and registered 10-digit Indian mobile number to
                  verify via OTP and view live payment and dispatch status.
                </p>
              </div>
            </div>

            {accessError && (
              <div
                data-testid="track-access-error"
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{accessError}</span>
              </div>
            )}

            {otpError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{otpError}</span>
              </div>
            )}

            {sandboxOtpNotice && (
              <div
                data-testid="track-sandbox-otp-notice"
                className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3 text-xs font-medium"
              >
                {sandboxOtpNotice}
              </div>
            )}

            <form
              onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label
                  htmlFor="track-order-ref"
                  className="text-xs font-bold text-stone-700 block"
                >
                  Order Reference
                </label>
                <input
                  id="track-order-ref"
                  data-testid="track-order-ref-input"
                  type="text"
                  required
                  value={lookupOrderRef}
                  onChange={(e) => setLookupOrderRef(e.target.value.toUpperCase())}
                  placeholder="e.g. LT-20261213-BDF3"
                  className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-sm font-mono text-black bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="track-phone"
                  className="text-xs font-bold text-stone-700 block"
                >
                  Registered 10-digit Mobile Number
                </label>
                <input
                  id="track-phone"
                  data-testid="track-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={lookupPhone}
                  onChange={(e) =>
                    setLookupPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))
                  }
                  placeholder="10-digit Indian mobile"
                  className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-sm text-black bg-white focus:outline-none"
                />
              </div>

              {otpRequested && (
                <div className="space-y-1">
                  <label
                    htmlFor="track-otp"
                    className="text-xs font-bold text-stone-700 block"
                  >
                    6-Digit Verification OTP
                  </label>
                  <input
                    id="track-otp"
                    data-testid="track-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) =>
                      setOtpInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                    }
                    placeholder="Enter 6-digit OTP"
                    className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-widest text-black bg-white focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={otpSubmitting}
                  data-testid={
                    otpRequested ? 'track-verify-otp-btn' : 'track-request-otp-btn'
                  }
                  className="flex-1 min-w-[180px] bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3 px-5 rounded-full text-xs sm:text-sm shadow-md transition-colors disabled:opacity-60"
                >
                  {otpSubmitting
                    ? 'Verifying...'
                    : otpRequested
                    ? 'Verify OTP & Track Order'
                    : 'Send Verification OTP'}
                </button>

                {otpRequested && (
                  <button
                    type="button"
                    disabled={otpSubmitting}
                    onClick={handleRequestOtp}
                    className="px-4 py-3 rounded-full border border-stone-300 hover:border-black text-xs font-bold text-black"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </form>

            <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600">
              <span>Have a registered account?</span>
              <Link href="/account" className="font-bold text-looktop-orange hover:underline">
                Sign in on My Account →
              </Link>
            </div>
          </div>
        ) : selectedOrder ? (
          <>
            {/* Order Meta Header Card */}
            <div
              data-testid="track-order-header"
              className="border border-stone-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 bg-stone-50/60"
            >
              {/* Real Item Thumbnails */}
              <div className="flex flex-col items-start sm:items-center">
                <div className="flex -space-x-2 overflow-hidden">
                  {selectedOrder.items.slice(0, 3).map((item, idx) => (
                    <div
                      key={`${item.variantId}-${idx}`}
                      className="relative w-11 h-11 rounded-lg border border-stone-200 bg-white overflow-hidden"
                    >
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-contain"
                        sizes="44px"
                      />
                    </div>
                  ))}
                </div>
                <span className="bg-[#FFF0E6] text-looktop-orange font-bold text-[10px] px-2 py-0.5 rounded-full mt-1.5">
                  {totalUnits} {totalUnits === 1 ? 'Item' : 'Items'}
                </span>
              </div>

              {/* Order Reference, Date & Total */}
              <div className="space-y-1 text-left sm:text-right text-xs ml-auto">
                <div className="flex items-center sm:justify-end gap-1.5">
                  <span className="text-stone-500">Order ID</span>
                  <button
                    type="button"
                    onClick={copyOrderNumber}
                    data-testid="track-order-number"
                    className="font-mono font-extrabold text-black hover:text-looktop-orange flex items-center gap-1"
                  >
                    <span>{selectedOrder.orderNumber}</span>
                    <Copy className="w-3 h-3 text-stone-400" />
                    {copied && <span className="text-[10px] text-emerald-600">Copied</span>}
                  </button>
                </div>
                <div>
                  <span className="text-stone-500 mr-1.5">Placed on</span>
                  <span className="font-semibold text-stone-800">
                    {formatIstTimestamp(selectedOrder.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 mr-1.5">Total Amount</span>
                  <span
                    data-testid="track-order-total"
                    className="font-extrabold text-sm sm:text-base text-black"
                  >
                    ₹{selectedOrder.totalAmountInr.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Dual Payment & Order Status Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="border border-stone-200 rounded-2xl p-3 bg-stone-50/40 space-y-1">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-500 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-looktop-orange" />
                  <span>Payment Status</span>
                </p>
                <p
                  data-testid="track-payment-status"
                  className={`text-sm font-extrabold ${
                    selectedOrder.paymentStatus === 'PAID'
                      ? 'text-emerald-700'
                      : selectedOrder.paymentStatus === 'PAYMENT_FAILED' ||
                        selectedOrder.paymentStatus === 'EXPIRED'
                      ? 'text-red-700'
                      : 'text-amber-700'
                  }`}
                >
                  {paymentLabel}
                </p>
                <p className="text-[11px] text-stone-600">
                  Paid: <strong>₹{amountPaid.toLocaleString('en-IN')}</strong> • Remaining:{' '}
                  <strong>₹{amountRemaining.toLocaleString('en-IN')}</strong>
                </p>
                {selectedOrder.paymentConfirmedAt && (
                  <p className="text-[10px] text-stone-500">
                    Confirmed: {formatIstTimestamp(selectedOrder.paymentConfirmedAt)}
                  </p>
                )}
              </div>

              <div className="border border-stone-200 rounded-2xl p-3 bg-stone-50/40 space-y-1">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-500 flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-looktop-orange" />
                  <span>Order Fulfilment Status</span>
                </p>
                <p
                  data-testid="track-order-status"
                  className="text-sm font-extrabold text-looktop-orange"
                >
                  {orderLabel}
                </p>
                <p className="text-[11px] text-stone-600">
                  Method: <strong>{selectedOrder.paymentMethod}</strong>
                  {(selectedOrder.verifiedUtr || selectedReq?.submittedUtr) &&
                    ` • Ref: ${selectedOrder.verifiedUtr || selectedReq?.submittedUtr}`}
                </p>
                {selectedOrder.courierPartner && (
                  <p className="text-[10px] text-stone-700 font-semibold">
                    {selectedOrder.courierPartner}
                    {selectedOrder.trackingNumber ? ` (${selectedOrder.trackingNumber})` : ''}
                  </p>
                )}
              </div>
            </div>

            {/* Payment Rejection / Retry Notice */}
            {selectedOrder.paymentStatus === 'PAYMENT_FAILED' && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 text-xs text-red-800 space-y-1">
                <p className="font-bold">Payment Verification Issue</p>
                <p>
                  {selectedReq?.rejectionReason ||
                    'Your previous payment proof could not be verified. Please contact LookTop support for assistance.'}
                </p>
              </div>
            )}

            {/* Cancelled / Expired Banner */}
            {(selectedOrder.orderStatus === 'CANCELLED' ||
              selectedOrder.orderStatus === 'RETURNED') && (
              <div className="bg-stone-100 border border-stone-300 rounded-2xl p-3.5 text-xs text-stone-800 flex items-start gap-2">
                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    Order {orderLabel}
                    {selectedOrder.paymentStatus === 'EXPIRED' ? ' (Reservation Expired)' : ''}
                  </p>
                  <p className="text-stone-600 mt-0.5">
                    Updated: {formatIstTimestamp(selectedOrder.updatedAt)}
                  </p>
                </div>
              </div>
            )}

            {/* Purchased Items Breakdown */}
            <div className="border border-stone-200 rounded-2xl p-3.5 space-y-2.5 bg-stone-50/40">
              <p className="text-xs font-extrabold text-black">Purchased Products</p>
              <div className="divide-y divide-stone-200/70">
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.variantId}-${idx}`}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative w-10 h-10 rounded-lg border border-stone-200 bg-white overflow-hidden shrink-0">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-contain"
                          sizes="40px"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-black truncate">{item.title}</p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {item.variantTitle} × {item.quantity} (₹
                          {item.unitPrice.toLocaleString('en-IN')} each)
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-black shrink-0">
                      ₹{item.lineTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-stone-200 pt-2 text-[11px] text-stone-600 space-y-0.5">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{selectedOrder.subtotalInr.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping ({selectedOrder.deliverySpeed})</span>
                  <span>
                    {selectedOrder.shippingFeeInr === 0
                      ? 'FREE'
                      : `₹${selectedOrder.shippingFeeInr.toLocaleString('en-IN')}`}
                  </span>
                </div>
                {selectedOrder.paymentMethod === 'COD_ADVANCE' && (
                  <>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>COD Advance Paid Online</span>
                      <span>₹{selectedOrder.codAdvancePaidInr.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-looktop-orange font-bold">
                      <span>COD Balance Payable on Delivery</span>
                      <span>₹{selectedOrder.codRemainingDueInr.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Authoritative Chronological Tracking Timeline */}
            <div data-testid="track-timeline" className="space-y-3 pt-1">
              <p className="text-xs font-extrabold text-black uppercase tracking-wider">
                Order &amp; Delivery Progress
              </p>

              <div className="space-y-2.5">
                {trackingSteps.map((step, index) => {
                  const isLast = index === trackingSteps.length - 1;
                  const formattedTime = formatIstTimestamp(step.occurredAt);

                  if (step.status === 'active') {
                    return (
                      <div
                        key={step.key}
                        data-testid={`timeline-step-${step.key}`}
                        className="bg-[#FFF8F2] border border-orange-200 rounded-2xl p-3 flex items-start space-x-3"
                      >
                        <div className="flex flex-col items-center">
                          <div className="w-7 h-7 rounded-full bg-looktop-orange text-white flex items-center justify-center shadow-sm">
                            {step.key === 'SHIPPED' || step.key === 'OUT_FOR_DELIVERY' ? (
                              <Truck className="w-4 h-4" />
                            ) : step.key === 'ORDER_CONFIRMED' ||
                              step.key === 'PAYMENT_CONFIRMED' ? (
                              <ShieldCheck className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                          </div>
                          {!isLast && <div className="w-0.5 h-6 bg-stone-200 mt-1" />}
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs sm:text-sm font-extrabold text-black">
                            {step.label}
                          </p>
                          {formattedTime && (
                            <p className="text-[11px] text-looktop-orange font-bold">
                              {formattedTime}
                            </p>
                          )}
                          <p className="text-[11px] text-stone-700">{step.description}</p>
                        </div>
                      </div>
                    );
                  }

                  if (step.status === 'issue') {
                    return (
                      <div
                        key={step.key}
                        data-testid={`timeline-step-${step.key}`}
                        className="bg-red-50 border border-red-200 rounded-2xl p-3 flex items-start space-x-3"
                      >
                        <div className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                          <XCircle className="w-3.5 h-3.5" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs sm:text-sm font-bold text-red-900">{step.label}</p>
                          {formattedTime && (
                            <p className="text-[11px] text-red-700">{formattedTime}</p>
                          )}
                          <p className="text-[11px] text-red-800">{step.description}</p>
                        </div>
                      </div>
                    );
                  }

                  if (step.status === 'completed') {
                    return (
                      <div
                        key={step.key}
                        data-testid={`timeline-step-${step.key}`}
                        className="flex items-start space-x-3"
                      >
                        <div className="flex flex-col items-center">
                          <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                          {!isLast && <div className="w-0.5 h-7 bg-emerald-500 mt-1" />}
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs sm:text-sm font-bold text-black">{step.label}</p>
                          {formattedTime && (
                            <p className="text-[11px] text-stone-500">{formattedTime}</p>
                          )}
                          <p className="text-[11px] text-stone-600">{step.description}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={step.key}
                      data-testid={`timeline-step-${step.key}`}
                      className="flex items-start space-x-3 pl-0.5"
                    >
                      <div className="flex flex-col items-center">
                        <div className="w-5 h-5 rounded-full border-2 border-stone-300 bg-white shrink-0 mt-0.5" />
                        {!isLast && <div className="w-0.5 h-6 bg-stone-200 mt-1" />}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs sm:text-sm font-bold text-stone-400">
                          {step.label}
                        </p>
                        <p className="text-[11px] text-stone-400">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Delivery Destination Card */}
            <div className="border border-stone-200 rounded-2xl p-3.5 flex items-center space-x-3.5 bg-stone-50/50">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
                <Image
                  src="/images/extracted/delivery-rider.png"
                  alt="Delivery Partner"
                  fill
                  className="object-contain"
                />
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-looktop-orange font-bold text-xs">
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="text-black">Delivery Destination</span>
                </div>
                <p className="text-xs font-bold text-black">{selectedOrder.customerName}</p>
                <p className="text-xs text-stone-600 leading-snug">
                  {selectedOrder.shippingAddress.addressLine},{' '}
                  {selectedOrder.shippingAddress.city},{' '}
                  {selectedOrder.shippingAddress.state} –{' '}
                  {selectedOrder.shippingAddress.pincode}
                </p>
                <p className="text-[11px] text-stone-500">
                  Mobile: {selectedOrder.customerPhone}
                </p>
              </div>
            </div>

            {/* Delivery Window Bar */}
            <div className="bg-[#FFF8F2] border border-orange-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5">
                <Calendar className="w-5 h-5 text-looktop-orange shrink-0" />
                <div>
                  <p className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold">
                    {selectedOrder.deliverySpeed === 'express'
                      ? 'Express Shipping Window'
                      : 'Standard Shipping Window'}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-looktop-orange">
                    {selectedOrder.orderStatus === 'DELIVERED'
                      ? 'Delivered'
                      : selectedOrder.orderStatus === 'CANCELLED'
                      ? 'Cancelled'
                      : selectedOrder.deliverySpeed === 'express'
                      ? '1–2 Business Days after Dispatch'
                      : '3–6 Business Days after Dispatch'}
                  </p>
                </div>
              </div>

              <div className="bg-orange-100 text-looktop-orange text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-looktop-orange" />
                <span>{orderLabel}</span>
              </div>
            </div>

            {/* 2 Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                href="/returns"
                className="flex items-center justify-center gap-1.5 border border-stone-300 hover:border-black text-black font-bold py-3 px-4 rounded-full text-xs sm:text-sm transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Help &amp; Returns</span>
              </Link>

              <Link
                href="/collections"
                className="flex items-center justify-center gap-1.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3 px-4 rounded-full text-xs sm:text-sm shadow-lg transition-transform active:scale-98"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Continue Shopping</span>
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-white">Loading order tracking...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
