import { useStore } from '@nanostores/react';
import { AnimatePresence, motion } from 'motion/react';
import { Segmented } from '@/components/ui/Segmented';
import { ShoppingBag } from 'lucide-react';
import { useT } from '@/i18n/use-t';
import { $locale, $siteMode, type SiteMode } from '@/stores/preferences';
import { $cartSummary } from '@/stores/cart';
import { openCart } from '@/stores/ui';
import type { Locale } from '@/domain/product';

export default function HeaderControls() {
  const { t } = useT();
  const locale = useStore($locale);
  const mode = useStore($siteMode);
  const { count } = useStore($cartSummary);

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Segmented<SiteMode>
        id="mode"
        label="Shop"
        value={mode}
        onChange={(m) => {
          $siteMode.set(m);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="hidden md:flex"
        options={[
          { value: 'fresh', label: <>🥬 {t('modeFresh')}</> },
          { value: 'market', label: <>🛍️ {t('modeMarket')}</> },
        ]}
      />
      <Segmented<Locale>
        id="lang"
        label="Language"
        value={locale}
        onChange={(l) => $locale.set(l)}
        options={[
          { value: 'ka', label: 'ქარ' },
          { value: 'en', label: 'ENG' },
        ]}
      />
      <button
        type="button"
        onClick={openCart}
        aria-label={`${t('cart')} (${count})`}
        className="relative grid size-11 cursor-pointer place-items-center rounded-full bg-white text-brand shadow-lg shadow-black/10 transition hover:scale-105 active:scale-95"
      >
        <ShoppingBag className="size-5" />
        <AnimatePresence>
          {count > 0 && (
            <motion.span
              key={count}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] leading-5 font-extrabold text-accent-ink ring-2 ring-brand"
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
}
