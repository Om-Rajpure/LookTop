'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@looktop/config';
import { Search, X, ArrowRight } from 'lucide-react';

interface SearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchDrawer({ isOpen, onClose }: SearchDrawerProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-looktop-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 top-0 bg-looktop-ivory border-b border-looktop-stone shadow-xl p-6 sm:p-8 animate-in slide-in-from-top duration-200">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between pb-4 border-b border-looktop-stone">
            <div className="flex items-center space-x-3 flex-1 mr-4">
              <Search className="w-6 h-6 text-looktop-champagne flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search watches, sunglasses, leather belts, purses, hoodies, sports shoes..."
                className="w-full bg-transparent text-lg sm:text-xl font-display font-medium text-looktop-black placeholder-looktop-slate/60 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-looktop-slate hover:text-looktop-black min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close search"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Quick Categories & Suggested Searches */}
          <div className="pt-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-looktop-slate mb-3">
              Explore Collections
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/collections/${cat.handle}`}
                  onClick={onClose}
                  className="px-4 py-2 bg-looktop-white hover:bg-looktop-champagne/20 text-looktop-black text-xs font-medium rounded border border-looktop-stone transition-colors flex items-center space-x-1.5"
                >
                  <span>{cat.name}</span>
                  <ArrowRight className="w-3 h-3 text-looktop-slate" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
