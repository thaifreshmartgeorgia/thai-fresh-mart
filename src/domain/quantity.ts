// Quantities are kilograms with gram precision.

export const DEFAULT_QTY_KG = 0.5;
export const MIN_CART_QTY_KG = 0.1;
export const KG_STEP = 1;
export const GRAM_STEP = 0.1;

export const roundKg = (v: number) => Math.max(0, Math.round((Number(v) || 0) * 1000) / 1000);

/** 2.3 -> { kg: 2, g: 300 } */
export function splitKg(qty: number) {
  const q = roundKg(qty);
  const kg = Math.floor(q + 1e-9);
  return { kg, g: Math.round((q - kg) * 1000) };
}

/** Apply a step; refuse to go below `min` (keeps the previous value instead). */
export function stepQty(qty: number, delta: number, min = 0): number {
  const next = roundKg(qty + delta);
  return next < min ? qty : next;
}
