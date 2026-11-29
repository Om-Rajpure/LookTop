import React from 'react';
import Link from 'next/link';
import { Truck, ShieldCheck, Clock, MapPin } from 'lucide-react';
import { POLICIES } from '@looktop/config';

export default function ShippingPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
      <div>
        <div className="flex items-center space-x-2 text-xs text-looktop-slate mb-1">
          <Link href="/" className="hover:text-looktop-black">Home</Link>
          <span>/</span>
          <span className="text-looktop-black font-semibold">Shipping Policy</span>
        </div>
        <h1 className="font-display text-3xl font-extrabold text-looktop-black">
          Shipping & Delivery Policy
        </h1>
        <p className="text-xs text-looktop-slate mt-1">
          Last Updated: November 2026 • Compliant with Indian Consumer Protection (E-Commerce) Rules
        </p>
      </div>

      <div className="space-y-6 text-xs text-looktop-black leading-relaxed">
        <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone space-y-3">
          <h2 className="font-display text-base font-bold flex items-center text-looktop-black">
            <Truck className="w-4 h-4 mr-2 text-looktop-champagne" />
            1. Express Order Processing & Fulfillment
          </h2>
          <p>
            All LookTop orders are fulfilled exclusively from our company-owned centralized fulfillment hub in Bhiwandi, Maharashtra. Every single product undergoes a 14-point physical quality inspection before placement into tamper-evident security packaging.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Orders placed before 2:00 PM IST Monday to Saturday are dispatched on the same business day.</li>
            <li>Orders placed after 2:00 PM IST or on Sundays/national holidays are dispatched on the next working day.</li>
            <li>Free standard shipping applies automatically to all orders valued at ₹{POLICIES.shipping.freeShippingThreshold} or above.</li>
          </ul>
        </div>

        <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone space-y-3">
          <h2 className="font-display text-base font-bold flex items-center text-looktop-black">
            <Clock className="w-4 h-4 mr-2 text-looktop-champagne" />
            2. Estimated Delivery Timelines
          </h2>
          <p>
            We partner exclusively with tier-1 logistics couriers (Delhivery, BlueDart, Bluedart Apex, DTDC) with end-to-end GPS and SMS milestone notifications:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3 bg-looktop-ivory rounded-lg">
              <span className="font-bold block">Metro Cities (Tier 1)</span>
              <span className="text-looktop-slate">Delhi NCR, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata: <strong>2-3 Business Days</strong></span>
            </div>
            <div className="p-3 bg-looktop-ivory rounded-lg">
              <span className="font-bold block">Rest of India (Tier 2 & 3)</span>
              <span className="text-looktop-slate">State capitals, major towns & 26,000+ pin codes: <strong>4-6 Business Days</strong></span>
            </div>
          </div>
        </div>

        <div className="bg-looktop-white p-6 rounded-2xl border border-looktop-stone space-y-3">
          <h2 className="font-display text-base font-bold flex items-center text-looktop-black">
            <MapPin className="w-4 h-4 mr-2 text-looktop-champagne" />
            3. Cash on Delivery (COD) Rules
          </h2>
          <p>
            Cash on Delivery is supported across eligible Indian pincodes for orders up to ₹{POLICIES.cashOnDelivery.maxCartValue.toLocaleString('en-IN')}. A flat COD convenience charge of ₹{POLICIES.cashOnDelivery.convenienceFee} applies to cover secure cash-collection logistics. All COD orders require automated OTP confirmation via SMS/WhatsApp prior to warehouse release.
          </p>
        </div>
      </div>
    </div>
  );
}
