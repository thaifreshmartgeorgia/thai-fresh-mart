import { useState } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { parseStatus, type RawProduct } from '@/data/raw-product';
import { formatGel } from '@/domain/pricing';
import { useAdminT } from '@/i18n/admin-dictionary';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { imageOf, PRODUCT_STATES, stateOf, type ProductState } from './product-form';
import { STATE_STYLE, StateBadge } from './StateBadge';

interface Props {
  products: RawProduct[];
  onEdit: (p: RawProduct) => void;
  onAdd: () => void;
}

export function ProductList({ products, onEdit, onAdd }: Props) {
  const { t, locale } = useAdminT();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<ProductState | 'all'>('all');

  const q = query.trim().toLowerCase();
  const visible = products.filter(
    (p) => (state === 'all' || stateOf(p) === state) && (!q || `${p.ka} ${p.en}`.toLowerCase().includes(q)),
  );
  const filters = (['all', ...PRODUCT_STATES] as const).map((value) => ({
    value,
    label: t(value === 'all' ? 'all' : STATE_STYLE[value].label),
    count: value === 'all' ? products.length : products.filter((p) => stateOf(p) === value).length,
  }));

  return (
    <div className="space-y-4">
      <div className="flex gap-2.5">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
            className="h-12 w-full rounded-full bg-white pr-4 pl-11 text-base ring-1 ring-black/5 outline-none placeholder:text-muted focus:ring-2 focus:ring-brand/30 sm:text-sm"
          />
        </label>
        <Button variant="accent" className="h-12 px-4 sm:px-6" onClick={onAdd} aria-label={t('addProduct')}>
          <Plus className="size-5" /> <span className="hidden sm:inline">{t('addProduct')}</span>
        </Button>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={state === f.value}
            onClick={() => setState(f.value)}
            className={cn(
              'flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ring-1 transition-colors',
              state === f.value ? 'bg-brand text-white ring-brand' : 'bg-white text-ink/65 ring-black/5 hover:text-ink',
            )}
          >
            {f.label} <span className="tabular-nums opacity-60">{f.count}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-muted">{t('nothingFound')}</p>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {visible.map((p) => {
            const s = stateOf(p);
            const faded = s === 'off' || s === 'hidden';
            const [name, second] = locale === 'ka' ? [p.ka, p.en] : [p.en, p.ka];
            const note = s === 'off' ? parseStatus(p.status).unavailable?.[locale] : '';
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onEdit(p)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-3xl bg-white p-2.5 pr-3 text-left ring-1 ring-black/5 transition hover:shadow-[0_14px_30px_-20px_rgba(15,61,46,0.5)] hover:ring-brand/25 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                >
                  <span className="size-16 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
                    {imageOf(p) && (
                      <img src={imageOf(p)} alt="" loading="lazy" className={cn('size-full object-contain p-1', faded && 'opacity-40 grayscale')} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{name}</span>
                    <span className="block truncate text-xs text-muted">{note || second}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <StateBadge state={s} />
                      <span className="text-sm font-bold text-brand tabular-nums">{formatGel(Number(p.price) || 0)}</span>
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink/25" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
