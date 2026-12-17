import { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { ORDER_STATUSES, type AdminOrder } from '@/data/admin-api';
import { computeStats, PERIODS, type Period } from '@/domain/analytics';
import { useAdminT } from '@/i18n/admin-dictionary';
import { cn } from '@/lib/cn';
import { Segmented } from '@/components/ui/Segmented';
import { STATUS_COLORS } from './OrderList';
import { OverviewChart } from './OverviewChart';
import { money } from './overview-format';

const card = 'rounded-3xl bg-white p-5 ring-1 ring-black/5';

function Change({ value, label, dark }: { value: number; label: string; dark?: boolean }) {
  const percent = Math.round(value * 100);
  const Icon = percent < 0 ? TrendingDown : TrendingUp;
  return (
    <p className={cn('mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs', dark ? 'text-white/70' : 'text-muted')}>
      <span className={cn('inline-flex items-center gap-1 font-bold', dark ? 'text-white' : percent < 0 ? 'text-red-700' : 'text-emerald-700')}>
        {percent !== 0 && <Icon className="size-3.5" aria-hidden />}
        {percent > 0 ? '+' : percent < 0 ? '−' : ''}{Math.abs(percent)}%
      </span>
      {label}
    </p>
  );
}

export function Overview({ orders }: { orders: AdminOrder[] }) {
  const { t, locale } = useAdminT();
  const [period, setPeriod] = useState<Period>('30d');
  const s = useMemo(() => computeStats(orders, period), [orders, period]);

  if (!orders.length) return <p className="py-16 text-center text-muted">{t('noOrders')}</p>;

  const tiles = [
    { label: t('orders'), value: String(s.orders), change: s.change?.orders },
    { label: t('averageOrder'), value: money(s.average), change: s.change?.average },
    { label: t('customers'), value: String(s.customers), note: `${t('returning')}: ${s.returning}` },
  ];
  const best = s.topCustomers[0]?.total || 1;

  return (
    <div className="grid grid-cols-1 gap-3">
      <Segmented<Period>
        id="stats-period"
        label={t('period')}
        tone="light"
        value={period}
        onChange={setPeriod}
        className="w-full sm:w-fit"
        options={PERIODS.map((p) => ({ value: p, label: t(`period_${p}`) }))}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="col-span-2 rounded-3xl bg-brand p-5 text-white">
          <p className="text-sm text-white/75">{t('ordersTotal')}</p>
          <p className="mt-1 font-display text-5xl font-extrabold tracking-tight text-accent">{money(s.total)}</p>
          {s.change ? <Change value={s.change.total} label={t('vsPrevious')} dark /> : <p className="mt-1.5 text-xs text-white/70">{t('withoutCancelled')}</p>}
        </div>
        {tiles.map((tile, i) => (
          <div key={tile.label} className={cn(card, i === 2 && 'col-span-2 lg:col-span-1')}>
            <p className="text-sm text-muted">{tile.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-tight">{tile.value}</p>
            {tile.change !== undefined && <Change value={tile.change} label="" />}
            {tile.note && <p className="mt-1.5 text-xs text-muted">{tile.note}</p>}
          </div>
        ))}
      </div>

      <section className={card}>
        <h2 className="font-bold">{t(`chart_${s.unit}`)}</h2>
        {s.orders ? (
          <OverviewChart key={`${period}-${locale}`} buckets={s.buckets} unit={s.unit} />
        ) : (
          <p className="py-14 text-center text-sm text-muted">{t('noOrdersInPeriod')}</p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold">{t('topCustomers')}</h2>
          {s.topCustomers.length ? (
            <ol className="mt-4 grid grid-cols-1 gap-3.5">
              {s.topCustomers.map((c, i) => (
                <li key={i}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <p className="min-w-0 truncate font-semibold">{c.name}</p>
                    <p className="mr-auto shrink-0 text-xs text-muted">{t('orders')}: {c.orders}</p>
                    <p className="shrink-0 font-bold tabular-nums">{money(c.total)}</p>
                  </div>
                  <div className="mt-1.5 h-2 rounded-r bg-emerald-600" style={{ width: `${Math.max(1, (c.total / best) * 100)}%` }} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-muted">{t('noOrdersInPeriod')}</p>
          )}
        </section>

        <section className={card}>
          <h2 className="font-bold">{t('byStatus')}</h2>
          <ul className="mt-2 divide-y divide-black/5">
            {ORDER_STATUSES.map((status) => (
              <li key={status} className="flex items-center justify-between py-2.5">
                <span className={cn('rounded-full px-3 py-1 text-xs font-bold', STATUS_COLORS[status])}>{t(status)}</span>
                <span className={cn('font-bold tabular-nums', !s.byStatus[status] && 'text-muted')}>{s.byStatus[status] ?? 0}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {s.undated > 0 && <p className="px-2 text-xs text-muted">{t('undated')}: {s.undated}</p>}
    </div>
  );
}
