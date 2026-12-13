import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { POLICIES } from '@looktop/config';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | LookTop',
  description:
    'Answers on LookTop India-wide shipping, UPI payments, ₹100 COD advance, order tracking, and 7-day returns.',
  alternates: { canonical: '/faq' },
};

const FAQS = [
  {
    q: 'How does shipping work across India?',
    a: `We offer complimentary standard shipping on orders above ₹${POLICIES.shipping.freeShippingThreshold}, and ₹${POLICIES.shipping.flatShippingFee} flat shipping below that threshold. Estimated standard delivery is ${POLICIES.shipping.estimatedDeliveryDaysMin}–${POLICIES.shipping.estimatedDeliveryDaysMax} business days where serviceable.`,
  },
  {
    q: 'Why does Cash on Delivery (COD) require a ₹100 advance?',
    a: `COD orders require an advance security payment of ₹${POLICIES.cashOnDelivery.advanceAmount} via UPI at checkout. This ₹${POLICIES.cashOnDelivery.advanceAmount} is deducted directly from your order total so you only pay the remaining balance at delivery.`,
  },
  {
    q: 'Do I need to create an account to shop or track my order?',
    a: 'No. Account creation is optional. Guests can complete checkout and track any order anytime using their Order Reference and OTP verification on the registered mobile number.',
  },
  {
    q: 'How are UPI and bank transfer payments confirmed?',
    a: 'After scanning our verified UPI QR or completing NEFT/IMPS transfer and submitting your UTR reference, our verification team matches the actual bank credit before confirming your order.',
  },
  {
    q: 'What is LookTop’s return window?',
    a: `Unused items in original packaging with tags/box are eligible for return or exchange within ${POLICIES.returns.windowDays} days of delivery via our Returns Center.`,
  },
];

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-black text-white max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-stone-400">
          Verified answers about LookTop orders, payments, and delivery across India.
        </p>
      </div>

      <div className="space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-2"
          >
            <h2 className="text-sm sm:text-base font-bold text-white">{item.q}</h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="pt-2 flex flex-wrap gap-3 text-xs">
        <Link
          href="/track"
          className="px-4 py-2 rounded-full bg-looktop-orange text-white font-bold"
        >
          Track Order
        </Link>
        <Link
          href="/returns"
          className="px-4 py-2 rounded-full border border-stone-700 text-stone-200 font-bold hover:border-looktop-orange"
        >
          Returns & Exchanges
        </Link>
      </div>
    </div>
  );
}
