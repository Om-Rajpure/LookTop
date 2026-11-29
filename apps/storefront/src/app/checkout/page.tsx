'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Search,
  ShoppingBag,
  MapPin,
  Pencil,
  Plus,
  ChevronRight,
  ShieldCheck,
  Lock,
  CreditCard,
  Building,
  Wallet,
  Calendar,
  Package,
  Info,
  Check,
} from 'lucide-react';

export default function CheckoutPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [selectedDelivery, setSelectedDelivery] = useState<'standard' | 'express'>('standard');
  const [selectedPayment, setSelectedPayment] = useState<
    'upi' | 'card' | 'netbanking' | 'wallets' | 'bnpl' | 'cod'
  >('upi');

  const handleContinueToPayment = () => {
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePaySecurely = () => {
    router.push('/order-success');
  };

  const paymentOptions = [
    {
      id: 'upi',
      name: 'UPI',
      desc: 'Pay with Google Pay, PhonePe, Paytm & more',
      icon: (
        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center font-bold text-[10px] text-emerald-600">
          UPI
        </div>
      ),
    },
    {
      id: 'card',
      name: 'Credit / Debit Card',
      desc: 'Visa, Mastercard, Rupay & more',
      icon: <CreditCard className="w-5 h-5 text-stone-700" />,
    },
    {
      id: 'netbanking',
      name: 'Net Banking',
      desc: 'All major banks supported',
      icon: <Building className="w-5 h-5 text-blue-600" />,
    },
    {
      id: 'wallets',
      name: 'Wallets',
      desc: 'Amazon Pay, Mobikwik & more',
      icon: <Wallet className="w-5 h-5 text-amber-600" />,
    },
    {
      id: 'bnpl',
      name: 'Buy Now, Pay Later',
      desc: 'Simpl, LazyPay, and more',
      icon: <Calendar className="w-5 h-5 text-purple-600" />,
    },
    {
      id: 'cod',
      name: 'Cash on Delivery (COD)',
      desc: 'Pay when you receive your order',
      icon: <Package className="w-5 h-5 text-orange-600" />,
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      
      {/* Top Header Row with Back, Logo, Search & Cart Badge 3 */}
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
          <button
            type="button"
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>
          <Link
            href="/cart"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
              3
            </span>
          </Link>
        </div>
      </div>

      {/* Page Title */}
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
        Checkout
      </h1>

      {/* White Sheet Container (Matching check out.jpeg & checkout 2.jpeg) */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
        
        {/* Step Progress Indicator */}
        <div className="flex items-center justify-between px-4 sm:px-8 py-2">
          {/* Step 1: Address */}
          <div className="flex flex-col items-center">
            <div className="w-7 h-7 rounded-full bg-looktop-orange text-white flex items-center justify-center text-xs font-bold shadow-sm">
              <Check className="w-4 h-4 stroke-[3]" />
            </div>
            <span className="text-[11px] font-bold text-looktop-orange mt-1">
              Address
            </span>
          </div>

          <div
            className={`flex-1 h-0.5 mx-2 ${
              currentStep === 2 ? 'bg-looktop-orange' : 'bg-stone-200'
            }`}
          />

          {/* Step 2: Payment */}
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

          <div className="flex-1 h-0.5 mx-2 bg-stone-200" />

          {/* Step 3: Review */}
          <div className="flex flex-col items-center">
            <div className="w-7 h-7 rounded-full bg-stone-200 text-stone-600 flex items-center justify-center text-xs font-bold">
              3
            </div>
            <span className="text-[11px] font-medium text-stone-500 mt-1">
              Review
            </span>
          </div>
        </div>

        {/* STEP 1 CONTENT: ADDRESS & DELIVERY */}
        {currentStep === 1 && (
          <div className="space-y-5">
            {/* Delivery Address Card */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                  Delivery Address
                </h2>
                <button
                  type="button"
                  className="flex items-center gap-1 text-[11px] font-semibold text-stone-600 hover:text-looktop-orange bg-stone-100 px-2.5 py-1 rounded-full transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Change</span>
                </button>
              </div>

              <div className="border border-stone-200 rounded-2xl p-3.5 flex items-start justify-between bg-stone-50/50">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-orange-100 text-looktop-orange flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-sm font-bold text-black">Home</p>
                    <p className="text-xs text-stone-600 leading-snug max-w-sm">
                      B-402, Raheja Residency, Sector 20, Nerul, Navi Mumbai – 400706
                    </p>
                    <p className="text-xs text-stone-700 font-medium pt-1">
                      +91 98765 43210
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400 mt-1" />
              </div>

              <button
                type="button"
                className="w-full border border-stone-300 hover:border-black rounded-full py-2.5 text-xs font-bold text-black flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Address</span>
              </button>
            </div>

            {/* Delivery Options */}
            <div className="space-y-2.5">
              <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                Delivery Options
              </h2>

              {/* Standard Delivery */}
              <div
                onClick={() => setSelectedDelivery('standard')}
                className={`border rounded-2xl p-3.5 flex items-center justify-between cursor-pointer transition-all ${
                  selectedDelivery === 'standard'
                    ? 'border-looktop-orange bg-[#FFF8F2]'
                    : 'border-stone-200 hover:border-stone-400'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      selectedDelivery === 'standard'
                        ? 'border-looktop-orange'
                        : 'border-stone-400'
                    }`}
                  >
                    {selectedDelivery === 'standard' && (
                      <div className="w-2 h-2 rounded-full bg-looktop-orange" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-black">
                      Standard Delivery
                    </p>
                    <p className="text-[11px] text-stone-500">3 – 5 business days</p>
                  </div>
                </div>
                <span className="text-xs sm:text-sm font-bold text-emerald-600">
                  Free
                </span>
              </div>

              {/* Express Delivery */}
              <div
                onClick={() => setSelectedDelivery('express')}
                className={`border rounded-2xl p-3.5 flex items-center justify-between cursor-pointer transition-all ${
                  selectedDelivery === 'express'
                    ? 'border-looktop-orange bg-[#FFF8F2]'
                    : 'border-stone-200 hover:border-stone-400'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      selectedDelivery === 'express'
                        ? 'border-looktop-orange'
                        : 'border-stone-400'
                    }`}
                  >
                    {selectedDelivery === 'express' && (
                      <div className="w-2 h-2 rounded-full bg-looktop-orange" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-black">
                      Express Delivery
                    </p>
                    <p className="text-[11px] text-stone-500">1 – 2 business days</p>
                  </div>
                </div>
                <span className="text-xs sm:text-sm font-bold text-black">₹99</span>
              </div>
            </div>

            {/* Order Summary Strip */}
            <div className="border border-stone-200 rounded-2xl p-3 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="flex -space-x-2 overflow-hidden">
                  <div className="relative w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
                    <Image
                      src="/images/extracted/cart-item-watch.png"
                      alt="Watch"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <div className="relative w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
                    <Image
                      src="/images/extracted/cart-item-sunglasses.png"
                      alt="Sunglasses"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <div className="relative w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
                    <Image
                      src="/images/extracted/cart-item-hoodie.png"
                      alt="Hoodie"
                      fill
                      className="object-contain"
                    />
                  </div>
                </div>
                <span className="text-xs font-bold text-black ml-2">3 Items</span>
              </div>
              <button
                type="button"
                className="text-xs font-semibold text-stone-600 hover:text-black flex items-center gap-0.5"
              >
                <span>View Items</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Price Details */}
            <div className="space-y-2 pt-1 border-t border-stone-100">
              <h3 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                Price Details
              </h3>
              <div className="space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-stone-700">
                  <span>Item Total (3 Items)</span>
                  <span className="font-bold text-black">₹20,497</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>- ₹4,000</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Coupon Discount</span>
                  <span>- ₹500</span>
                </div>
                <div className="flex justify-between text-stone-700">
                  <span className="inline-flex items-center gap-1">
                    Delivery Charges <Info className="w-3 h-3 text-stone-400" />
                  </span>
                  <span className="text-emerald-600 font-semibold">
                    {selectedDelivery === 'standard' ? 'Free' : '₹99'}
                  </span>
                </div>
              </div>

              {/* Total Amount Box */}
              <div className="bg-[#FFF8F2] border border-orange-100 rounded-2xl p-3.5 flex items-center justify-between mt-2">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-black">Total Amount</p>
                  <p className="text-[11px] text-stone-500">You Save ₹4,500 on this order</p>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-black">
                  ₹{selectedDelivery === 'standard' ? '15,997' : '16,096'}
                </span>
              </div>
            </div>

            {/* Continue to Payment Button */}
            <button
              type="button"
              onClick={handleContinueToPayment}
              className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
            >
              <span>Continue to Payment →</span>
            </button>
          </div>
        )}

        {/* STEP 2 CONTENT: PAYMENT (Matching checkout 2.jpeg) */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
              Select Payment Method
            </h2>

            {/* Payment Methods List */}
            <div className="space-y-2">
              {paymentOptions.map((opt) => (
                <div
                  key={opt.id}
                  onClick={() => setSelectedPayment(opt.id as any)}
                  className={`border rounded-2xl p-3.5 flex items-center justify-between cursor-pointer transition-all ${
                    selectedPayment === opt.id
                      ? 'border-looktop-orange bg-[#FFF8F2]'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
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
                </div>
              ))}
            </div>

            {/* 100% Secure Payments Banner */}
            <div className="bg-[#FFF8F2] border border-orange-200/80 rounded-2xl p-3 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-looktop-orange shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-black">100% Secure Payments</p>
                <p className="text-[11px] text-stone-600">
                  Your payment information is encrypted and fully secure.
                </p>
              </div>
            </div>

            {/* Price Details */}
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <h3 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                Price Details
              </h3>
              <div className="space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-stone-700">
                  <span>Item Total (3 Items)</span>
                  <span className="font-bold text-black">₹20,497</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>- ₹4,000</span>
                </div>
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Coupon Discount</span>
                  <span>- ₹500</span>
                </div>
                <div className="flex justify-between text-stone-700">
                  <span className="inline-flex items-center gap-1">
                    Delivery Charges <Info className="w-3 h-3 text-stone-400" />
                  </span>
                  <span className="text-emerald-600 font-semibold">Free</span>
                </div>
              </div>

              {/* Total Amount Box */}
              <div className="bg-[#FFF8F2] border border-orange-100 rounded-2xl p-3.5 flex items-center justify-between mt-2">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-black">Total Amount</p>
                  <p className="text-[11px] text-stone-500">You Save ₹4,500 on this order</p>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-black">
                  ₹15,997
                </span>
              </div>
            </div>

            {/* Pay Securely CTA Button */}
            <button
              type="button"
              onClick={handlePaySecurely}
              className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
            >
              <Lock className="w-4 h-4" />
              <span>Pay ₹15,997 Securely →</span>
            </button>
          </div>
        )}

      </div>

    </div>
  );
}
