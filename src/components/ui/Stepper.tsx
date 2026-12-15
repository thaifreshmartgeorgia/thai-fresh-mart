import { Minus, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/cn';

interface StepperProps {
  value: number;
  unit: string;
  onDecrement: () => void;
  onIncrement: () => void;
  decrementLabel: string;
  incrementLabel: string;
  className?: string;
}

/** Compact − value + control used for kilograms and grams. */
export function Stepper({ value, unit, onDecrement, onIncrement, decrementLabel, incrementLabel, className }: StepperProps) {
  const btn =
    'grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-brand transition hover:bg-brand hover:text-white active:scale-90 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none';
  return (
    <div className={cn('flex h-10 min-w-0 items-center justify-between gap-1 rounded-full bg-black/[0.04] px-1.5', className)}>
      <button type="button" className={btn} onClick={onDecrement} aria-label={decrementLabel}>
        <Minus className="size-3.5" strokeWidth={2.5} />
      </button>
      <div className="flex min-w-0 items-baseline justify-center gap-0.5 overflow-hidden tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="text-sm font-bold"
          >
            {value}
          </motion.span>
        </AnimatePresence>
        <span className="text-[10px] font-medium text-muted">{unit}</span>
      </div>
      <button type="button" className={btn} onClick={onIncrement} aria-label={incrementLabel}>
        <Plus className="size-3.5" strokeWidth={2.5} />
      </button>
    </div>
  );
}
