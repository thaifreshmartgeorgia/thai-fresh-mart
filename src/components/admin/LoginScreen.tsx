import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SITE } from '@/config/site';
import { adminInfo, setIdToken } from '@/data/admin-api';
import { useAdminT } from '@/i18n/admin-dictionary';
import { withBase } from '@/lib/url';

interface GoogleId {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

/** Covers the panel until Google sign-in succeeds. The panel stays mounted below, so an open form survives. */
export function LoginScreen({ expired, onSignedIn }: { expired: boolean; onSignedIn: (email: string) => void }) {
  const { t, locale } = useAdminT();
  const button = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const render = () => {
      const id = googleId();
      if (!id || !button.current) return false;
      id.initialize({
        client_id: SITE.googleClientId,
        callback: async ({ credential }) => {
          setBusy(true);
          setError('');
          setIdToken(credential);
          try {
            onSignedIn((await adminInfo()).email);
          } catch (e) {
            setIdToken('');
            setError(e instanceof Error ? e.message : String(e));
          } finally {
            setBusy(false);
          }
        },
      });
      button.current.replaceChildren();
      id.renderButton(button.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 260, locale });
      return true;
    };
    if (render()) return;
    // Google's script loads on its own schedule.
    const timer = setInterval(() => render() && clearInterval(timer), 200);
    return () => clearInterval(timer);
  }, [locale, onSignedIn]);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-brand p-4">
      <div className="w-full max-w-sm rounded-[2rem] bg-white px-6 py-10 text-center shadow-2xl">
        <img src={withBase('favicon.svg')} alt="" className="mx-auto size-16 rounded-2xl" />
        <p className="mt-5 font-display text-lg font-extrabold tracking-[0.12em] text-brand">THAI FRESH MART</p>
        <h1 className="mt-1 font-display text-2xl font-bold">{t('welcome')}</h1>
        <p className="mt-2 text-sm text-muted">{t(expired ? 'signInAgain' : 'signInHint')}</p>
        <div ref={button} className="mt-7 flex min-h-11 justify-center" hidden={busy} />
        {busy && (
          <p className="mt-7 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-brand">
            <Loader2 className="size-4 animate-spin" /> {t('signingIn')}
          </p>
        )}
        {error && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      </div>
    </div>
  );
}
