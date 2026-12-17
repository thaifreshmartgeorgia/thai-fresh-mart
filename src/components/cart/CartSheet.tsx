import { useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Ban, ShoppingBag, Trash2 } from 'lucide-react';
import { displayName } from '@/domain/product';
import { formatGel } from '@/domain/pricing';
import { GRAM_STEP, KG_STEP, splitKg } from '@/domain/quantity';
import { useT } from '@/i18n/use-t';
import { loadCatalog } from '@/stores/catalog';
import { $cartLines, $cartSummary, $cartUnavailable, changeLineMode, removeFromCart, stepCartQty } from '@/stores/cart';
import { $cartOpen, closeCart, openCart } from '@/stores/ui';
import { Overlay } from '@/components/ui/Overlay';
import { Stepper } from '@/components/ui/Stepper';
import { PurchaseModeToggle } from '@/components/catalog/PurchaseModeToggle';
import { CheckoutForm } from './CheckoutForm';

export default function CartSheet() {
  const { t, locale } = useT();
  const open = useStore($cartOpen);
  const lines = useStore($cartLines);
  const unavailable = useStore($cartUnavailable);
  const { count, totalKg, totalGel } = useStore($cartSummary);

  // The cart needs product data even if the catalogue island has not mounted yet.
  useEffect(loadCatalog, []);

  return (
    <>
      {/* Floating cart bar */}
      <AnimatePresence>
        {count > 0 && !open && (
          <motion.button
            type="button"
            onClick={openCart}
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            aria-label={`${t('cart')}: ${count} ${t('products')}, ${totalKg} ${t('kg')}, ${formatGel(totalGel)}`}
            className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 cursor-pointer items-center gap-2.5 rounded-full bg-brand py-1.5 pr-1.5 pl-3 whitespace-nowrap text-white shadow-xl shadow-brand/30 ring-1 ring-white/10 transition-transform hover:scale-[1.02] sm:bottom-5 sm:gap-4 sm:py-2 sm:pr-2 sm:pl-5"
          >
            <span className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
              <span className="relative">
                <ShoppingBag className="size-4" />
                <span className="absolute -top-1.5 -right-2 grid size-4 place-items-center rounded-full bg-accent text-[9px] font-extrabold text-accent-ink sm:hidden">
                  {count}
                </span>
              </span>
              <span className="hidden sm:inline">
                {count} {t('products')} ·
              </span>
              <span className="pl-1 tabular-nums sm:pl-0">
                {totalKg} {t('kg')}
              </span>
            </span>
            <span className="flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-extrabold text-accent-ink tabular-nums sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm">
              {formatGel(totalGel)} <ArrowRight className="size-3.5 sm:size-4" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <Overlay
        open={open}
        onClose={closeCart}
        variant="sheet"
        closeLabel={t('close')}
        title={
          <span className="flex items-center gap-2">
            {t('cartTitle')}
            {count > 0 && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">{count}</span>}
          </span>
        }
      >
        {unavailable.map((p) => (
          <p key={p.key} className="mb-2.5 flex items-center gap-2 rounded-2xl bg-black/5 px-4 py-3 text-sm text-ink/60">
            <Ban className="size-4 shrink-0" aria-hidden />
            <span>
              <b>{displayName(p, locale)}</b> — {p.unavailable?.[locale]}
            </span>
          </p>
        ))}

        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="grid size-16 place-items-center rounded-full bg-brand-soft text-brand">
              <ShoppingBag className="size-7" />
            </div>
            <p className="font-display text-lg font-bold">{t('cartEmpty')}</p>
            <p className="text-sm text-muted">{t('cartEmptyHint')}</p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            <AnimatePresence initial={false}>
              {lines.map((l) => {
                const { kg, g } = splitKg(l.qty);
                const key = l.id;
                return (
                  <motion.li
                    key={key}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20, height: 0, marginTop: 0 }}
                    className="rounded-3xl bg-white p-3 ring-1 ring-black/5"
                  >
                    <div className="flex gap-3">
                      <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
                        {l.product.image && <img src={l.product.image} alt="" className="size-full object-contain p-1.5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-bold">{displayName(l.product, locale)}</p>
                          <button
                            type="button"
                            onClick={() => removeFromCart(key)}
                            aria-label={t('remove')}
                            className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-muted tabular-nums">
                          {formatGel(l.unitPrice)} {t('perKg')} → <b className="text-ink">{formatGel(l.total)}</b>
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <PurchaseModeToggle product={l.product} mode={l.mode} onChange={(m) => changeLineMode(key, m)} compact />
                      <div className="grid grid-cols-2 gap-1.5">
                        <Stepper
                          value={kg}
                          unit={t('kg')}
                          onDecrement={() => stepCartQty(key, -KG_STEP)}
                          onIncrement={() => stepCartQty(key, KG_STEP)}
                          decrementLabel={`− 1 ${t('kg')}`}
                          incrementLabel={`+ 1 ${t('kg')}`}
                        />
                        <Stepper
                          value={g}
                          unit={t('g')}
                          onDecrement={() => stepCartQty(key, -GRAM_STEP)}
                          onIncrement={() => stepCartQty(key, GRAM_STEP)}
                          decrementLabel={`− 100 ${t('g')}`}
                          incrementLabel={`+ 100 ${t('g')}`}
                        />
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}

        {lines.length > 0 && (
          <div className="mt-4 rounded-3xl bg-brand p-5 text-white">
            <div className="flex justify-between text-sm text-white/70">
              <span>{t('totalWeight')}</span>
              <span className="tabular-nums">
                {totalKg} {t('kg')}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-semibold">{t('total')}</span>
              <span className="font-display text-3xl font-extrabold text-accent tabular-nums">{formatGel(totalGel)}</span>
            </div>
          </div>
        )}

        <div className="mt-4">
          <CheckoutForm lines={lines} totalGel={totalGel} />
        </div>
      </Overlay>
    </>
  );
}
