import type { Bucket, BucketUnit } from '@/domain/analytics';
import type { Locale } from '@/domain/product';

// Written out because not every phone ships Georgian month names.
const MONTHS: Record<Locale, string[]> = {
  ka: ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** 12480.4 → "12 480" with non-breaking spaces. */
export const whole = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const money = (n: number) => `${whole(n)}\u00a0₾`;

const dayMonth = (d: Date, locale: Locale) => `${d.getDate()} ${MONTHS[locale][d.getMonth()]}`;

/** Short label under the chart. */
export function tickLabel(b: Bucket, unit: BucketUnit, locale: Locale) {
  if (unit === 'year') return String(b.start.getFullYear());
  return unit === 'month' ? MONTHS[locale][b.start.getMonth()] : dayMonth(b.start, locale);
}

/** Full label for the tooltip and the table. */
export function fullLabel(b: Bucket, unit: BucketUnit, locale: Locale) {
  if (unit === 'month') return `${MONTHS[locale][b.start.getMonth()]} ${b.start.getFullYear()}`;
  if (unit !== 'week') return tickLabel(b, unit, locale);
  const last = new Date(b.end.getFullYear(), b.end.getMonth(), b.end.getDate() - 1);
  return `${dayMonth(b.start, locale)} – ${dayMonth(last, locale)}`;
}
