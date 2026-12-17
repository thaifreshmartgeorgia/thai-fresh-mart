import { SITE } from '@/config/site';
import type { Product } from '@/domain/product';
import { FALLBACK_PRODUCTS } from './fallback-products';
import { toProduct, type RawProduct } from './raw-product';

const fallbackImages = new Map(FALLBACK_PRODUCTS.map((p) => [String(p.en).toLowerCase(), p.image]));
export const fallbackImageFor = (en: string) => fallbackImages.get(en.toLowerCase());

function normalize(list: RawProduct[]): Product[] {
  return list
    .filter((r) => r.active !== false)
    .map((r, i) => toProduct(r, i, fallbackImageFor))
    .filter((p) => p.key)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export const fallbackCatalog = (): Product[] => normalize(FALLBACK_PRODUCTS);

/** Load the live catalogue from the Google Sheet (via Apps Script). Throws on failure. */
export async function fetchCatalog(): Promise<Product[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SITE.catalogTimeoutMs);
  try {
    const res = await fetch(`${SITE.backendUrl}?action=products&_=${Date.now()}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { products?: RawProduct[] };
    const products = normalize(Array.isArray(data.products) ? data.products : []);
    if (!products.length) throw new Error('Empty catalogue');
    return products;
  } finally {
    clearTimeout(timer);
  }
}
