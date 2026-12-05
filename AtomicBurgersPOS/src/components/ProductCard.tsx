'use client';

import React from 'react';
import { Plus, Minus, CupSoda } from 'lucide-react';
import { Product } from '@/types/pos';
import { DietaryBadge } from '@/components/DietaryBadge';
import { formatINR } from '@/utils/pricing';
import { usePos } from '@/context/PosContext';

interface ProductCardProps {
  product: Product;
  index?: number;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, index = 0, onSelect }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = usePos();

  const matchingItems = items.filter((i) => i.product.id === product.id);
  const totalQty = matchingItems.reduce((sum, i) => sum + i.quantity, 0);
  const baseCartItem = matchingItems.find((i) => i.cartKey === product.id);

  const handleQuickMinus = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (baseCartItem) {
      updateQuantity(baseCartItem.cartKey, -1);
    } else if (matchingItems[0]) {
      updateQuantity(matchingItems[0].cartKey, -1);
    }
  };

  const handleQuickPlus = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1, []);
  };

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 45, 180)}ms` }}
      className={`animate-card-enter rounded-2xl border transition-colors p-3 flex items-center gap-3.5 ${
        totalQty > 0
          ? 'bg-[#1D1C20] border-[#FF5A1F]/65'
          : 'bg-[#18181C] border-[#26262E] hover:border-[#3A3A44]'
      }`}
    >
      {/* Well-Composed Food Photography */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative w-24 h-24 min-[360px]:w-28 min-[360px]:h-28 rounded-xl overflow-hidden bg-[#202026] shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A1F] cursor-pointer"
        aria-label={`Customize ${product.name}`}
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#16161A]">
            <CupSoda className="w-7 h-7 text-[#FF5A1F]/80" strokeWidth={1.6} />
          </div>
        )}

        <div className="absolute top-2 left-2">
          <DietaryBadge dietary={product.dietary} />
        </div>
      </button>

      {/* Curated Product Info + Action */}
      <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[96px] min-[360px]:min-h-[112px] py-0.5">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A1F] rounded cursor-pointer"
        >
          <h3 className="text-[15px] font-semibold text-[#F6F4EF] tracking-tight leading-snug line-clamp-2">
            {product.name}
          </h3>
          <span className="text-[11px] text-[#706F6B] mt-1 block">
            Tap for options
          </span>
        </button>

        <div className="flex items-center justify-between gap-2 pt-2">
          <span className="text-[16px] font-bold text-[#F6F4EF] tabular-nums tracking-tight">
            {formatINR(product.price)}
          </span>

          {totalQty === 0 ? (
            <button
              type="button"
              onClick={handleQuickPlus}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#FF5A1F] hover:bg-[#E04810] active:scale-95 text-[#111113] text-[12px] font-bold flex items-center gap-1 transition shrink-0 cursor-pointer"
              aria-label={`Add ${product.name} to order`}
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>Add</span>
            </button>
          ) : (
            <div className="flex items-center gap-0.5 bg-[#222228] border border-[#FF5A1F]/55 rounded-xl p-0.5 shrink-0">
              <button
                type="button"
                onClick={handleQuickMinus}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] active:scale-95 transition cursor-pointer"
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={2.25} />
              </button>
              <span className="w-5 text-center text-[13px] font-bold text-[#FF5A1F] tabular-nums">
                {totalQty}
              </span>
              <button
                type="button"
                onClick={handleQuickPlus}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] active:scale-95 transition cursor-pointer"
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.25} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
