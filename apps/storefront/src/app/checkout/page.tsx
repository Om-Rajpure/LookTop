'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { POLICIES, type PaymentMethod } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import type { SavedCustomerAddress } from '@/lib/customer-data-store';
import { validateIndianMobileClient } from '@/lib/phone-client';
import { trackLookTopEvent } from '@/lib/track-event';
import type {
  CodPolicyConfig,
  LookTopOrder,
  LookTopPaymentRequest,
} from '@/lib/payment-engine';
import {
  ChevronLeft,
  Search,
  ShoppingBag,
  MapPin,
  ShieldCheck,
  QrCode,
  Landmark,
  Banknote,
  Copy,
  Check,
  AlertCircle,
  Clock,
  RefreshCw,
  Upload,
  ExternalLink,
  Mail,
  Phone,
  AlertTriangle,
  Smartphone,
} from 'lucide-react';

interface BeneficiaryPublicSummary {
  providerMode: 'personal_direct' | 'merchant_gateway';
  paymentModeLabel: string;
  currency: string;
  upiConfigured: boolean;
  upiVpa: string | null;
  upiPayeeName: string | null;
  paymentContactNumber: string | null;
  staticQrUrl: string | null;
  bankTransferConfigured: boolean;
  bankDetails: {
    accountHolder: string;
    bankName: string;
    accountNumber: string;
    ifsc: string;
  } | null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, itemCount, subtotal, shippingFee, clearCart } = useCart();
  const { customer } = useWishlist();

  const [savedAddresses, setSavedAddresses] = useState<SavedCustomerAddress[]>([]);
  const [saveAddressToAccount, setSaveAddressToAccount] = useState(false);

  const [step, setStep] = useState<'address' | 'payment' | 'pay'>('address');
  const [selectedDelivery, setSelectedDelivery] = useState<'standard' | 'express'>('standard');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('UPI_FULL');

  // Indian delivery address
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  // Server payment config & policy
  const [beneficiary, setBeneficiary] = useState<BeneficiaryPublicSummary | null>(null);
  const [codPolicy, setCodPolicy] = useState<CodPolicyConfig | null>(null);

  // Active created order + payment request
  const [activeOrder, setActiveOrder] = useState<LookTopOrder | null>(null);
  const [activePaymentRequest, setActivePaymentRequest] =
    useState<LookTopPaymentRequest | null>(null);
  const [qrDisplayMode, setQrDisplayMode] = useState<'dynamic' | 'static'>('dynamic');

  // UTR & Screenshot proof submission
  const [utrInput, setUtrInput] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Stable idempotency key per checkout session attempt
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  useEffect(() => {
    setIdempotencyKey(`lt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
  }, []);

  useEffect(() => {
    fetch('/api/store/payments/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.beneficiary) setBeneficiary(data.beneficiary);
        if (data?.codPolicy) setCodPolicy(data.codPolicy);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!customer) {
      setSavedAddresses([]);
      return;
    }
    fetch('/api/store/addresses', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.addresses)) {
          setSavedAddresses(data.addresses as SavedCustomerAddress[]);
        }
      })
      .catch(() => undefined);
  }, [customer]);

  useEffect(() => {
    if (items.length > 0 && idempotencyKey) {
      trackLookTopEvent({
        eventType: 'checkout_started',
        cartValueInr: subtotal,
        cartItems: items.map((i) => ({
          productId: i.id,
          title: i.title,
          quantity: i.quantity,
          price: i.price,
        })),
        dedupeKey: `chk_${idempotencyKey}`,
      });
    }
  }, [items, subtotal, idempotencyKey]);

  const expressSurcharge = selectedDelivery === 'express' ? 99 : 0;
  const orderTotal = subtotal + shippingFee + expressSurcharge;
  const codAdvanceAmount = Math.min(orderTotal, POLICIES.cashOnDelivery.advanceAmount);
  const codRemainingAmount = Math.max(0, orderTotal - codAdvanceAmount);
  const codEligible =
    POLICIES.cashOnDelivery.enabled &&
    subtotal >= POLICIES.cashOnDelivery.minCartValue &&
    subtotal <= POLICIES.cashOnDelivery.maxCartValue;

  const mrpTotal = useMemo(
    () =>
      items.reduce(
        (acc, item) => acc + (item.originalPrice ?? item.price) * item.quantity,
        0
      ),
    [items]
  );
  const totalSavings = Math.max(0, mrpTotal - subtotal);

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleContinueToPayment = () => {
    if (items.length === 0) {
      setErrorMsg('Your cart is empty. Please add a product first.');
      return;
    }
    const mobileCheck = validateIndianMobileClient(phone);
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name and delivery contact details.');
      return;
    }
    if (!mobileCheck.ok) {
      setErrorMsg(mobileCheck.message);
      return;
    }
    if (
      !addressLine.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !/^[1-9][0-9]{5}$/.test(pincode.trim())
    ) {
      setErrorMsg(
        'Please complete your Indian delivery address and a valid 6-digit PIN code.'
      );
      return;
    }
    if (/^9[0-9]/.test(pincode.trim())) {
      setErrorMsg('Delivery is currently unavailable for APO/FPO or restricted postal codes.');
      return;
    }
    setPhone(mobileCheck.mobile10);
    if (customer && saveAddressToAccount) {
      void fetch('/api/store/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: mobileCheck.mobile10,
          addressLine: addressLine.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
        }),
      });
    }
    setErrorMsg(null);
    trackLookTopEvent({
      eventType: 'address_submitted',
      cartValueInr: orderTotal,
      dedupeKey: `addr_${idempotencyKey}`,
    });
    setStep('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateOrderAndPayment = async () => {
    if (selectedPayment === 'COD_ADVANCE' && !codEligible) {
      setErrorMsg(
        `Cash on Delivery is available on orders of ₹${POLICIES.cashOnDelivery.minCartValue} and above.`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    trackLookTopEvent({
      eventType: 'payment_method_selected',
      cartValueInr: orderTotal,
      dedupeKey: `pm_${idempotencyKey}_${selectedPayment}`,
    });
    trackLookTopEvent({
      eventType: 'payment_initiated',
      cartValueInr: orderTotal,
      dedupeKey: `pinit_${idempotencyKey}`,
    });

    try {
      const response = await fetch('/api/store/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          delivery_speed: selectedDelivery,
          payment_method: selectedPayment,
          shipping_address: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            addressLine: addressLine.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: pincode.trim(),
          },
          items: items.map((item) => ({
            product_id: item.id,
            variant_id: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMsg(payload?.error?.message || 'Unable to initiate order payment.');
        return;
      }

      setActiveOrder(payload.order as LookTopOrder);
      setActivePaymentRequest(payload.paymentRequest as LookTopPaymentRequest);
      if (payload.beneficiary) setBeneficiary(payload.beneficiary);
      if (payload.codPolicy) setCodPolicy(payload.codPolicy);
      trackLookTopEvent({
        eventType: 'order_completed',
        cartValueInr: payload.order?.totalAmountInr ?? orderTotal,
        dedupeKey: `ord_${payload.order?.id ?? idempotencyKey}`,
      });
      clearCart();
      setStep('pay');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrorMsg('Network error while creating your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, or WebP payment screenshot.');
      return;
    }
    if (file.size > 1_800_000) {
      setErrorMsg('Screenshot file size must be under 1.8 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotDataUrl(reader.result);
        setScreenshotName(file.name);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePaymentRequest) return;

    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const response = await fetch(
        `/api/store/payments/${activePaymentRequest.id}/submit-utr`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            utr: utrInput.trim(),
            screenshot_data_url: screenshotDataUrl,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data?.error?.message || 'Unable to submit UTR reference.');
        return;
      }

      setActiveOrder(data.order as LookTopOrder);
      setActivePaymentRequest(data.paymentRequest as LookTopPaymentRequest);
      setInfoMsg(data.message);
    } catch {
      setErrorMsg('Network error while submitting UTR. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (!activeOrder) return;
    setRefreshingStatus(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/store/orders/${activeOrder.id}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setActiveOrder(data.order);
        const primaryReq = data.paymentRequests?.[0] ?? null;
        setActivePaymentRequest(primaryReq);
        if (data.order?.orderStatus === 'CONFIRMED') {
          router.push(`/order-success?orderId=${data.order.id}`);
        }
      }
    } finally {
      setRefreshingStatus(false);
    }
  };

  const isConfirmed = activeOrder?.orderStatus === 'CONFIRMED';
  const isUnderVerification =
    activePaymentRequest?.status === 'UNDER_VERIFICATION' ||
    activeOrder?.paymentStatus === 'UNDER_VERIFICATION';
  const isRejected = activePaymentRequest?.status === 'PAYMENT_FAILED';

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-3xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Header Row */}
      <div className="pt-3 sm:pt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (step === 'payment') setStep('address');
            else if (step === 'address') router.push('/cart');
            else router.push('/collections');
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

      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          {step === 'pay' ? 'Complete Order Payment' : 'Checkout'}
        </h1>
        <span className="text-xs text-stone-400">
          {step === 'address' ? 'Step 1 of 3' : step === 'payment' ? 'Step 2 of 3' : 'Step 3 of 3'}
        </span>
      </div>

      {/* Empty Cart Gate (only before order is created) */}
      {step !== 'pay' && items.length === 0 ? (
        <div className="bg-[#141416] border border-stone-800 rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-stone-300">Your shopping bag is currently empty.</p>
          <Link
            href="/collections"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-looktop-orange text-white text-xs font-bold"
          >
            Shop LookTop Collections
          </Link>
        </div>
      ) : (
        <div className="bg-[#141416] border border-stone-800 rounded-3xl p-4 sm:p-6 text-white space-y-5 shadow-2xl">
          {/* Step Progress Bar */}
          <div className="flex items-center justify-between px-2 sm:px-6 pb-2 border-b border-stone-800">
            {[
              { id: 'address', label: '1. Address' },
              { id: 'payment', label: '2. Payment Method' },
              { id: 'pay', label: '3. Pay & Verify' },
            ].map((item, idx) => {
              const currentIdx = step === 'address' ? 0 : step === 'payment' ? 1 : 2;
              const isDoneOrCurrent = idx <= currentIdx;
              return (
                <div key={item.id} className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isDoneOrCurrent ? 'text-looktop-orange' : 'text-stone-500'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="bg-red-950/50 border border-red-800 text-red-200 rounded-2xl p-3.5 text-xs sm:text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="bg-emerald-950/40 border border-emerald-700/60 text-emerald-200 rounded-2xl p-3.5 text-xs sm:text-sm flex items-start gap-2.5"
            >
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* STEP 1: ADDRESS & DELIVERY */}
          {step === 'address' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-looktop-orange" />
                    <h2 className="text-sm font-bold text-white">Indian Delivery Address</h2>
                  </div>
                  {savedAddresses.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setFullName(addr.fullName);
                            setPhone(addr.phone);
                            setAddressLine(addr.addressLine);
                            setCity(addr.city);
                            setStateName(addr.state);
                            setPincode(addr.pincode);
                          }}
                          className="text-[11px] px-2.5 py-1 rounded-full border border-stone-700 hover:border-looktop-orange text-stone-200 bg-black"
                        >
                          Use {addr.label} ({addr.pincode})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Full Name"
                    className="w-full bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={14}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Indian Mobile (+91 or 10 digits)"
                    aria-label="Mobile Number"
                    className="w-full bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="House / Flat No., Building, Street, Locality"
                  aria-label="Street Address"
                  className="w-full bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    aria-label="City"
                    className="w-full bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    aria-label="State"
                    className="w-full bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                    }
                    placeholder="6-digit PIN"
                    aria-label="PIN code"
                    className="w-full bg-black border border-stone-700 focus:border-looktop-orange rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white placeholder:text-stone-500 focus:outline-none"
                  />
                </div>

                {customer && (
                  <label className="inline-flex items-center gap-2 text-xs text-stone-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={saveAddressToAccount}
                      onChange={(e) => setSaveAddressToAccount(e.target.checked)}
                      className="accent-looktop-orange rounded"
                    />
                    <span>Save this delivery address to my account</span>
                  </label>
                )}
              </div>

              {/* Delivery Speed */}
              <div className="space-y-2.5">
                <h2 className="text-sm font-bold text-white">Delivery Options</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedDelivery('standard')}
                    className={`text-left border rounded-2xl p-3.5 flex items-center justify-between transition-all ${
                      selectedDelivery === 'standard'
                        ? 'border-looktop-orange bg-looktop-orange/10'
                        : 'border-stone-800 bg-black/50 hover:border-stone-600'
                    }`}
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-white">Standard Delivery</p>
                      <p className="text-[11px] text-stone-400">
                        {POLICIES.shipping.estimatedDeliveryDaysMin}–
                        {POLICIES.shipping.estimatedDeliveryDaysMax} business days
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-400">
                      {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedDelivery('express')}
                    className={`text-left border rounded-2xl p-3.5 flex items-center justify-between transition-all ${
                      selectedDelivery === 'express'
                        ? 'border-looktop-orange bg-looktop-orange/10'
                        : 'border-stone-800 bg-black/50 hover:border-stone-600'
                    }`}
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-white">Express Air</p>
                      <p className="text-[11px] text-stone-400">1–2 business days (Metro PINs)</p>
                    </div>
                    <span className="text-xs font-bold text-white">+₹99</span>
                  </button>
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-black/60 border border-stone-800 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span>
                    Order Items ({itemCount} {itemCount === 1 ? 'Item' : 'Items'})
                  </span>
                  <Link href="/cart" className="text-looktop-orange hover:underline">
                    Edit Bag
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {items.map((item) => (
                    <div
                      key={`${item.id}-${item.variantId}`}
                      className="flex items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-11 h-11 rounded-lg border border-stone-800 bg-[#141416] overflow-hidden shrink-0">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            className="object-cover"
                            sizes="44px"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{item.title}</p>
                          <p className="text-[11px] text-stone-400 truncate">
                            {item.variantTitle} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-white shrink-0">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-stone-800 space-y-1 text-xs">
                  {totalSavings > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Product Savings</span>
                      <span>- ₹{totalSavings.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-300">
                    <span>Delivery Charges</span>
                    <span>
                      {shippingFee + expressSurcharge === 0
                        ? 'FREE'
                        : `₹${shippingFee + expressSurcharge}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-white pt-1">
                    <span>Order Total (incl. GST)</span>
                    <span>₹{orderTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinueToPayment}
                className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99]"
              >
                <span>Continue to Payment Method →</span>
              </button>
            </div>
          )}

          {/* STEP 2: THREE OFFICIAL PAYMENT OPTIONS */}
          {step === 'payment' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  Choose Your Payment Method
                </h2>
                <p className="text-xs text-stone-400">
                  Order Total:{' '}
                  <strong className="text-white">₹{orderTotal.toLocaleString('en-IN')}</strong>{' '}
                  • 15-minute inventory reservation starts when you proceed.
                </p>
              </div>

              {/* 1. UPI — PAY FULL AMOUNT */}
              <button
                type="button"
                onClick={() => setSelectedPayment('UPI_FULL')}
                data-testid="payment-option-upi"
                className={`w-full text-left border rounded-2xl p-4 transition-all space-y-1.5 ${
                  selectedPayment === 'UPI_FULL'
                    ? 'border-looktop-orange bg-looktop-orange/10'
                    : 'border-stone-800 bg-black/50 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-5 h-5 text-looktop-orange shrink-0" />
                    <span className="text-xs sm:text-sm font-extrabold text-white tracking-wide">
                      UPI — PAY FULL AMOUNT
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    ₹{orderTotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-xs text-stone-300 pl-7">
                  Pay instantly via Google Pay, PhonePe, Paytm, BHIM, or any UPI app using QR or
                  UPI ID.
                </p>
              </button>

              {/* 2. BANK TRANSFER — PAY FULL AMOUNT */}
              <button
                type="button"
                onClick={() => setSelectedPayment('BANK_TRANSFER')}
                data-testid="payment-option-bank"
                className={`w-full text-left border rounded-2xl p-4 transition-all space-y-1.5 ${
                  selectedPayment === 'BANK_TRANSFER'
                    ? 'border-looktop-orange bg-looktop-orange/10'
                    : 'border-stone-800 bg-black/50 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Landmark className="w-5 h-5 text-looktop-orange shrink-0" />
                    <span className="text-xs sm:text-sm font-extrabold text-white tracking-wide">
                      BANK TRANSFER — PAY FULL AMOUNT
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    ₹{orderTotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-xs text-stone-300 pl-7">
                  Pay via NEFT or IMPS to LookTop&apos;s bank account and submit your UTR
                  reference number for verification.
                </p>
              </button>

              {/* 3. CASH ON DELIVERY — PAY ₹100 ADVANCE */}
              <button
                type="button"
                disabled={!codEligible}
                onClick={() => codEligible && setSelectedPayment('COD_ADVANCE')}
                data-testid="payment-option-cod"
                className={`w-full text-left border rounded-2xl p-4 transition-all space-y-2.5 disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedPayment === 'COD_ADVANCE'
                    ? 'border-looktop-orange bg-looktop-orange/10'
                    : 'border-stone-800 bg-black/50 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-5 h-5 text-looktop-orange shrink-0" />
                    <span className="text-xs sm:text-sm font-extrabold text-white tracking-wide">
                      CASH ON DELIVERY — PAY ₹{codAdvanceAmount} ADVANCE
                    </span>
                  </div>
                  <span className="text-xs font-bold text-looktop-orange shrink-0">
                    Pay ₹{codAdvanceAmount} Now
                  </span>
                </div>

                <p className="text-xs text-stone-200 pl-7">
                  Pay ₹{codAdvanceAmount} now to confirm your order. The remaining amount can be
                  paid upon delivery.
                </p>

                {codEligible ? (
                  <div className="ml-7 bg-black/70 border border-stone-800 rounded-xl p-3 space-y-1 text-xs">
                    <div className="flex justify-between text-stone-300">
                      <span>Order Total</span>
                      <span className="font-semibold text-white">
                        ₹{orderTotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-looktop-orange font-semibold">
                      <span>COD Advance (Pay Online Now)</span>
                      <span>- ₹{codAdvanceAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-stone-800">
                      <span>Remaining Payable at Delivery</span>
                      <span>₹{codRemainingAmount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-400 pl-7">
                    Available on orders ₹{POLICIES.cashOnDelivery.minCartValue} and above.
                  </p>
                )}
              </button>

              {/* COD Refund & Cancellation Policy Disclosure before payment */}
              {selectedPayment === 'COD_ADVANCE' && (
                <div className="bg-black/70 border border-stone-800 rounded-2xl p-3.5 text-[11px] text-stone-300 space-y-1.5">
                  <p className="font-bold text-white">COD ₹100 Advance Policy</p>
                  {codPolicy?.configured ? (
                    <div className="space-y-1">
                      <p>
                        <strong>Advance Refundability:</strong>{' '}
                        {codPolicy.advanceRefundable
                          ? 'Refundable per conditions below.'
                          : 'Conditional / non-refundable on customer refusal unless seller-cancelled.'}
                      </p>
                      {codPolicy.refundConditions && (
                        <p>
                          <strong>Refund Conditions:</strong> {codPolicy.refundConditions}
                        </p>
                      )}
                      {codPolicy.customerCancellationPolicy && (
                        <p>
                          <strong>Cancellation:</strong> {codPolicy.customerCancellationPolicy}
                        </p>
                      )}
                      {codPolicy.failedDeliveryHandling && (
                        <p>
                          <strong>Failed Delivery:</strong> {codPolicy.failedDeliveryHandling}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-stone-400">
                      LookTop records every ₹100 COD advance in our verified payment ledger and
                      deducts it directly from your delivery payable. Refund eligibility on
                      cancellations or failed deliveries is governed by LookTop&apos;s published
                      admin policy; advances are never silently forfeited. Contact{' '}
                      <span className="text-looktop-orange">support@looktop.in</span> for queries.
                    </p>
                  )}
                </div>
              )}

              <div className="bg-black/60 border border-stone-800 rounded-2xl p-3 flex items-center gap-3 text-xs text-stone-300">
                <ShieldCheck className="w-5 h-5 text-looktop-orange shrink-0" />
                <span>
                  Payment confirmation happens only after server-side transaction verification.
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleCreateOrderAndPayment}
                data-testid="proceed-to-pay-btn"
                className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Reserving Stock & Preparing Payment...'
                    : selectedPayment === 'COD_ADVANCE'
                    ? `Proceed to Pay ₹${codAdvanceAmount} COD Advance →`
                    : `Proceed to Pay ₹${orderTotal.toLocaleString('en-IN')} →`}
                </span>
              </button>
            </div>
          )}

          {/* STEP 3: PAYMENT QR / BANK DETAILS + UTR SUBMISSION + VERIFICATION STATUS */}
          {step === 'pay' && activeOrder && activePaymentRequest && (
            <div className="space-y-5">
              {/* Order & Status Header */}
              <div className="bg-black/70 border border-stone-800 rounded-2xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                      Order Reference
                    </p>
                    <p
                      data-testid="checkout-order-number"
                      className="text-base font-extrabold text-white font-mono"
                    >
                      {activeOrder.orderNumber}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      data-testid="checkout-order-status"
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        isConfirmed
                          ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                          : 'bg-amber-950/50 border-amber-700/60 text-amber-300'
                      }`}
                    >
                      Order: {activeOrder.orderStatus}
                    </span>
                    <span
                      data-testid="checkout-payment-status"
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        activeOrder.paymentStatus === 'PAID' ||
                        activeOrder.paymentStatus === 'PARTIALLY_PAID'
                          ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                          : isUnderVerification
                          ? 'bg-sky-950/60 border-sky-700 text-sky-300'
                          : isRejected
                          ? 'bg-red-950/60 border-red-700 text-red-300'
                          : 'bg-stone-900 border-stone-700 text-stone-300'
                      }`}
                    >
                      Payment: {activeOrder.paymentStatus}
                    </span>
                  </div>
                </div>

                {activeOrder.paymentMethod === 'COD_ADVANCE' && (
                  <div className="pt-2 border-t border-stone-800 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-stone-400 block">Order Total</span>
                      <span className="font-bold text-white">
                        ₹{activeOrder.totalAmountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block">Pay Online Now</span>
                      <span className="font-bold text-looktop-orange">
                        ₹{activeOrder.codAdvanceRequiredInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block">Due at Delivery</span>
                      <span className="font-bold text-emerald-400">
                        ₹{activeOrder.codRemainingDueInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                )}

                {!isConfirmed && (
                  <div className="flex items-center gap-1.5 text-[11px] text-stone-400 pt-1">
                    <Clock className="w-3.5 h-3.5 text-looktop-orange shrink-0" />
                    <span>
                      Inventory reservation held until{' '}
                      {new Date(activeOrder.reservationExpiresAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      IST
                    </span>
                  </div>
                )}
              </div>

              {/* Confirmed Order Summary */}
              {isConfirmed && (
                <div className="bg-emerald-950/35 border border-emerald-700/60 rounded-2xl p-4 space-y-2 text-xs">
                  <p className="text-sm font-extrabold text-emerald-300">
                    Order Confirmed!
                  </p>
                  {activeOrder.paymentMethod === 'COD_ADVANCE' ? (
                    <p className="text-stone-200">
                      Your ₹{activeOrder.codAdvancePaidInr} COD advance is verified. Remaining
                      payable at delivery:{' '}
                      <strong className="text-white">
                        ₹{activeOrder.codRemainingDueInr.toLocaleString('en-IN')}
                      </strong>
                      .
                    </p>
                  ) : (
                    <p className="text-stone-200">
                      Your full payment of ₹{activeOrder.totalAmountInr.toLocaleString('en-IN')}{' '}
                      is verified.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/order-success?orderId=${activeOrder.id}`}
                      className="inline-flex items-center gap-1 font-bold text-looktop-orange hover:underline"
                    >
                      View Order Confirmation →
                    </Link>
                    <Link
                      href={`/track?order_id=${encodeURIComponent(activeOrder.orderNumber)}`}
                      className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:underline"
                    >
                      Track Order →
                    </Link>
                  </div>
                </div>
              )}

              {/* Under Verification Banner (Do not ask user to pay twice!) */}
              {isUnderVerification && !isConfirmed && (
                <div
                  data-testid="payment-under-verification-banner"
                  className="bg-sky-950/35 border border-sky-700/60 rounded-2xl p-4 space-y-2 text-xs"
                >
                  <p className="text-sm font-bold text-sky-300">
                    Payment Submitted — Under Verification
                  </p>
                  <p className="text-stone-200 leading-relaxed">
                    We received your transaction reference{' '}
                    <strong className="font-mono text-white">
                      {activePaymentRequest.submittedUtr}
                    </strong>{' '}
                    for{' '}
                    <strong>
                      ₹{activePaymentRequest.expectedAmountInr.toLocaleString('en-IN')}
                    </strong>
                    . Please do not pay again. Your order will confirm once our bank/webhook
                    verifies the credit.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleRefreshStatus}
                      disabled={refreshingStatus}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white transition-colors"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${refreshingStatus ? 'animate-spin' : ''}`}
                      />
                      <span>Refresh Verification Status</span>
                    </button>
                    <Link
                      href={`/track?order_id=${encodeURIComponent(activeOrder.orderNumber)}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white transition-colors"
                    >
                      <span>Track Order →</span>
                    </Link>
                  </div>
                </div>
              )}

              {/* Rejection / Additional Info Notice */}
              {isRejected && activePaymentRequest.rejectionReason && (
                <div className="bg-red-950/40 border border-red-700 rounded-2xl p-3.5 text-xs text-red-200 space-y-1">
                  <p className="font-bold">Previous Submission Rejected</p>
                  <p>{activePaymentRequest.rejectionReason}</p>
                </div>
              )}

              {activePaymentRequest.additionalInfoRequested && (
                <div className="bg-amber-950/40 border border-amber-700 rounded-2xl p-3.5 text-xs text-amber-200 space-y-1">
                  <p className="font-bold">Additional Information Requested by LookTop</p>
                  <p>{activePaymentRequest.additionalInfoRequested}</p>
                </div>
              )}

              {/* Payment Instructions & QR / Bank Details (shown while PENDING_PAYMENT or PAYMENT_FAILED) */}
              {!isConfirmed && !isUnderVerification && (
                <div className="space-y-4">
                  {/* Exact Payable Amount Strip */}
                  <div className="bg-black border border-stone-800 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-stone-400 block">
                        Exact Amount to Pay
                      </span>
                      <span className="text-xl font-extrabold text-white">
                        ₹{activePaymentRequest.expectedAmountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyValue('amount', String(activePaymentRequest.expectedAmountInr))
                      }
                      className="px-3.5 py-2 rounded-xl bg-[#1a1a1e] hover:bg-looktop-orange border border-stone-700 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
                    >
                      {copiedKey === 'amount' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === 'amount' ? 'Copied' : 'Copy Amount'}</span>
                    </button>
                  </div>

                  {/* PAY USING UPI — Mode A (Dynamic Order QR) & Mode B (Original Static QR Fallback) */}
                  {(activeOrder.paymentMethod === 'UPI_FULL' ||
                    activeOrder.paymentMethod === 'COD_ADVANCE') && (() => {
                    const hasDynamicQr = Boolean(activePaymentRequest.qrDataUrl);
                    const staticQrSrc =
                      activePaymentRequest.staticQrUrl || beneficiary?.staticQrUrl || null;
                    const hasStaticQr = Boolean(staticQrSrc);
                    const effectiveQrMode: 'dynamic' | 'static' =
                      qrDisplayMode === 'static' && hasStaticQr
                        ? 'static'
                        : hasDynamicQr
                        ? 'dynamic'
                        : 'static';

                    return (
                      <div
                        data-testid="upi-payment-panel"
                        className="bg-black border border-stone-800 rounded-2xl p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-800">
                          <div>
                            <p className="text-xs font-extrabold uppercase tracking-wider text-looktop-orange">
                              Pay Using UPI
                            </p>
                            <p className="text-[11px] text-stone-400">
                              {effectiveQrMode === 'dynamic'
                                ? 'Order-Specific Dynamic UPI QR (Exact amount & reference embedded)'
                                : 'Static UPI QR Fallback (Manual exact amount entry required)'}
                            </p>
                          </div>

                          {hasDynamicQr && hasStaticQr && (
                            <div className="inline-flex rounded-full bg-[#141416] border border-stone-800 p-0.5 text-[11px]">
                              <button
                                type="button"
                                data-testid="qr-mode-dynamic"
                                onClick={() => setQrDisplayMode('dynamic')}
                                className={`px-3 py-1 rounded-full font-bold transition-colors ${
                                  effectiveQrMode === 'dynamic'
                                    ? 'bg-looktop-orange text-white'
                                    : 'text-stone-300 hover:text-white'
                                }`}
                              >
                                Order QR
                              </button>
                              <button
                                type="button"
                                data-testid="qr-mode-static"
                                onClick={() => setQrDisplayMode('static')}
                                className={`px-3 py-1 rounded-full font-bold transition-colors ${
                                  effectiveQrMode === 'static'
                                    ? 'bg-looktop-orange text-white'
                                    : 'text-stone-300 hover:text-white'
                                }`}
                              >
                                Static QR Fallback
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Mandatory Beneficiary & Amount Verification Warning */}
                        <div className="bg-amber-950/35 border border-amber-700/60 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200">
                          <AlertTriangle className="w-4 h-4 text-looktop-orange shrink-0 mt-0.5" />
                          <p className="font-medium">
                            Please verify the recipient name and amount before completing your
                            payment.
                          </p>
                        </div>

                        <div className="flex flex-col md:flex-row items-center md:items-start gap-5">
                          {/* QR Column — Preserve white quiet zone and uncropped proportions */}
                          <div className="flex flex-col items-center shrink-0">
                            {effectiveQrMode === 'dynamic' && activePaymentRequest.qrDataUrl ? (
                              <div className="bg-white p-3.5 rounded-2xl shadow-md">
                                <img
                                  data-testid="dynamic-upi-qr-img"
                                  src={activePaymentRequest.qrDataUrl}
                                  alt={`Dynamic UPI QR for ₹${activePaymentRequest.expectedAmountInr} (${activeOrder.orderNumber})`}
                                  className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                                />
                              </div>
                            ) : effectiveQrMode === 'static' && staticQrSrc ? (
                              <div className="bg-white p-3 rounded-2xl shadow-md flex flex-col items-center space-y-2 max-w-[260px]">
                                <img
                                  data-testid="static-upi-qr-img"
                                  src={staticQrSrc}
                                  alt={`Original LookTop UPI QR for ${beneficiary?.upiVpa ?? 'UPI payment'}`}
                                  className="w-56 h-auto object-contain rounded-lg"
                                />
                                {beneficiary?.upiVpa && (
                                  <p className="text-xs font-mono font-bold text-stone-900 text-center px-2">
                                    {beneficiary.upiVpa}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="w-48 h-48 rounded-2xl bg-[#141416] border border-dashed border-stone-700 flex flex-col items-center justify-center text-center p-4 text-xs text-stone-400">
                                <QrCode className="w-8 h-8 text-looktop-orange mb-2" />
                                <span>
                                  UPI beneficiary configuration missing. Set{' '}
                                  <code>LOOKTOP_UPI_VPA</code> and{' '}
                                  <code>LOOKTOP_UPI_PAYEE_NAME</code> in server env.
                                </span>
                              </div>
                            )}

                            <p className="text-[11px] text-stone-400 mt-2 text-center max-w-[230px] flex items-center justify-center gap-1">
                              <Smartphone className="w-3.5 h-3.5 text-looktop-orange shrink-0" />
                              <span>
                                Scanning from another phone? Point your second phone&apos;s UPI
                                camera directly at the QR.
                              </span>
                            </p>
                          </div>

                          {/* Beneficiary Metadata, Actions & 6-Step Instructions */}
                          <div className="flex-1 space-y-3 text-xs text-stone-300 w-full min-w-0">
                            {beneficiary?.upiPayeeName && (
                              <div className="bg-[#141416] border border-stone-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                                <span className="text-stone-400">Payee Name</span>
                                <span
                                  data-testid="upi-payee-name"
                                  className="font-bold text-white"
                                >
                                  {beneficiary.upiPayeeName}
                                </span>
                              </div>
                            )}

                            {beneficiary?.upiVpa && (
                              <div className="flex items-center justify-between gap-2 bg-[#141416] border border-stone-800 rounded-xl px-3.5 py-2.5">
                                <div className="min-w-0">
                                  <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
                                    UPI ID
                                  </span>
                                  <span
                                    data-testid="upi-id-value"
                                    className="font-mono font-bold text-white truncate block"
                                  >
                                    {beneficiary.upiVpa}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  data-testid="copy-upi-id-btn"
                                  onClick={() => copyValue('upi', beneficiary.upiVpa!)}
                                  className="text-looktop-orange font-bold shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black border border-stone-700 hover:border-looktop-orange transition-colors"
                                >
                                  {copiedKey === 'upi' ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copiedKey === 'upi' ? 'Copied' : 'Copy UPI ID'}</span>
                                </button>
                              </div>
                            )}

                            {effectiveQrMode === 'static' && (
                              <div className="bg-[#18120e] border border-looktop-orange/50 rounded-xl p-3 text-xs text-stone-200 space-y-1">
                                <p className="font-bold text-looktop-orange">
                                  Static QR — Manual Amount Required
                                </p>
                                <p>
                                  This static QR does not prefill the order total. Manually enter
                                  exactly{' '}
                                  <strong className="text-white">
                                    ₹{activePaymentRequest.expectedAmountInr.toLocaleString('en-IN')}
                                  </strong>{' '}
                                  and add note{' '}
                                  <strong className="font-mono text-white">
                                    {activeOrder.orderNumber}
                                  </strong>{' '}
                                  inside your UPI app.
                                </p>
                              </div>
                            )}

                            <div className="bg-[#141416] border border-stone-800 rounded-xl p-3 space-y-1.5">
                              <p className="font-bold text-white">How to Complete Your Payment</p>
                              <ol className="list-decimal list-inside space-y-1 text-stone-300 text-[11px] sm:text-xs">
                                <li>Open your preferred UPI application (GPay, PhonePe, Paytm, BHIM).</li>
                                <li>Scan the QR code (or copy the UPI ID above).</li>
                                <li>
                                  Verify the recipient name
                                  {beneficiary?.upiPayeeName ? (
                                    <>
                                      {' '}
                                      (<strong className="text-white">{beneficiary.upiPayeeName}</strong>)
                                    </>
                                  ) : null}
                                  .
                                </li>
                                <li>
                                  Pay the exact displayed amount (
                                  <strong className="text-white">
                                    ₹{activePaymentRequest.expectedAmountInr.toLocaleString('en-IN')}
                                  </strong>
                                  ).
                                </li>
                                <li>Return to LookTop.</li>
                                <li>Submit the 12-digit UPI transaction reference (UTR) below.</li>
                              </ol>
                            </div>

                            {activePaymentRequest.upiUri && (
                              <div className="flex flex-wrap items-center gap-3 pt-1">
                                <a
                                  data-testid="open-upi-app-link"
                                  href={activePaymentRequest.upiUri}
                                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold transition-colors"
                                >
                                  <span>Open UPI App</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                                <span className="text-[11px] text-stone-400">
                                  Works directly on mobile devices with UPI apps installed.
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Bank Transfer (NEFT / IMPS) Details */}
                  {activeOrder.paymentMethod === 'BANK_TRANSFER' && (
                    <div className="bg-black border border-stone-800 rounded-2xl p-4 space-y-3 text-xs">
                      <p className="text-sm font-bold text-white flex items-center gap-2">
                        <Landmark className="w-4 h-4 text-looktop-orange" />
                        <span>NEFT / IMPS Bank Transfer Details</span>
                      </p>

                      {beneficiary?.bankDetails ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {[
                            {
                              key: 'holder',
                              label: 'Account Holder',
                              val: beneficiary.bankDetails.accountHolder,
                            },
                            {
                              key: 'bank',
                              label: 'Bank Name',
                              val: beneficiary.bankDetails.bankName,
                            },
                            {
                              key: 'acc',
                              label: 'Account Number',
                              val: beneficiary.bankDetails.accountNumber,
                            },
                            {
                              key: 'ifsc',
                              label: 'IFSC Code',
                              val: beneficiary.bankDetails.ifsc,
                            },
                          ].map((field) => (
                            <div
                              key={field.key}
                              className="bg-[#141416] border border-stone-800 rounded-xl p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <span className="text-[10px] text-stone-400 block">
                                  {field.label}
                                </span>
                                <span className="font-mono font-bold text-white truncate block">
                                  {field.val}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => copyValue(field.key, field.val)}
                                className="text-looktop-orange font-bold text-[11px] shrink-0"
                              >
                                {copiedKey === field.key ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-[#141416] border border-dashed border-stone-700 rounded-xl p-3 text-stone-400">
                          Bank beneficiary details are not yet configured in environment
                          variables (<code>LOOKTOP_BANK_ACCOUNT_HOLDER</code>,{' '}
                          <code>LOOKTOP_BANK_NAME</code>,{' '}
                          <code>LOOKTOP_BANK_ACCOUNT_NUMBER</code>,{' '}
                          <code>LOOKTOP_BANK_IFSC</code>).
                        </div>
                      )}
                    </div>
                  )}

                  {/* UTR & Screenshot Proof Submission Form */}
                  <form
                    onSubmit={handleSubmitUtr}
                    className="bg-black border border-stone-800 rounded-2xl p-4 space-y-3"
                  >
                    <p className="text-xs sm:text-sm font-bold text-white">
                      Submit Transaction Reference (UTR) for Verification
                    </p>
                    <input
                      type="text"
                      required
                      value={utrInput}
                      onChange={(e) =>
                        setUtrInput(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())
                      }
                      placeholder="Enter 12-digit UTR / IMPS / UPI Reference"
                      aria-label="UTR or transaction reference number"
                      className="w-full bg-[#141416] border border-stone-700 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white placeholder:text-stone-500 focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#141416] border border-stone-700 hover:border-looktop-orange text-xs text-stone-200 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-looktop-orange" />
                        <span>
                          {screenshotName
                            ? `Attached: ${screenshotName}`
                            : 'Attach Payment Screenshot (Optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleScreenshotChange}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="submit"
                        disabled={submitting || !utrInput.trim()}
                        data-testid="submit-utr-btn"
                        className="px-5 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-50"
                      >
                        {submitting ? 'Submitting...' : 'Submit UTR for Verification'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Payment Assistance & Support Contact */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-400 pt-3 border-t border-stone-800">
                <span>Need payment assistance?</span>
                <div className="flex flex-wrap items-center gap-4">
                  {beneficiary?.paymentContactNumber && (
                    <a
                      data-testid="payment-contact-link"
                      href={`tel:+91${beneficiary.paymentContactNumber}`}
                      className="inline-flex items-center gap-1.5 text-stone-200 hover:text-looktop-orange font-semibold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-looktop-orange" />
                      <span>Payment Helpline: {beneficiary.paymentContactNumber}</span>
                    </a>
                  )}
                  <a
                    href={`mailto:support@looktop.in?subject=${encodeURIComponent(
                      `Payment Help — Order ${activeOrder.orderNumber}`
                    )}`}
                    className="inline-flex items-center gap-1.5 text-looktop-orange hover:underline font-semibold"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>support@looktop.in</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
