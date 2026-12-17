import { memo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ban, Check, Info, ShoppingBag } from 'lucide-react';
import { displayName, isNew, secondaryName, type Product, type PurchaseMode } from '@/domain/product';
import { formatGel, unitPrice } from '@/domain/pricing';
import { GRAM_STEP, KG_STEP, splitKg } from '@/domain/quantity';
import { useT } from '@/i18n/use-t';
import { Stepper } from '@/components/ui/Stepper';
import { Button } from '@/components/ui/Button';
import { PurchaseModeToggle } from './PurchaseModeToggle';
import { StockBadge } from './StockBadge';
import { cn } from '@/lib/cn';

interface Props {
  product: Product;
  draft: number;
  mode: PurchaseMode;
  inCartLocal: number;
  inCartPreorder: number;
  onStep: (p: Product, delta: number) => void;
  onMode: (p: Product, mode: PurchaseMode) => void;
  onAdd: (p: Product) => void;
  onDescription: (p: Product) => void;
}

export const ProductCard = memo(function ProductCard({ product: p, draft, mode, inCartLocal, inCartPreorder, onStep, onMode, onAdd, onDescription }: Props) {
  const { t, locale } = useT();
  const name = displayName(p, locale);
  const inCart = mode === 'local' ? inCartLocal : inCartPreorder;
  const price = unitPrice(p, inCart > 0 ? inCart : draft, mode);
  const off = p.unavailable;
  const chips = [
    { mode: 'local' as const, qty: inCartLocal, label: t('modeLocal') },
    { mode: 'preorder' as const, qty: inCartPreorder, label: t('modePreorder') },
  ].filter((c) => c.qty > 0 && !off);
  const discounted = price < p.price;
  const { kg, g } = splitKg(draft);

  return (
    <article
      className={cn(
        '@container group relative flex h-full flex-col overflow-hidden rounded-[1.6rem] p-2 ring-1 ring-black/5',
        off
          ? 'bg-white/75'
          : 'bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-22px_rgba(15,61,46,0.35)]',
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] sm:aspect-[16/11] bg-white ring-1 ring-black/[0.04] ring-inset">
        {p.image ? (
          <img
            src={p.image}
            alt={name}
            loading="lazy"
            decoding="async"
            className={cn(
              'size-full object-contain p-3',
              off ? 'opacity-70 saturate-[0.65]' : 'transition-transform duration-500 ease-out group-hover:scale-110',
            )}
            onError={(e) => (e.currentTarget.style.opacity = '0.2')}
          />
        ) : null}
        <button
          type="button"
          onClick={() => onDescription(p)}
          aria-label={t('description')}
          className="absolute top-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/95 p-1 text-[10px] @[15rem]:pr-2.5 font-bold text-brand shadow-sm ring-1 ring-black/5 transition hover:bg-brand hover:text-white"
        >
          <Info className="size-4" /> <span className="hidden @[15rem]:inline">{t('description')}</span>
        </button>
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {isNew(p) && !off && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">{t('filterNew')}</span>
          )}
          <AnimatePresence>
            {chips.map((c) => (
              <motion.span
                key={c.mode}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                title={c.label}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow',
                  c.mode === 'local' ? 'bg-brand text-white' : 'bg-emerald-600 text-white',
                )}
              >
                <Check className="size-3" /> {c.qty} {t('kg')}
                {inCartLocal > 0 && inCartPreorder > 0 && <span className="font-medium opacity-80">· {c.label}</span>}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-2 pt-3 pb-1.5">
        <div className={cn(off && 'opacity-70')}>
          <p className="truncate text-xs font-medium tracking-wide text-muted">{secondaryName(p, locale)}</p>
          <h3 className="font-display text-base leading-tight font-bold text-ink line-clamp-2 @[18rem]:text-[17px]">{name}</h3>
        </div>

        <div className={cn('flex items-end justify-between gap-2', off && 'opacity-70')}>
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-display text-xl font-extrabold text-brand @[18rem]:text-[22px] tabular-nums">{formatGel(off ? p.price : price)}</span>
            {discounted && !off && <span className="text-xs text-muted line-through tabular-nums">{formatGel(p.price)}</span>}
            <span className="text-xs text-muted">{t('perKg')}</span>
          </p>
        </div>

        {off ? (
          <p className="mt-auto flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-black/[0.06] px-4 py-3 text-center text-sm leading-snug font-semibold text-ink/60">
            <Ban className="size-4 shrink-0" aria-hidden /> {off[locale]}
          </p>
        ) : (
          <>
            <StockBadge product={p} />
            <PurchaseModeToggle product={p} mode={mode} onChange={(m) => onMode(p, m)} className="flex-col @[15rem]:flex-row" />

            <div className="mt-auto grid grid-cols-1 gap-1.5 @[15rem]:grid-cols-2">
              <Stepper
                value={kg}
                unit={t('kg')}
                onDecrement={() => onStep(p, -KG_STEP)}
                onIncrement={() => onStep(p, KG_STEP)}
                decrementLabel={`− 1 ${t('kg')}`}
                incrementLabel={`+ 1 ${t('kg')}`}
              />
              <Stepper
                value={g}
                unit={t('g')}
                onDecrement={() => onStep(p, -GRAM_STEP)}
                onIncrement={() => onStep(p, GRAM_STEP)}
                decrementLabel={`− 100 ${t('g')}`}
                incrementLabel={`+ 100 ${t('g')}`}
              />
            </div>
            <Button size="md" className="h-11 w-full" disabled={draft <= 0} onClick={() => onAdd(p)}>
              <ShoppingBag className="size-4" /> {t('add')}
            </Button>
          </>
        )}
      </div>
    </article>
  );
});
