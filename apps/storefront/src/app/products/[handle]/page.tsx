'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS, LookTopProduct } from '@/data/products';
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
  Clock,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const handle = params?.handle as string;
  const { addItem } = useCart();

  // Find product by handle or default to first
  const product: LookTopProduct =
    FEATURED_PRODUCTS.find((p) => p.handle === handle) || FEATURED_PRODUCTS[0];

  const galleryImages = product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(product.variants?.[0] || null);
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'specs' | 'legal'>('details');
  const [addedNotice, setAddedNotice] = useState(false);

  const handleAdd = () => {
    addItem({
      id: product.id,
      variantId: selectedVariant?.id || product.variantId,
      title: product.title,
      handle: product.handle,
      category: product.category,
      price: selectedVariant?.price || product.price,
      originalPrice: selectedVariant?.originalPrice || product.originalPrice,
      image: galleryImages[activeImageIndex] || product.image,
      variantTitle: selectedVariant?.title || product.variantTitle,
    });
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleBuyNow = () => {
    handleAdd();
    router.push('/checkout');
  };

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^[1-9][0-9]{5}$/.test(pinCode.trim())) {
      setPinStatus('✓ Serviceable: Standard delivery in 3-5 business days. Cash on Delivery is available for this PIN code.');
    } else {
      setPinStatus('Please enter a valid 6-digit Indian PIN code (e.g. 110001 or 400001).');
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
        <Link
          href={`/collections/${product.categoryHandle || 'watches'}`}
          className="text-looktop-black font-semibold hover:underline"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-looktop-slate truncate max-w-xs">{product.title}</span>
      </div>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Portrait Multi-Image Gallery (4:5 / 3:4 Aspect Ratio) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Large Primary Portrait Image */}
          <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-looktop-white border border-looktop-stone shadow-sm">
            <Image
              src={galleryImages[activeImageIndex] || product.image}
              alt={product.title}
              fill
              priority
              className="object-cover object-center"
              sizes="(max-width: 1024px) 100vw, 650px"
            />
            {product.badge && (
              <span className="absolute top-4 left-4 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded shadow-sm">
                {product.badge}
              </span>
            )}
            <div className="absolute top-4 right-4 bg-looktop-white/90 backdrop-blur-sm p-2 rounded-full border border-looktop-stone/60 shadow-sm text-looktop-black">
              <Heart className="w-4 h-4 hover:fill-looktop-champagne hover:text-looktop-champagne cursor-pointer transition-colors" />
            </div>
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
                    ? 'border-looktop-black ring-2 ring-looktop-black/10 shadow-sm'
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
              <span className="uppercase tracking-widest font-bold text-looktop-champagne text-[11px]">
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
            <p className="text-xs text-looktop-slate mt-1.5">
              SKU: {selectedVariant?.sku || 'LT-PROD-BASE'}
            </p>

            {/* Pricing Section */}
            <div className="flex items-baseline space-x-3 mt-4">
              <span className="text-2xl sm:text-3xl font-extrabold text-looktop-black font-price">
                ₹{(selectedVariant?.price || product.price).toLocaleString('en-IN')}
              </span>
              {(selectedVariant?.originalPrice || product.originalPrice) && (
                <>
                  <span className="text-sm text-looktop-slate line-through font-price">
                    ₹{(selectedVariant?.originalPrice || product.originalPrice).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded">
                    {Math.round(
                      (((selectedVariant?.originalPrice || product.originalPrice) -
                        (selectedVariant?.price || product.price)) /
                        (selectedVariant?.originalPrice || product.originalPrice)) *
                        100
                    )}
                    % OFF
                  </span>
                </>
              )}
            </div>
            <p className="text-[11px] text-looktop-slate mt-1">
              Price inclusive of all taxes (GST {product.legalMetrology.gstRate}). Free shipping on all orders over ₹999.
            </p>
          </div>

          {/* Variant Selector */}
          {product.variants && product.variants.length > 1 && (
            <div className="space-y-2 pt-2 border-t border-looktop-stone">
              <label className="text-xs font-bold text-looktop-black block">
                Select Option / Size:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`p-2.5 rounded-lg border text-left text-xs transition-all ${
                      selectedVariant?.id === v.id
                        ? 'border-looktop-black bg-looktop-ivory font-bold text-looktop-black ring-1 ring-looktop-black'
                        : 'border-looktop-stone bg-looktop-white text-looktop-slate hover:border-looktop-black'
                    }`}
                  >
                    <div className="truncate">{v.title}</div>
                    <div className="text-[10px] text-green-700 font-medium mt-0.5">
                      {v.inventoryQuantity} in stock
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock & Fulfillment Status Indicator */}
          <div className="flex items-center space-x-2 text-xs text-green-900 font-semibold bg-green-50 border border-green-200 p-3 rounded-lg">
            <Check className="w-4 h-4 text-green-700 flex-shrink-0" />
            <span>
              In Stock: Only {product.stockCount} units available at Central Fulfillment Hub. Dispatches in 24 hours.
            </span>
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
            <button
              type="button"
              onClick={handleBuyNow}
              className="w-full py-3.5 bg-looktop-white text-looktop-black text-xs font-bold uppercase tracking-widest border border-looktop-stone hover:border-looktop-black transition-all rounded flex items-center justify-center space-x-2 min-h-[44px]"
            >
              <CreditCard className="w-4 h-4" />
              <span>Instant Buy with COD / UPI</span>
            </button>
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
                Highlights & Care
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
                <div className="space-y-3">
                  <p>
                    Curated exclusively for LookTop. Every piece undergoes a stringent 14-point physical inspection before entering tamper-evident packaging at our Bhiwandi fulfillment centre.
                  </p>
                  <ul className="list-disc pl-4 space-y-1 pt-1">
                    <li>Complimentary 7-day reverse pickup and hassle-free size exchange.</li>
                    <li>Shipped via express surface/air courier with end-to-end SMS tracking.</li>
                    <li>Cash on Delivery available across 26,000+ Indian postal codes.</li>
                  </ul>
                </div>
              )}

              {activeTab === 'specs' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2 p-3 bg-looktop-white rounded-lg border border-looktop-stone">
                    {product.specs?.map((spec, i) => (
                      <React.Fragment key={i}>
                        <span className="font-semibold text-looktop-black">{spec.label}:</span>
                        <span>{spec.value}</span>
                      </React.Fragment>
                    )) || (
                      <>
                        <span className="font-semibold text-looktop-black">Material Grade:</span>
                        <span>Certified Premium Quality</span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'legal' && (
                <div className="space-y-2 p-3.5 bg-looktop-white rounded-lg border border-looktop-stone">
                  <p className="font-bold text-looktop-black text-xs">
                    Mandatory Declarations under Legal Metrology (Packaged Commodities) Rules, 2011:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="font-semibold text-looktop-black block">Maximum Retail Price (MRP):</span>
                      <span>{product.legalMetrology.mrp}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-looktop-black block">Net Quantity:</span>
                      <span>{product.legalMetrology.netQuantity}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-looktop-black block">Country of Origin:</span>
                      <span>{product.legalMetrology.countryOfOrigin}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-looktop-black block">HSN & GST:</span>
                      <span>HSN {product.legalMetrology.hsnCode} (GST {product.legalMetrology.gstRate})</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-semibold text-looktop-black block">Manufactured By:</span>
                      <span>{product.legalMetrology.manufacturer}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-semibold text-looktop-black block">Packed & Marketed By:</span>
                      <span>{product.legalMetrology.packer}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-semibold text-looktop-black block">Consumer Care Contact:</span>
                      <span>{product.legalMetrology.customerCare}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Add-to-Bag Action Bar */}
      <div className="fixed bottom-16 left-0 right-0 z-30 bg-looktop-white/95 backdrop-blur-md border-t border-looktop-stone p-3 md:hidden flex items-center justify-between shadow-lg">
        <div>
          <p className="text-xs font-bold text-looktop-black font-price">
            ₹{(selectedVariant?.price || product.price).toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-green-700 font-semibold">Free Express Delivery</p>
        </div>
        <div className="flex space-x-2">
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded hover:bg-looktop-champagne hover:text-looktop-black min-h-[44px]"
          >
            {addedNotice ? 'Added ✓' : 'Add to Bag'}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            className="px-4 py-2 bg-looktop-champagne text-looktop-black text-xs font-bold uppercase rounded hover:bg-looktop-black hover:text-looktop-ivory min-h-[44px]"
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
