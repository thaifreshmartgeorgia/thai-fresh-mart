// Core product model and catalogue rules. No UI or network code here.

export type Locale = 'ka' | 'en';
export type Category = 'vegetable' | 'fruit';
export type PurchaseMode = 'local' | 'preorder';
export type CatalogFilter = 'all' | 'fruit' | 'vegetable' | 'culinary';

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
  /** Only two states exist: in stock, or out of stock (pre-order only). */
  inStock: boolean;
  descriptionKa: string;
  descriptionEn: string;
  sortOrder: number;
}

/** Fruits that are mainly used for cooking get their own filter. */
const CULINARY_FRUITS = new Set([
  'Green Mango',
  'Khiew Chavoey Mango',
  'Green Papaya',
  'Young Tamarind',
  'Hog Plum',
]);

export const isCulinary = (p: Product) => CULINARY_FRUITS.has(p.en);

export function matchesFilter(p: Product, filter: CatalogFilter): boolean {
  switch (filter) {
    case 'fruit':
      return p.category === 'fruit';
    case 'vegetable':
      return p.category === 'vegetable';
    case 'culinary':
      return isCulinary(p);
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
