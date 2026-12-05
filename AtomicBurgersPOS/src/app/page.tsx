'use client';

import React, { useMemo, useState } from 'react';
import { Search, X, ShoppingBag, Flame } from 'lucide-react';
import { MENU_PRODUCTS } from '@/data/menu';
import { BrowseCategory, Category, Product } from '@/types/pos';
import { usePos } from '@/context/PosContext';
import { formatINR } from '@/utils/pricing';
import { ProductCard } from '@/components/ProductCard';
import { ProductSheet } from '@/components/ProductSheet';
import { CartSheet } from '@/components/CartSheet';
import { BottomNav } from '@/components/BottomNav';
import { DietaryBadge } from '@/components/DietaryBadge';

const BROWSE_CATEGORIES: Category[] = [
  'All',
  'Veg Burgers',
  'Chicken Burgers',
  'Combos',
  'Sides',
  'Beverages',
];

export default function PosPage() {
  const { diningMode, setDiningMode, itemCount, total } = usePos();

  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const isSearching = searchQuery.trim().length > 0;

  const categoryCounts = useMemo(() => {
    const counts: Record<Category, number> = {
      All: 0,
      'Veg Burgers': 0,
      'Chicken Burgers': 0,
      Combos: 0,
      Sides: 0,
      Beverages: 0,
    };
    for (const p of MENU_PRODUCTS) {
      if (!vegOnly || p.dietary === 'Veg') {
        counts.All += 1;
        counts[p.category] += 1;
      }
    }
    return counts;
  }, [vegOnly]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MENU_PRODUCTS.filter((p) => {
      const matchCategory =
        isSearching || selectedCategory === 'All'
          ? true
          : p.category === selectedCategory;
      const matchVeg = !vegOnly || p.dietary === 'Veg';
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCategory && matchVeg && matchSearch;
    });
  }, [selectedCategory, vegOnly, searchQuery, isSearching]);

  const handleSelectCategory = (cat: Category) => {
    setSelectedCategory(cat);
    if (vegOnly && cat === ('Chicken Burgers' as BrowseCategory)) {
      setVegOnly(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-dvh bg-[#111113]">
      {/* Clean Rebalanced Header (No Counter #01) */}
      <header className="sticky top-0 z-20 bg-[#111113]/95 backdrop-blur-md border-b border-[#2C2C34] pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="px-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FF5A1F] flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[#111113]" strokeWidth={2.4} />
            </div>
            <h1 className="text-[16px] font-bold tracking-tight text-[#F6F4EF] truncate">
              Atomic Burgers
            </h1>
          </div>

          {/* Dining Mode Compact Segmented Pill */}
          <div
            className="flex items-center bg-[#1A1A1E] border border-[#2C2C34] rounded-xl p-0.5 shrink-0"
            role="group"
            aria-label="Dining mode"
          >
            {(['dine-in', 'takeaway'] as const).map((mode) => {
              const active = diningMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDiningMode(mode)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#FF5A1F] text-[#111113] font-bold'
                      : 'text-[#A1A09A] hover:text-[#F6F4EF]'
                  }`}
                >
                  {mode === 'dine-in' ? 'Dine In' : 'Takeaway'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search + Veg Toggle */}
        <div className="px-4 pb-3 flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-[#706F6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu..."
              aria-label="Search menu items"
              className="w-full min-h-[42px] pl-9 pr-8 rounded-xl bg-[#1A1A1E] border border-[#2C2C34] text-[13px] text-[#F6F4EF] placeholder:text-[#706F6B] focus:outline-none focus:border-[#FF5A1F]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#A1A09A] hover:text-[#F6F4EF] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            aria-pressed={vegOnly}
            className={`min-h-[42px] px-3 rounded-xl border flex items-center gap-2 shrink-0 transition cursor-pointer ${
              vegOnly
                ? 'bg-[#4EA868]/15 border-[#4EA868] text-[#F6F4EF]'
                : 'bg-[#1A1A1E] border-[#2C2C34] text-[#A1A09A] hover:border-[#3B3B46]'
            }`}
          >
            <DietaryBadge dietary="Veg" />
            <span className="text-[12px] font-semibold">Veg</span>
          </button>
        </div>

        {/* Category-First Navigation */}
        <div
          className="px-4 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Menu categories"
        >
          {BROWSE_CATEGORIES.map((category) => {
            const active = !isSearching && selectedCategory === category;
            const count = categoryCounts[category];
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectCategory(category)}
                className={`min-h-[38px] px-3.5 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-[#F6F4EF] text-[#111113]'
                    : 'bg-[#1A1A1E] border border-[#2C2C34] text-[#A1A09A] hover:text-[#F6F4EF]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-[10px] tabular-nums ${
                    active ? 'text-[#111113]/70' : 'text-[#706F6B]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Curated Category Product List (Controlled Density: 2-5 items) */}
      <main className="flex-1 px-4 pt-4 pb-28">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A1A09A]">
            {isSearching ? 'Search Results' : selectedCategory}
          </h2>
          <span className="text-xs text-[#706F6B] tabular-nums">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-[#18181C] border border-[#26262E] px-4">
            <p className="text-sm font-semibold text-[#F6F4EF]">
              No items in this view
            </p>
            <p className="text-xs text-[#A1A09A] mt-1">
              Clear your search or switch dietary filter to browse.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Veg Burgers');
                setVegOnly(false);
                setSearchQuery('');
              }}
              className="mt-4 min-h-[40px] px-4 rounded-xl bg-[#FF5A1F] text-[#111113] text-xs font-bold cursor-pointer"
            >
              Reset View
            </button>
          </div>
        ) : (
          <div
            key={`${selectedCategory}-${vegOnly}-${isSearching}`}
            className="space-y-3"
          >
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onSelect={setActiveProduct}
              />
            ))}
          </div>
        )}
      </main>

      {/* Sticky Floating Tray Bar */}
      {itemCount > 0 && (
        <div className="sticky bottom-[74px] z-20 px-4 pb-2 pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto w-full min-h-[54px] px-4 rounded-2xl bg-[#FF5A1F] hover:bg-[#E04810] active:scale-[0.99] text-[#111113] shadow-lg flex items-center justify-between transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#111113]/15 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-[#111113]" strokeWidth={2.25} />
              </span>
              <div className="text-left">
                <span className="text-[13px] font-bold block leading-tight tabular-nums">
                  {itemCount} {itemCount === 1 ? 'Item' : 'Items'} • {formatINR(total)}
                </span>
                <span className="text-[11px] font-medium opacity-80 block leading-tight">
                  Incl. 5% GST • Tap to review
                </span>
              </div>
            </div>
            <span className="text-[13px] font-extrabold tracking-tight">
              View Order →
            </span>
          </button>
        </div>
      )}

      <BottomNav />

      <ProductSheet
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
      />
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
