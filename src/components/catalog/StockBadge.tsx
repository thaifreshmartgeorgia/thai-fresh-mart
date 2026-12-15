import { ArrowRight } from 'lucide-react';
import { useT } from '@/i18n/use-t';

const pill = 'inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-[3px] text-[10px] font-bold leading-none';

/** In stock: one green pill. Out of stock: red "out of stock" → green "pre-order only". */
export function StockBadge({ inStock }: { inStock: boolean }) {
  const { t } = useT();
  if (inStock) {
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
