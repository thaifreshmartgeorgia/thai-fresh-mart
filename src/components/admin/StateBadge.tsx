import { Ban, CircleCheck, Clock, EyeOff, type LucideIcon } from 'lucide-react';
import { useAdminT, type AdminKey } from '@/i18n/admin-dictionary';
import { cn } from '@/lib/cn';
import type { ProductState } from './product-form';

export const STATE_STYLE: Record<ProductState, { label: AdminKey; hint: AdminKey; icon: LucideIcon; badge: string }> = {
  in: { label: 'stateIn', hint: 'stateInHint', icon: CircleCheck, badge: 'bg-emerald-50 text-emerald-700' },
  out: { label: 'stateOut', hint: 'stateOutHint', icon: Clock, badge: 'bg-rose-50 text-rose-600' },
  off: { label: 'stateOff', hint: 'stateOffHint', icon: Ban, badge: 'bg-black/[0.07] text-ink/65' },
  hidden: { label: 'stateHidden', hint: 'stateHiddenHint', icon: EyeOff, badge: 'bg-amber-50 text-amber-700' },
};

export function StateBadge({ state }: { state: ProductState }) {
  const { t } = useAdminT();
  const { icon: Icon, label, badge } = STATE_STYLE[state];
  return (
    <span className={cn('inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap', badge)}>
      <Icon className="size-3.5" aria-hidden /> {t(label)}
    </span>
  );
}
