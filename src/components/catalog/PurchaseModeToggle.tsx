import { Lock } from 'lucide-react';
import type { Product, PurchaseMode } from '@/domain/product';
import { useT } from '@/i18n/use-t';
import { cn } from '@/lib/cn';

interface Props {
  product: Product;
  mode: PurchaseMode;
  onChange: (mode: PurchaseMode) => void;
  compact?: boolean;
  className?: string;
}

/**
 * Local purchase / pre-order choice.
 * Out of stock: local purchase is blocked (pale red), pre-order is selected (green).
 * In stock: both available, local purchase gets a green outline.
 */
export function PurchaseModeToggle({ product, mode, onChange, compact, className }: Props) {
  const { t } = useT();
  const base = cn(
    'flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border font-semibold transition-all duration-200',
    compact ? 'h-7 px-2 text-[10px]' : 'h-[2.125rem] px-2 text-[11px]',
  );
  const selected = 'border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/25';

  return (
    <div className={cn('flex w-full gap-1.5', className)}>
      <button
        type="button"
        disabled={!product.inStock}
        aria-pressed={mode === 'local'}
        onClick={() => onChange('local')}
        className={cn(
          base,
          !product.inStock
            ? 'cursor-not-allowed border-rose-100 bg-rose-50/70 text-rose-300'
            : mode === 'local'
              ? selected
              : 'border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50',
        )}
      >
        {!product.inStock && <Lock className="size-3" aria-hidden />}
        {t('modeLocal')}
      </button>
      <button
        type="button"
        aria-pressed={mode === 'preorder'}
        onClick={() => onChange('preorder')}
        className={cn(base, mode === 'preorder' ? selected : 'border-line bg-white text-ink/70 hover:border-emerald-300')}
      >
        {t('modePreorder')}
      </button>
    </div>
  );
}
