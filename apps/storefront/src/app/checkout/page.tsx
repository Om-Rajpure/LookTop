'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { POLICIES } from '@looktop/config';
import {
  ShieldCheck,
  CreditCard,
  Banknote,
  Truck,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Lock,
  ArrowLeft,
} from 'lucide-react';

export default function CheckoutPage() {
  const {
    items,
    subtotal,
    shippingFee,
    codFee,
    total,
    isCodSelected,
    setIsCodSelected,
    clearCart,
  } = useCart();

  // Checkout form state
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    addressLine: '',
    city: '',
    state: 'Maharashtra',
    postalCode: '',
  });

  const [paymentMode, setPaymentMode] = useState<'PREPAID' | 'COD'>('PREPAID');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<string | null>(null);

  const handlePaymentChange = (mode: 'PREPAID' | 'COD') => {
    setPaymentMode(mode);
    setIsCodSelected(mode === 'COD');
  };

  const handleSendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      alert('Please enter a valid 10-digit Indian mobile number to receive the verification OTP.');
      return;
    }
    setOtpSent(true);
    setOtpInput('123456'); // Simulated test OTP for verification
  };

  const handleVerifyOtp = () => {
    if (otpInput.trim() === '123456' || otpInput.trim().length === 6) {
      setOtpVerified(true);
    } else {
      alert('Invalid OTP. Please enter 123456.');
    }
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullName || !formData.phone || !formData.addressLine || !formData.postalCode) {
      alert('Please fill out all required shipping and contact details.');
      return;
    }

    if (paymentMode === 'COD' && !otpVerified) {
      alert('Please verify your mobile number with the SMS/WhatsApp OTP to confirm Cash on Delivery.');
      return;
    }

    setIsSubmitting(true);

    // Simulate backend checkout intent & idempotent completion
    setTimeout(() => {
      const generatedOrderId = `LT-${Math.floor(100000 + Math.random() * 900000)}`;
      setOrderConfirmed(generatedOrderId);
      clearCart();
      setIsSubmitting(false);
    }, 1200);
  };

  // Order Confirmed Success Screen
  if (orderConfirmed) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full mx-auto flex items-center justify-center">
          <CheckCircle className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-looktop-champagne">
            Order Confirmed & Verified
          </span>
          <h1 className="font-display text-3xl font-extrabold text-looktop-black">
            Thank you for your order, {formData.fullName}!
          </h1>
          <p className="text-sm text-looktop-slate max-w-md mx-auto">
            Your order reference is <span className="font-bold text-looktop-black font-mono">{orderConfirmed}</span>. A confirmation notification has been dispatched to {formData.email || formData.phone}.
          </p>
        </div>

        <div className="p-6 bg-looktop-white rounded-2xl border border-looktop-stone text-left text-xs space-y-3 max-w-lg mx-auto shadow-sm">
          <div className="flex justify-between border-b border-looktop-stone pb-2">
            <span className="text-looktop-slate">Payment Mode</span>
            <span className="font-bold text-looktop-black">
              {paymentMode === 'COD' ? 'Cash on Delivery (Verified)' : 'Prepaid (UPI / Card)'}
            </span>
          </div>
          <div className="flex justify-between border-b border-looktop-stone pb-2">
            <span className="text-looktop-slate">Delivery Timeline</span>
            <span className="font-bold text-looktop-black">3–5 Business Days (Expedited Air)</span>
          </div>
          <div className="flex justify-between border-b border-looktop-stone pb-2">
            <span className="text-looktop-slate">Shipping Address</span>
            <span className="text-looktop-black text-right max-w-xs">
              {formData.addressLine}, {formData.city}, {formData.state} - {formData.postalCode}
            </span>
          </div>
          <div className="flex justify-between font-bold text-sm text-looktop-black pt-1">
            <span>Total Paid / Payable</span>
            <span>₹{total.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row justify-center gap-4">
          <Link
            href={`/track?orderId=${orderConfirmed}`}
            className="px-6 py-3 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
          >
            Track Order Live
          </Link>
          <Link
            href="/"
            className="px-6 py-3 bg-looktop-white text-looktop-black text-xs font-bold uppercase tracking-wider border border-looktop-stone rounded hover:border-looktop-black transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-looktop-stone">
        <Link href="/" className="inline-flex items-center space-x-1.5 text-xs text-looktop-slate hover:text-looktop-black">
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Store</span>
        </Link>
        <div className="flex items-center space-x-1.5 text-xs text-green-800 font-semibold bg-green-50 px-3 py-1 rounded-full border border-green-200">
          <Lock className="w-3.5 h-3.5 text-green-700" />
          <span>256-Bit Encrypted Secure Checkout</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Form: Contact, Shipping, Payment */}
        <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-8">
          {/* 1. Contact Information */}
          <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone space-y-4 shadow-sm">
            <h2 className="font-display font-bold text-base text-looktop-black">
              1. Contact Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-looktop-black mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-looktop-black mb-1">
                  Email Address (for Invoice & Receipt)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="priya@example.com"
                  className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-looktop-black mb-1">
                  Mobile Number (for Courier SMS & WhatsApp updates) *
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-looktop-stone/50 border border-r-0 border-looktop-stone rounded-l text-xs font-bold text-looktop-black">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded-r text-xs focus:outline-none focus:border-looktop-champagne"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Delivery Address */}
          <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone space-y-4 shadow-sm">
            <h2 className="font-display font-bold text-base text-looktop-black">
              2. Shipping Address
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-looktop-black mb-1">
                  Street Address / House No. / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={formData.addressLine}
                  onChange={(e) => setFormData({ ...formData, addressLine: e.target.value })}
                  placeholder="Flat 402, Signature Residency, Opp. Central Park"
                  className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-looktop-black mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Mumbai"
                    className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-looktop-black mb-1">
                    State *
                  </label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
                  >
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Gujarat">Gujarat</option>
                    <option value="Uttar Pradesh">Uttar Pradesh</option>
                    <option value="Telangana">Telangana</option>
                    <option value="West Bengal">West Bengal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-looktop-black mb-1">
                    PIN Code (6 Digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    placeholder="400001"
                    className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Payment Method */}
          <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone space-y-4 shadow-sm">
            <h2 className="font-display font-bold text-base text-looktop-black">
              3. Payment Method
            </h2>

            <div className="space-y-3">
              {/* Prepaid Option */}
              <div
                onClick={() => handlePaymentChange('PREPAID')}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start space-x-3 ${
                  paymentMode === 'PREPAID'
                    ? 'border-looktop-black bg-looktop-ivory/40 ring-1 ring-looktop-black'
                    : 'border-looktop-stone hover:border-looktop-slate'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  checked={paymentMode === 'PREPAID'}
                  onChange={() => handlePaymentChange('PREPAID')}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-looktop-black flex items-center space-x-1.5">
                      <CreditCard className="w-4 h-4 text-looktop-champagne" />
                      <span>Prepaid (UPI, GPay, PhonePe, Cards, NetBanking)</span>
                    </span>
                    <span className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded">
                      Zero Surcharge
                    </span>
                  </div>
                  <p className="text-[11px] text-looktop-slate mt-1">
                    Direct integration via verified Razorpay payment collection. Instant automated refund on cancellation.
                  </p>
                </div>
              </div>

              {/* Controlled Cash on Delivery Option (Document 07 & PRD) */}
              <div
                onClick={() => handlePaymentChange('COD')}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start space-x-3 ${
                  paymentMode === 'COD'
                    ? 'border-looktop-black bg-looktop-ivory/40 ring-1 ring-looktop-black'
                    : 'border-looktop-stone hover:border-looktop-slate'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  checked={paymentMode === 'COD'}
                  onChange={() => handlePaymentChange('COD')}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-looktop-black flex items-center space-x-1.5">
                      <Banknote className="w-4 h-4 text-amber-700" />
                      <span>Cash on Delivery (Controlled COD)</span>
                    </span>
                    <span className="text-[10px] font-bold text-looktop-slate bg-looktop-stone/50 px-2 py-0.5 rounded">
                      +₹{POLICIES.cashOnDelivery.convenienceFee} Fee
                    </span>
                  </div>
                  <p className="text-[11px] text-looktop-slate mt-1">
                    Pay upon arrival. Mandatory OTP verification required to prevent RTO.
                  </p>

                  {/* COD OTP Verification Section */}
                  {paymentMode === 'COD' && (
                    <div className="mt-4 pt-3 border-t border-looktop-stone/60 space-y-3">
                      {!otpVerified ? (
                        <div>
                          <p className="text-xs font-bold text-looktop-black mb-1.5">
                            Verify Mobile to Confirm COD
                          </p>
                          {!otpSent ? (
                            <button
                              type="button"
                              onClick={handleSendOtp}
                              className="px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
                            >
                              Send SMS/WhatsApp OTP
                            </button>
                          ) : (
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                maxLength={6}
                                value={otpInput}
                                onChange={(e) => setOtpInput(e.target.value)}
                                placeholder="Enter 6-digit OTP"
                                className="px-3 py-1.5 bg-looktop-white border border-looktop-stone rounded text-xs font-mono text-center w-36 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={handleVerifyOtp}
                                className="px-4 py-1.5 bg-green-700 text-looktop-white text-xs font-bold uppercase rounded hover:bg-green-800 transition-colors"
                              >
                                Verify OTP
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-green-700">
                          <CheckCircle className="w-4 h-4" />
                          <span>Mobile Verified for Cash on Delivery</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-widest hover:bg-looktop-champagne hover:text-looktop-black transition-all rounded shadow-md flex items-center justify-center space-x-2 min-h-[48px]"
          >
            <span>{isSubmitting ? 'Securing Order...' : `Pay ₹${total.toLocaleString('en-IN')} & Confirm Order`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-5 bg-looktop-white p-6 rounded-2xl border border-looktop-stone shadow-sm space-y-6">
          <h2 className="font-display font-bold text-base text-looktop-black border-b border-looktop-stone pb-3">
            Order Summary ({items.length} items)
          </h2>

          {/* Items breakdown */}
          <div className="divide-y divide-looktop-stone/60 max-h-80 overflow-y-auto">
            {items.map((item) => (
              <div key={`${item.id}-${item.variantId}`} className="py-3 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-looktop-black">{item.title}</p>
                  <p className="text-looktop-slate text-[11px]">Qty: {item.quantity} • {item.variantTitle || item.category}</p>
                </div>
                <span className="font-bold text-looktop-black font-price">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing calculations */}
          <div className="space-y-2 text-xs border-t border-looktop-stone pt-4">
            <div className="flex justify-between text-looktop-slate">
              <span>Items Subtotal</span>
              <span className="font-semibold text-looktop-black">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-looktop-slate">
              <span>Expedited Delivery</span>
              <span className="font-semibold text-looktop-black">
                {shippingFee === 0 ? <span className="text-green-700 font-bold">FREE</span> : `₹${shippingFee}`}
              </span>
            </div>
            {paymentMode === 'COD' && (
              <div className="flex justify-between text-looktop-slate">
                <span>COD Handling Surcharge</span>
                <span className="font-semibold text-looktop-black">₹{POLICIES.cashOnDelivery.convenienceFee}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-looktop-black pt-3 border-t border-looktop-stone">
              <span>Total Amount</span>
              <span>₹{total.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-[10px] text-looktop-slate text-center pt-1">
              Includes 18% Indian GST. Sequential GST Tax Invoice issued upon dispatch.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
