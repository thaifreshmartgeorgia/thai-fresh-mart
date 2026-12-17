import { ArrowRight, Ban } from 'lucide-react';
import type { Product } from '@/domain/product';
import { useT } from '@/i18n/use-t';

const pill = 'inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-[3px] text-[10px] font-bold leading-none';

/** Switched off: the owner's note. In stock: one green pill. Out of stock: red "out of stock" → green "pre-order only". */
export function StockBadge({ product }: { product: Product }) {
  const { t, locale } = useT();
  if (product.unavailable) {
    return (
      <span className={`${pill} border-black/10 bg-black/5 leading-snug text-ink/60`}>
        <Ban className="size-3 shrink-0" aria-hidden /> {product.unavailable[locale]}
      </span>
    );
  }
  if (product.inStock) {
    return (
      <span className={`${pill} border-emerald-200 bg-emerald-50 text-emerald-700`}>
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        {t('inStock')}
      </span>
    );
  }
  return (
    <span className="flex w-fit flex-wrap items-center gap-1">
      <span className={`${pill} border-rose-200 bg-rose-50 text-rose-600`}>{t('outOfStock')}</span>
      <ArrowRight className="size-3 text-muted" aria-hidden />
      <span className={`${pill} border-emerald-200 bg-emerald-50 text-emerald-700`}>{t('preorderOnly')}</span>
    </span>
  );
}
