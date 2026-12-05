import { CartItem, ProductModifier } from '@/types/pos';

export const GST_RATE = 0.05;

export function calculateUnitPrice(
  basePrice: number,
  modifiers: ProductModifier[] = []
): number {
  const extra = modifiers.reduce((sum, mod) => sum + mod.priceDelta, 0);
  return basePrice + extra;
}

export function calculateSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

export function calculateGST(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return Math.round(subtotal * GST_RATE);
}

export function calculateTotal(subtotal: number, gst: number): number {
  return subtotal + gst;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function buildCartKey(
  productId: string,
  modifiers: ProductModifier[] = []
): string {
  if (modifiers.length === 0) return productId;
  const sortedIds = [...modifiers]
    .map((m) => m.id)
    .sort()
    .join('+');
  return `${productId}__${sortedIds}`;
}
