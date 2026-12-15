import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, WifiOff } from 'lucide-react';
import { matchesFilter, matchesQuery, type CatalogFilter } from '@/domain/product';
import { useT } from '@/i18n/use-t';
import type { MessageKey } from '@/i18n/dictionary';
import { $catalog, loadCatalog } from '@/stores/catalog';
import { $cart, $drafts, $selectedModes, addToCart, draftOf, modeOf, qtyInCart, setMode, stepDraft } from '@/stores/cart';
import { $descriptionKey } from '@/stores/ui';
import { Segmented } from '@/components/ui/Segmented';
import { ProductCard } from './ProductCard';

const FILTERS: { value: CatalogFilter; key: MessageKey }[] = [
  { value: 'all', key: 'filterAll' },
  { value: 'fruit', key: 'filterFruit' },
  { value: 'vegetable', key: 'filterVeg' },
  { value: 'culinary', key: 'filterCulinary' },
];

const openDescription = (p: { key: string }) => $descriptionKey.set(p.key);

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-[1.6rem] bg-white p-2 ring-1 ring-black/5">
      <div className="aspect-[16/11] rounded-[1.25rem] bg-black/5" />
      <div className="space-y-2.5 p-2">
        <div className="h-2.5 w-1/3 rounded-full bg-black/5" />
        <div className="h-4 w-2/3 rounded-full bg-black/10" />
        <div className="h-5 w-1/2 rounded-full bg-black/5" />
        <div className="h-8 rounded-xl bg-black/5" />
        <div className="h-10 rounded-full bg-black/10" />
      </div>
    </div>
  );
}

export default function Catalog() {
  const { t } = useT();
  const catalog = useStore($catalog);
  const cart = useStore($cart);
  const drafts = useStore($drafts);
  const selected = useStore($selectedModes);
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [query, setQuery] = useState('');

  useEffect(loadCatalog, []);

  const visible = useMemo(
    () => catalog.products.filter((p) => matchesFilter(p, filter) && matchesQuery(p, query)),
    [catalog.products, filter, query],
  );

  return (
    <div>
      <div className="sticky top-[4.5rem] z-20 -mx-4 mb-4 flex flex-col gap-2 bg-paper/85 px-4 py-2.5 backdrop-blur-xl sm:mx-0 sm:rounded-full sm:px-2 lg:flex-row lg:items-center">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <Segmented<CatalogFilter>
            id="filter"
            label={t('catalogTitle')}
            value={filter}
            onChange={setFilter}
            tone="light"
            className="w-max"
            options={FILTERS.map((f) => ({ value: f.value, label: t(f.key) }))}
          />
        </div>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            className="h-10 w-full rounded-full border-0 bg-white pr-4 pl-11 text-sm ring-1 ring-black/5 transition outline-none placeholder:text-muted focus:ring-2 focus:ring-brand/30"
          />
        </label>
        {catalog.status !== 'loading' && (
          <span className="shrink-0 px-2 text-xs font-semibold text-muted tabular-nums">
            {visible.length} {t('products')}
          </span>
        )}
      </div>

      {catalog.status === 'fallback' && (
        <p className="mb-5 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          <WifiOff className="size-4 shrink-0" /> {t('offline')}
        </p>
      )}

      {catalog.status === 'loading' ? (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="py-16 text-center text-muted">{t('noResults')}</p>
      ) : (
        <motion.div layout className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {visible.map((p, i) => (
              <motion.div
                key={p.key}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04 } }}
                exit={{ opacity: 0, scale: 0.96 }}
              >
                <ProductCard
                  product={p}
                  draft={draftOf(drafts, p)}
                  mode={modeOf(selected, p)}
                  inCartLocal={qtyInCart(cart, p.key, 'local')}
                  inCartPreorder={qtyInCart(cart, p.key, 'preorder')}
                  onStep={stepDraft}
                  onMode={setMode}
                  onAdd={addToCart}
                  onDescription={openDescription}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
