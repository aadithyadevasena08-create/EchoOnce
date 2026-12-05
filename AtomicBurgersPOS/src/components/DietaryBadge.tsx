'use client';

import React from 'react';
import { DietaryType } from '@/types/pos';

interface DietaryBadgeProps {
  dietary: DietaryType;
  showLabel?: boolean;
}

export function DietaryBadge({ dietary, showLabel = false }: DietaryBadgeProps) {
  const isVeg = dietary === 'Veg';
  const colorClass = isVeg ? 'border-[#4EA868]' : 'border-[#E5484D]';
  const dotClass = isVeg ? 'bg-[#4EA868]' : 'bg-[#E5484D]';

  return (
    <span
      className="inline-flex items-center gap-1.5"
      aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        className={`w-3.5 h-3.5 rounded-[3px] border-[1.5px] ${colorClass} bg-[#111113]/85 flex items-center justify-center shrink-0`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
      </span>
      {showLabel && (
        <span className="text-[11px] font-medium text-[#A1A09A]">
          {dietary}
        </span>
      )}
    </span>
  );
}
