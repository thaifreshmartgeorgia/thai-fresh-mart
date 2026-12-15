import { atom } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import type { Locale } from '@/domain/product';

export type SiteMode = 'fresh' | 'market';

/** Saved between visits. The layout applies it before first paint (see BaseLayout). */
export const $locale = persistentAtom<Locale>('tfm:locale', 'ka');
export const $siteMode = atom<SiteMode>('fresh');

// Mirror preferences onto <html> so static (Astro) markup can react via CSS.
if (typeof document !== 'undefined') {
  $locale.subscribe((l) => {
    document.documentElement.lang = l;
    document.documentElement.dataset.lang = l;
  });
  $siteMode.subscribe((m) => {
    document.documentElement.dataset.mode = m;
  });
}
