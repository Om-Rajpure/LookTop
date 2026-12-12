'use client';

import React, { useState } from 'react';
import { POLICIES } from '@looktop/config';
import { MapPin, CheckCircle2, AlertCircle, Truck, Banknote, Loader2 } from 'lucide-react';

interface DeliveryCheckerProps {
  orderValue: number;
}

interface DeliveryCheckResponse {
  postal_code: string;
  serviceable: boolean;
  cod_available: boolean;
  cod_eligible_for_order?: boolean;
  standard_delivery_days: number | null;
  express_delivery_days: number | null;
  cutoff_time: string;
  message: string;
}

export default function DeliveryChecker({ orderValue }: DeliveryCheckerProps) {
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DeliveryCheckResponse | null>(null);

  const shippingFee =
    orderValue >= POLICIES.shipping.freeShippingThreshold
      ? 0
      : POLICIES.shipping.flatShippingFee;

  const codOrderEligible =
    POLICIES.cashOnDelivery.enabled &&
    orderValue >= POLICIES.cashOnDelivery.minCartValue &&
    orderValue <= POLICIES.cashOnDelivery.maxCartValue;

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setError('Enter a valid 6-digit Indian PIN code (e.g. 400001).');
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/store/delivery-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postal_code: cleaned,
          order_value: orderValue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || 'Unable to verify this PIN code right now.');
        setResult(null);
      } else {
        setResult(data as DeliveryCheckResponse);
      }
    } catch {
      setError('Network error while checking PIN serviceability.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#141416] border border-stone-800/90 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
          <MapPin className="w-4 h-4 text-looktop-orange shrink-0" />
          <span>Check India Delivery &amp; COD</span>
        </div>
        <span className="text-[11px] font-medium text-stone-400">
          {shippingFee === 0 ? (
            <span className="text-emerald-400 font-semibold">Free Shipping</span>
          ) : (
            <span>₹{shippingFee} Shipping (Free ≥ ₹{POLICIES.shipping.freeShippingThreshold})</span>
          )}
        </span>
      </div>

      <form onSubmit={handleCheck} className="flex items-stretch gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
            setPincode(digitsOnly);
            if (error) setError(null);
          }}
          placeholder="Enter 6-digit PIN (e.g. 400001)"
          aria-label="Indian postal PIN code"
          className="flex-1 min-w-0 bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#1f1f23] hover:bg-looktop-orange border border-stone-700 hover:border-looktop-orange text-white text-xs sm:text-sm font-bold transition-colors shrink-0 disabled:opacity-60 flex items-center gap-1.5"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Checking</span>
            </>
          ) : (
            <span>Check</span>
          )}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 text-xs text-red-400 bg-red-950/30 border border-red-900/50 rounded-xl p-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div
          className={`rounded-xl p-3 border text-xs space-y-1.5 ${
            result.serviceable
              ? 'bg-emerald-950/25 border-emerald-800/50 text-stone-200'
              : 'bg-red-950/25 border-red-800/50 text-red-200'
          }`}
        >
          <div className="flex items-start gap-2 font-semibold">
            {result.serviceable ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            )}
            <span>{result.message}</span>
          </div>

          {result.serviceable && (
            <div className="pl-6 space-y-1 text-[11px] text-stone-300">
              <div className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-looktop-orange shrink-0" />
                <span>
                  Standard: {result.standard_delivery_days} business days
                  {result.express_delivery_days
                    ? ` • Express Metro: ${result.express_delivery_days} business days`
                    : ''}
                  {` • Same-day dispatch before ${result.cutoff_time}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-looktop-orange shrink-0" />
                {result.cod_available && codOrderEligible ? (
                  <span>
                    COD available (₹{POLICIES.cashOnDelivery.convenienceFee} COD fee, OTP verified)
                  </span>
                ) : !result.cod_available ? (
                  <span>Cash on Delivery unavailable for this PIN code. Prepaid UPI &amp; Cards accepted.</span>
                ) : (
                  <span>
                    Prepaid only for ₹{orderValue.toLocaleString('en-IN')} (COD applies between ₹
                    {POLICIES.cashOnDelivery.minCartValue.toLocaleString('en-IN')} and ₹
                    {POLICIES.cashOnDelivery.maxCartValue.toLocaleString('en-IN')})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Baseline Shipping & COD Policy Summary */}
      {!result && !error && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-400">
          <span>
            Dispatch from Bhiwandi Hub • Est. {POLICIES.shipping.estimatedDeliveryDaysMin}–
            {POLICIES.shipping.estimatedDeliveryDaysMax} business days
          </span>
          <span>•</span>
          <span>
            {codOrderEligible
              ? `COD available (₹${POLICIES.cashOnDelivery.convenienceFee} fee, OTP verified)`
              : `Prepaid (UPI / Cards / NetBanking)`}
          </span>
        </div>
      )}
    </div>
  );
}
