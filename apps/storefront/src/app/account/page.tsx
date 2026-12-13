'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PaymentStatus,
} from '@looktop/config';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { validateIndianMobileClient } from '@/lib/phone-client';
import type { SavedCustomerAddress } from '@/lib/customer-data-store';
import type { LookTopOrder, LookTopPaymentRequest } from '@/lib/payment-engine';
import {
  Menu,
  Search,
  ShoppingBag,
  Package,
  Heart,
  Coins,
  ChevronRight,
  MapPin,
  CreditCard,
  Headphones,
  Phone,
  LogIn,
  LogOut,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  KeyRound,
  Trash2,
  Plus,
  CheckCircle2,
} from 'lucide-react';

interface CustomerOrderItem {
  order: LookTopOrder;
  paymentRequest: LookTopPaymentRequest | null;
}

type AuthTab = 'otp' | 'password' | 'register' | 'reset';

export default function MyAccountPage() {
  const {
    count: wishlistCount,
    customer,
    isLoading,
    requestCustomerOtp,
    verifyOtpAndSignIn,
    loginWithPassword,
    resetPasswordWithOtp,
    logoutCustomer,
  } = useWishlist();
  const { itemCount } = useCart();

  const [authTab, setAuthTab] = useState<AuthTab>('otp');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [otpSentNotice, setOtpSentNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  const [orders, setOrders] = useState<CustomerOrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [addresses, setAddresses] = useState<SavedCustomerAddress[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    addressLine: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [addrError, setAddrError] = useState<string | null>(null);

  const fetchAuthorizedOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/store/orders', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data.orders) ? (data.orders as CustomerOrderItem[]) : []);
      } else {
        setOrders([]);
      }
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const fetchSavedAddresses = useCallback(async () => {
    if (!customer) {
      setAddresses([]);
      return;
    }
    try {
      const res = await fetch('/api/store/addresses', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { addresses?: SavedCustomerAddress[] };
        setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
      }
    } catch {
      setAddresses([]);
    }
  }, [customer]);

  useEffect(() => {
    void fetchAuthorizedOrders();
    void fetchSavedAddresses();
  }, [fetchAuthorizedOrders, fetchSavedAddresses, customer?.id]);

  const clearFeedback = () => {
    setAuthError(null);
    setAuthSuccess(null);
  };

  const handleRequestOtp = async () => {
    clearFeedback();
    setOtpSentNotice(null);
    const check = validateIndianMobileClient(phoneInput);
    if (!check.ok) {
      setAuthError(check.message);
      return;
    }
    const purpose =
      authTab === 'register'
        ? 'CUSTOMER_REGISTER'
        : authTab === 'reset'
        ? 'PASSWORD_RESET'
        : 'CUSTOMER_LOGIN';
    const res = await requestCustomerOtp(check.mobile10, purpose);
    if (!res.ok) {
      setAuthError(res.error || 'Unable to send verification OTP.');
    } else {
      setOtpSentNotice(res.message || `OTP sent to ${res.maskedPhone}`);
    }
  };

  const handleOtpAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const check = validateIndianMobileClient(phoneInput);
    if (!check.ok) {
      setAuthError(check.message);
      return;
    }

    if (authTab === 'reset') {
      const res = await resetPasswordWithOtp({
        phone: check.mobile10,
        otp: otpInput.trim(),
        newPassword: passwordInput,
      });
      if (!res.ok) {
        setAuthError(res.error || 'Unable to reset password.');
      } else {
        setAuthSuccess('Password updated cleanly. You are now signed in.');
        setOtpInput('');
        setPasswordInput('');
        setOtpSentNotice(null);
      }
      return;
    }

    const res = await verifyOtpAndSignIn({
      phone: check.mobile10,
      otp: otpInput.trim(),
      mode: authTab === 'register' ? 'REGISTER' : 'LOGIN',
      name: nameInput.trim() || undefined,
      email: emailInput.trim() || undefined,
      password: passwordInput || undefined,
    });

    if (!res.ok) {
      setAuthError(res.error || 'Verification failed.');
    } else {
      setOtpInput('');
      setPasswordInput('');
      setOtpSentNotice(null);
      await fetchAuthorizedOrders();
    }
  };

  const handlePasswordLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const check = validateIndianMobileClient(phoneInput);
    if (!check.ok) {
      setAuthError(check.message);
      return;
    }
    const res = await loginWithPassword(check.mobile10, passwordInput);
    if (!res.ok) {
      setAuthError(res.error || 'Invalid mobile number or password.');
    } else {
      setPasswordInput('');
      await fetchAuthorizedOrders();
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError(null);
    const check = validateIndianMobileClient(addrForm.phone);
    if (!check.ok) {
      setAddrError(check.message);
      return;
    }
    const res = await fetch('/api/store/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...addrForm, phone: check.mobile10 }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAddrError(data?.error?.message || 'Unable to save address.');
      return;
    }
    setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
    setShowAddressForm(false);
    setAddrForm({
      label: 'Home',
      fullName: '',
      phone: '',
      addressLine: '',
      city: '',
      state: '',
      pincode: '',
    });
  };

  const handleDeleteAddress = async (addressId: string) => {
    const res = await fetch('/api/store/addresses', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addressId }),
    });
    if (res.ok) {
      const data = await res.json();
      setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
    }
  };

  const menuItems = [
    {
      title: 'Track My Order',
      subtitle: 'Verify via Mobile OTP or inspect active tracking',
      icon: Package,
      href: '/track',
    },
    {
      title: 'My Wishlist',
      subtitle: `${wishlistCount} saved ${wishlistCount === 1 ? 'piece' : 'pieces'}`,
      icon: Heart,
      href: '/wishlist',
    },
    {
      title: 'Checkout & Payments',
      subtitle: 'Direct UPI QR, Bank Transfer, or ₹100 COD Advance',
      icon: CreditCard,
      href: '/checkout',
    },
    {
      title: 'Help & Support',
      subtitle: 'Get help, raise a return or exchange request',
      icon: Headphones,
      href: '/returns',
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Header Row */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <Link
          href="/"
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Home"
        >
          <Menu className="w-6 h-6" />
        </Link>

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
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">My Account</h1>

      <div className="bg-[#111114] border border-stone-800 rounded-3xl p-4 sm:p-6 text-white space-y-6 shadow-2xl">
        {/* Authenticated Profile OR Optional Customer Auth Card */}
        {customer ? (
          <div
            data-testid="account-authenticated-card"
            className="bg-black border border-looktop-orange/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full bg-looktop-orange text-white font-display font-extrabold text-xl flex items-center justify-center shrink-0 shadow-md">
                {customer.name.slice(0, 1).toUpperCase()}
              </div>

              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                    {customer.name}
                  </h2>
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-stone-300 font-mono">
                  <Phone className="w-3.5 h-3.5 text-looktop-orange shrink-0" />
                  <span>+91 {customer.phone}</span>
                </div>
                <p className="text-[11px] text-emerald-400 font-semibold">
                  Verified mobile account • Cart, wishlist &amp; orders synced
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logoutCustomer}
              disabled={isLoading}
              className="border border-stone-700 hover:border-red-500 hover:text-red-400 rounded-full px-4 py-2 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div
            data-testid="account-login-card"
            className="bg-black border border-stone-800 rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Sign in or Create Account (Optional)
              </h2>
              <p className="text-xs text-stone-400">
                Guests can always shop and checkout without an account. Sign in with your Indian
                mobile number to sync your bag, wishlist, saved addresses, and orders.
              </p>
            </div>

            {/* Auth Mode Selector */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'otp', label: 'Mobile + OTP' },
                  { id: 'password', label: 'Mobile + Password' },
                  { id: 'register', label: 'Create Account' },
                  { id: 'reset', label: 'Forgot Password' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab.id);
                    clearFeedback();
                    setOtpSentNotice(null);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    authTab === tab.id
                      ? 'bg-looktop-orange border-looktop-orange text-white'
                      : 'bg-[#111114] border-stone-800 text-stone-300 hover:border-stone-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {authError && (
              <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-2.5 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && (
              <div className="bg-emerald-950/40 border border-emerald-700/60 text-emerald-200 rounded-xl p-2.5 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{authSuccess}</span>
              </div>
            )}

            {otpSentNotice && (
              <div className="bg-emerald-950/40 border border-emerald-700/60 text-emerald-200 rounded-xl p-2.5 text-xs">
                {otpSentNotice}
              </div>
            )}

            {authTab === 'password' ? (
              <form onSubmit={handlePasswordLoginSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Indian Mobile (+91 or 10 digits)"
                    aria-label="Indian mobile number"
                    className="w-full bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Password"
                    aria-label="Password"
                    className="w-full bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isLoading ? 'Signing in...' : 'Sign In'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpAuthSubmit} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Indian Mobile (+91 or 10 digits)"
                    aria-label="Indian mobile number"
                    className="flex-1 bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={isLoading}
                    className="px-4 py-2.5 rounded-xl bg-stone-900 border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white shrink-0"
                  >
                    Send OTP
                  </button>
                </div>

                {authTab === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Full Name"
                      aria-label="Full Name"
                      className="w-full bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                    />
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Email (optional)"
                      aria-label="Email optional"
                      className="w-full bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="6-digit OTP"
                    aria-label="6-digit OTP"
                    className="w-full bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none font-mono"
                  />
                  {(authTab === 'register' || authTab === 'reset') && (
                    <input
                      type="password"
                      required={authTab === 'reset'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder={
                        authTab === 'reset'
                          ? 'New Strong Password (min 8 chars)'
                          : 'Set Password (optional)'
                      }
                      aria-label="Password"
                      className="w-full bg-[#111114] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {authTab === 'register'
                      ? 'Verify OTP & Create Account'
                      : authTab === 'reset'
                      ? 'Verify OTP & Reset Password'
                      : 'Verify OTP & Sign In'}
                  </span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <Link
            href="/wishlist"
            className="bg-black hover:border-looktop-orange border border-stone-800 rounded-2xl p-3 flex flex-col items-center text-center space-y-1 transition-colors"
          >
            <Heart className="w-5 h-5 text-looktop-orange" />
            <span
              data-testid="account-wishlist-count"
              className="text-base sm:text-lg font-extrabold text-white leading-none"
            >
              {wishlistCount}
            </span>
            <span className="text-[11px] text-stone-400 font-medium">Wishlist</span>
          </Link>

          <Link
            href="/cart"
            className="bg-black hover:border-looktop-orange border border-stone-800 rounded-2xl p-3 flex flex-col items-center text-center space-y-1 transition-colors"
          >
            <ShoppingBag className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-white leading-none">
              {itemCount}
            </span>
            <span className="text-[11px] text-stone-400 font-medium">In Bag</span>
          </Link>

          <Link
            href="/track"
            className="bg-black hover:border-looktop-orange border border-stone-800 rounded-2xl p-3 flex flex-col items-center text-center space-y-1 transition-colors"
          >
            <Coins className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-white leading-none">
              {orders.length}
            </span>
            <span className="text-[11px] text-stone-400 font-medium">Orders</span>
          </Link>
        </div>

        {/* Saved Delivery Addresses (when authenticated) */}
        {customer && (
          <div className="space-y-3 border-t border-stone-800 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">Saved Addresses</h2>
                <p className="text-[11px] text-stone-400">One-click Indian checkout prefill</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressForm((s) => !s)}
                className="px-3 py-1.5 rounded-full border border-stone-700 hover:border-looktop-orange text-[11px] font-bold text-white inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-looktop-orange" />
                <span>{showAddressForm ? 'Cancel' : 'Add Address'}</span>
              </button>
            </div>

            {showAddressForm && (
              <form
                onSubmit={handleSaveAddress}
                className="bg-black border border-stone-800 rounded-2xl p-3.5 space-y-2.5"
              >
                {addrError && <p className="text-xs text-red-400">{addrError}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={addrForm.label}
                    onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    placeholder="Label (Home/Work)"
                    className="bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    value={addrForm.fullName}
                    onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                    placeholder="Full Name"
                    className="bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="tel"
                    required
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    placeholder="10-digit Mobile"
                    className="bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={addrForm.addressLine}
                  onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
                  placeholder="House / Street / Locality"
                  className="w-full bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    placeholder="City"
                    className="bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    placeholder="State"
                    className="bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={addrForm.pincode}
                    onChange={(e) =>
                      setAddrForm({
                        ...addrForm,
                        pincode: e.target.value.replace(/[^0-9]/g, '').slice(0, 6),
                      })
                    }
                    placeholder="PIN (6 digits)"
                    className="bg-[#111114] border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full bg-looktop-orange text-xs font-bold text-white"
                >
                  Save Address
                </button>
              </form>
            )}

            {addresses.length === 0 ? (
              <p className="text-xs text-stone-500">No saved delivery addresses yet.</p>
            ) : (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-black border border-stone-800 rounded-xl p-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-bold text-white">
                        {addr.label} • {addr.fullName}
                      </p>
                      <p className="text-stone-400">
                        {addr.addressLine}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <p className="text-stone-500 font-mono">+91 {addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove address"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-stone-500 hover:text-red-400 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Synchronized Order History (My Orders) */}
        <div className="space-y-3 border-t border-stone-800 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">My Orders</h2>
              <p className="text-[11px] text-stone-400">
                Real-time backend order and payment verification status (newest first)
              </p>
            </div>
            <button
              type="button"
              onClick={fetchAuthorizedOrders}
              disabled={ordersLoading}
              className="px-3 py-1.5 rounded-full border border-stone-700 hover:border-looktop-orange text-[11px] font-bold text-white inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${ordersLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {ordersLoading ? (
            <p className="text-xs text-stone-400 py-4 text-center">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="bg-black border border-stone-800 rounded-2xl p-4 text-center space-y-2">
              <p className="text-xs font-semibold text-stone-300">
                {customer
                  ? 'No orders linked to this verified mobile account yet.'
                  : 'Ordered as a guest or on another device?'}
              </p>
              <Link
                href="/track"
                className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold"
              >
                Track Guest Order with Mobile OTP →
              </Link>
            </div>
          ) : (
            <div className="space-y-3" data-testid="account-orders-list">
              {orders.map(({ order }) => {
                const payLabel =
                  PAYMENT_STATUS_LABELS[order.paymentStatus as PaymentStatus] ||
                  order.paymentStatus;
                const ordLabel =
                  ORDER_STATUS_LABELS[order.orderStatus as OrderStatus] ||
                  order.orderStatus;
                const remaining =
                  order.paymentMethod === 'COD_ADVANCE'
                    ? order.codRemainingDueInr
                    : order.amountRemainingInr ??
                      (order.paymentStatus === 'PAID' ? 0 : order.totalAmountInr);
                const paid =
                  typeof order.amountPaidInr === 'number'
                    ? order.amountPaidInr
                    : order.paymentMethod === 'COD_ADVANCE'
                    ? order.codAdvancePaidInr + order.codCollectedAtDeliveryInr
                    : order.paymentStatus === 'PAID'
                    ? order.totalAmountInr
                    : 0;

                return (
                  <div
                    key={order.id}
                    data-testid={`account-order-${order.orderNumber}`}
                    className="border border-stone-800 rounded-2xl p-3.5 bg-black space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs sm:text-sm font-extrabold text-white">
                          {order.orderNumber}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          {new Date(order.createdAt).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                              : order.paymentStatus === 'PARTIALLY_PAID'
                              ? 'bg-sky-950/60 border-sky-700/60 text-sky-300'
                              : 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                          }`}
                        >
                          {payLabel}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-looktop-orange/15 border border-looktop-orange/40 text-looktop-orange">
                          {ordLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex -space-x-2 shrink-0">
                        {order.items.slice(0, 3).map((item, idx) => (
                          <div
                            key={`${item.variantId}-${idx}`}
                            className="relative w-10 h-10 rounded-lg border border-stone-800 bg-[#141416] overflow-hidden"
                          >
                            <Image
                              src={item.image}
                              alt={item.title}
                              fill
                              className="object-contain"
                              sizes="40px"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-semibold text-white truncate">
                          {order.items.map((i) => `${i.title} × ${i.quantity}`).join(', ')}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          Total: <strong className="text-white">₹{order.totalAmountInr.toLocaleString('en-IN')}</strong> •{' '}
                          Paid: <strong className="text-emerald-400">₹{paid.toLocaleString('en-IN')}</strong> •{' '}
                          Remaining: <strong className="text-looktop-orange">₹{remaining.toLocaleString('en-IN')}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-stone-800/80 text-[11px]">
                      <span className="text-stone-400 font-medium">
                        Method: <strong className="text-stone-200">{order.paymentMethod}</strong>
                      </span>
                      <Link
                        href={`/track?order_id=${encodeURIComponent(order.orderNumber)}`}
                        className="px-3.5 py-1.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold transition-colors"
                      >
                        Track Order →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Account Menu Rows */}
        <div className="divide-y divide-stone-800 border-t border-stone-800">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="py-3.5 flex items-center justify-between hover:bg-white/[0.03] rounded-xl px-2 transition-colors group"
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-9 h-9 rounded-xl bg-looktop-orange/10 border border-looktop-orange/30 flex items-center justify-center text-looktop-orange shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-white group-hover:text-looktop-orange transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-stone-400">{item.subtitle}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-500 group-hover:text-looktop-orange transition-colors" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
