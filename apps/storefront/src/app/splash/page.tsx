'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function SplashScreen() {
  const router = useRouter();
  const [progress, setProgress] = useState(25);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 25;
      });
    }, 400);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#070709] flex flex-col items-center justify-between py-16 px-6 text-center select-none overflow-hidden">
      {/* Background Fiery Glow Effect */}
      <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-looktop-orange/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top spacer */}
      <div />

      {/* Center Brand Identity (Screen 1 in Master Design) */}
      <div className="space-y-6 relative z-10 flex flex-col items-center">
        {/* Large Wolf Emblem */}
        <div className="relative w-40 h-40 sm:w-48 sm:h-48 drop-shadow-2xl animate-fade-in">
          <Image
            src="/images/logo/looktop-wolf-trans.png"
            alt="LookTop Emblem"
            fill
            priority
            className="object-contain"
            sizes="200px"
          />
        </div>

        {/* Wordmark */}
        <div className="relative w-48 h-12 sm:w-56 sm:h-14">
          <Image
            src="/images/logo/looktop-wordmark-white.png"
            alt="LookTop Wordmark"
            fill
            priority
            className="object-contain"
            sizes="240px"
          />
        </div>
      </div>

      {/* Bottom Loading Indicator & Tagline (Screen 1 in Master Design) */}
      <div className="space-y-4 relative z-10 w-full max-w-xs flex flex-col items-center">
        {/* Orange Progress Bar */}
        <div className="w-48 h-1 bg-stone-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-looktop-orange rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Subtext Tagline */}
        <p className="text-xs tracking-wider text-stone-400 font-medium">
          Premium Fashion Accessories
        </p>

        {progress === 100 && (
          <Link
            href="/"
            className="inline-block mt-2 px-5 py-2 bg-looktop-orange text-white text-xs font-bold rounded-full hover:bg-looktop-orange-hover transition-colors"
          >
            Enter Storefront →
          </Link>
        )}
      </div>
    </div>
  );
}
