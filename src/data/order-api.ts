// Sends an order request to the Apps Script backend, which creates the PDF
// invoice, emails it and appends a row to the Orders sheet.
import { SITE } from '@/config/site';
import type { CartLine } from '@/stores/cart';

export interface CustomerInfo {
  company: string;
  companyId: string;
  contact: string;
  phone: string;
  email: string;
  note: string;
}

export interface OrderResult {
  invoiceNo: string;
  pdfUrl?: string;
}

export async function submitOrder(customer: CustomerInfo, lines: CartLine[]): Promise<OrderResult> {
  // Payload format is fixed by the backend (doPost in Code.gs). Do not rename fields.
  const payload = {
    ...customer,
    delivery: 0,
    items: lines.map((l) => ({
      name: l.product.en,
      nameKa: l.product.ka,
      quantity: l.qty,
      purchaseMode: l.mode,
      unit: 'kg',
      unitPrice: l.unitPrice,
      status: l.product.inStock ? 'AVAILABLE' : 'OUT OF STOCK',
    })),
  };

  const res = await fetch(SITE.backendUrl, {
    method: 'POST',
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => null)) as
    | { ok?: boolean; error?: string; invoiceNo?: string; pdfUrl?: string }
    | null;
  if (!res.ok || !data || data.ok === false) throw new Error(data?.error || `HTTP ${res.status}`);
  return { invoiceNo: data.invoiceNo ?? '', pdfUrl: data.pdfUrl };
}
