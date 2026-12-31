// Boutons. L'appui répond tout de suite (CSS, 120 ms) ; une action qui prend du
// temps passe en attente dans le bouton même et n'en sort qu'une fois finie.

import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { SPRING, TWEEN } from '../motion';
import { toast } from '../state';
import { Icon, type IconName } from './Icon';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  kind?: 'primary' | 'accent' | 'quiet' | 'plain';
  icon?: IconName;
  pending?: boolean;
  pendingLabel?: string;
  block?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}

export function Button({ children, onClick, kind = 'primary', icon, pending, pendingLabel, block, disabled, type = 'button', className = '' }: ButtonProps) {
  return (
    <button type={type} className={`btn btn-${kind}${block ? ' btn-block' : ''} ${className}`} onClick={pending ? undefined : onClick} aria-busy={pending || undefined} aria-disabled={pending || undefined} disabled={disabled}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={pending ? 'pending' : 'idle'}
          className="btn-label"
          initial={{ opacity: 0, y: pending ? 10 : -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: pending ? -10 : 10 }}
          transition={TWEEN.base}
        >
          {pending ? <span className="spinner" aria-hidden="true" /> : icon && <Icon name={icon} size={20} />}
          <span>{pending ? (pendingLabel ?? children) : children}</span>
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function IconButton({ icon, label, onClick, pressed, filled, className = '' }: { icon: IconName; label: string; onClick: () => void; pressed?: boolean; filled?: boolean; className?: string }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} aria-pressed={pressed} onClick={onClick}>
      <Icon name={icon} size={22} filled={filled} />
    </button>
  );
}

/** Le cœur se remplit avec un petit rebond : c'est une réponse à un geste voulu. */
export function HeartButton({ on, name, onToggle, className = '' }: { on: boolean; name: string; onToggle: () => void; className?: string }) {
  return (
    <button type="button" className={`icon-btn heart ${className}`} aria-label={on ? `Retirer ${name} de ma liste` : `Ajouter ${name} à ma liste`} aria-pressed={on} onClick={onToggle}>
      <motion.span className="heart-icon" initial={false} animate={{ scale: on ? [0.8, 1] : 1 }} transition={SPRING.pop}>
        <Icon name="heart" size={22} filled={on} />
      </motion.span>
    </button>
  );
}

/** Copier : l'icône devient une coche le temps de le dire. */
export function CopyButton({ text, label, className = '' }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      toast('Copie bloquée par le navigateur : appuie longuement sur le texte pour le copier.');
    }
  };
  return (
    <button type="button" className={`copy ${className}`} onClick={copy} aria-label={done ? 'Copié' : label} data-done={done || undefined}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={done ? 'ok' : 'copy'} className="copy-icon" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={TWEEN.fast}>
          {done ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <motion.path d="M5 12.5 9.5 17 19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease: 'easeOut' }} />
            </svg>
          ) : (
            <Icon name="copy" size={20} />
          )}
        </motion.span>
      </AnimatePresence>
      <span>{done ? 'Copié' : 'Copier'}</span>
    </button>
  );
}

/** Interrupteur : le bouton s'étire sous le doigt puis se pose avec un rebond. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <motion.span className="switch-thumb" initial={false} animate={{ x: checked ? 20 : 0 }} transition={SPRING.pop} />
    </button>
  );
}
