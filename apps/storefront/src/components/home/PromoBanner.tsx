import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { PromoBannerConfig } from '@/lib/cms-store';

interface PromoBannerProps {
  config?: PromoBannerConfig;
}

export default function PromoBanner({ config }: PromoBannerProps) {
  const eyebrow = config?.eyebrow || 'EXCLUSIVE OFFERS';
  const headlinePrefix = config?.headlinePrefix ?? 'UP TO ';
  const headlineHighlight = config?.headlineHighlight ?? '40% OFF';
  const description = config?.description || 'Premium Watches & Accessories';
  const ctaLabel = config?.ctaLabel || 'Shop Now →';
  const ctaHref = config?.ctaHref || '/collections/watches';
  const image = config?.image || '/images/banners/exclusive-offer-watch.webp';
  const imageAlt =
    config?.imageAlt || 'Silver and rose-gold chronograph wristwatch on dark volcanic slate';

  if (config?.enabled === false) {
    return null;
  }

  return (
    <section className="pt-2" aria-label="Exclusive Offers Promotion">
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#08080a] border border-looktop-orange/30 shadow-2xl h-[212px] min-[375px]:h-[220px] sm:h-[248px] md:h-[296px] lg:h-[330px]">
        {/* Subtle Warm Amber Ambient Glow Near Product */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_80%_55%,rgba(255,107,0,0.16),transparent_52%)]"
        />

        {/* Layer 2: Clean Text-Free Silver & Rose-Gold Chronograph Photography */}
        <div className="absolute inset-0 w-full h-full md:[mask-image:linear-gradient(to_right,transparent_34%,black_52%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_34%,black_52%)]">
          <Image
            src={image}
            alt={imageAlt}
            fill
            loading="lazy"
            sizes="(max-width: 767px) 100vw, 1280px"
            className="object-cover [object-position:84%_55%] md:object-contain md:object-right select-none"
          />
        </div>

        {/* Layer 3: Controlled Dark Gradient Scrims (seamless blend, crisp text readability) */}
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-0 bg-gradient-to-r from-[#08080a] from-25% via-[#08080a]/85 via-55% to-transparent"
        />
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-0 bg-gradient-to-t from-[#08080a]/60 via-transparent to-[#08080a]/20"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#08080a] from-25% via-[#08080a]/80 via-45% to-transparent"
        />

        {/* Layer 4: Independent HTML/CSS Promotional Content on Left */}
        <div className="relative z-10 h-full flex items-center">
          <div className="w-[65%] min-[390px]:w-[60%] md:w-[54%] px-4 min-[375px]:px-5 sm:px-8 md:px-12 lg:px-14 py-4 md:py-8 flex flex-col justify-center items-start space-y-1.5 sm:space-y-2.5 md:space-y-3">
            {/* Eyebrow */}
            <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full border border-[#C5A46D]/40 bg-[#C5A46D]/10 text-[#E8C58E] text-[9px] min-[375px]:text-[10px] sm:text-xs font-bold tracking-[0.16em] sm:tracking-[0.22em] uppercase">
              {eyebrow}
            </span>

            {/* Main Heading */}
            <h2 className="font-display text-[21px] min-[360px]:text-[24px] min-[390px]:text-[26px] sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.05] whitespace-nowrap">
              <span className="text-white">{headlinePrefix}</span>
              <span className="text-looktop-orange">{headlineHighlight}</span>
            </h2>

            {/* Supporting Description */}
            <p className="text-stone-300 text-[11px] min-[375px]:text-xs sm:text-sm md:text-base font-normal leading-snug max-w-[200px] min-[390px]:max-w-[235px] sm:max-w-md">
              {description}
            </p>

            {/* Real Functional CTA Link */}
            <div className="pt-1.5 sm:pt-2">
              <Link
                href={ctaHref}
                className="inline-flex items-center justify-center gap-1.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold text-xs sm:text-sm md:text-base px-4 min-[375px]:px-5 md:px-7 py-2 sm:py-2.5 md:py-3 rounded-full shadow-lg shadow-looktop-orange/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
              >
                {ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
