import { useState, type SubmitEvent } from 'react';
import { CheckCircle2, Loader2, Send, TriangleAlert } from 'lucide-react';
import { submitOrder, type CustomerInfo } from '@/data/order-api';
import type { MessageKey } from '@/i18n/dictionary';
import { useT } from '@/i18n/use-t';
import { clearCart, type CartLine } from '@/stores/cart';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

const FIELDS: { name: keyof CustomerInfo; key: MessageKey; required?: boolean; type?: string; autoComplete?: string }[] = [
  { name: 'company', key: 'company', required: true, autoComplete: 'organization' },
  { name: 'companyId', key: 'companyId', required: true },
  { name: 'contact', key: 'person', required: true, autoComplete: 'name' },
  { name: 'phone', key: 'phone', required: true, type: 'tel', autoComplete: 'tel' },
  { name: 'email', key: 'email', type: 'email', autoComplete: 'email' },
  { name: 'note', key: 'note' },
];

const EMPTY: CustomerInfo = { company: '', companyId: '', contact: '', phone: '', email: '', note: '' };

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'ok'; text: string } | { kind: 'error'; text: string };

export function CheckoutForm({ lines, totalGel }: { lines: CartLine[]; totalGel: number }) {
  const { t } = useT();
  const [form, setForm] = useState<CustomerInfo>(EMPTY);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!lines.length) return setStatus({ kind: 'error', text: t('errEmptyCart') });
    const trimmed = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])) as unknown as CustomerInfo;
    if (FIELDS.some((f) => f.required && !trimmed[f.name])) return setStatus({ kind: 'error', text: t('errFields') });

    setStatus({ kind: 'sending' });
    try {
      const { invoiceNo } = await submitOrder(trimmed, lines);
      setStatus({ kind: 'ok', text: `${t('sentOk')} ${invoiceNo} (${totalGel.toFixed(2)} ₾)` });
      clearCart();
    } catch (err) {
      setStatus({ kind: 'error', text: `Error: ${err instanceof Error ? err.message : String(err)}` });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <h3 className="pt-2 font-display text-base font-bold text-brand">{t('contact')}</h3>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.name} className={cn('relative block', (f.name === 'note' || f.name === 'email') && 'sm:col-span-2')}>
            <span className="sr-only">{t(f.key)}</span>
            <input
              type={f.type ?? 'text'}
              autoComplete={f.autoComplete}
              value={form[f.name]}
              onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
              placeholder={`${t(f.key)}${f.required ? ' *' : ''}`}
              className="h-12 w-full rounded-2xl border-0 bg-white px-4 text-sm ring-1 ring-black/5 transition outline-none placeholder:text-muted focus:ring-2 focus:ring-brand/30"
            />
          </label>
        ))}
      </div>

      {status.kind === 'ok' || status.kind === 'error' ? (
        <p
          role="status"
          className={cn(
            'flex gap-2 rounded-2xl px-4 py-3 text-sm',
            status.kind === 'ok' ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
          )}
        >
          {status.kind === 'ok' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <TriangleAlert className="mt-0.5 size-4 shrink-0" />}
          {status.text}
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={status.kind === 'sending'}>
        {status.kind === 'sending' ? (
          <>
            <Loader2 className="size-4 animate-spin" /> {t('sending')}
          </>
        ) : (
          <>
            <Send className="size-4" /> {t('submit')}
          </>
        )}
      </Button>
      <p className="text-center text-xs text-muted">{t('notice')}</p>
    </form>
  );
}
