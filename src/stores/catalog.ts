import { atom, computed } from 'nanostores';
import type { Product } from '@/domain/product';
import { fallbackCatalog, fetchCatalog } from '@/data/catalog-api';

export interface CatalogState {
  status: 'loading' | 'live' | 'fallback';
  products: Product[];
}

export const $catalog = atom<CatalogState>({ status: 'loading', products: [] });

export const $productsByKey = computed($catalog, (s) => new Map(s.products.map((p) => [p.key, p])));

let started = false;

/** Fetch once per page; fall back to the bundled list if the Sheet is unreachable. */
export function loadCatalog() {
  if (started) return;
  started = true;
  fetchCatalog()
    .then((products) => $catalog.set({ status: 'live', products }))
    .catch(() => $catalog.set({ status: 'fallback', products: fallbackCatalog() }));
}
