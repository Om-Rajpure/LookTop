'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { HERO_SLIDES, type HeroSlide } from '@/data/heroSlides';

const AUTO_PLAY_INTERVAL_MS = 3000;

interface HeroCarouselProps {
  slides?: HeroSlide[];
  autoScrollMs?: number;
}

export default function HeroCarousel({
  slides = HERO_SLIDES,
  autoScrollMs = AUTO_PLAY_INTERVAL_MS,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(() => new Set([0]));

  const touchStartXRef = useRef<number | null>(null);
  const touchResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slideCount = slides.length;

  // Track reduced-motion media preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Pause carousel when browser tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };

    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Progressively mark active + upcoming slide as loaded so off-screen slides aren't all fetched on initial paint
  useEffect(() => {
    if (slideCount <= 1) return;
    const nextIndex = (activeIndex + 1) % slideCount;
    setLoadedSlides((prev) => {
      if (prev.has(activeIndex) && prev.has(nextIndex)) return prev;
      const updated = new Set(prev);
      updated.add(activeIndex);
      updated.add(nextIndex);
      return updated;
    });
  }, [activeIndex, slideCount]);

  // Cleanup mobile touch resume timeout on unmount
  useEffect(() => {
    return () => {
      if (touchResumeTimerRef.current) {
        clearTimeout(touchResumeTimerRef.current);
      }
    };
  }, []);

  const goToSlide = useCallback(
    (index: number) => {
      if (slideCount === 0) return;
      const normalized = ((index % slideCount) + slideCount) % slideCount;
      setActiveIndex(normalized);
    },
    [slideCount]
  );

  // Auto-advance timer (pauses on hover, touch interaction, hidden tab, or reduced motion)
  const isPaused = isHovered || isTouching || isTabHidden || prefersReducedMotion || slideCount <= 1;

  useEffect(() => {
    if (isPaused) return;
    const intervalMs = Math.max(1500, autoScrollMs || AUTO_PLAY_INTERVAL_MS);
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPaused, slideCount, activeIndex, autoScrollMs]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (touchResumeTimerRef.current) {
      clearTimeout(touchResumeTimerRef.current);
      touchResumeTimerRef.current = null;
    }
    setIsTouching(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;

    if (startX !== null && endX !== null) {
      const deltaX = endX - startX;
      if (Math.abs(deltaX) > 40) {
        if (deltaX < 0) {
          goToSlide(activeIndex + 1);
        } else {
          goToSlide(activeIndex - 1);
        }
      }
    }

    touchResumeTimerRef.current = setTimeout(() => {
      setIsTouching(false);
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(activeIndex - 1);
    }
  };

  return (
    <section
      className="pt-2 sm:pt-4"
      aria-roledescription="carousel"
      aria-label="Featured LookTop Collections"
    >
      <div
        className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#08080a] border border-white/[0.08] shadow-2xl h-[256px] sm:h-[300px] md:h-[400px] lg:h-[440px] focus:outline-none focus-visible:ring-2 focus-visible:ring-looktop-orange"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => setIsTouching(false)}
      >
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          const shouldRenderImage = loadedSlides.has(index);

          return (
            <article
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 w-full h-full ${
                prefersReducedMotion ? '' : 'transition-opacity duration-700 ease-out'
              } ${isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}
            >
              {/* Layer 2: Product Photography (single responsive Image per slide) */}
              {shouldRenderImage && (
                <div
                  className="absolute inset-0 w-full h-full md:[mask-image:linear-gradient(to_right,transparent_35%,black_52%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_35%,black_52%)]"
                  style={
                    {
                      '--hero-obj-mobile': slide.mobileObjectPosition,
                      '--hero-obj-desktop': slide.desktopObjectPosition,
                    } as React.CSSProperties
                  }
                >
                  <Image
                    src={slide.image}
                    alt={slide.imageAlt}
                    fill
                    priority={index === 0}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    sizes="(max-width: 767px) 100vw, 1280px"
                    className={`object-cover md:object-contain [object-position:var(--hero-obj-mobile)] md:[object-position:var(--hero-obj-desktop)] select-none ${
                      slide.mobileImageClassName ?? ''
                    }`}
                  />
                </div>
              )}

              {/* Layer 3: Controlled Multi-Stop Gradient Scrims (seamless black blend, keeps product bright on right) */}
              <div
                aria-hidden="true"
                className="md:hidden absolute inset-0 bg-gradient-to-r from-[#08080a] from-20% via-[#08080a]/80 via-50% to-transparent"
              />
              <div
                aria-hidden="true"
                className="md:hidden absolute inset-0 bg-gradient-to-t from-[#08080a]/60 via-transparent to-[#08080a]/25"
              />
              <div
                aria-hidden="true"
                className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#08080a] from-25% via-[#08080a]/75 via-45% to-transparent"
              />
              <div
                aria-hidden="true"
                className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#08080a]/40 via-transparent to-[#08080a]/20"
              />

              {/* Layer 4: Editorial HTML Content & CTA on Left */}
              <div className="relative z-20 h-full flex items-center">
                <div className="w-[62%] min-[390px]:w-[58%] md:w-[50%] px-4 min-[375px]:px-5 sm:px-8 md:px-12 lg:px-14 py-4 md:py-10 flex flex-col justify-center space-y-1.5 sm:space-y-2.5 md:space-y-3.5">
                  <span className="text-stone-300 text-[10px] min-[375px]:text-[11px] sm:text-xs font-semibold tracking-[0.14em] min-[375px]:tracking-[0.2em] md:tracking-[0.28em] uppercase block">
                    {slide.eyebrow}
                  </span>

                  {isActive ? (
                    <h1 className="font-display text-[22px] min-[360px]:text-[25px] min-[390px]:text-[28px] sm:text-4xl md:text-5xl lg:text-[54px] font-extrabold tracking-tight text-looktop-orange leading-[1.04]">
                      {slide.heading}
                    </h1>
                  ) : (
                    <h2 className="font-display text-[22px] min-[360px]:text-[25px] min-[390px]:text-[28px] sm:text-4xl md:text-5xl lg:text-[54px] font-extrabold tracking-tight text-looktop-orange leading-[1.04]">
                      {slide.heading}
                    </h2>
                  )}

                  <div className="w-8 sm:w-10 md:w-12 h-[3px] md:h-1 bg-looktop-orange rounded-full" />

                  <p className="text-stone-200/95 text-xs min-[375px]:text-[13px] sm:text-sm md:text-base lg:text-lg font-normal leading-snug max-w-[205px] min-[390px]:max-w-[230px] sm:max-w-sm md:max-w-md">
                    {slide.description}
                  </p>

                  <div className="pt-1.5 sm:pt-2 md:pt-3">
                    <Link
                      href={slide.href}
                      tabIndex={isActive ? 0 : -1}
                      className="inline-flex items-center justify-center gap-1.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold text-xs min-[375px]:text-[13px] sm:text-sm md:text-base px-4 min-[375px]:px-5 md:px-7 py-2 sm:py-2.5 md:py-3.5 rounded-full shadow-lg shadow-looktop-orange/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
                    >
                      {slide.ctaLabel}
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination Indicators Below Hero */}
      {slideCount > 1 && (
        <div
          className="flex items-center justify-center gap-2 pt-3"
          role="tablist"
          aria-label="Hero slide pagination"
        >
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${index + 1}: ${slide.heading}`}
                onClick={() => goToSlide(index)}
                className={`icon-btn rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-looktop-orange ${
                  isActive
                    ? 'w-7 h-2 bg-looktop-orange'
                    : 'w-2 h-2 bg-stone-700 hover:bg-stone-500'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
