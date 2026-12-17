// Core product model and catalogue rules. No UI or network code here.

export type Locale = 'ka' | 'en';
export type Category = 'vegetable' | 'fruit';
export type PurchaseMode = 'local' | 'preorder';
export type CatalogFilter = 'all' | 'new' | 'fruit' | 'vegetable' | 'culinary';

/** Shop owner's own explanation of why a product is switched off. */
export interface UnavailableNote {
  ka: string;
  en: string;
}

export interface Product {
  /** Stable key used by the cart and the order payload (the English name, as before). */
  key: string;
  id: string;
  en: string;
  ka: string;
  /** Base price in GEL per kg (local purchase price). */
  price: number;
  image: string;
  category: Category;
  /** Fruit mainly used for cooking: listed under fruit and under its own filter. */
  culinary: boolean;
  /** When it was added in Admin (ms), or null for products older than this feature. */
  addedAt: number | null;
  /** Only two states exist: in stock, or out of stock (pre-order only). */
  inStock: boolean;
  /** Switched off in Admin: shown greyed out with this note and cannot be ordered. */
  unavailable: UnavailableNote | null;
  descriptionKa: string;
  descriptionEn: string;
  sortOrder: number;
}

/** A product counts as new for this long after it was added in Admin. */
const NEW_FOR_MS = 30 * 24 * 60 * 60 * 1000;

export const isNew = (p: Product, now = Date.now()) => p.addedAt !== null && now - p.addedAt < NEW_FOR_MS;

export function matchesFilter(p: Product, filter: CatalogFilter): boolean {
  switch (filter) {
    case 'new':
      return isNew(p);
    case 'fruit':
      return p.category === 'fruit';
    case 'vegetable':
      return p.category === 'vegetable';
    case 'culinary':
      return p.culinary;
    default:
      return true;
  }
}

export function matchesQuery(p: Product, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return p.ka.toLowerCase().includes(q) || p.en.toLowerCase().includes(q);
}

/** In stock: local purchase and pre-order. Out of stock: pre-order only. */
export const allowedModes = (p: Product): PurchaseMode[] =>
  p.inStock ? ['local', 'preorder'] : ['preorder'];

export const defaultMode = (p: Product): PurchaseMode => (p.inStock ? 'local' : 'preorder');

export const resolveMode = (p: Product, wanted: PurchaseMode | undefined): PurchaseMode =>
  wanted && allowedModes(p).includes(wanted) ? wanted : defaultMode(p);

export const displayName = (p: Product, locale: Locale) =>
  locale === 'ka' ? p.ka || p.en : p.en || p.ka;

export const secondaryName = (p: Product, locale: Locale) => (locale === 'ka' ? p.en : p.ka);

export const description = (p: Product, locale: Locale) =>
  locale === 'ka' ? p.descriptionKa || p.descriptionEn : p.descriptionEn || p.descriptionKa;
