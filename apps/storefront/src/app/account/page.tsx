'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { User, Package, MapPin, Shield, LogOut, ArrowRight, Phone, Mail } from 'lucide-react';

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'addresses'>('profile');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-looktop-stone gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-looktop-slate mb-1">
            <Link href="/" className="hover:text-looktop-black">Home</Link>
            <span>/</span>
            <span className="text-looktop-black font-semibold">Account</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-looktop-black">
            My Account & Orders
          </h1>
        </div>
        <div className="flex items-center space-x-3 text-xs">
          <Link
            href="/track"
            className="px-4 py-2 bg-looktop-ivory border border-looktop-stone rounded font-bold text-looktop-black hover:border-looktop-black transition-colors"
          >
            Track Existing Order
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-xs font-semibold transition-colors text-left ${
              activeTab === 'profile'
                ? 'bg-looktop-black text-looktop-ivory'
                : 'text-looktop-slate hover:bg-looktop-white hover:text-looktop-black'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile Information</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-xs font-semibold transition-colors text-left ${
              activeTab === 'orders'
                ? 'bg-looktop-black text-looktop-ivory'
                : 'text-looktop-slate hover:bg-looktop-white hover:text-looktop-black'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Orders & Returns</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('addresses')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-xs font-semibold transition-colors text-left ${
              activeTab === 'addresses'
                ? 'bg-looktop-black text-looktop-ivory'
                : 'text-looktop-slate hover:bg-looktop-white hover:text-looktop-black'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Saved Addresses</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="md:col-span-3">
          {activeTab === 'profile' && (
            <div className="bg-looktop-white p-6 sm:p-8 rounded-2xl border border-looktop-stone shadow-sm space-y-6">
              <h2 className="font-display text-lg font-bold text-looktop-black">Customer Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-looktop-ivory rounded-lg border border-looktop-stone/60">
                  <span className="text-looktop-slate block text-[11px]">Primary Phone (Verified OTP)</span>
                  <span className="font-semibold text-looktop-black mt-1 block flex items-center">
                    <Phone className="w-3.5 h-3.5 mr-1 text-looktop-champagne" /> +91 98765 43210
                  </span>
                </div>
                <div className="p-4 bg-looktop-ivory rounded-lg border border-looktop-stone/60">
                  <span className="text-looktop-slate block text-[11px]">Email Address</span>
                  <span className="font-semibold text-looktop-black mt-1 block flex items-center">
                    <Mail className="w-3.5 h-3.5 mr-1 text-looktop-champagne" /> shopper@looktop.in
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-200 text-xs text-blue-900 flex items-start space-x-2">
                <Shield className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="leading-relaxed">
                  LookTop employs passwordless phone authentication with encrypted OTP verification. Your communications consent is governed under the Indian Digital Personal Data Protection Act (DPDP), 2023.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="bg-looktop-white p-6 sm:p-8 rounded-2xl border border-looktop-stone shadow-sm space-y-6">
              <h2 className="font-display text-lg font-bold text-looktop-black">Recent Orders</h2>
              <div className="p-6 rounded-xl border border-dashed border-looktop-stone text-center space-y-3">
                <Package className="w-8 h-8 mx-auto text-looktop-slate/60" />
                <p className="text-xs text-looktop-slate font-medium">
                  Have an order reference ID? Use our two-factor protected public tracker.
                </p>
                <Link
                  href="/track"
                  className="inline-flex items-center px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
                >
                  Track an Order <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Link>
              </div>
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="bg-looktop-white p-6 sm:p-8 rounded-2xl border border-looktop-stone shadow-sm space-y-6">
              <h2 className="font-display text-lg font-bold text-looktop-black">Saved Delivery Addresses</h2>
              <div className="p-4 bg-looktop-ivory rounded-xl border border-looktop-stone/70 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-looktop-black">Primary Residence (Default)</span>
                  <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded">
                    Verified PIN
                  </span>
                </div>
                <p className="text-looktop-slate pt-1">Flat 402, Signature Heights, Sector 62</p>
                <p className="text-looktop-slate">Noida, Uttar Pradesh - 201309</p>
                <p className="text-looktop-slate">Contact: +91 98765 43210</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
