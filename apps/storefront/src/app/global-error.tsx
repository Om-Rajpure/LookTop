'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-white flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-[#111114] border border-stone-800 rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-white">LookTop is momentarily recovering</h1>
          <p className="text-sm text-stone-400">
            Please reload the page to continue shopping on LookTop.
          </p>
          <button
            type="button"
            onClick={reset}
            className="px-6 py-2.5 rounded-full bg-[#E85D04] text-white text-sm font-bold"
          >
            Reload LookTop
          </button>
        </div>
      </body>
    </html>
  );
}
