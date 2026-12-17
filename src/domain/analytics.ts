// Order statistics for the admin overview. Cancelled orders never count towards money or customers.
export interface OrderRecord {
  /** 'dd/MM/yyyy HH:mm', as the backend sends it. */
  date: string;
  company: string;
  phone: string;
  total: number;
  status: string;
}

export const PERIODS = ['30d', '3m', '12m', 'all'] as const;
export type Period = (typeof PERIODS)[number];
export type BucketUnit = 'day' | 'week' | 'month' | 'year';

export interface Bucket {
  start: Date;
  /** Exclusive. */
  end: Date;
  total: number;
  orders: number;
}
export interface Customer {
  name: string;
  total: number;
  orders: number;
}
export interface Stats {
  unit: BucketUnit;
  buckets: Bucket[];
  total: number;
  orders: number;
  average: number;
  customers: number;
  /** Customers of this period with two or more orders in the whole history. */
  returning: number;
  topCustomers: Customer[];
  byStatus: Record<string, number>;
  /** Change against the previous period, e.g. 0.12 = +12%. Null when the history does not cover it. */
  change: { total: number; orders: number; average: number } | null;
  /** Orders left out because their date could not be read. */
  undated: number;
}

type Dated = OrderRecord & { at: Date; amount: number };

const DAY = 86_400_000;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

export function parseOrderDate(text: string): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(text).trim());
  if (!m) return null;
  const [day, month, year, hour, minute] = m.slice(1).map((x) => Number(x ?? 0));
  const d = new Date(year, month - 1, day, hour, minute);
  return d.getMonth() === month - 1 && d.getDate() === day ? d : null;
}

const customerKey = (o: OrderRecord) =>
  o.company.trim().toLowerCase().replace(/\s+/g, ' ') || o.phone.replace(/\D/g, '');

function makeBuckets(period: Period, today: Date, first: Date): { unit: BucketUnit; starts: Date[] } {
  const days = (n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
  const weeks = (n: number) => Array.from({ length: n }, (_, i) => addDays(today, (i - n + 1) * 7 - 6));
  const months = (n: number) => Array.from({ length: n }, (_, i) => addMonths(today, i - n + 1));

  if (period === '30d') return { unit: 'day', starts: days(30) };
  if (period === '3m') return { unit: 'week', starts: weeks(13) };
  if (period === '12m') return { unit: 'month', starts: months(12) };

  const span = Math.max(1, Math.round((+today - +addDays(first, 0)) / DAY) + 1);
  if (span <= 31) return { unit: 'day', starts: days(Math.max(7, span)) };
  if (span <= 91) return { unit: 'week', starts: weeks(Math.ceil(span / 7)) };
  const monthSpan = (today.getFullYear() - first.getFullYear()) * 12 + today.getMonth() - first.getMonth() + 1;
  if (monthSpan <= 24) return { unit: 'month', starts: months(monthSpan) };
  const years = today.getFullYear() - first.getFullYear() + 1;
  return { unit: 'year', starts: Array.from({ length: years }, (_, i) => new Date(first.getFullYear() + i, 0, 1)) };
}

/** The same stretch of time just before the period (for 12 months: the same dates a year earlier). */
function previousRange(period: Period, start: Date, now: Date): [Date, Date] | null {
  if (period === 'all') return null;
  if (period === '12m') {
    const end = new Date(now);
    end.setFullYear(end.getFullYear() - 1);
    return [addMonths(start, -12), end];
  }
  const length = period === '30d' ? 30 : 91;
  const end = new Date(now);
  end.setDate(end.getDate() - length);
  return [addDays(start, -length), end];
}

const sum = (list: Dated[]) => list.reduce((n, o) => n + o.amount, 0);

export function computeStats(records: OrderRecord[], period: Period, now = new Date()): Stats {
  const all: Dated[] = [];
  for (const o of records) {
    const at = parseOrderDate(o.date);
    if (at) all.push({ ...o, at, amount: Number(o.total) || 0 });
  }
  const first = all.reduce((min, o) => (o.at < min ? o.at : min), now);
  const today = addDays(now, 0);
  const { unit, starts } = makeBuckets(period, today, first);
  const buckets: Bucket[] = starts.map((start, i) => ({ start, end: starts[i + 1] ?? addDays(today, 1), total: 0, orders: 0 }));

  const inPeriod = all.filter((o) => o.at >= starts[0]);
  const byStatus: Record<string, number> = {};
  for (const o of inPeriod) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;

  const valid = all.filter((o) => o.status !== 'Cancelled');
  const current = valid.filter((o) => o.at >= starts[0]);
  const customers = new Map<string, Customer>();
  for (const o of current) {
    const bucket = buckets.findLast((b) => o.at >= b.start)!;
    bucket.total += o.amount;
    bucket.orders += 1;
    const key = customerKey(o);
    const c = customers.get(key) ?? { name: o.company.trim() || o.phone || '—', total: 0, orders: 0 };
    c.total += o.amount;
    c.orders += 1;
    customers.set(key, c);
  }
  const lifetime = new Map<string, number>();
  for (const o of valid) lifetime.set(customerKey(o), (lifetime.get(customerKey(o)) ?? 0) + 1);

  const total = sum(current);
  const orders = current.length;
  const average = orders ? total / orders : 0;

  let change: Stats['change'] = null;
  const range = previousRange(period, starts[0], now);
  if (range && first <= addDays(range[0], 1)) {
    const before = valid.filter((o) => o.at >= range[0] && o.at <= range[1]);
    const beforeTotal = sum(before);
    if (beforeTotal > 0 && orders > 0) {
      change = {
        total: total / beforeTotal - 1,
        orders: orders / before.length - 1,
        average: average / (beforeTotal / before.length) - 1,
      };
    }
  }

  return {
    unit, buckets, total, orders, average, change, byStatus,
    customers: customers.size,
    returning: [...customers.keys()].filter((k) => (lifetime.get(k) ?? 0) > 1).length,
    topCustomers: [...customers.values()].sort((a, b) => b.total - a.total).slice(0, 5),
    undated: records.length - all.length,
  };
}

/** Round axis values from 0 up to at least `max`. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].find((m) => m * power >= raw)! * power);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
