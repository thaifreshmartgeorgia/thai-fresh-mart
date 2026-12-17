import { useCallback, useEffect, useState } from 'react';
import { CircleCheck, ExternalLink, LogOut, TriangleAlert } from 'lucide-react';
import {
  listOrders, listProducts, SessionExpiredError, updateOrderStatus, type AdminOrder, type OrderStatus,
} from '@/data/admin-api';
import type { RawProduct } from '@/data/raw-product';
import type { Locale } from '@/domain/product';
import { useAdminT } from '@/i18n/admin-dictionary';
import { withBase } from '@/lib/url';
import { $locale } from '@/stores/preferences';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { LoginScreen } from './LoginScreen';
import { OrderList } from './OrderList';
import { Overview } from './Overview';
import { ProductEditor } from './ProductEditor';
import { ProductList } from './ProductList';

type Tab = 'products' | 'orders' | 'stats';
const iconButton =
  'grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:bg-white/20';

export default function AdminApp() {
  const { t, locale } = useAdminT();
  const [session, setSession] = useState<'none' | 'active' | 'expired'>('none');
  const [tab, setTab] = useState<Tab>('products');
  const [products, setProducts] = useState<RawProduct[] | null>(null);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [editing, setEditing] = useState<RawProduct | 'new' | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const expire = useCallback(() => setSession('expired'), []);
  const closeEditor = useCallback(() => setEditing(null), []);
  const fail = useCallback((e: unknown) => {
    if (e instanceof SessionExpiredError) setSession('expired');
    else setToast({ ok: false, text: e instanceof Error ? e.message : String(e) });
  }, []);

  const load = useCallback(async (what: Tab) => {
    try {
      if (what === 'products') setProducts(await listProducts());
      else setOrders(await listOrders());
    } catch (e) {
      fail(e);
    }
  }, [fail]);

  const onSignedIn = useCallback(() => setSession('active'), []);

  useEffect(() => {
    if (session === 'active') void load(tab);
  }, [session, tab, load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.ok ? 2500 : 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function changeOrderStatus(order: AdminOrder, status: OrderStatus) {
    const apply = (s: OrderStatus) => setOrders((all) => all && all.map((o) => (o.invoice === order.invoice ? { ...o, status: s } : o)));
    apply(status);
    try {
      await updateOrderStatus(order.invoice, status);
      setToast({ ok: true, text: t('statusSaved') });
    } catch (e) {
      apply(order.status);
      fail(e);
    }
  }

  const data = tab === 'products' ? products : orders;

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-4 pt-3 pb-24">
      <header className="sticky top-3 z-30 mb-5 flex flex-wrap items-center gap-2 rounded-[1.75rem] bg-brand p-2.5 pl-4 text-white shadow-xl shadow-brand/20">
        <img src={withBase('favicon.svg')} alt="" className="size-9 shrink-0 rounded-xl ring-1 ring-white/20" />
        <p className="mr-auto hidden font-display text-sm font-extrabold tracking-[0.12em] lg:block">THAI FRESH MART</p>
        <Segmented<Tab>
          id="admin-tab"
          label={t('welcome')}
          value={tab}
          onChange={setTab}
          className="order-last w-full max-[380px]:[&_button]:px-2 sm:order-none sm:w-auto"
          options={[
            { value: 'products', label: t('products') },
            { value: 'orders', label: t('orders') },
            { value: 'stats', label: t('stats') },
          ]}
        />
        <div className="ml-auto flex items-center gap-2">
          <Segmented<Locale>
            id="admin-lang"
            label="Language"
            value={locale}
            onChange={(l) => $locale.set(l)}
            options={[
              { value: 'ka', label: 'ქარ' },
              { value: 'en', label: 'ENG' },
            ]}
          />
          <a href={withBase('')} target="_blank" rel="noopener" className={iconButton} aria-label={t('viewSite')} title={t('viewSite')}>
            <ExternalLink className="size-4" />
          </a>
          <button type="button" onClick={() => window.location.reload()} className={iconButton} aria-label={t('signOut')} title={t('signOut')}>
            <LogOut className="size-4" />
          </button>
        </div>
      </header>

      <main>
        {data === null ? (
          toast && !toast.ok ? (
            <div className="py-16 text-center">
              <Button onClick={() => void load(tab)}>{t('retry')}</Button>
            </div>
          ) : (
            <div className="grid gap-2 lg:grid-cols-2">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="h-[5.25rem] animate-pulse rounded-3xl bg-white" />
              ))}
            </div>
          )
        ) : tab === 'products' ? (
          <ProductList products={products ?? []} onEdit={setEditing} onAdd={() => setEditing('new')} />
        ) : tab === 'stats' ? (
          <Overview orders={orders ?? []} />
        ) : (
          <OrderList orders={orders ?? []} onStatus={changeOrderStatus} />
        )}
      </main>

      <ProductEditor
        target={editing}
        products={products ?? []}
        onClose={closeEditor}
        onExpired={expire}
        onDone={(message) => {
          setEditing(null);
          setToast({ ok: true, text: t(message) });
          void load('products');
        }}
      />

      {toast && (
        <p
          role="status"
          className="fixed bottom-5 left-1/2 z-[55] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-fade-in items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {toast.ok ? <CircleCheck className="size-4 shrink-0 text-accent" /> : <TriangleAlert className="size-4 shrink-0 text-amber-300" />}
          {toast.text}
        </p>
      )}

      {session !== 'active' && <LoginScreen expired={session === 'expired'} onSignedIn={onSignedIn} />}
    </div>
  );
}
