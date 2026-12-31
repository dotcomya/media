// Feuille modale. Elle suit le doigt au pixel près, se ferme sur la distance ou
// sur l'élan, revient sinon. Sur grand écran, c'est une boîte centrée.
// Le focus entre, reste, et retourne d'où il venait. Échap ferme.

import { animate, motion, useDragControls, useMotionValue, type PanInfo } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { project, SPRING, TWEEN } from '../motion';
import { useWide } from './useWide';
import { IconButton } from './Button';

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(onClose: () => void, initial?: string) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = ref.current;
    const target = initial ? panel?.querySelector<HTMLElement>(initial) : panel;
    target?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        return close.current();
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const [a, b] = [items[0], items[items.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey && (at === a || at === panel)) {
        e.preventDefault();
        b.focus();
      } else if (!e.shiftKey && at === b) {
        e.preventDefault();
        a.focus();
      }
    };
    panel?.addEventListener('keydown', onKey);
    return () => {
      panel?.removeEventListener('keydown', onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);
  return ref;
}

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  tall?: boolean;
}

export function Sheet({ title, onClose, children, footer, tall }: Props) {
  const wide = useWide();
  const ref = useFocusTrap(onClose);
  const drag = useDragControls();
  const y = useMotionValue(0);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const h = ref.current?.offsetHeight ?? 400;
    if (info.offset.y + project(info.velocity.y) > h * 0.45) onClose();
    else animate(y, 0, { ...SPRING.sheet, velocity: info.velocity.y });
  };

  return (
    <div className="sheet-layer">
      <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={TWEEN.base} onClick={onClose} />
      <motion.div
        ref={ref}
        className={`sheet${tall ? ' is-tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={wide ? undefined : { y }}
        initial={wide ? { opacity: 0, scale: 0.97 } : { y: '100%' }}
        animate={wide ? { opacity: 1, scale: 1 } : { y: 0 }}
        exit={wide ? { opacity: 0, scale: 0.98 } : { y: '100%' }}
        transition={wide ? TWEEN.base : SPRING.sheet}
        drag={wide ? false : 'y'}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.06, bottom: 1 }}
        dragMomentum={false}
        onDragEnd={onDragEnd}
      >
        <div className="sheet-head" onPointerDown={(e) => !wide && !(e.target as HTMLElement).closest('button') && drag.start(e)}>
          <span className="grab" aria-hidden="true" />
          <h2>{title}</h2>
          <IconButton icon="close" label="Fermer" onClick={onClose} className="is-flat" />
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </motion.div>
    </div>
  );
}
