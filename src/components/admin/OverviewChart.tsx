import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { axisTicks, type Bucket, type BucketUnit } from '@/domain/analytics';
import { useAdminT } from '@/i18n/admin-dictionary';
import { cn } from '@/lib/cn';
import { fullLabel, money, tickLabel, whole } from './overview-format';

/** Columns of order totals. Hover, tap or arrow keys show one column's details. */
export function OverviewChart({ buckets, unit }: { buckets: Bucket[]; unit: BucketUnit }) {
  const { t, locale } = useAdminT();
  const [active, setActive] = useState<number | null>(null);
  const n = buckets.length;
  const max = Math.max(...buckets.map((b) => b.total));
  const ticks = axisTicks(max);
  const top = ticks.at(-1) || 1;
  const maxIndex = buckets.findIndex((b) => b.total === max);
  const labelStep = Math.ceil(n / 5);
  const center = (i: number) => `${((i + 0.5) / n) * 100}%`;
  // Centred over its column, but kept inside the chart near the edges.
  const floating = (i: number, halfWidth: string) => ({ left: `clamp(${halfWidth}, ${center(i)}, 100% - ${halfWidth})`, transform: 'translateX(-50%)' });

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * n))));
  };
  const onKey = (e: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') setActive(null);
    if (!move) return;
    e.preventDefault();
    setActive((i) => Math.min(n - 1, Math.max(0, (i ?? maxIndex) + move)));
  };

  const current = active === null ? null : buckets[active];

  return (
    <>
      <div className="mt-14 flex gap-2.5 text-[0.6875rem] text-muted">
        <div className="relative h-48 shrink-0 tabular-nums" aria-hidden>
          <span className="invisible">{whole(top)}</span>
          {ticks.map((v) => (
            <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(v / top) * 100}%` }}>{whole(v)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            role="group"
            tabIndex={0}
            aria-label={t(`chart_${unit}`)}
            className="relative flex h-48 touch-pan-y rounded outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-4"
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(maxIndex)}
            onBlur={() => setActive(null)}
            onKeyDown={onKey}
          >
            {ticks.map((v) => (
              <span key={v} className={cn('absolute inset-x-0 h-px', v ? 'bg-black/[0.06]' : 'bg-black/15')} style={{ bottom: `${(v / top) * 100}%` }} />
            ))}
            {buckets.map((b, i) => (
              <div key={i} className="relative flex h-full flex-1 items-end justify-center px-px">
                {b.total > 0 && (
                  <div
                    className={cn('min-h-0.5 w-[78%] max-w-6 rounded-t transition-colors', i === active ? 'bg-brand' : 'bg-emerald-600')}
                    style={{ height: `${(b.total / top) * 100}%` }}
                  />
                )}
              </div>
            ))}
            {current === null ? (
              <span
                className="pointer-events-none absolute mb-1.5 text-xs font-bold whitespace-nowrap text-ink"
                style={{ ...floating(maxIndex, '1.25rem'), bottom: `${(max / top) * 100}%` }}
              >
                {money(max)}
              </span>
            ) : (
              <div
                role="status"
                className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-2xl bg-ink px-3.5 py-2 whitespace-nowrap text-white shadow-lg"
                style={floating(active!, '5.75rem')}
              >
                <p className="text-sm font-bold">{money(current.total)}</p>
                <p className="text-white/70">{fullLabel(current, unit, locale)} · {t('orders')}: {current.orders}</p>
              </div>
            )}
          </div>
          <div className="relative mt-2 h-4" aria-hidden>
            {buckets.map((b, i) => (n - 1 - i) % labelStep === 0 && (
              <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: center(i) }}>{tickLabel(b, unit, locale)}</span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer py-1 text-xs font-bold text-brand">{t('asTable')}</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="py-1.5 font-normal">{t('date')}</th>
              <th className="py-1.5 text-right font-normal">{t('orders')}</th>
              <th className="py-1.5 text-right font-normal">{t('sum')}</th>
            </tr>
          </thead>
          <tbody>
            {buckets.filter((b) => b.orders).reverse().map((b) => (
              <tr key={+b.start} className="border-t border-black/5">
                <td className="py-1.5">{fullLabel(b, unit, locale)}</td>
                <td className="py-1.5 text-right">{b.orders}</td>
                <td className="py-1.5 text-right font-bold">{money(b.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
