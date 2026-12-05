'use client';

import React, { useEffect, useState } from 'react';
import { X, Plus, Minus, Check, CupSoda } from 'lucide-react';
import { Product, ProductModifier } from '@/types/pos';
import { DietaryBadge } from '@/components/DietaryBadge';
import { calculateUnitPrice, formatINR } from '@/utils/pricing';
import { usePos } from '@/context/PosContext';

interface ProductSheetProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductSheet({ product, onClose }: ProductSheetProps) {
  const { addToCart } = usePos();
  const [quantity, setQuantity] = useState(1);
  const [selectedMods, setSelectedMods] = useState<ProductModifier[]>([]);

  useEffect(() => {
    setQuantity(1);
    setSelectedMods([]);
  }, [product]);

  if (!product) return null;

  const toggleModifier = (mod: ProductModifier) => {
    setSelectedMods((prev) =>
      prev.some((m) => m.id === mod.id)
        ? prev.filter((m) => m.id !== mod.id)
        : [...prev, mod]
    );
  };

  const unitPrice = calculateUnitPrice(product.price, selectedMods);
  const lineTotal = unitPrice * quantity;

  const handleConfirm = () => {
    addToCart(product, quantity, selectedMods);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] max-h-[88dvh] bg-[#1A1A1E] border-t border-[#2C2C34] rounded-t-3xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle & Close */}
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-[#2C2C34]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A09A]">
            {product.category}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#222228] flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] cursor-pointer"
            aria-label="Close product details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="w-full aspect-[16/10] rounded-2xl overflow-hidden bg-[#222228] border border-[#2C2C34] relative">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#706F6B]">
                <CupSoda className="w-10 h-10 text-[#FF5A1F]" strokeWidth={1.6} />
                <span className="text-xs font-medium">{product.name}</span>
              </div>
            )}
            <div className="absolute top-3 left-3">
              <DietaryBadge dietary={product.dietary} />
            </div>
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#111113]/85 text-[11px] font-medium text-[#F6F4EF]">
              {product.calories}
            </span>
          </div>

          <div>
            <div className="flex items-start justify-between gap-3">
              <h2
                id="product-sheet-title"
                className="text-lg font-bold text-[#F6F4EF] leading-tight"
              >
                {product.name}
              </h2>
              <span className="text-lg font-bold text-[#FF5A1F] tabular-nums shrink-0">
                {formatINR(product.price)}
              </span>
            </div>
            <p className="text-[13px] text-[#A1A09A] leading-relaxed mt-1.5">
              {product.description}
            </p>
          </div>

          {/* Explicit Mock POS Add-ons */}
          {product.modifiers && product.modifiers.length > 0 && (
            <div className="pt-2 border-t border-[#2C2C34]">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F6F4EF]">
                  Add-ons (Demo Modifiers)
                </h3>
                <span className="text-[11px] text-[#706F6B]">Optional</span>
              </div>

              <div className="space-y-2">
                {product.modifiers.map((mod) => {
                  const selected = selectedMods.some((m) => m.id === mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModifier(mod)}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                        selected
                          ? 'bg-[#FF5A1F]/12 border-[#FF5A1F] text-[#F6F4EF]'
                          : 'bg-[#16161A] border-[#2C2C34] text-[#A1A09A] hover:border-[#3B3B46]'
                      }`}
                      aria-pressed={selected}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                            selected
                              ? 'bg-[#FF5A1F] border-[#FF5A1F] text-[#111113]'
                              : 'border-[#3B3B46] bg-[#222228]'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                        </span>
                        <span className="text-[13px] font-medium text-[#F6F4EF]">
                          {mod.label}
                        </span>
                      </div>
                      <span className="text-[13px] font-semibold text-[#FF5A1F] tabular-nums">
                        +{formatINR(mod.priceDelta)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="p-4 bg-[#141417] border-t border-[#2C2C34] pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center gap-3">
          <div className="flex items-center bg-[#222228] border border-[#2C2C34] rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-7 text-center text-sm font-bold text-[#F6F4EF] tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#FF5A1F] hover:bg-[#E04810] active:scale-[0.99] text-[#111113] text-sm font-bold flex items-center justify-between transition cursor-pointer"
          >
            <span>Add to Order</span>
            <span className="tabular-nums">{formatINR(lineTotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
