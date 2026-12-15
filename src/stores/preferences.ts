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
  const root = document.documentElement;
  $siteMode.subscribe((m) => {
    if (root.dataset.mode === m) return;
    // Switch every colour in the same frame: hover fades on buttons and cards are paused for the
    // switch, otherwise some parts fade while others jump and the page flashes an in-between colour.
    root.classList.add('no-transitions');
    root.dataset.mode = m;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('no-transitions')));
  });
}
