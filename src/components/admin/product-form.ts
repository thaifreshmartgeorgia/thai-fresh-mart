// Converts between a sheet row and what the admin form edits.
import { fallbackImageFor } from '@/data/catalog-api';
import {
  DEFAULT_NOTE, encodeCategory, encodeStatus, newProductId, parseCategory, parseStatus, resolveImage, type RawProduct,
} from '@/data/raw-product';
import type { Category, UnavailableNote } from '@/domain/product';

/** The four ways a product can appear on the site. */
export type ProductState = 'in' | 'out' | 'off' | 'hidden';
export const PRODUCT_STATES: ProductState[] = ['in', 'out', 'off', 'hidden'];

export interface ProductForm {
  id: string;
  ka: string;
  en: string;
  price: string;
  state: ProductState;
  note: UnavailableNote;
  category: Category;
  culinary: boolean;
  image: string;
  sortOrder: string;
  descriptionKa: string;
  descriptionEn: string;
  /** Status cell as loaded: kept while a product is hidden. */
  rawStatus: string;
}

export function stateOf(raw: RawProduct): ProductState {
  if (raw.active === false) return 'hidden';
  const { inStock, unavailable } = parseStatus(raw.status);
  return unavailable ? 'off' : inStock ? 'in' : 'out';
}

export const imageOf = (raw: Pick<RawProduct, 'image' | 'en'>) =>
  resolveImage(String(raw.image ?? ''), fallbackImageFor(String(raw.en ?? '')));

export const emptyForm = (sortOrder: number): ProductForm => ({
  id: newProductId(), ka: '', en: '', price: '', state: 'out', note: DEFAULT_NOTE, category: 'vegetable', culinary: false,
  image: '', sortOrder: String(sortOrder), descriptionKa: '', descriptionEn: '', rawStatus: 'OUT OF STOCK',
});

export const toForm = (raw: RawProduct): ProductForm => ({
  id: String(raw.id ?? ''),
  ka: String(raw.ka ?? ''),
  en: String(raw.en ?? ''),
  price: String(raw.price ?? ''),
  state: stateOf(raw),
  note: parseStatus(raw.status).unavailable ?? DEFAULT_NOTE,
  ...parseCategory(raw.category, String(raw.en ?? '').trim()),
  image: String(raw.image ?? ''),
  sortOrder: String(raw.sortOrder ?? ''),
  descriptionKa: String(raw.descriptionKa ?? ''),
  descriptionEn: String(raw.descriptionEn ?? ''),
  rawStatus: String(raw.status ?? ''),
});

export const toRaw = (f: ProductForm): RawProduct => ({
  id: f.id,
  en: f.en.trim(),
  ka: f.ka.trim(),
  price: f.price.replace(',', '.').trim(),
  category: encodeCategory(f.category, f.culinary, f.en.trim()),
  status: f.state === 'hidden' ? f.rawStatus : encodeStatus({ inStock: f.state === 'in', unavailable: f.state === 'off' ? f.note : null }),
  active: f.state !== 'hidden',
  image: f.image,
  sortOrder: Number(f.sortOrder) || undefined,
  descriptionKa: f.descriptionKa,
  descriptionEn: f.descriptionEn,
});
