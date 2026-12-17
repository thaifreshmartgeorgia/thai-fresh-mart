import { FileText, Phone } from 'lucide-react';
import { ORDER_STATUSES, type AdminOrder, type OrderStatus } from '@/data/admin-api';
import { formatGel } from '@/domain/pricing';
import { useAdminT } from '@/i18n/admin-dictionary';
import { cn } from '@/lib/cn';

export const STATUS_COLORS: Record<OrderStatus, string> = {
  New: 'bg-accent text-accent-ink',
  Processing: 'bg-amber-100 text-amber-800',
  Confirmed: 'bg-sky-100 text-sky-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-black/[0.07] text-ink/60',
};

export function OrderList({ orders, onStatus }: { orders: AdminOrder[]; onStatus: (o: AdminOrder, s: OrderStatus) => void }) {
  const { t } = useAdminT();
  if (!orders.length) return <p className="py-16 text-center text-muted">{t('noOrders')}</p>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {orders.map((o) => (
        <li key={o.invoice} className="rounded-3xl bg-white p-4 ring-1 ring-black/5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-bold">{o.company}</p>
              <p className="mt-0.5 text-xs text-muted tabular-nums">{o.date}</p>
              <p className="text-xs text-muted">{o.invoice}</p>
            </div>
            <p className="shrink-0 font-display text-xl font-extrabold text-brand tabular-nums">{formatGel(Number(o.total) || 0)}</p>
          </div>
          <p className="mt-3 text-sm">{o.contact}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={o.status}
              onChange={(e) => onStatus(o, e.target.value as OrderStatus)}
              aria-label={o.invoice}
              className={cn('h-10 cursor-pointer rounded-full px-3 text-base font-bold outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:text-xs', STATUS_COLORS[o.status] ?? STATUS_COLORS.Cancelled)}
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{t(s)}</option>
              ))}
            </select>
            {o.phone && (
              <a href={`tel:${o.phone.replace(/[^\d+]/g, '')}`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-soft px-4 text-xs font-bold text-brand">
                <Phone className="size-3.5" aria-hidden /> {o.phone}
              </a>
            )}
            {/^https:\/\//.test(o.pdf) && (
              <a href={o.pdf} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-soft px-4 text-xs font-bold text-brand">
                <FileText className="size-3.5" aria-hidden /> {t('invoicePdf')}
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
