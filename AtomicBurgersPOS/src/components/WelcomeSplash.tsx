'use client';

import React, { useState } from 'react';
import { Flame, ArrowRight } from 'lucide-react';
import { usePos } from '@/context/PosContext';

export function WelcomeSplash() {
  const { hasSeenWelcome, markWelcomeSeen } = usePos();
  const [exiting, setExiting] = useState(false);

  if (hasSeenWelcome) return null;

  const handleEnter = () => {
    setExiting(true);
    window.setTimeout(() => markWelcomeSeen(), 240);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Atomic Burgers Welcome"
      className={`fixed inset-y-0 w-full max-w-[430px] z-50 bg-[#111113] flex flex-col items-center justify-between px-6 pt-16 pb-[max(2rem,env(safe-area-inset-bottom))] transition-opacity duration-250 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div />

      <div className="flex flex-col items-center text-center">
        {/* Existing Brand Mark */}
        <div className="animate-welcome-mark w-18 h-18 rounded-2xl bg-[#FF5A1F] flex items-center justify-center shadow-lg mb-5">
          <Flame className="w-9 h-9 text-[#111113]" strokeWidth={2.3} />
        </div>

        {/* Brand Name */}
        <h1 className="animate-welcome-text text-3xl font-bold tracking-tight text-[#F6F4EF]">
          Atomic Burgers
        </h1>

        {/* Restrained Orange Accent Rule */}
        <div className="animate-welcome-rule w-10 h-[2.5px] rounded-full bg-[#FF5A1F] my-3.5" />

        {/* Subtle Tagline */}
        <p className="animate-welcome-sub text-[14px] font-medium text-[#A1A09A] tracking-wide max-w-[260px]">
          Fresh burgers. Atomic taste.
        </p>
      </div>

      {/* Anchored Primary Entry CTA */}
      <div className="animate-welcome-sub w-full">
        <button
          type="button"
          onClick={handleEnter}
          className="w-full min-h-[52px] px-5 rounded-2xl bg-[#FF5A1F] hover:bg-[#E04810] active:scale-[0.98] text-[#111113] text-[15px] font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-lg"
        >
          <span>Start Ordering</span>
          <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
