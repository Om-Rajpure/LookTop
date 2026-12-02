import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { STOREFRONT_CATEGORIES } from '@/data/categories';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function AllCollectionsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      {/* Editorial Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-looktop-orange/15 text-looktop-orange text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-looktop-orange" />
          <span>Complete Catalog Taxonomy</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
          The Six LookTop Collections
        </h1>
        <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
          Explore our six official lifestyle categories: precision watches, UV400 sunglasses, structured bags &amp; purses, heavyweight hoodies, handcrafted leather belts, and insulated bottles.
        </p>
      </div>

      {/* 6 Category Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {STOREFRONT_CATEGORIES.map((cat) => (
          <Link
            key={cat.id}
            href={cat.href}
            className="bg-[#111114] rounded-2xl border border-stone-800 overflow-hidden shadow-sm hover:border-looktop-orange/70 hover:shadow-xl transition-all duration-300 flex flex-col group"
          >
            {/* Landscape Showcase Image */}
            <div className="relative aspect-[16/10] w-full bg-[#08080a] overflow-hidden">
              <Image
                src={cat.showcaseImage}
                alt={cat.name}
                fill
                className="object-cover object-right group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 768px) 100vw, 400px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex items-end p-6">
                <div className="text-white">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-looktop-orange">
                    HSN: {cat.hsnCode} • GST {cat.defaultGSTRate}%
                  </span>
                  <h2 className="text-2xl font-display font-bold">{cat.name}</h2>
                </div>
              </div>
            </div>

            {/* Card Meta */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <p className="text-xs text-stone-400 leading-relaxed">
                {cat.description}
              </p>

              <div className="pt-4 border-t border-stone-800 flex items-center justify-between text-xs font-bold text-white group-hover:text-looktop-orange transition-colors">
                <span>Explore {cat.name}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
