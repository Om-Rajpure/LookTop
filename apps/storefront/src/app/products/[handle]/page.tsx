'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS, LookTopProduct } from '@/data/products';
import {
  ArrowLeft,
  Heart,
  Star,
  ShoppingBag,
  Truck,
  RotateCcw,
  ShieldCheck,
  Check,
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
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 23;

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
      setPinStatus('✓ Serviceable: Standard delivery in 3-5 days. Cash on Delivery is available.');
    } else {
      setPinStatus('Please enter a valid 6-digit Indian PIN code.');
    }
  };

  return (
    <div className="space-y-4 pb-24 bg-white min-h-screen">
      {/* Top Navigation Row (Screen 4 PDP from Master Design) */}
      <div className="px-4 py-2.5 border-b border-stone-200 flex items-center justify-between bg-white sticky top-16 z-30">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center text-xs font-bold text-looktop-black hover:text-looktop-orange transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>Back</span>
        </button>
        <span className="text-xs text-stone-500 font-medium truncate max-w-[200px]">
          {product.category}
        </span>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-5">
        {/* Large Product Image with Heart in Top Right (Screen 4 PDP) */}
        <div className="relative aspect-[3/4] w-full max-w-md mx-auto rounded-2xl overflow-hidden bg-stone-50 border border-stone-200 shadow-xs">
          <Image
            src={galleryImages[activeImageIndex] || product.image}
            alt={product.title}
            fill
            priority
            className="object-cover object-center"
            sizes="(max-width: 640px) 100vw, 450px"
          />
          <button
            type="button"
            onClick={() => setIsWishlisted(!isWishlisted)}
            className="icon-btn absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs text-looktop-black hover:text-red-500 transition-colors shadow-xs flex items-center justify-center p-0 z-10"
            aria-label="Save to Wishlist"
          >
            <Heart
              className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`}
              strokeWidth={1.5}
            />
          </button>
        </div>

        {/* Thumbnail Selector */}
        {galleryImages.length > 1 && (
          <div className="flex space-x-2.5 justify-center overflow-x-auto pb-1">
            {galleryImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                className={`relative w-14 h-18 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${
                  activeImageIndex === idx
                    ? 'border-looktop-orange ring-1 ring-looktop-orange'
                    : 'border-stone-200 opacity-70 hover:opacity-100'
                }`}
              >
                <Image src={img} alt="Thumbnail" fill className="object-cover object-center" sizes="56px" />
              </button>
            ))}
          </div>
        )}

        {/* Title, Star Rating, Price & Discount Badge (Screen 4 PDP) */}
        <div className="space-y-2">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-looktop-black leading-snug">
            {product.title}
          </h1>

          {/* Star Rating */}
          <div className="flex items-center space-x-1.5 text-xs">
            <div className="flex items-center text-amber-500 font-bold bg-amber-50 px-2 py-0.5 rounded">
              <Star className="w-3.5 h-3.5 fill-current mr-1" />
              <span>{product.rating || '4.8'}</span>
            </div>
            <span className="text-stone-500 font-medium">
              ({product.reviews ? `${product.reviews} Reviews` : '1,246 Reviews'})
            </span>
          </div>

          {/* Price & Discount */}
          <div className="flex items-baseline space-x-2.5 pt-1">
            <span className="text-2xl font-extrabold text-looktop-black font-price">
              ₹{(selectedVariant?.price || product.price).toLocaleString('en-IN')}
            </span>
            {(selectedVariant?.originalPrice || product.originalPrice) && (
              <span className="text-sm text-stone-400 line-through font-price">
                ₹{(selectedVariant?.originalPrice || product.originalPrice).toLocaleString('en-IN')}
              </span>
            )}
            <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded">
              {discountPercent}% OFF
            </span>
          </div>
        </div>

        {/* Color / Variant Selection (Screen 4 PDP) */}
        <div className="space-y-2 pt-2 border-t border-stone-200">
          <span className="text-xs font-bold text-looktop-black block">
            Color: <span className="font-normal text-stone-600">{selectedVariant?.title || 'Silver Black'}</span>
          </span>
          <div className="flex space-x-2">
            <div className="w-7 h-7 rounded-full border-2 border-looktop-orange p-0.5 flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-stone-900"></div>
            </div>
            <div className="w-7 h-7 rounded-full border border-stone-300 p-0.5 flex items-center justify-center opacity-70">
              <div className="w-full h-full rounded-full bg-amber-700"></div>
            </div>
          </div>
        </div>

        {/* Delivery Checker */}
        <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 space-y-2 text-xs">
          <div className="flex items-center space-x-1.5 font-bold text-looktop-black">
            <Truck className="w-4 h-4 text-looktop-orange" />
            <span>Delivery & Cash on Delivery Check</span>
          </div>
          <form onSubmit={handlePinCheck} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter 6-digit PIN..."
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              maxLength={6}
              className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded text-xs focus:outline-none focus:border-looktop-orange"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-looktop-black text-white font-bold uppercase text-[11px] rounded hover:bg-looktop-orange transition-colors"
            >
              Check
            </button>
          </form>
          {pinStatus && <p className="text-[11px] font-medium text-stone-600">{pinStatus}</p>}
        </div>

        {/* Tabbed Specs & Legal Metrology */}
        <div className="border-t border-stone-200 pt-4 space-y-3">
          <div className="flex space-x-4 border-b border-stone-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`pb-2 border-b-2 transition-all ${
                activeTab === 'details'
                  ? 'border-looktop-orange text-looktop-orange font-bold'
                  : 'border-transparent text-stone-500 hover:text-looktop-black'
              }`}
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('specs')}
              className={`pb-2 border-b-2 transition-all ${
                activeTab === 'specs'
                  ? 'border-looktop-orange text-looktop-orange font-bold'
                  : 'border-transparent text-stone-500 hover:text-looktop-black'
              }`}
            >
              Specifications
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('legal')}
              className={`pb-2 border-b-2 transition-all ${
                activeTab === 'legal'
                  ? 'border-looktop-orange text-looktop-orange font-bold'
                  : 'border-transparent text-stone-500 hover:text-looktop-black'
              }`}
            >
              Legal Metrology
            </button>
          </div>

          <div className="text-xs text-stone-600 leading-relaxed">
            {activeTab === 'details' && (
              <p>
                Engineered with high-grade materials and assembled to rigorous standards. Covered by a 2-year manufacturer warranty and eligible for complimentary 7-day reverse size exchange.
              </p>
            )}
            {activeTab === 'specs' && (
              <div className="grid grid-cols-2 gap-2 p-3 bg-stone-50 rounded-lg">
                {product.specs?.map((s, i) => (
                  <React.Fragment key={i}>
                    <span className="font-bold text-looktop-black">{s.label}:</span>
                    <span>{s.value}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
            {activeTab === 'legal' && (
              <div className="p-3 bg-stone-50 rounded-lg space-y-1 text-[11px]">
                <p><strong>MRP:</strong> {product.legalMetrology.mrp}</p>
                <p><strong>Country of Origin:</strong> {product.legalMetrology.countryOfOrigin}</p>
                <p><strong>HSN:</strong> {product.legalMetrology.hsnCode} (GST {product.legalMetrology.gstRate})</p>
                <p><strong>Packed By:</strong> {product.legalMetrology.packer}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Dual Bottom Action Bar (Screen 4 PDP from Master Design) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 p-3 flex items-center space-x-3 shadow-lg max-w-md mx-auto">
        {/* Left: Add to Cart Button */}
        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 py-3 px-4 rounded-xl border border-stone-300 bg-white text-looktop-black text-xs font-bold hover:bg-stone-50 transition-colors flex items-center justify-center space-x-1.5"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>{addedNotice ? 'Added ✓' : 'Add to Cart'}</span>
        </button>

        {/* Right: Solid Fiery Orange Buy Now Button */}
        <button
          type="button"
          onClick={handleBuyNow}
          className="flex-1 py-3 px-4 rounded-xl bg-looktop-orange text-white text-xs font-bold hover:bg-looktop-orange-hover transition-colors shadow-sm flex items-center justify-center"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
