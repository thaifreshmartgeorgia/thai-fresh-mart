import { atom, computed } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import { resolveMode, type Product, type PurchaseMode } from '@/domain/product';
import { lineTotal, unitPrice } from '@/domain/pricing';
import { DEFAULT_QTY_KG, MIN_CART_QTY_KG, roundKg, stepQty } from '@/domain/quantity';
import { $productsByKey } from './catalog';

export interface CartItem {
  qty: number;
  mode: PurchaseMode;
}

export interface CartLine {
  product: Product;
  qty: number;
  mode: PurchaseMode;
  unitPrice: number;
  total: number;
}

type CartMap = Record<string, CartItem>;

/** Cart survives reloads (localStorage). Prices are always recalculated from the live catalogue. */
export const $cart = persistentAtom<CartMap>('tfm:cart', {}, {
  encode: JSON.stringify,
  decode: (raw) => {
    try {
      const v = JSON.parse(raw);
      return v && typeof v === 'object' ? (v as CartMap) : {};
    } catch {
      return {};
    }
  },
});

/** Per-product choices on the cards (not persisted). */
export const $drafts = atom<Record<string, number>>({});
export const $selectedModes = atom<Record<string, PurchaseMode>>({});

export const $cartLines = computed([$cart, $productsByKey], (cart, byKey): CartLine[] =>
  Object.entries(cart).flatMap(([key, item]) => {
    const product = byKey.get(key);
    const qty = roundKg(item.qty);
    if (!product || qty <= 0) return [];
    const mode = resolveMode(product, item.mode);
    return [{ product, qty, mode, unitPrice: unitPrice(product, qty, mode), total: lineTotal(product, qty, mode) }];
  }),
);

export const $cartSummary = computed($cartLines, (lines) => ({
  count: lines.length,
  totalKg: roundKg(lines.reduce((s, l) => s + l.qty, 0)),
  totalGel: Math.round(lines.reduce((s, l) => s + l.total, 0) * 100) / 100,
}));

// ---- Selectors ----------------------------------------------------------

export const draftOf = (drafts: Record<string, number>, p: Product) => drafts[p.key] ?? DEFAULT_QTY_KG;

export const modeOf = (selected: Record<string, PurchaseMode>, cart: CartMap, p: Product) =>
  resolveMode(p, selected[p.key] ?? cart[p.key]?.mode);

// ---- Actions ------------------------------------------------------------

export function stepDraft(p: Product, delta: number) {
  const drafts = $drafts.get();
  $drafts.set({ ...drafts, [p.key]: stepQty(draftOf(drafts, p), delta, 0) });
}

export function setMode(p: Product, mode: PurchaseMode) {
  const resolved = resolveMode(p, mode);
  $selectedModes.set({ ...$selectedModes.get(), [p.key]: resolved });
  const cart = $cart.get();
  if (cart[p.key]) $cart.set({ ...cart, [p.key]: { ...cart[p.key], mode: resolved } });
}

export function addToCart(p: Product) {
  const qty = draftOf($drafts.get(), p);
  if (qty <= 0) return;
  const cart = $cart.get();
  const mode = modeOf($selectedModes.get(), cart, p);
  $cart.set({ ...cart, [p.key]: { qty: roundKg((cart[p.key]?.qty ?? 0) + qty), mode } });
}

export function stepCartQty(key: string, delta: number) {
  const cart = $cart.get();
  const item = cart[key];
  if (!item) return;
  $cart.set({ ...cart, [key]: { ...item, qty: stepQty(item.qty, delta, MIN_CART_QTY_KG) } });
}

export function removeFromCart(key: string) {
  const { [key]: _removed, ...rest } = $cart.get();
  $cart.set(rest);
}

export const clearCart = () => $cart.set({});
