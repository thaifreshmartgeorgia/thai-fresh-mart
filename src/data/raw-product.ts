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
    category: String(raw.category ?? '').toLowerCase() === 'fruit' ? 'fruit' : 'vegetable',
    inStock: String(raw.status ?? '').toUpperCase() === 'AVAILABLE',
    descriptionKa: String(raw.descriptionKa ?? ''),
    descriptionEn: String(raw.descriptionEn ?? ''),
    sortOrder: Number(raw.sortOrder) || index + 1,
  };
}
