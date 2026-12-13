import React from 'react';
import type { Metadata } from 'next';
import { POLICIES } from '@looktop/config';

export const metadata: Metadata = {
  title: 'Terms of Service | LookTop',
  description:
    'Terms of Service governing orders, pricing in INR, UPI payments, ₹100 COD advance, and returns on LookTop.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-black text-white max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Terms of Service</h1>
        <p className="text-xs sm:text-sm text-stone-400">
          LookTop (OS7) — Indian E-Commerce Storefront Terms
        </p>
      </div>

      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 sm:p-6 space-y-4 text-xs sm:text-sm text-stone-300 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">1. Pricing & Currency</h2>
          <p>
            All product prices are listed in Indian Rupees (INR, ₹) inclusive of applicable taxes as
            published on each product page. Order totals and shipping fees are validated server-side
            before payment initiation.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">2. Payment Verification & COD Advance</h2>
          <p>
            UPI and bank-transfer orders remain pending verification until incoming funds are matched
            against the exact order amount. Eligible Cash on Delivery orders require an online
            ₹{POLICIES.cashOnDelivery.advanceAmount} advance, which is deducted from the total payable
            at delivery.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">3. Serviceability & Inventory</h2>
          <p>
            Delivery availability depends on PIN code serviceability. Inventory is reserved temporarily
            during active checkout and committed upon verified payment.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">4. Returns & Contact</h2>
          <p>
            Returns are governed by our {POLICIES.returns.windowDays}-day return policy for unused
            products in original packaging. Support inquiries can be directed to{' '}
            <a href="mailto:support@looktop.in" className="text-looktop-orange hover:underline">
              support@looktop.in
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
