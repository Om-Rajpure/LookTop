import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <span className="text-4xl font-extrabold text-looktop-orange font-display">404</span>
      <h1 className="text-xl font-bold text-looktop-black">Page Not Found</h1>
      <p className="text-xs text-stone-500 max-w-sm">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/"
        className="inline-flex items-center px-5 py-2.5 bg-looktop-orange text-white text-xs font-bold rounded-xl hover:bg-looktop-orange-hover transition-colors"
      >
        Return to Homepage
      </Link>
    </div>
  );
}
