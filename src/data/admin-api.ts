// Admin calls to the Apps Script backend (handleAdminPost_ in Code.gs).
// Apps Script cannot answer these as plain fetches, so each call posts a hidden form into an
// iframe and the backend replies with postMessage. Field names are fixed by the backend.
import { SITE } from '@/config/site';
import type { RawProduct } from './raw-product';

export const ORDER_STATUSES = ['New', 'Processing', 'Confirmed', 'Completed', 'Cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface AdminOrder {
  date: string;
  invoice: string;
  company: string;
  contact: string;
  phone: string;
  total: number;
  pdf: string;
  status: OrderStatus;
}

export class SessionExpiredError extends Error {}

let idToken = '';
export const setIdToken = (token: string) => {
  idToken = token;
};

function call<T>(action: string, payload: object = {}, timeoutMs = 30_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const nonce = crypto.randomUUID();
    const frame = document.createElement('iframe');
    frame.name = `tfm-${nonce}`;
    frame.hidden = true;
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = SITE.backendUrl;
    form.target = frame.name;
    form.hidden = true;
    const fields = { adminAction: action, idToken, payload: JSON.stringify(payload), nonce, origin: window.location.origin };
    for (const [name, value] of Object.entries(fields)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.append(input);
    }

    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      form.remove();
      frame.remove();
    };
    const onMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message?.type !== 'TFM_ADMIN_RESULT' || message.nonce !== nonce) return;
      cleanup();
      if (message.data?.ok) return resolve(message.data as T);
      const error = String(message.data?.error || 'Admin action failed.');
      // Google sign-ins last about an hour.
      reject(/sign in again/i.test(error) ? new SessionExpiredError(error) : new Error(error));
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('No response from the server.'));
    }, timeoutMs);

    window.addEventListener('message', onMessage);
    document.body.append(frame, form);
    form.submit();
  });
}

export const adminInfo = () => call<{ email: string }>('adminInfo');
export const listProducts = async () => (await call<{ products?: RawProduct[] }>('listProducts')).products ?? [];
export const saveProduct = (product: RawProduct) => call('saveProduct', product);
export const deleteProduct = (id: string) => call('deleteProduct', { id });
export const listOrders = async () => (await call<{ orders?: AdminOrder[] }>('listOrders')).orders ?? [];
export const updateOrderStatus = (invoice: string, status: OrderStatus) => call('updateOrderStatus', { invoice, status });

/** Uploads a JPEG and returns its public URL. */
export const uploadImage = async (name: string, data: string) =>
  (await call<{ url: string }>('uploadImage', { name, mimeType: 'image/jpeg', data }, 90_000)).url;
