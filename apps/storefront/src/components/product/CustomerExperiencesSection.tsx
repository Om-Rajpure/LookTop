'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  MessageSquareCheck,
  ShieldCheck,
  Star,
  X,
  Maximize2,
} from 'lucide-react';
import type { CustomerExperienceItem } from '@/lib/catalog';

interface CustomerExperiencesSectionProps {
  entries: CustomerExperienceItem[];
  productTitle: string;
  supportEmail: string;
  whatsappNumber: string | null;
}

export default function CustomerExperiencesSection({
  entries,
  productTitle,
  supportEmail,
  whatsappNumber,
}: CustomerExperiencesSectionProps) {
  // Enforce privacy & authenticity guard: only approved, consented, PII-redacted entries
  const approvedEntries = entries.filter(
    (item) => item.approved && item.permissionGranted && item.piiRedacted
  );

  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedItem, setSelectedItem] = useState<CustomerExperienceItem | null>(null);

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

  const scrollGallery = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(240, el.clientWidth * 0.75);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-labelledby="looktop-customers-heading"
      className="pt-8 sm:pt-12 border-t border-stone-900 space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-6 bg-looktop-orange rounded-full" />
            <h2
              id="looktop-customers-heading"
              className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-white uppercase"
            >
              LOOKTOP CUSTOMERS
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-stone-400 pl-3.5">
            Real experiences from our customers.
          </p>
        </div>

        {approvedEntries.length > 0 && (
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollGallery('left')}
              className="icon-btn w-9 h-9 rounded-full bg-[#141416] hover:bg-looktop-orange border border-stone-800 text-white flex items-center justify-center transition-colors"
              aria-label="Scroll customer gallery left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollGallery('right')}
              className="icon-btn w-9 h-9 rounded-full bg-[#141416] hover:bg-looktop-orange border border-stone-800 text-white flex items-center justify-center transition-colors"
              aria-label="Scroll customer gallery right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Horizontal Scrolling Gallery when genuine approved entries exist */}
      {approvedEntries.length > 0 ? (
        <div
          ref={trackRef}
          className="flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="region"
          aria-label="Verified customer delivery and review gallery"
        >
          {approvedEntries.map((item) => (
            <article
              key={item.id}
              className="snap-start shrink-0 w-[160px] sm:w-[196px] bg-[#141416] border border-stone-800/90 hover:border-looktop-orange/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-all group shadow-lg"
            >
              {item.imageUrl ? (
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="relative w-full h-[250px] sm:h-[300px] bg-[#0c0c0e] overflow-hidden text-left focus:outline-none"
                  aria-label={`Expand customer experience from ${item.authorDisplayName}`}
                >
                  <Image
                    src={item.imageUrl}
                    alt={item.caption || `${productTitle} customer photo`}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="200px"
                  />
                  <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/75 border border-stone-700 text-white flex items-center justify-center opacity-80 group-hover:opacity-100 group-hover:bg-looktop-orange transition-all">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 pt-8">
                    <p className="text-[11px] font-semibold text-white line-clamp-2">
                      {item.caption}
                    </p>
                  </div>
                </button>
              ) : (
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  {typeof item.rating === 'number' && (
                    <div className="flex items-center gap-0.5 text-looktop-orange">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < (item.rating ?? 0)
                              ? 'fill-looktop-orange text-looktop-orange'
                              : 'text-stone-700'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-stone-200 leading-relaxed line-clamp-6">
                    &ldquo;{item.quote || item.caption}&rdquo;
                  </p>
                </div>
              )}

              <div className="px-3 py-2.5 bg-[#101013] border-t border-stone-800/80 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-white truncate">
                    {item.authorDisplayName}
                  </p>
                  {item.city && (
                    <p className="text-[10px] text-stone-400 truncate">{item.city}</p>
                  )}
                </div>
                {item.verifiedPurchase && (
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                    aria-label="Verified LookTop purchase"
                  />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* Transparent Empty State when no approved LookTop customer screenshots exist yet */
        <div
          data-testid="customer-experiences-empty"
          className="bg-[#141416] border border-stone-800/90 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-looktop-orange/10 border border-looktop-orange/30 text-looktop-orange flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white">
                  Verified Customer Gallery Launching Soon
                </h3>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-950/50 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                  <MessageSquareCheck className="w-3 h-3" />
                  100% Permission-Verified Only
                </span>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed max-w-2xl">
                We only publish genuine customer delivery photos and WhatsApp feedback for{' '}
                <span className="text-stone-200 font-medium">{productTitle}</span> with explicit
                customer consent and personal details redacted. No unverified or fabricated reviews
                are ever displayed.
              </p>
            </div>
          </div>

          <a
            href={
              whatsappNumber
                ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                    `Hi LookTop, I'd like to share feedback or ask about ${productTitle}`
                  )}`
                : `mailto:${supportEmail}?subject=${encodeURIComponent(
                    `Customer Feedback — ${productTitle}`
                  )}`
            }
            target={whatsappNumber ? '_blank' : undefined}
            rel={whatsappNumber ? 'noopener noreferrer' : undefined}
            className="shrink-0 inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-black hover:bg-looktop-orange border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white transition-colors"
          >
            {whatsappNumber ? 'Share on WhatsApp' : 'Share Your Experience'}
          </a>
        </div>
      )}

      {/* Click-to-Expand Image Viewer Lightbox */}
      {selectedItem && selectedItem.imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Customer photo from ${selectedItem.authorDisplayName}`}
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="relative max-w-lg w-full bg-[#141416] border border-stone-800 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="icon-btn absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/80 hover:bg-looktop-orange border border-stone-700 text-white flex items-center justify-center transition-colors"
              aria-label="Close customer photo viewer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative aspect-[3/5] w-full max-h-[75vh] bg-black">
              <Image
                src={selectedItem.imageUrl}
                alt={selectedItem.caption}
                fill
                className="object-contain"
                sizes="512px"
              />
            </div>

            <div className="p-4 border-t border-stone-800 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white">
                  {selectedItem.authorDisplayName}
                  {selectedItem.city ? ` • ${selectedItem.city}` : ''}
                </p>
                {selectedItem.dateLabel && (
                  <span className="text-[11px] text-stone-400">{selectedItem.dateLabel}</span>
                )}
              </div>
              <p className="text-xs text-stone-300">{selectedItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
