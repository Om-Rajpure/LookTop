'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import {
  ShieldCheck,
  CreditCard,
  Banknote,
  Truck,
  ArrowRight,
  CheckCircle,
  Copy,
  Lock,
  ArrowLeft,
  Smartphone,
  Plus,
} from 'lucide-react';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();

  const [step, setStep] = useState<'address' | 'payment'>('address');
  const [deliveryOption, setDeliveryOption] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'cod'>('upi');
  const [orderConfirmedId, setOrderConfirmedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const discountAmount = items.length > 0 ? 4000 : 0;
  const shippingFee = deliveryOption === 'express' ? 99 : 0;
  const finalTotal = Math.max(0, (subtotal || 20497) - discountAmount + shippingFee);

  const handlePay = () => {
    const generatedId = '#LL12873946';
    setOrderConfirmedId(generatedId);
    clearCart();
  };

  const copyOrderId = () => {
    if (orderConfirmedId) {
      navigator.clipboard.writeText(orderConfirmedId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // Screen 8: Order Confirmation (Exact match to Master Design Screen 8)
  if (orderConfirmedId) {
    return (
      <div className="max-w-md mx-auto px-4 py-8 sm:py-16 text-center space-y-6 bg-white min-h-screen">
        {/* Large Green Checkmark Circle */}
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full mx-auto flex items-center justify-center">
          <CheckCircle className="w-12 h-12" strokeWidth={2.2} />
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-looktop-black">
            Order Placed Successfully!
          </h1>
          <p className="text-xs text-stone-500">
            Thank you for shopping with LookTop.
          </p>
        </div>

        {/* Order Summary Box (Screen 8) */}
        <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs text-left space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Order ID</span>
            <button
              type="button"
              onClick={copyOrderId}
              className="flex items-center space-x-1 font-bold text-looktop-black hover:text-looktop-orange transition-colors"
            >
              <span>{orderConfirmedId}</span>
              <Copy className="w-3.5 h-3.5 text-stone-400" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-stone-500">Order Total</span>
            <span className="font-bold text-looktop-black font-price text-sm">
              ₹{finalTotal.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-stone-200">
            <span className="text-stone-500">Estimated Delivery</span>
            <span className="font-bold text-stone-800">12 - 15 Dec, 2026</span>
          </div>
        </div>

        {/* Action CTAs (Screen 8) */}
        <div className="space-y-2.5 pt-2">
          <Link
            href="/track"
            className="w-full py-3.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center"
          >
            Track Order
          </Link>
          <Link
            href="/collections"
            className="w-full py-3 bg-white border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50 transition-colors flex items-center justify-center"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-4 sm:py-8 space-y-5 bg-white min-h-screen pb-24">
      {/* Header Row */}
      <div className="flex items-center justify-between pb-2 border-b border-stone-200">
        <button
          type="button"
          onClick={() => (step === 'payment' ? setStep('address') : window.history.back())}
          className="flex items-center text-xs font-bold text-looktop-black hover:text-looktop-orange"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          <span>Checkout</span>
        </button>
        <span className="text-xs text-stone-500 font-medium">
          Step {step === 'address' ? '1 of 2' : '2 of 2'}
        </span>
      </div>

      {/* 3-Step Breadcrumb / Stepper (Exact Match to Master Design Screen 6) */}
      <div className="flex items-center justify-between text-[11px] font-medium pt-1 px-2">
        <div className="flex flex-col items-center space-y-1 text-looktop-orange">
          <div className="w-5 h-5 rounded-full bg-looktop-orange text-white flex items-center justify-center text-[10px] font-bold">
            ✓
          </div>
          <span className="font-semibold">Address</span>
        </div>
        <div className={`h-0.5 flex-1 mx-2 mb-4 ${step === 'address' ? 'bg-stone-300' : 'bg-looktop-orange'}`}></div>
        <div className={`flex flex-col items-center space-y-1 ${step === 'address' ? 'text-looktop-orange' : 'text-looktop-orange'}`}>
          <div className="w-5 h-5 rounded-full bg-looktop-orange text-white flex items-center justify-center text-[10px] font-bold">
            {step === 'address' ? '2' : '✓'}
          </div>
          <span className="font-semibold">Shipping</span>
        </div>
        <div className={`h-0.5 flex-1 mx-2 mb-4 ${step === 'payment' ? 'bg-looktop-orange' : 'bg-stone-200'}`}></div>
        <div className={`flex flex-col items-center space-y-1 ${step === 'payment' ? 'text-looktop-orange' : 'text-stone-400'}`}>
          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
            step === 'payment' ? 'bg-looktop-orange text-white' : 'bg-stone-200 text-stone-500'
          }`}>
            3
          </div>
          <span className="font-semibold">Payment</span>
        </div>
      </div>

      {/* STEP 1: ADDRESS & SHIPPING (Screen 6 in Master Design) */}
      {step === 'address' && (
        <div className="space-y-5 pt-2">
          {/* Delivery Address Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-looktop-black">Delivery Address</h2>
              <button type="button" className="text-xs font-bold text-looktop-orange hover:underline">
                Change
              </button>
            </div>

            {/* Selected Address Card (Screen 6) */}
            <div className="p-3.5 bg-orange-50/40 rounded-xl border border-looktop-orange/40 flex items-start space-x-2.5 text-xs">
              <input
                type="radio"
                checked
                readOnly
                className="mt-0.5 accent-looktop-orange cursor-pointer"
              />
              <div className="space-y-0.5 leading-relaxed">
                <span className="font-bold text-looktop-black block">Home</span>
                <p className="text-stone-600">
                  B-402, Raheja Residency, Sector 20, Nerul, Navi Mumbai - 400706
                </p>
                <p className="text-stone-700 font-medium pt-0.5">+91 98765 43210</p>
              </div>
            </div>

            {/* + Add New Address Button (Screen 6) */}
            <button
              type="button"
              className="w-full py-2.5 border border-dashed border-stone-300 rounded-xl text-xs font-bold text-looktop-black hover:border-looktop-orange hover:text-looktop-orange transition-colors flex items-center justify-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Address</span>
            </button>
          </div>

          {/* Delivery Options (Screen 6) */}
          <div className="space-y-2.5 pt-2 border-t border-stone-200">
            <h2 className="font-display text-sm font-bold text-looktop-black">Delivery Options</h2>

            <div className="space-y-2 text-xs">
              <label
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  deliveryOption === 'standard'
                    ? 'border-looktop-orange bg-orange-50/30'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === 'standard'}
                    onChange={() => setDeliveryOption('standard')}
                    className="accent-looktop-orange cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-looktop-black block">Standard Delivery</span>
                    <span className="text-[11px] text-stone-500">3-5 business days</span>
                  </div>
                </div>
                <span className="font-bold text-green-700">Free</span>
              </label>

              <label
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  deliveryOption === 'express'
                    ? 'border-looktop-orange bg-orange-50/30'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === 'express'}
                    onChange={() => setDeliveryOption('express')}
                    className="accent-looktop-orange cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-looktop-black block">Express Delivery</span>
                    <span className="text-[11px] text-stone-500">1-2 business days</span>
                  </div>
                </div>
                <span className="font-bold text-looktop-black font-price">₹99</span>
              </label>
            </div>
          </div>

          {/* Primary CTA (Screen 6) */}
          <div className="pt-3">
            <button
              type="button"
              onClick={() => setStep('payment')}
              className="w-full py-3.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center space-x-1"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: PAYMENT METHOD (Screen 7 in Master Design) */}
      {step === 'payment' && (
        <div className="space-y-5 pt-2">
          <h2 className="font-display text-sm font-bold text-looktop-black">
            Select Payment Method
          </h2>

          {/* Payment Radios (Screen 7) */}
          <div className="space-y-2.5 text-xs">
            <label
              className={`p-3.5 rounded-xl border flex items-center space-x-3 cursor-pointer transition-colors ${
                paymentMethod === 'upi'
                  ? 'border-looktop-orange bg-orange-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={paymentMethod === 'upi'}
                onChange={() => setPaymentMethod('upi')}
                className="accent-looktop-orange cursor-pointer"
              />
              <Smartphone className="w-4 h-4 text-looktop-orange flex-shrink-0" />
              <div className="flex-1">
                <span className="font-bold text-looktop-black block">
                  UPI (Google Pay, PhonePe, Paytm)
                </span>
                <span className="text-[10px] text-stone-500">Instant approval via UPI app</span>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-center space-x-3 cursor-pointer transition-colors ${
                paymentMethod === 'card'
                  ? 'border-looktop-orange bg-orange-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={paymentMethod === 'card'}
                onChange={() => setPaymentMethod('card')}
                className="accent-looktop-orange cursor-pointer"
              />
              <CreditCard className="w-4 h-4 text-looktop-orange flex-shrink-0" />
              <div className="flex-1">
                <span className="font-bold text-looktop-black block">Credit / Debit Card</span>
                <span className="text-[10px] text-stone-500">Visa, Mastercard, RuPay, Amex</span>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-center space-x-3 cursor-pointer transition-colors ${
                paymentMethod === 'netbanking'
                  ? 'border-looktop-orange bg-orange-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={paymentMethod === 'netbanking'}
                onChange={() => setPaymentMethod('netbanking')}
                className="accent-looktop-orange cursor-pointer"
              />
              <Banknote className="w-4 h-4 text-looktop-orange flex-shrink-0" />
              <div className="flex-1">
                <span className="font-bold text-looktop-black block">Net Banking</span>
                <span className="text-[10px] text-stone-500">All major Indian banks</span>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-center space-x-3 cursor-pointer transition-colors ${
                paymentMethod === 'cod'
                  ? 'border-looktop-orange bg-orange-50/30'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="accent-looktop-orange cursor-pointer"
              />
              <Truck className="w-4 h-4 text-looktop-orange flex-shrink-0" />
              <div className="flex-1">
                <span className="font-bold text-looktop-black block">Cash on Delivery (COD)</span>
                <span className="text-[10px] text-stone-500">Pay cash upon delivery at your doorstep</span>
              </div>
            </label>
          </div>

          {/* 100% Secure Payments Trust Badge (Screen 7) */}
          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 flex items-center space-x-2.5 text-xs text-amber-900">
            <ShieldCheck className="w-5 h-5 text-looktop-orange flex-shrink-0" />
            <div>
              <p className="font-bold">100% Secure Payments</p>
              <p className="text-[10px] text-amber-800">
                Your payment information is encrypted and fully secure.
              </p>
            </div>
          </div>

          {/* Final CTA Button (Screen 7) */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handlePay}
              className="w-full py-3.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center space-x-1"
            >
              <span>Pay ₹{finalTotal.toLocaleString('en-IN')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
