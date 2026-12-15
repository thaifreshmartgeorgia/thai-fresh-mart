import { useStore } from '@nanostores/react';
import { description, displayName, secondaryName } from '@/domain/product';
import { useT } from '@/i18n/use-t';
import { $productsByKey } from '@/stores/catalog';
import { $descriptionKey } from '@/stores/ui';
import { Overlay } from '@/components/ui/Overlay';
import { StockBadge } from '@/components/catalog/StockBadge';

const close = () => $descriptionKey.set(null);

export default function DescriptionDialog() {
  const { t, locale } = useT();
  const key = useStore($descriptionKey);
  const product = useStore($productsByKey).get(key ?? '');

  return (
    <Overlay open={!!product} onClose={close} variant="dialog" closeLabel={t('close')} title={product ? displayName(product, locale) : ''}>
      {product && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="size-24 shrink-0 overflow-hidden rounded-3xl bg-[#f3f2ec]">
              {product.image && <img src={product.image} alt="" className="size-full object-contain p-2 mix-blend-multiply" />}
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted">{secondaryName(product, locale)}</p>
              <StockBadge inStock={product.inStock} />
            </div>
          </div>
          <p className="leading-relaxed whitespace-pre-wrap text-ink/80">{description(product, locale) || t('noDescription')}</p>
        </div>
      )}
    </Overlay>
  );
}
