import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy (DPDP Act 2023) | LookTop',
  description:
    'LookTop customer privacy policy, personal data protection, OTP verification data handling, and DPDP grievance contact.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-black text-white max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Privacy Policy (DPDP Act 2023)
        </h1>
        <p className="text-xs sm:text-sm text-stone-400">
          LookTop Retail Private Limited (OS7) — Effective 2026
        </p>
      </div>

      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 sm:p-6 space-y-4 text-xs sm:text-sm text-stone-300 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">1. Data We Collect</h2>
          <p>
            We collect only the details necessary to fulfil your order, verify payments, prevent fraud,
            and deliver customer support: your name, verified 10-digit Indian mobile number, delivery
            address and PIN code, optional email, and order/payment transaction references.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">2. Authentication & Session Protection</h2>
          <p>
            Customer passwords and one-time passcodes (OTPs) are cryptographically hashed on the server
            and are never stored or logged in plaintext. Sessions use signed HttpOnly cookies.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">3. Customer Content & Privacy</h2>
          <p>
            Customer reviews or delivery photographs are displayed only when explicitly approved and with
            private contact details omitted.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-white">4. Grievance Officer</h2>
          <p>
            For data access, correction, or deletion requests under India’s Digital Personal Data
            Protection Act, 2023, contact Mr. Rohan Mehta at{' '}
            <a href="mailto:grievance@looktop.in" className="text-looktop-orange hover:underline">
              grievance@looktop.in
            </a>{' '}
            or support at{' '}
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
