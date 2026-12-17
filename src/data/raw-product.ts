// Shape of a product as the Apps Script backend (Google Sheet) returns it.
import type { Product, UnavailableNote } from '@/domain/product';
import { withBase } from '@/lib/url';

export interface RawProduct {
  id?: string;
  en?: string;
  ka?: string;
  price?: number | string;
  image?: string;
  category?: string;
  status?: string;
  active?: boolean;
  sortOrder?: number;
  descriptionKa?: string;
  descriptionEn?: string;
}

/**
 * Category values written by Admin: vegetable, fruit, culinary, fresh-fruit.
 * These fruits were culinary before Admin had that option, so a plain "fruit" still means culinary
 * for them; Admin saves "fresh-fruit" when one of them is moved to ordinary fruit.
 */
const LEGACY_CULINARY = new Set(['Green Mango', 'Khiew Chavoey Mango', 'Green Papaya', 'Young Tamarind', 'Hog Plum']);

export function parseCategory(raw: string | undefined, en: string): Pick<Product, 'category' | 'culinary'> {
  const value = String(raw ?? '').trim().toLowerCase();
  const culinary = value === 'culinary' || (value === 'fruit' && LEGACY_CULINARY.has(en));
  return { category: culinary || value === 'fruit' || value === 'fresh-fruit' ? 'fruit' : 'vegetable', culinary };
}

/** Category value for the sheet. The inverse of parseCategory. */
export function encodeCategory(category: Product['category'], culinary: boolean, en: string): string {
  if (category !== 'fruit') return category;
  if (culinary) return 'culinary';
  return LEGACY_CULINARY.has(en) ? 'fresh-fruit' : 'fruit';
}

export const DEFAULT_NOTE: UnavailableNote = { ka: 'ამ ეტაპზე მიუწვდომელია', en: 'Currently unavailable' };

/** Status column: AVAILABLE, OUT OF STOCK (older rows: PRE-ORDER) or "UNAVAILABLE|Georgian note|English note". */
export function parseStatus(raw: string | undefined): Pick<Product, 'inStock' | 'unavailable'> {
  const [state = '', ka = '', en = ''] = String(raw ?? '').split('|').map((s) => s.trim());
  if (state.toUpperCase() === 'UNAVAILABLE') {
    return { inStock: false, unavailable: { ka: ka || DEFAULT_NOTE.ka, en: en || DEFAULT_NOTE.en } };
  }
  return { inStock: state.toUpperCase() === 'AVAILABLE', unavailable: null };
}

export function encodeStatus({ inStock, unavailable }: Pick<Product, 'inStock' | 'unavailable'>): string {
  if (!unavailable) return inStock ? 'AVAILABLE' : 'OUT OF STOCK';
  const clean = (s: string) => s.replace(/[|\s]+/g, ' ').trim();
  return `UNAVAILABLE|${clean(unavailable.ka)}|${clean(unavailable.en)}`;
}

/** ID for a new product: TFM-YYYYMMDD-XXXXXX. The date is what makes the site show it as new. */
export function newProductId(now = new Date()): string {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('');
  return `TFM-${day}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

function parseAddedAt(id: string): number | null {
  const m = /^TFM-(\d{4})(\d{2})(\d{2})-/.exec(id);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

export function resolveImage(image: string, fallbackImage: string | undefined): string {
  const img = image.trim();
  // Old sheet rows may point at a folder that never existed (images/fruits/...).
  if (!img || img.startsWith('images/fruits/')) return fallbackImage ? withBase(fallbackImage) : '';
  if (/^https?:\/\//i.test(img)) return img;
  return withBase(img);
}

/** Convert a backend row into the domain model. */
export function toProduct(raw: RawProduct, index: number, fallbackImageFor: (en: string) => string | undefined): Product {
  const en = String(raw.en ?? '').trim();
  const ka = String(raw.ka ?? '').trim() || en;
  return {
    key: en || ka,
    id: String(raw.id ?? ''),
    en,
    ka,
    price: Number(String(raw.price ?? 0).replace(/[^0-9.-]/g, '')) || 0,
    image: resolveImage(String(raw.image ?? ''), fallbackImageFor(en)),
    ...parseCategory(raw.category, en),
    addedAt: parseAddedAt(String(raw.id ?? '')),
    ...parseStatus(raw.status),
    descriptionKa: String(raw.descriptionKa ?? ''),
    descriptionEn: String(raw.descriptionEn ?? ''),
    sortOrder: Number(raw.sortOrder) || index + 1,
  };
}
