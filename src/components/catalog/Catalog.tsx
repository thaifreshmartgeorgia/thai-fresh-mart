import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import { Search, WifiOff } from 'lucide-react';
import { isNew, matchesFilter, matchesQuery, type CatalogFilter } from '@/domain/product';
import { useT } from '@/i18n/use-t';
import type { MessageKey } from '@/i18n/dictionary';
import { $catalog, loadCatalog } from '@/stores/catalog';
import { $cart, $drafts, $selectedModes, addToCart, draftOf, modeOf, qtyInCart, setMode, stepDraft } from '@/stores/cart';
import { $descriptionKey } from '@/stores/ui';
import { Segmented } from '@/components/ui/Segmented';
import { ProductCard } from './ProductCard';

const FILTERS: { value: CatalogFilter; key: MessageKey }[] = [
  { value: 'all', key: 'filterAll' },
  { value: 'new', key: 'filterNew' },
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

  // The NEW filter only appears while there is something new to show.
  const hasNew = useMemo(() => catalog.products.some((p) => isNew(p)), [catalog.products]);

  return (
    <div>
      <div className="sticky top-[4.5rem] z-20 -mx-4 mb-4 flex flex-col gap-2 bg-paper/95 px-4 py-2.5 sm:mx-0 sm:rounded-full sm:px-2 lg:flex-row lg:items-center">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <Segmented<CatalogFilter>
            id="filter"
            label={t('catalogTitle')}
            value={filter}
            onChange={setFilter}
            tone="light"
            className="w-max"
            options={FILTERS.filter((f) => f.value !== 'new' || hasNew).map((f) => ({
              value: f.value,
              label:
                f.value === 'new' ? (
                  <span className={filter === 'new' ? undefined : 'text-red-600'}>{t(f.key)}</span>
                ) : (
                  t(f.key)
                ),
            }))}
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="py-16 text-center text-muted">{t('noResults')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {visible.map((p) => (
            // content-visibility lets the browser skip drawing cards that are off screen.
            <div key={p.key} className="animate-fade-in [contain-intrinsic-size:auto_30rem] [content-visibility:auto]">
              <ProductCard
                product={p}
                draft={draftOf(drafts, p, modeOf(selected, p))}
                mode={modeOf(selected, p)}
                inCartLocal={qtyInCart(cart, p.key, 'local')}
                inCartPreorder={qtyInCart(cart, p.key, 'preorder')}
                onStep={stepDraft}
                onMode={setMode}
                onAdd={addToCart}
                onDescription={openDescription}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
