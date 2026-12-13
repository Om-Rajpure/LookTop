'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log generic digest only — never expose raw error traces to users
    if (error?.digest) {
      console.error('[LookTop Error Digest]:', error.digest);
    }
  }, [error]);

  return (
    <div className="min-h-[70vh] bg-black text-white flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#111114] border border-stone-800 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-looktop-orange/15 border border-looktop-orange/40 flex items-center justify-center mx-auto text-looktop-orange">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-white">Something went wrong</h1>
          <p className="text-xs sm:text-sm text-stone-400">
            We encountered a temporary issue loading this page. Your bag and order records remain safe.
          </p>
          {error?.digest && (
            <p className="text-[11px] font-mono text-stone-500">Reference: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={reset}
            className="px-5 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full border border-stone-700 hover:border-looktop-orange text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
