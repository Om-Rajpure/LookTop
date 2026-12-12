'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { POLICIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import {
  ChevronLeft,
  Search,
  ShoppingBag,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Lock,
  CreditCard,
  Building,
  Wallet,
  Package,
  Info,
  Check,
  AlertCircle,
} from 'lucide-react';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    itemCount,
    subtotal,
    shippingFee,
    isCodSelected,
    setIsCodSelected,
    codFee,
    total,
    clearCart,
  } = useCart();

  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [selectedDelivery, setSelectedDelivery] = useState<'standard' | 'express'>('standard');
  const [selectedPayment, setSelectedPayment] = useState<
    'upi' | 'card' | 'netbanking' | 'wallets' | 'cod'
  >('upi');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const codEligible =
    POLICIES.cashOnDelivery.enabled &&
    subtotal >= POLICIES.cashOnDelivery.minCartValue &&
    subtotal <= POLICIES.cashOnDelivery.maxCartValue;

  const expressSurcharge = selectedDelivery === 'express' ? 99 : 0;
  const effectiveTotal = total + expressSurcharge;

  const mrpTotal = items.reduce(
    (acc, item) => acc + (item.originalPrice ?? item.price) * item.quantity,
    0
  );
  const totalSavings = Math.max(0, mrpTotal - subtotal);

  const handleSelectPayment = (id: 'upi' | 'card' | 'netbanking' | 'wallets' | 'cod') => {
    if (id === 'cod' && !codEligible) return;
    setSelectedPayment(id);
    setIsCodSelected(id === 'cod');
    setCheckoutError(null);
  };

  const handleContinueToPayment = () => {
    if (items.length === 0) {
      setCheckoutError('Your cart is empty. Please add a product first.');
      return;
    }
    if (!fullName.trim() || !/^[6-9][0-9]{9}$/.test(phone.trim())) {
      setCheckoutError('Please enter your full name and a valid 10-digit Indian mobile number.');
      return;
    }
    if (!addressLine.trim() || !city.trim() || !stateName.trim() || !/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      setCheckoutError('Please complete your Indian delivery address and valid 6-digit PIN code.');
      return;
    }
    setCheckoutError(null);
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePaySecurely = async () => {
    setSubmitting(true);
    setCheckoutError(null);
    try {
      const response = await fetch('/api/store/checkout-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'buy_now',
          items: items.map((item) => ({
            product_id: item.id,
            variant_id: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setCheckoutError(data?.error?.message || 'Unable to validate order items.');
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push('/order-success');
    } catch {
      setCheckoutError('Network error while validating checkout intent. Please try again.');
      setSubmitting(false);
    }
  };

  const paymentOptions = [
    {
      id: 'upi' as const,
      name: 'UPI',
      desc: 'Pay with Google Pay, PhonePe, Paytm & BHIM',
      icon: (
        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center font-bold text-[10px] text-emerald-600">
          UPI
        </div>
      ),
      disabled: false,
    },
    {
      id: 'card' as const,
      name: 'Credit / Debit Card',
      desc: 'Visa, Mastercard, RuPay & Maestro',
      icon: <CreditCard className="w-5 h-5 text-stone-700" />,
      disabled: false,
    },
    {
      id: 'netbanking' as const,
      name: 'Net Banking',
      desc: 'All major Indian banks supported',
      icon: <Building className="w-5 h-5 text-blue-600" />,
      disabled: false,
    },
    {
      id: 'wallets' as const,
      name: 'Wallets',
      desc: 'Amazon Pay, Mobikwik & PhonePe Wallet',
      icon: <Wallet className="w-5 h-5 text-amber-600" />,
      disabled: false,
    },
    {
      id: 'cod' as const,
      name: 'Cash on Delivery (COD)',
      desc: codEligible
        ? `₹${POLICIES.cashOnDelivery.convenienceFee} COD handling fee • OTP verification required`
        : `Available on orders ₹${POLICIES.cashOnDelivery.minCartValue.toLocaleString(
            'en-IN'
          )}–₹${POLICIES.cashOnDelivery.maxCartValue.toLocaleString('en-IN')} only`,
      icon: <Package className="w-5 h-5 text-orange-600" />,
      disabled: !codEligible,
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Header Row */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (currentStep === 2) setCurrentStep(1);
            else router.push('/cart');
          }}
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Back"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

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
            <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
              {itemCount}
            </span>
          </Link>
        </div>
      </div>

      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">Checkout</h1>

      {items.length === 0 ? (
        <div className="bg-[#141416] border border-stone-800 rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-stone-300">Your bag is currently empty.</p>
          <Link
            href="/collections"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-looktop-orange text-white text-xs font-bold"
          >
            Shop LookTop Collections
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
          {/* Step Progress Indicator */}
          <div className="flex items-center justify-between px-4 sm:px-8 py-2">
            <div className="flex flex-col items-center">
              <div className="w-7 h-7 rounded-full bg-looktop-orange text-white flex items-center justify-center text-xs font-bold shadow-sm">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
              <span className="text-[11px] font-bold text-looktop-orange mt-1">Address</span>
            </div>

            <div
              className={`flex-1 h-0.5 mx-2 ${
                currentStep === 2 ? 'bg-looktop-orange' : 'bg-stone-200'
              }`}
            />

            <div className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  currentStep === 2
                    ? 'bg-looktop-orange text-white shadow-sm'
                    : 'bg-stone-200 text-stone-600'
                }`}
              >
                2
              </div>
              <span
                className={`text-[11px] font-bold mt-1 ${
                  currentStep === 2 ? 'text-looktop-orange' : 'text-stone-500'
                }`}
              >
                Payment
              </span>
            </div>
          </div>

          {checkoutError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{checkoutError}</span>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-5">
              {/* Indian Delivery Address Form */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-looktop-orange" />
                  <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                    Indian Delivery Address
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                    placeholder="10-digit Mobile Number"
                    className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="House / Flat No., Building, Street, Locality"
                  className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none"
                />

                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3 py-2.5 text-xs sm:text-sm focus:outline-none"
                  />
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3 py-2.5 text-xs sm:text-sm focus:outline-none"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                    }
                    placeholder="6-digit PIN"
                    className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3 py-2.5 text-xs sm:text-sm focus:outline-none"
                  />
                </div>
              </div>

              {/* Delivery Options */}
              <div className="space-y-2.5">
                <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                  Delivery Options
                </h2>

                <button
                  type="button"
                  onClick={() => setSelectedDelivery('standard')}
                  className={`w-full text-left border rounded-2xl p-3.5 flex items-center justify-between transition-all ${
                    selectedDelivery === 'standard'
                      ? 'border-looktop-orange bg-[#FFF8F2]'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-black">Standard Delivery</p>
                    <p className="text-[11px] text-stone-500">
                      {POLICIES.shipping.estimatedDeliveryDaysMin}–
                      {POLICIES.shipping.estimatedDeliveryDaysMax} business days
                    </p>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-emerald-600">
                    {shippingFee === 0 ? 'Free' : `₹${shippingFee}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDelivery('express')}
                  className={`w-full text-left border rounded-2xl p-3.5 flex items-center justify-between transition-all ${
                    selectedDelivery === 'express'
                      ? 'border-looktop-orange bg-[#FFF8F2]'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-black">Express Air Delivery</p>
                    <p className="text-[11px] text-stone-500">1–2 business days (Metro PINs)</p>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-black">+₹99</span>
                </button>
              </div>

              {/* Order Summary Strip */}
              <div className="border border-stone-200 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-black">
                  <span>
                    Order Summary ({itemCount} {itemCount === 1 ? 'Item' : 'Items'})
                  </span>
                  <Link href="/cart" className="text-looktop-orange hover:underline">
                    Edit Cart
                  </Link>
                </div>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={`${item.id}-${item.variantId}`}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="relative w-10 h-10 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden shrink-0">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            className="object-cover"
                            sizes="40px"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-black truncate">{item.title}</p>
                          <p className="text-[11px] text-stone-500 truncate">
                            {item.variantTitle} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-black shrink-0">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Details */}
              <div className="space-y-2 pt-1 border-t border-stone-100">
                <div className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between text-stone-700">
                    <span>MRP Total</span>
                    <span className="font-bold text-black">
                      ₹{mrpTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {totalSavings > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount</span>
                      <span>- ₹{totalSavings.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-700">
                    <span className="inline-flex items-center gap-1">
                      Delivery Charges <Info className="w-3 h-3 text-stone-400" />
                    </span>
                    <span className="font-semibold text-emerald-600">
                      {shippingFee + expressSurcharge === 0
                        ? 'Free'
                        : `₹${shippingFee + expressSurcharge}`}
                    </span>
                  </div>
                </div>

                <div className="bg-[#FFF8F2] border border-orange-100 rounded-2xl p-3.5 flex items-center justify-between mt-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-black">Total Amount</p>
                    {totalSavings > 0 && (
                      <p className="text-[11px] text-stone-500">
                        You save ₹{totalSavings.toLocaleString('en-IN')} on this order
                      </p>
                    )}
                  </div>
                  <span className="text-xl sm:text-2xl font-extrabold text-black">
                    ₹{effectiveTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinueToPayment}
                className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
              >
                <span>Continue to Payment →</span>
              </button>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                Select Payment Method
              </h2>

              <div className="space-y-2">
                {paymentOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => handleSelectPayment(opt.id)}
                    className={`w-full text-left border rounded-2xl p-3.5 flex items-center justify-between transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                      selectedPayment === opt.id
                        ? 'border-looktop-orange bg-[#FFF8F2]'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selectedPayment === opt.id
                            ? 'border-looktop-orange'
                            : 'border-stone-400'
                        }`}
                      >
                        {selectedPayment === opt.id && (
                          <div className="w-2 h-2 rounded-full bg-looktop-orange" />
                        )}
                      </div>

                      <div className="shrink-0">{opt.icon}</div>

                      <div>
                        <p className="text-xs sm:text-sm font-bold text-black leading-tight">
                          {opt.name}
                        </p>
                        <p className="text-[11px] text-stone-500">{opt.desc}</p>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  </button>
                ))}
              </div>

              <div className="bg-[#FFF8F2] border border-orange-200/80 rounded-2xl p-3 flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-looktop-orange shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-black">100% Secure Payments</p>
                  <p className="text-[11px] text-stone-600">
                    15-minute inventory reservation active while completing payment.
                  </p>
                </div>
              </div>

              <div className="bg-[#FFF8F2] border border-orange-100 rounded-2xl p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-black">Payable Total</p>
                  {codFee > 0 && (
                    <p className="text-[11px] text-stone-500">
                      Includes ₹{codFee} COD convenience fee
                    </p>
                  )}
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-black">
                  ₹{effectiveTotal.toLocaleString('en-IN')}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handlePaySecurely}
                className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98 disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Confirming Reservation...'
                    : `Pay ₹${effectiveTotal.toLocaleString('en-IN')} Securely →`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
