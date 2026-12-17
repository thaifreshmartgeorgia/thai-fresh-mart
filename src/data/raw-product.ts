// Shape of a product as the Apps Script backend (Google Sheet) returns it.
import type { Product } from '@/domain/product';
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
 * Keep in sync with LEGACY_CULINARY in public/Admin.html.
 */
const LEGACY_CULINARY = new Set(['Green Mango', 'Khiew Chavoey Mango', 'Green Papaya', 'Young Tamarind', 'Hog Plum']);

function parseCategory(raw: string | undefined, en: string): Pick<Product, 'category' | 'culinary'> {
  const value = String(raw ?? '').trim().toLowerCase();
  const culinary = value === 'culinary' || (value === 'fruit' && LEGACY_CULINARY.has(en));
  return { category: culinary || value === 'fruit' || value === 'fresh-fruit' ? 'fruit' : 'vegetable', culinary };
}

/** Admin puts the creation date in the ID of new products: TFM-YYYYMMDD-XXXXXX. */
function parseAddedAt(id: string): number | null {
  const m = /^TFM-(\d{4})(\d{2})(\d{2})-/.exec(id);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

function resolveImage(image: string, fallbackImage: string | undefined): string {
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
    inStock: String(raw.status ?? '').toUpperCase() === 'AVAILABLE',
    descriptionKa: String(raw.descriptionKa ?? ''),
    descriptionEn: String(raw.descriptionEn ?? ''),
    sortOrder: Number(raw.sortOrder) || index + 1,
  };
}
