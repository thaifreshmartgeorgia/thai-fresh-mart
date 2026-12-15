// Pricing rules shown on the site and sent with the order.
import type { Product, PurchaseMode } from './product';

export const PREORDER_DISCOUNT_GEL = 5;
export const BULK_DISCOUNT_GEL = 3;
export const BULK_MIN_KG = 10;

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Price per kg after discounts:
 * - pre-order: 5 GEL/kg off
 * - pre-order of 10 kg or more of one product: another 3 GEL/kg off
 * - local purchase: base price
 */
export function unitPrice(p: Product, qtyKg: number, mode: PurchaseMode): number {
  let price = p.price;
  if (mode === 'preorder') {
    price -= PREORDER_DISCOUNT_GEL;
    if (qtyKg >= BULK_MIN_KG) price -= BULK_DISCOUNT_GEL;
  }
  return round2(Math.max(0, price));
}

export const lineTotal = (p: Product, qtyKg: number, mode: PurchaseMode) =>
  round2(qtyKg * unitPrice(p, qtyKg, mode));

export const formatGel = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2)} ₾`;
