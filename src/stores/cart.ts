import { atom, computed } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import { resolveMode, type Product, type PurchaseMode } from '@/domain/product';
import { lineTotal, unitPrice } from '@/domain/pricing';
import { DEFAULT_QTY_KG, MIN_CART_QTY_KG, roundKg, stepQty } from '@/domain/quantity';
import { $productsByKey } from './catalog';

export interface CartItem {
  /** Product key. */
  key: string;
  qty: number;
  mode: PurchaseMode;
}

export interface CartLine {
  /** Unique per product + purchase mode: an in-stock product can be both bought locally and pre-ordered. */
  id: string;
  product: Product;
  qty: number;
  mode: PurchaseMode;
  unitPrice: number;
  total: number;
}

type CartMap = Record<string, CartItem>;

export const lineId = (key: string, mode: PurchaseMode) => `${key}::${mode}`;

/** Accepts the current format and the older one-line-per-product format ({ [productKey]: { qty, mode } }). */
function decodeCart(raw: string): CartMap {
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object') return {};
    const out: CartMap = {};
    for (const [k, item] of Object.entries(v as Record<string, Partial<CartItem>>)) {
      if (!item || typeof item.qty !== 'number') continue;
      const mode: PurchaseMode = item.mode === 'local' ? 'local' : 'preorder';
      const key = item.key ?? k.split('::')[0];
      const id = lineId(key, mode);
      out[id] = { key, mode, qty: roundKg((out[id]?.qty ?? 0) + item.qty) };
    }
    return out;
  } catch {
    return {};
  }
}

/** Cart survives reloads (localStorage). Prices are always recalculated from the live catalogue. */
export const $cart = persistentAtom<CartMap>('tfm:cart', {}, { encode: JSON.stringify, decode: decodeCart });

/** Per-card choices (not persisted). Drafts are kept per product + mode, so each mode has its own amount. */
export const $drafts = atom<Record<string, number>>({});
export const $selectedModes = atom<Record<string, PurchaseMode>>({});

export const $cartLines = computed([$cart, $productsByKey], (cart, byKey): CartLine[] =>
  Object.entries(cart).flatMap(([id, item]) => {
    const product = byKey.get(item.key);
    const qty = roundKg(item.qty);
    // Switched-off products cannot be ordered; the cart lists them separately ($cartUnavailable).
    if (!product || qty <= 0 || product.unavailable) return [];
    // A local-purchase line whose product has since sold out is shown and priced as a pre-order.
    const mode = resolveMode(product, item.mode);
    return [{ id, product, qty, mode, unitPrice: unitPrice(product, qty, mode), total: lineTotal(product, qty, mode) }];
  }),
);

/** Products in the cart that have been switched off since they were added. */
export const $cartUnavailable = computed([$cart, $productsByKey], (cart, byKey) => {
  const products = new Set(Object.values(cart).map((item) => byKey.get(item.key)));
  return [...products].filter((p): p is Product => !!p?.unavailable);
});

export const $cartSummary = computed($cartLines, (lines) => ({
  count: lines.length,
  totalKg: roundKg(lines.reduce((s, l) => s + l.qty, 0)),
  totalGel: Math.round(lines.reduce((s, l) => s + l.total, 0) * 100) / 100,
}));

// ---- Selectors ----------------------------------------------------------

export const draftOf = (drafts: Record<string, number>, p: Product, mode: PurchaseMode) =>
  drafts[lineId(p.key, mode)] ?? DEFAULT_QTY_KG;

export const modeOf = (selected: Record<string, PurchaseMode>, p: Product) => resolveMode(p, selected[p.key]);

export const qtyInCart = (cart: CartMap, key: string, mode: PurchaseMode) => cart[lineId(key, mode)]?.qty ?? 0;

// ---- Actions ------------------------------------------------------------

export function stepDraft(p: Product, delta: number) {
  const mode = modeOf($selectedModes.get(), p);
  const drafts = $drafts.get();
  $drafts.set({ ...drafts, [lineId(p.key, mode)]: stepQty(draftOf(drafts, p, mode), delta, 0) });
}

/** Card toggle: only chooses which line the next "Add" goes to. */
export function setMode(p: Product, mode: PurchaseMode) {
  $selectedModes.set({ ...$selectedModes.get(), [p.key]: resolveMode(p, mode) });
}

export function addToCart(p: Product) {
  const mode = modeOf($selectedModes.get(), p);
  const id = lineId(p.key, mode);
  const drafts = $drafts.get();
  const qty = draftOf(drafts, p, mode);
  if (qty <= 0) return;
  // Once added, the card's amount goes back to the default for the next addition.
  const { [id]: _added, ...restDrafts } = drafts;
  $drafts.set(restDrafts);
  const cart = $cart.get();
  $cart.set({ ...cart, [id]: { key: p.key, mode, qty: roundKg((cart[id]?.qty ?? 0) + qty) } });
}

/** Cart toggle: moves a line to the other mode, merging with that line if it already exists. */
export function changeLineMode(id: string, mode: PurchaseMode) {
  const cart = $cart.get();
  const item = cart[id];
  if (!item || item.mode === mode) return;
  const { [id]: _moved, ...rest } = cart;
  const target = lineId(item.key, mode);
  $cart.set({ ...rest, [target]: { key: item.key, mode, qty: roundKg((rest[target]?.qty ?? 0) + item.qty) } });
}

export function stepCartQty(id: string, delta: number) {
  const cart = $cart.get();
  const item = cart[id];
  if (!item) return;
  $cart.set({ ...cart, [id]: { ...item, qty: stepQty(item.qty, delta, MIN_CART_QTY_KG) } });
}

export function removeFromCart(id: string) {
  const { [id]: _removed, ...rest } = $cart.get();
  $cart.set(rest);
}

export const clearCart = () => $cart.set({});
