import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { SessionExpiredError, deleteProduct, saveProduct, uploadImage } from '@/data/admin-api';
import type { RawProduct } from '@/data/raw-product';
import type { UnavailableNote } from '@/domain/product';
import { useAdminT } from '@/i18n/admin-dictionary';
import { cn } from '@/lib/cn';
import { photoToJpeg } from '@/lib/photo';
import { Button } from '@/components/ui/Button';
import { Overlay } from '@/components/ui/Overlay';
import { emptyForm, imageOf, PRODUCT_STATES, toForm, toRaw, type ProductForm } from './product-form';
import { STATE_STYLE } from './StateBadge';

/** Ready-made notes; each fills both languages. */
const NOTE_PRESETS: UnavailableNote[] = [
  { ka: 'ამ ეტაპზე მიუწვდომელია', en: 'Currently unavailable' },
  { ka: 'ამ სეზონზე არ არის', en: 'Out of season' },
  { ka: 'მალე დაბრუნდება', en: 'Back soon' },
];

// 16px text on phones: anything smaller makes iOS zoom in on focus.
const field =
  'w-full rounded-2xl bg-white px-4 text-base ring-1 ring-black/10 outline-none transition placeholder:text-muted focus:ring-2 focus:ring-brand/40 sm:text-sm';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

interface Props {
  /** The product to edit, 'new', or null when closed. */
  target: RawProduct | 'new' | null;
  products: RawProduct[];
  onClose: () => void;
  onDone: (message: 'saved' | 'removed') => void;
  onExpired: () => void;
}

export function ProductEditor({ target, products, onClose, onDone, onExpired }: Props) {
  const { t, locale } = useAdminT();
  const [form, setForm] = useState<ProductForm | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const guard = useRef({ dirty: false, busy: false, question: '' });
  guard.current.busy = busy;
  guard.current.question = t('discardConfirm');

  useEffect(() => {
    if (!target) return;
    const nextOrder = Math.max(0, ...products.map((p) => Number(p.sortOrder) || 0)) + 1;
    setForm(target === 'new' ? emptyForm(nextOrder) : toForm(target));
    setPhoto(null);
    setError('');
    guard.current.dirty = false;
    // Only when another product is opened; a background refresh must not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // Stable identity: Overlay moves focus again whenever this changes.
  const requestClose = useCallback(() => {
    if (guard.current.busy) return;
    if (guard.current.dirty && !window.confirm(guard.current.question)) return;
    onClose();
  }, [onClose]);

  const set = (patch: Partial<ProductForm>) => {
    guard.current.dirty = true;
    setForm((f) => f && { ...f, ...patch });
  };

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      if (e instanceof SessionExpiredError) onExpired();
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!form) return;
    const raw = toRaw(form);
    if (!raw.ka && !raw.en) return setError(t('errName'));
    if (!(Number(raw.price) > 0)) return setError(t('errPrice'));
    // The site identifies products by their English name.
    const key = (p: RawProduct) => String(p.en || p.ka).trim().toLowerCase();
    const unchanged = target !== 'new' && target && key(target) === key(raw);
    if (!unchanged && products.some((p) => p.id !== raw.id && key(p) === key(raw))) return setError(t('errDuplicate'));

    void run(async () => {
      if (photo) {
        const data = await photoToJpeg(photo.file).catch(() => {
          throw new Error(t('errPhoto'));
        });
        raw.image = await uploadImage(`${raw.en || 'product'}.jpg`, data);
        // Saved separately, so a retry does not upload the photo twice.
        setForm((f) => f && { ...f, image: raw.image! });
        setPhoto(null);
      }
      await saveProduct(raw);
      onDone('saved');
    });
  }

  function remove() {
    if (!form || !window.confirm(t('removeConfirm'))) return;
    void run(async () => {
      await deleteProduct(form.id);
      onDone('removed');
    });
  }

  const preview = photo?.url ?? (form ? imageOf(form) : '');

  return (
    <Overlay
      open={!!target && !!form}
      onClose={requestClose}
      variant="sheet"
      className="sm:max-w-xl"
      closeLabel={t('close')}
      title={target === 'new' ? t('addProduct') : form?.[locale] || t('editProduct')}
      footer={
        <div className="space-y-3">
          {error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">{error}</p>}
          <Button size="lg" className="w-full" disabled={busy} onClick={save}>
            {busy && <Loader2 className="size-4 animate-spin" />} {t(busy ? 'saving' : 'save')}
          </Button>
        </div>
      }
    >
      {form && (
        <fieldset disabled={busy} className="min-w-0 space-y-6 pt-1">
          <section>
            <h3 className="mb-2.5 text-sm font-bold">{t('stateTitle')}</h3>
            <div role="radiogroup" aria-label={t('stateTitle')} className="grid grid-cols-2 gap-2">
              {PRODUCT_STATES.map((s) => {
                const { icon: Icon, label, hint } = STATE_STYLE[s];
                const active = form.state === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set({ state: s })}
                    className={cn(
                      'flex cursor-pointer flex-col justify-start rounded-3xl p-3.5 text-left ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:outline-none',
                      active ? 'bg-brand text-white ring-brand' : 'bg-white ring-black/10 hover:ring-brand/40',
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Icon className={cn('size-4 shrink-0', active ? 'text-accent' : 'text-brand')} aria-hidden /> {t(label)}
                    </span>
                    <span className={cn('mt-1 block text-xs leading-snug', active ? 'text-white/70' : 'text-muted')}>{t(hint)}</span>
                  </button>
                );
              })}
            </div>

            {form.state === 'off' && (
              <div className="mt-2 animate-fade-in space-y-3 rounded-3xl bg-brand-soft p-4">
                <h4 className="text-sm font-bold">{t('noteTitle')}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {NOTE_PRESETS.map((n) => (
                    <button
                      key={n.en}
                      type="button"
                      onClick={() => set({ note: n })}
                      className={cn(
                        'cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                        form.note.ka === n.ka && form.note.en === n.en ? 'bg-brand text-white' : 'bg-white text-brand hover:bg-white/60',
                      )}
                    >
                      {n[locale]}
                    </button>
                  ))}
                </div>
                <Field label={t('noteKa')}>
                  <input maxLength={80} value={form.note.ka} onChange={(e) => set({ note: { ...form.note, ka: e.target.value } })} className={cn(field, 'h-12')} />
                </Field>
                <Field label={t('noteEn')}>
                  <input maxLength={80} value={form.note.en} onChange={(e) => set({ note: { ...form.note, en: e.target.value } })} className={cn(field, 'h-12')} />
                </Field>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-stretch gap-3">
              <label className="group relative size-32 shrink-0 cursor-pointer overflow-hidden rounded-3xl bg-white ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-brand/40">
                {preview && <img src={preview} alt="" className="size-full object-contain p-2 pb-8" />}
                <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1.5 rounded-full bg-brand px-2 py-1.5 text-[11px] font-bold text-white">
                  <Camera className="size-3.5 shrink-0" aria-hidden /> {t(preview ? 'photoChange' : 'photoAdd')}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    guard.current.dirty = true;
                    setPhoto({ file, url: URL.createObjectURL(file) });
                  }}
                />
              </label>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <Field label={t('price')}>
                  <input inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} className={cn(field, 'h-12 font-display text-lg font-bold sm:text-lg')} />
                </Field>
                <div role="radiogroup" aria-label={t('category')} className="flex rounded-full bg-white p-1 ring-1 ring-black/10">
                  {(['vegetable', 'fruit'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={form.category === c}
                      onClick={() => set({ category: c })}
                      className={cn('min-w-0 flex-1 cursor-pointer rounded-full px-2 py-2 text-xs font-bold transition-colors', form.category === c ? 'bg-brand text-white' : 'text-ink/60')}
                    >
                      {t(c)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {form.category === 'fruit' && (
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold ring-1 ring-black/10">
                <input type="checkbox" checked={form.culinary} onChange={(e) => set({ culinary: e.target.checked })} className="size-5 accent-brand" />
                {t('culinary')}
              </label>
            )}
            <Field label={t('nameKa')}>
              <input value={form.ka} onChange={(e) => set({ ka: e.target.value })} className={cn(field, 'h-12')} />
            </Field>
            <Field label={t('nameEn')}>
              <input value={form.en} onChange={(e) => set({ en: e.target.value })} className={cn(field, 'h-12')} />
            </Field>
            <Field label={t('descriptionKa')}>
              <textarea rows={4} value={form.descriptionKa} onChange={(e) => set({ descriptionKa: e.target.value })} className={cn(field, 'py-3')} />
            </Field>
            <Field label={t('descriptionEn')}>
              <textarea rows={4} value={form.descriptionEn} onChange={(e) => set({ descriptionEn: e.target.value })} className={cn(field, 'py-3')} />
            </Field>
            <Field label={t('sortOrder')}>
              <input inputMode="numeric" value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} className={cn(field, 'h-12')} />
            </Field>
          </section>

          {target !== 'new' && (
            <Button variant="ghost" className="w-full text-rose-600 hover:bg-rose-50" onClick={remove}>
              <Trash2 className="size-4" /> {t('remove')}
            </Button>
          )}
        </fieldset>
      )}
    </Overlay>
  );
}
