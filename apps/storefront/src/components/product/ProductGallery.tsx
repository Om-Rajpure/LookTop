'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface ProductGalleryProps {
  images: string[];
  title: string;
  discountPercent?: number;
  badge?: string;
}

export default function ProductGallery({
  images,
  title,
  discountPercent = 0,
  badge,
}: ProductGalleryProps) {
  const uniqueImages = useMemo(() => {
    const cleaned = images.filter(Boolean);
    return Array.from(new Set(cleaned));
  }, [images]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex(0);
    setIsZoomed(false);
  }, [uniqueImages]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxZoom(false);
      } else if (e.key === 'ArrowRight' && uniqueImages.length > 1) {
        setActiveIndex((prev) => (prev + 1) % uniqueImages.length);
      } else if (e.key === 'ArrowLeft' && uniqueImages.length > 1) {
        setActiveIndex((prev) => (prev - 1 + uniqueImages.length) % uniqueImages.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, uniqueImages.length]);

  const safeIndex = Math.min(activeIndex, Math.max(0, uniqueImages.length - 1));
  const currentImage = uniqueImages[safeIndex] ?? '/images/extracted/product-showcase-watch.png';

  const handlePrev = () => {
    if (uniqueImages.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + uniqueImages.length) % uniqueImages.length);
  };

  const handleNext = () => {
    if (uniqueImages.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % uniqueImages.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const delta = touchStartX.current - touchEndX.current;
    if (Math.abs(delta) > 40) {
      if (delta > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Main Product Image Frame */}
      <div
        className={`relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#0D0D10] border border-stone-800/90 shadow-2xl aspect-square lg:aspect-auto lg:h-[clamp(340px,calc(100vh-250px),500px)] w-full group select-none ${
          isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
        }`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setIsZoomed(false)}
        onClick={() => setIsZoomed((z) => !z)}
        role="region"
        aria-label={`${title} product image gallery`}
      >
        {/* Top Bar: Badges (left) + Counter, Zoom Toggle & Fullscreen (right) */}
        <div className="absolute top-3 inset-x-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {discountPercent > 0 && (
              <span className="bg-looktop-orange text-white text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full shadow-md whitespace-nowrap">
                {discountPercent}% OFF
              </span>
            )}
            {badge && (
              <span className="bg-black/75 backdrop-blur-sm border border-stone-700 text-stone-200 text-[10px] sm:text-xs font-semibold px-2.5 py-1 rounded-full truncate max-w-[130px] sm:max-w-none">
                {badge}
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {uniqueImages.length > 1 && (
              <span className="bg-black/70 backdrop-blur-sm border border-stone-800 text-stone-200 text-[11px] font-medium px-2.5 py-1 rounded-full whitespace-nowrap">
                {safeIndex + 1} / {uniqueImages.length}
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              className="icon-btn w-9 h-9 rounded-full bg-black/70 hover:bg-looktop-orange border border-stone-700/80 text-white flex items-center justify-center transition-colors"
              aria-label={isZoomed ? 'Zoom out image' : 'Zoom in image'}
            >
              {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setLightboxOpen(true);
                setLightboxZoom(false);
              }}
              className="icon-btn w-9 h-9 rounded-full bg-black/70 hover:bg-looktop-orange border border-stone-700/80 text-white flex items-center justify-center transition-colors"
              aria-label="Open full-screen image viewer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Image */}
        <div
          className="relative w-full h-full transition-transform duration-200 ease-out"
          style={{
            transform: isZoomed ? 'scale(1.85)' : 'scale(1)',
            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
          }}
        >
          <Image
            src={currentImage}
            alt={`${title} — View ${safeIndex + 1}`}
            fill
            priority
            className="object-cover object-center"
            sizes="(max-width: 1024px) 100vw, 55vw"
          />
        </div>

        {/* Previous / Next Navigation Arrows */}
        {uniqueImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="icon-btn absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-looktop-orange border border-stone-700/80 text-white flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 transition-all"
              aria-label="Previous product image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="icon-btn absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-looktop-orange border border-stone-700/80 text-white flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 transition-all"
              aria-label="Next product image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Mobile / Touch Dots Indicator */}
        {uniqueImages.length > 1 && (
          <div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full sm:hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {uniqueImages.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`icon-btn h-1.5 rounded-full transition-all ${
                  idx === safeIndex ? 'w-5 bg-looktop-orange' : 'w-1.5 bg-stone-400/70'
                }`}
                aria-label={`View image ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnail Strip */}
      {uniqueImages.length > 1 && (
        <div
          className="flex items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="list"
          aria-label="Product thumbnails"
        >
          {uniqueImages.map((src, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`${src}-thumb-${idx}`}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setIsZoomed(false);
                }}
                className={`icon-btn relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-xl overflow-hidden border-2 bg-[#141416] transition-all ${
                  isSelected
                    ? 'border-looktop-orange ring-2 ring-looktop-orange/40'
                    : 'border-stone-800 hover:border-stone-600 opacity-75 hover:opacity-100'
                }`}
                aria-label={`Select product view ${idx + 1}`}
                aria-current={isSelected ? 'true' : undefined}
              >
                <Image
                  src={src}
                  alt={`${title} thumbnail ${idx + 1}`}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} full-screen gallery`}
        >
          {/* Lightbox Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate">{title}</p>
              <p className="text-[11px] text-stone-400">
                Image {safeIndex + 1} of {uniqueImages.length}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => !z)}
                className="icon-btn px-3 py-2 rounded-full bg-[#18181b] hover:bg-looktop-orange border border-stone-700 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                aria-label={lightboxZoom ? 'Reset zoom' : 'Zoom in'}
              >
                {lightboxZoom ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                <span>{lightboxZoom ? '1x' : '2x'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setLightboxZoom(false);
                }}
                className="icon-btn w-10 h-10 rounded-full bg-[#18181b] hover:bg-looktop-orange border border-stone-700 text-white flex items-center justify-center transition-colors"
                aria-label="Close full-screen viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Lightbox Main Image */}
          <div
            className="relative flex-1 my-4 flex items-center justify-center overflow-auto"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {uniqueImages.length > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                className="icon-btn absolute left-2 sm:left-6 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-looktop-orange border border-stone-700 text-white flex items-center justify-center transition-colors"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div
              className={`relative w-full max-w-2xl aspect-square sm:aspect-[4/5] rounded-2xl overflow-hidden bg-[#0D0D10] border border-stone-800 transition-transform duration-200 ${
                lightboxZoom ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
              }`}
              onClick={() => setLightboxZoom((z) => !z)}
            >
              <Image
                src={currentImage}
                alt={`${title} full view ${safeIndex + 1}`}
                fill
                className="object-contain"
                sizes="90vw"
              />
            </div>

            {uniqueImages.length > 1 && (
              <button
                type="button"
                onClick={handleNext}
                className="icon-btn absolute right-2 sm:right-6 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-looktop-orange border border-stone-700 text-white flex items-center justify-center transition-colors"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Lightbox Bottom Thumbnails */}
          {uniqueImages.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
              {uniqueImages.map((src, idx) => (
                <button
                  key={`${src}-lb-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`icon-btn relative w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                    idx === safeIndex
                      ? 'border-looktop-orange'
                      : 'border-stone-800 opacity-60 hover:opacity-100'
                  }`}
                  aria-label={`View image ${idx + 1}`}
                >
                  <Image src={src} alt="" fill className="object-cover" sizes="56px" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
