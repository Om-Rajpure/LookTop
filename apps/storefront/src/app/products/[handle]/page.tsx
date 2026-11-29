'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS } from '@/data/products';
import {
  Star,
  Truck,
  RotateCcw,
  ShieldCheck,
  CreditCard,
  Check,
  ArrowRight,
  Share2,
  Heart,
  Info,
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const handle = params?.handle as string;
  const { addItem } = useCart();

  // Find product by handle or default to first
  const product =
    FEATURED_PRODUCTS.find((p) => p.handle === handle) || FEATURED_PRODUCTS[0];

  // Gallery images (portrait 4:5 aspect ratio)
  const galleryImages = [
    product.image,
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
  ];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('Default');
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'specs' | 'legal'>('details');
  const [addedNotice, setAddedNotice] = useState(false);

  const handleAdd = () => {
    addItem({
      id: product.id,
      variantId: product.variantId,
      title: product.title,
      handle: product.handle,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice,
      image: galleryImages[activeImageIndex],
      variantTitle: product.variantTitle,
    });
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^[1-9][0-9]{5}$/.test(pinCode.trim())) {
      setPinStatus('Delivery in 3-5 business days. Cash on Delivery available.');
    } else {
      setPinStatus('Please enter a valid 6-digit Indian PIN code.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs text-looktop-slate">
        <Link href="/" className="hover:text-looktop-black transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/collections" className="hover:text-looktop-black transition-colors">
          Collections
        </Link>
        <span>/</span>
        <span className="text-looktop-black font-semibold">{product.category}</span>
        <span>/</span>
        <span className="text-looktop-slate truncate max-w-xs">{product.title}</span>
      </div>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Column: Portrait Multi-Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          {/* Large Primary Portrait Image (4:5 Ratio) */}
          <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-looktop-white border border-looktop-stone shadow-sm">
            <Image
              src={galleryImages[activeImageIndex]}
              alt={product.title}
              fill
              priority
              className="object-cover object-center"
              sizes="(max-width: 1024px) 100vw, 650px"
            />
            {product.badge && (
              <span className="absolute top-4 left-4 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-widest px-3 py-1 rounded">
                {product.badge}
              </span>
            )}
          </div>

          {/* Gallery Thumbnails */}
          <div className="flex space-x-3 overflow-x-auto pb-2">
            {galleryImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                className={`relative w-20 h-24 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${
                  activeImageIndex === idx
                    ? 'border-looktop-black shadow-sm'
                    : 'border-looktop-stone opacity-70 hover:opacity-100'
                }`}
                aria-label={`View product image ${idx + 1}`}
              >
                <Image src={img} alt="Thumbnail" fill className="object-cover object-center" sizes="80px" />
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Purchasing & Technical Specs */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-looktop-slate mb-1">
              <span className="uppercase tracking-wider font-semibold text-looktop-champagne">
                {product.category}
              </span>
              <span className="flex items-center text-amber-600 font-bold">
                <Star className="w-3.5 h-3.5 fill-current mr-1" />
                {product.rating} ({product.reviews} verified reviews)
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-looktop-black leading-tight">
              {product.title}
            </h1>
            <p className="text-xs text-looktop-slate mt-1">{product.variantTitle}</p>

            {/* Pricing Section */}
            <div className="flex items-baseline space-x-3 mt-4">
              <span className="text-2xl sm:text-3xl font-extrabold text-looktop-black font-price">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.originalPrice && (
                <>
                  <span className="text-sm text-looktop-slate line-through font-price">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded">
                    {Math.round(
                      ((product.originalPrice - product.price) / product.originalPrice) * 100
                    )}
                    % OFF
                  </span>
                </>
              )}
            </div>
            <p className="text-[11px] text-looktop-slate mt-1">
              Price inclusive of all taxes (GST 18%). Free shipping over ₹999.
            </p>
          </div>

          {/* In-Stock Indicator */}
          <div className="flex items-center space-x-2 text-xs text-green-800 font-semibold bg-green-50 border border-green-200 px-3 py-2 rounded-lg">
            <Check className="w-4 h-4 text-green-700" />
            <span>In Stock at Central Fulfillment Warehouse • Ready to Dispatch in 24h</span>
          </div>

          {/* Action CTAs */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleAdd}
              className="w-full py-4 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-widest hover:bg-looktop-champagne hover:text-looktop-black transition-all rounded shadow-md flex items-center justify-center space-x-2 min-h-[48px]"
            >
              <span>{addedNotice ? 'Added to Bag ✓' : 'Add to Bag'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              href="/checkout"
              className="w-full py-3.5 bg-looktop-white text-looktop-black text-xs font-bold uppercase tracking-widest border border-looktop-stone hover:border-looktop-black transition-all rounded flex items-center justify-center min-h-[44px]"
            >
              <span>Instant Buy with Cash on Delivery / UPI</span>
            </Link>
          </div>

          {/* Delivery & Pincode Checker */}
          <div className="bg-looktop-white p-4 rounded-xl border border-looktop-stone space-y-2 text-xs">
            <div className="flex items-center space-x-1.5 font-bold text-looktop-black">
              <Truck className="w-4 h-4 text-looktop-champagne" />
              <span>Check Delivery Speed & COD Availability</span>
            </div>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                placeholder="Enter 6-digit PIN code..."
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                maxLength={6}
                className="w-full px-3 py-2 bg-looktop-ivory border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
              >
                Verify
              </button>
            </form>
            {pinStatus && (
              <p className="text-[11px] font-medium text-looktop-slate pt-1 leading-tight">
                {pinStatus}
              </p>
            )}
          </div>

          {/* Tabbed Product Information */}
          <div className="border-t border-looktop-stone pt-6 space-y-4">
            <div className="flex space-x-4 border-b border-looktop-stone text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`pb-2 border-b-2 transition-all ${
                  activeTab === 'details'
                    ? 'border-looktop-black text-looktop-black font-bold'
                    : 'border-transparent text-looktop-slate hover:text-looktop-black'
                }`}
              >
                Product Details
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('specs')}
                className={`pb-2 border-b-2 transition-all ${
                  activeTab === 'specs'
                    ? 'border-looktop-black text-looktop-black font-bold'
                    : 'border-transparent text-looktop-slate hover:text-looktop-black'
                }`}
              >
                Technical Specifications
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('legal')}
                className={`pb-2 border-b-2 transition-all ${
                  activeTab === 'legal'
                    ? 'border-looktop-black text-looktop-black font-bold'
                    : 'border-transparent text-looktop-slate hover:text-looktop-black'
                }`}
              >
                Legal Metrology
              </button>
            </div>

            {/* Tab Contents */}
            <div className="text-xs text-looktop-slate leading-relaxed">
              {activeTab === 'details' && (
                <div className="space-y-2">
                  <p>
                    Precision crafted for everyday elegance and enduring comfort. Each item is inspected by our quality assurance team prior to packaging in our branded presentation box.
                  </p>
                  <ul className="list-disc pl-4 space-y-1 pt-1">
                    <li>Certified premium materials and scratch-resistant finishes.</li>
                    <li>Complimentary 7-day reverse pickup and exchange for sizing adjustments.</li>
                    <li>Dispatched via express air courier in tamper-evident packaging.</li>
                  </ul>
                </div>
              )}

              {activeTab === 'specs' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2 p-3 bg-looktop-white rounded-lg border border-looktop-stone">
                    <span className="font-semibold text-looktop-black">Material Grade:</span>
                    <span>Top-Tier Certified</span>
                    <span className="font-semibold text-looktop-black">Warranty:</span>
                    <span>1 Year Limited Manufacturing Warranty</span>
                    <span className="font-semibold text-looktop-black">Care:</span>
                    <span>Store in provided dust bag; clean with soft microfiber</span>
                  </div>
                </div>
              )}

              {activeTab === 'legal' && (
                <div className="space-y-2 p-3 bg-looktop-white rounded-lg border border-looktop-stone">
                  <p className="font-bold text-looktop-black">Declarations per Legal Metrology (Packaged Commodities) Rules, 2011:</p>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
                    <span className="font-semibold text-looktop-black">Country of Origin:</span>
                    <span>India</span>
                    <span className="font-semibold text-looktop-black">Net Quantity:</span>
                    <span>1 Piece</span>
                    <span className="font-semibold text-looktop-black">Manufactured / Packed by:</span>
                    <span>LookTop Retail Pvt. Ltd., Mumbai 400001</span>
                    <span className="font-semibold text-looktop-black">Maximum Retail Price (MRP):</span>
                    <span>₹{product.originalPrice || product.price} (Inclusive of all taxes)</span>
                    <span className="font-semibold text-looktop-black">Consumer Care:</span>
                    <span>care@looktop.in / +91-22-6800-LOOK</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Add-to-Bag Action Bar */}
      <div className="fixed bottom-16 left-0 right-0 z-30 bg-looktop-white/95 backdrop-blur-md border-t border-looktop-stone p-3 md:hidden flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-looktop-black font-price">
            ₹{product.price.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-green-700 font-semibold">Free Express Shipping</p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="px-6 py-2.5 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded hover:bg-looktop-champagne hover:text-looktop-black min-h-[44px]"
        >
          {addedNotice ? 'Added ✓' : 'Add to Bag'}
        </button>
      </div>
    </div>
  );
}
