'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UtensilsCrossed, ShieldCheck } from 'lucide-react';
import { usePos } from '@/context/PosContext';

export function BottomNav() {
  const pathname = usePathname();
  const { attempts } = usePos();

  const navItems = [
    { href: '/', label: 'POS', icon: UtensilsCrossed },
    {
      href: '/attempts',
      label: 'Logs',
      icon: ShieldCheck,
      badge: attempts.length > 0 ? attempts.length : undefined,
    },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-30 bg-[#141417]/95 backdrop-blur-md border-t border-[#2C2C34] px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-2 gap-2">
        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          const IconComponent = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors relative ${
                isActive
                  ? 'text-[#FF5A1F] bg-[#FF5A1F]/10'
                  : 'text-[#A1A09A] hover:text-[#F6F4EF] active:bg-[#222228]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative">
                <IconComponent className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5A1F] text-[#111113] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold tracking-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
