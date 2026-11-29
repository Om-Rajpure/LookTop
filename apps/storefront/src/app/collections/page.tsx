import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CATEGORIES } from '@looktop/config';
import { CATEGORY_CARDS } from '@/data/products';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

export default function AllCollectionsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      {/* Editorial Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-looktop-champagne/15 text-looktop-black text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-looktop-champagne" />
          <span>Complete Catalog Taxonomy</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-looktop-black">
          The Six LookTop Collections
        </h1>
        <p className="text-xs sm:text-sm text-looktop-slate leading-relaxed">
          Explore our six core lifestyle categories, featuring precision timepieces, UV400 eyewear, genuine leather belts, structured purses, heavyweight terry hoodies, and high-rebound sports footwear.
        </p>
      </div>

      {/* 6 Category Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {CATEGORIES.map((cat) => {
          const cardMeta = CATEGORY_CARDS.find((c) => c.handle === cat.handle);
          const image =
            cardMeta?.image ||
            'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80';

          return (
            <Link
              key={cat.id}
              href={`/collections/${cat.handle}`}
              className="bg-looktop-white rounded-2xl border border-looktop-stone overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
            >
              {/* 3:4 Aspect Ratio Image */}
              <div className="relative aspect-[3/4] w-full bg-looktop-stone/30 overflow-hidden">
                <Image
                  src={image}
                  alt={cat.name}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, 400px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-looktop-black/70 via-transparent to-transparent flex items-end p-6">
                  <div className="text-looktop-ivory">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-looktop-champagne">
                      HSN: {cat.hsnCode} • GST {cat.defaultGSTRate}%
                    </span>
                    <h3 className="text-2xl font-display font-bold">{cat.name}</h3>
                  </div>
                </div>
              </div>

              {/* Card Meta */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <p className="text-xs text-looktop-slate leading-relaxed">
                  {cat.description}
                </p>

                <div className="pt-4 border-t border-looktop-stone/60 flex items-center justify-between text-xs font-bold text-looktop-black group-hover:text-looktop-champagne transition-colors">
                  <span>Explore {cat.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
