import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  /** "sheet" slides in from the right, "dialog" pops in at the centre. */
  variant: 'sheet' | 'dialog';
  children: ReactNode;
  footer?: ReactNode;
  /** Extra classes for the panel, e.g. a wider sheet. */
  className?: string;
}

/** Accessible modal surface: Esc to close, scroll lock, focus moves inside. */
export function Overlay({ open, onClose, title, closeLabel, variant, children, footer, className }: OverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  const isSheet = variant === 'sheet';

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cn('fixed inset-0 z-50 flex', isSheet ? 'justify-end' : 'items-center justify-center p-4')}>
          <motion.div
            className="absolute inset-0"
            // Animate the blur and tint themselves, not opacity: Chrome can drop
            // backdrop-filter on an element whose opacity is being animated.
            initial={{ backdropFilter: 'blur(0px)', backgroundColor: 'rgba(14, 26, 20, 0)' }}
            animate={{ backdropFilter: 'blur(8px)', backgroundColor: 'rgba(14, 26, 20, 0.4)' }}
            exit={{ backdropFilter: 'blur(0px)', backgroundColor: 'rgba(14, 26, 20, 0)' }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            className={cn(
              'relative isolate flex flex-col bg-paper shadow-2xl outline-none',
              isSheet
                ? 'h-full w-full max-w-md sm:rounded-l-[2rem]'
                : 'max-h-[85vh] w-full max-w-lg rounded-[2rem]',
              className,
            )}
            initial={isSheet ? { x: '100%' } : { opacity: 0, scale: 0.94, y: 12 }}
            animate={isSheet ? { x: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isSheet ? { x: '100%' } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
          >
            <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
              <h2 className="font-display text-xl font-bold text-brand">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-black/5 transition hover:bg-black/10"
              >
                <X className="size-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
            {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
