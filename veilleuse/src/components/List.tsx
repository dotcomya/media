import type { ComponentChildren } from 'preact';
import { formatClock, formatRelativeDay } from '../lib/format';
import { MINUTE, startOfDay } from '../lib/time';
import { Icon, type IconName } from './Icon';

// Briques communes des fiches : des groupes de lignes « libellé ··· valeur », comme les réglages
// d'un téléphone. Une ligne = une information ou une action, sans phrase d'explication autour.

export function Group({ title, aside, children }: { title?: string; aside?: ComponentChildren; children: ComponentChildren }) {
  return (
    <section class="group">
      {(title || aside) && (
        <header class="group-head">
          {title && <h3>{title}</h3>}
          {aside && <span class="group-aside">{aside}</span>}
        </header>
      )}
      <div class="group-rows">{children}</div>
    </section>
  );
}

interface RowProps {
  label: ComponentChildren;
  /** Petite ligne sous le libellé (état, précision). */
  sub?: ComponentChildren;
  icon?: IconName;
  children?: ComponentChildren;
  /** Ligne-bouton (sinon simple ligne avec son contrôle à droite). */
  onClick?: () => void;
  /** Lien (téléchargement, autre page). */
  href?: string;
  chevron?: boolean;
  danger?: boolean;
  ariaLabel?: string;
  expanded?: boolean;
  disabled?: boolean;
}

export function Row({ label, sub, icon, children, onClick, href, chevron, danger, ariaLabel, expanded, disabled }: RowProps) {
  const inner = (
    <>
      {icon && <Icon name={icon} size={20} />}
      <span class="row-text">
        <span class="row-label">{label}</span>
        {sub && <small class="row-sub">{sub}</small>}
      </span>
      {children && <span class="row-end">{children}</span>}
      {chevron && <Icon name="next" size={16} />}
    </>
  );
  const cls = `row${onClick || href ? ' row-tap' : ''}${danger ? ' row-danger' : ''}`;
  if (href) {
    return (
      <a class={cls} href={href} aria-label={ariaLabel} onClick={onClick}>
        {inner}
      </a>
    );
  }
  if (onClick) {
    return (
      <button type="button" class={cls} aria-label={ariaLabel} aria-expanded={expanded} disabled={disabled} onClick={onClick}>
        {inner}
      </button>
    );
  }
  return <div class={cls}>{inner}</div>;
}

/** Interrupteur oui / non (toute la ligne le bascule). */
export function SwitchRow({ label, sub, on, onChange, disabled }: { label: string; sub?: ComponentChildren; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" class="row row-tap" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}>
      <span class="row-text">
        <span class="row-label">{label}</span>
        {sub && <small class="row-sub">{sub}</small>}
      </span>
      <span class={`switch${on ? ' on' : ''}`} aria-hidden="true" />
    </button>
  );
}

/** Deux ou trois choix côte à côte (Fille / Garçon, Sombre / Clair). */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T | null; options: { value: T; label: ComponentChildren }[]; onChange: (v: T) => void; label: string }) {
  return (
    <span class="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} class={o.value === value ? 'on' : undefined} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </span>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** « 07:35 » choisi dans le sélecteur natif → même jour que `base` ; dans le futur, c'était la veille. */
export function atClock(base: number, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d.getTime() > Date.now() ? d.getTime() - 24 * 60 * MINUTE : d.getTime();
}

interface StepperProps {
  label: ComponentChildren;
  value: number;
  onChange: (ts: number) => void;
  /** Bornes (ms) : pas avant / pas après. */
  min?: number;
  max?: number;
  step?: number;
  /** Nom lu par les lecteurs d'écran (« S'endort »…). */
  name: string;
}

/**
 * Une heure à corriger, sur une seule ligne : − 5 min, l'heure (la toucher ouvre le sélecteur
 * du téléphone), + 5 min. « hier » s'affiche si ce n'est pas aujourd'hui.
 */
export function TimeStepper({ label, value, onChange, min = -Infinity, max = Date.now(), step = 5, name }: StepperProps) {
  const clamp = (ts: number) => Math.min(Math.max(ts, min), max);
  const d = new Date(value);
  const other = startOfDay(value) !== startOfDay(Date.now());
  return (
    <div class="row stepper">
      <span class="row-text">
        <span class="row-label">{label}</span>
      </span>
      <span class="stepper-ctrl">
        <button type="button" class="stepper-btn" aria-label={`${name} : ${step} minutes plus tôt`} disabled={value - step * MINUTE < min} onClick={() => onChange(clamp(value - step * MINUTE))}>
          −{step}
        </button>
        <label class="stepper-time">
          <strong>{formatClock(value)}</strong>
          {other && <small>{formatRelativeDay(value)}</small>}
          <input
            type="time"
            value={`${pad(d.getHours())}:${pad(d.getMinutes())}`}
            aria-label={`${name} : heure exacte`}
            onChange={(e) => e.currentTarget.value && onChange(clamp(atClock(value, e.currentTarget.value)))}
          />
        </label>
        <button type="button" class="stepper-btn" aria-label={`${name} : ${step} minutes plus tard`} disabled={value + step * MINUTE > max} onClick={() => onChange(clamp(value + step * MINUTE))}>
          +{step}
        </button>
      </span>
    </div>
  );
}
