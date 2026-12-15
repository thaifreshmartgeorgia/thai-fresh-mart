import { memo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Info, ShoppingBag } from 'lucide-react';
import { displayName, secondaryName, type Product, type PurchaseMode } from '@/domain/product';
import { formatGel, unitPrice } from '@/domain/pricing';
import { GRAM_STEP, KG_STEP, splitKg } from '@/domain/quantity';
import { useT } from '@/i18n/use-t';
import { Stepper } from '@/components/ui/Stepper';
import { Button } from '@/components/ui/Button';
import { PurchaseModeToggle } from './PurchaseModeToggle';
import { StockBadge } from './StockBadge';

interface Props {
  product: Product;
  draft: number;
  mode: PurchaseMode;
  inCart: number;
  onStep: (p: Product, delta: number) => void;
  onMode: (p: Product, mode: PurchaseMode) => void;
  onAdd: (p: Product) => void;
  onDescription: (p: Product) => void;
}

export const ProductCard = memo(function ProductCard({ product: p, draft, mode, inCart, onStep, onMode, onAdd, onDescription }: Props) {
  const { t, locale } = useT();
  const name = displayName(p, locale);
  const price = unitPrice(p, inCart > 0 ? inCart : draft, mode);
  const discounted = price < p.price;
  const { kg, g } = splitKg(draft);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[1.75rem] bg-white p-2 ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_rgba(15,61,46,0.35)]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.35rem] bg-gradient-to-b from-[#f7f6f1] to-[#efede4]">
        {p.image ? (
          <img
            src={p.image}
            alt={name}
            loading="lazy"
            decoding="async"
            className="size-full object-contain p-4 mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-110"
            onError={(e) => (e.currentTarget.style.opacity = '0.2')}
          />
        ) : null}
        <button
          type="button"
          onClick={() => onDescription(p)}
          className="absolute top-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/85 py-1.5 pr-3 pl-1.5 text-[11px] font-bold text-brand shadow-sm ring-1 ring-black/5 backdrop-blur transition hover:bg-brand hover:text-white"
        >
          <Info className="size-4" /> {t('description')}
        </button>
        <AnimatePresence>
          {inCart > 0 && (
            <motion.span
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white shadow"
            >
              <Check className="size-3" /> {inCart} {t('kg')}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-2.5 pt-3.5 pb-2">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted">{secondaryName(p, locale)}</p>
          <h3 className="mt-0.5 font-display text-lg leading-snug font-bold text-ink">{name}</h3>
        </div>

        <div className="flex items-end justify-between gap-2">
          <p className="flex items-baseline gap-1.5">
            <span className="font-display text-2xl font-extrabold text-brand tabular-nums">{formatGel(price)}</span>
            {discounted && <span className="text-sm text-muted line-through tabular-nums">{formatGel(p.price)}</span>}
            <span className="text-xs text-muted">{t('perKg')}</span>
          </p>
        </div>

        <StockBadge inStock={p.inStock} />
        <PurchaseModeToggle product={p} mode={mode} onChange={(m) => onMode(p, m)} />

        <div className="mt-auto grid grid-cols-2 gap-1.5 pt-1">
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
        <Button size="lg" className="w-full" disabled={draft <= 0} onClick={() => onAdd(p)}>
          <ShoppingBag className="size-4" /> {t('add')}
        </Button>
      </div>
    </article>
  );
});
