import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CATEGORIES } from '@looktop/config';
import { ShieldCheck, RotateCcw, Truck, Award, CreditCard } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-looktop-black text-looktop-ivory pt-16 pb-12 border-t border-looktop-stone">
      {/* Trust Pillars Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 border-b border-looktop-slate/30">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center sm:text-left">
          <div className="flex flex-col items-center sm:items-start space-y-2">
            <div className="w-10 h-10 rounded-full bg-looktop-ivory/10 flex items-center justify-center text-looktop-champagne">
              <Award className="w-5 h-5" />
            </div>
            <h4 className="font-display font-semibold text-sm text-looktop-ivory">
              100% Owned Inventory
            </h4>
            <p className="text-xs text-looktop-slate">
              Every item is physically inspected, certified, and dispatched from our warehouse.
            </p>
          </div>

          <div className="flex flex-col items-center sm:items-start space-y-2">
            <div className="w-10 h-10 rounded-full bg-looktop-ivory/10 flex items-center justify-center text-looktop-champagne">
              <Truck className="w-5 h-5" />
            </div>
            <h4 className="font-display font-semibold text-sm text-looktop-ivory">
              Complimentary Delivery
            </h4>
            <p className="text-xs text-looktop-slate">
              Free expedited shipping across India on orders over ₹999 with real-time tracking.
            </p>
          </div>

          <div className="flex flex-col items-center sm:items-start space-y-2">
            <div className="w-10 h-10 rounded-full bg-looktop-ivory/10 flex items-center justify-center text-looktop-champagne">
              <RotateCcw className="w-5 h-5" />
            </div>
            <h4 className="font-display font-semibold text-sm text-looktop-ivory">
              7-Day Returns & Exchanges
            </h4>
            <p className="text-xs text-looktop-slate">
              Hassle-free reverse pickups and instant replacements for sizing or quality concerns.
            </p>
          </div>

          <div className="flex flex-col items-center sm:items-start space-y-2">
            <div className="w-10 h-10 rounded-full bg-looktop-ivory/10 flex items-center justify-center text-looktop-champagne">
              <CreditCard className="w-5 h-5" />
            </div>
            <h4 className="font-display font-semibold text-sm text-looktop-ivory">
              Cash on Delivery & UPI
            </h4>
            <p className="text-xs text-looktop-slate">
              Safe prepaid checkout with UPI and card options, plus controlled Cash on Delivery.
            </p>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {/* Brand Intro */}
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <div className="relative h-8 w-40 flex items-center">
                <Image
                  src="/images/logo/looktop-header-dark.png"
                  alt="LookTop Official Logo"
                  fill
                  className="object-contain object-left"
                />
              </div>
            </Link>
            <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
              LookTop is an India-first online fashion and lifestyle destination offering carefully
              curated watches, sunglasses, bags & purses, heavyweight hoodies, leather belts, and
              insulated stainless-steel bottles.
            </p>
            <div className="text-xs text-stone-400 pt-2 space-y-0.5">
              <p>Email: <a href="mailto:support@looktop.in" className="text-looktop-orange hover:underline">support@looktop.in</a></p>
              <p>Operational Hours: Mon–Sat, 10:00 AM – 7:00 PM IST</p>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h5 className="font-display font-semibold text-xs tracking-wider uppercase text-looktop-champagne mb-4">
              Collections
            </h5>
            <ul className="space-y-2 text-xs text-looktop-slate">
              {CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/collections/${cat.handle}`}
                    className="hover:text-looktop-ivory transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h5 className="font-display font-semibold text-xs tracking-wider uppercase text-looktop-champagne mb-4">
              Customer Care
            </h5>
            <ul className="space-y-2 text-xs text-looktop-slate">
              <li>
                <Link href="/track" className="hover:text-looktop-ivory transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-looktop-ivory transition-colors">
                  Shipping & Delivery Policy
                </Link>
              </li>
              <li>
                <Link href="/returns-policy" className="hover:text-looktop-ivory transition-colors">
                  Returns & Refunds Policy
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-looktop-ivory transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal Metrology & Grievance Officer */}
          <div>
            <h5 className="font-display font-semibold text-xs tracking-wider uppercase text-looktop-champagne mb-4">
              Legal & Compliance
            </h5>
            <div className="text-[11px] text-looktop-slate space-y-2 leading-tight">
              <p className="font-semibold text-looktop-ivory">Consumer Protection Compliance:</p>
              <p>Grievance Officer: Mr. Rohan Mehta</p>
              <p>Email: <a href="mailto:grievance@looktop.in" className="text-looktop-champagne">grievance@looktop.in</a></p>
              <p>Registered Entity: LookTop Retail Private Limited</p>
              <p className="pt-2 font-semibold text-looktop-ivory">Legal Metrology Declarations:</p>
              <p>Country of Origin, Net Qty, MRP, and Packer details clearly published on every product detail page.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-looktop-slate/20 text-center sm:flex sm:justify-between sm:items-center text-[11px] text-looktop-slate">
        <p>© 2026 LookTop Retail Pvt. Ltd. All rights reserved.</p>
        <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 mt-4 sm:mt-0">
          <Link href="/privacy-policy" className="hover:text-looktop-ivory transition-colors">
            Privacy Policy (DPDP 2023)
          </Link>
          <Link href="/terms" className="hover:text-looktop-ivory transition-colors">
            Terms of Service
          </Link>
          <Link
            href="/admin"
            data-testid="footer-staff-access-link"
            className="text-stone-600 hover:text-stone-400 transition-colors"
          >
            Staff Access
          </Link>
        </div>
      </div>
    </footer>
  );
}
