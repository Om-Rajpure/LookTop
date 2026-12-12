import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { TrendingCollectionConfig } from '@/lib/cms-store';

type TrendingCollectionCard = TrendingCollectionConfig;

const DEFAULT_TRENDING_COLLECTIONS: TrendingCollectionCard[] = [
  {
    id: 'everyday-essentials',
    eyebrow: 'CURATED FOR YOU',
    title: 'Everyday Essentials',
    description: 'Timeless pieces for your everyday style.',
    ctaLabel: 'Explore Collection →',
    href: '/collections/watches',
    image: '/images/collections/trending-essentials.webp',
    imageAlt:
      'Brushed stainless-steel chronograph wristwatch with black dial and gold accents on dark obsidian stone',
    objectPosition: 'right center',
  },
  {
    id: 'premium-picks',
    eyebrow: "EDITOR'S SELECTION",
    title: 'Premium Picks',
    description: 'Standout accessories worth discovering.',
    ctaLabel: 'Discover More →',
    href: '/collections/sunglasses',
    image: '/images/collections/trending-premium.webp',
    imageAlt:
      'Sleek matte-black luxury sunglasses with brushed metallic bridge and warm amber studio highlights',
    objectPosition: 'right center',
  },
  {
    id: 'gift-collection',
    eyebrow: 'THOUGHTFUL GIFTING',
    title: 'Gift Collection',
    description: 'Make every occasion feel special.',
    ctaLabel: 'Explore Gifts →',
    href: '/collections',
    image: '/images/collections/trending-gift.webp',
    imageAlt:
      'Matte-black rigid luxury gift box wrapped with a rich orange satin ribbon on dark stone surface',
    objectPosition: 'right center',
  },
];

export default function TrendingCollections({
  collections = DEFAULT_TRENDING_COLLECTIONS,
}: {
  collections?: TrendingCollectionCard[];
}) {
  return (
    <section className="space-y-3 pt-2" aria-label="Trending Collections">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <span className="w-1.5 h-5 bg-looktop-orange rounded-full mr-2" />
          <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
            Trending Collections
          </h2>
        </div>
        <Link
          href="/collections"
          className="text-xs sm:text-sm text-stone-400 hover:text-white flex items-center gap-1 transition-colors"
        >
          View All →
        </Link>
      </div>

      {/* Desktop: 3 equal cards in a single row | Mobile: smooth swipeable horizontal cards */}
      <div className="flex md:grid md:grid-cols-3 gap-3.5 md:gap-5 overflow-x-auto pb-2 md:pb-0 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {collections.map((col) => (
          <Link
            key={col.id}
            href={col.href}
            className="flex-shrink-0 w-[82%] min-[390px]:w-[78%] sm:w-[62%] md:w-auto snap-start relative rounded-2xl overflow-hidden bg-[#08080a] border border-white/[0.09] hover:border-looktop-orange/50 shadow-xl h-[204px] sm:h-[224px] md:h-[248px] lg:h-[270px] group transition-colors duration-300"
          >
            {/* Background Studio Product Photography */}
            <Image
              src={col.image}
              alt={col.imageAlt}
              fill
              loading="lazy"
              sizes="(max-width: 767px) 82vw, 33vw"
              style={{ objectPosition: col.objectPosition }}
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 select-none"
            />

            {/* Controlled Editorial Gradient Overlay */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#08080a] from-20% via-[#08080a]/80 via-55% to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#08080a]/90 via-[#08080a]/25 to-transparent"
            />

            {/* Independent HTML Editorial Copy & CTA */}
            <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-between">
              <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#E8C58E]">
                {col.eyebrow}
              </span>

              <div className="space-y-1.5 max-w-[68%] sm:max-w-[66%] md:max-w-[72%]">
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight leading-snug group-hover:text-looktop-orange transition-colors duration-200">
                  {col.title}
                </h3>
                <p className="text-xs text-stone-300 leading-snug line-clamp-2">
                  {col.description}
                </p>
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-looktop-orange group-hover:translate-x-1 transition-transform duration-200">
                    {col.ctaLabel}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
