import { useState } from 'preact/hooks';
import { formatClock, formatRelativeDay, formatSpan } from '../lib/format';
import { MINUTE } from '../lib/time';
import type { Sleep } from '../model';
import { deleteSleep, saveSleep } from '../store';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

type Edge = 'start' | 'end';

const SHIFTS_MIN = [-15, -5, 5, 15];
const pad = (n: number) => String(n).padStart(2, '0');

/** « 07:35 » tapé dans le sélecteur natif → même jour que `base` ; dans le futur, c'était la veille. */
function atClock(base: number, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d.getTime() > Date.now() ? d.getTime() - 24 * 60 * MINUTE : d.getTime();
}

/**
 * Corriger un dodo. Deux cartes, « S'endort » et « Se réveille » : on touche celle à corriger,
 * et une seule rangée de boutons (−15, −5, +5, +15 min, ou l'heure exacte) agit sur elle.
 */
export function SleepSheet({ sleep, onClose }: { sleep: Sleep; onClose: () => void }) {
  const [at, setAt] = useState(sleep.at);
  const [endAt, setEndAt] = useState(sleep.endAt);
  const [edge, setEdge] = useState<Edge>('start');
  const asleep = endAt === null;
  const value = edge === 'start' || asleep ? at : endAt;

  // L'endormissement reste avant le réveil (et avant maintenant), le réveil après l'endormissement.
  const set = (ts: number) => {
    if (edge === 'start' || asleep) setAt(Math.min(ts, (endAt ?? Date.now()) - MINUTE));
    else setEndAt(Math.min(Math.max(ts, at + MINUTE), Date.now()));
  };

  const card = (which: Edge) => {
    const time = which === 'start' ? at : endAt;
    const selected = which === edge && !(which === 'end' && asleep);
    return (
      <button
        type="button"
        class={`sleep-edge${selected ? ' on' : ''}`}
        aria-pressed={selected}
        disabled={which === 'end' && asleep}
        onClick={() => setEdge(which)}
      >
        <span class="sleep-edge-label">{which === 'start' ? '😴 S’endort' : '☀️ Se réveille'}</span>
        <strong>{time === null ? '…' : formatClock(time)}</strong>
        <small>{time === null ? 'dort encore' : formatRelativeDay(time)}</small>
      </button>
    );
  };

  return (
    <Sheet
      title="Dodo"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            class="action action-danger"
            onClick={() => {
              deleteSleep(sleep);
              onClose();
            }}
          >
            <Icon name="trash" size={22} />
            Supprimer
          </button>
          <button
            type="button"
            class="action action-primary"
            onClick={() => {
              saveSleep({ ...sleep, at, endAt });
              onClose();
            }}
          >
            <Icon name="check" size={22} />
            Enregistrer
          </button>
        </>
      }
    >
      <div class="sleep-edges">
        {card('start')}
        <span class="sleep-edges-duration">
          {formatSpan((endAt ?? Date.now()) - at)}
          {asleep && <small>en cours</small>}
        </span>
        {card('end')}
      </div>

      <p class="sleep-adjust-label">
        Corriger <strong>{edge === 'start' || asleep ? 'l’endormissement' : 'le réveil'}</strong>
      </p>
      <div class="sleep-adjust" role="group" aria-label={edge === 'start' || asleep ? 'Corriger l’endormissement' : 'Corriger le réveil'}>
        {SHIFTS_MIN.map((m) => (
          <button type="button" key={m} class="chip-mini" onClick={() => set(value + m * MINUTE)}>
            {m < 0 ? `−${-m}` : `+${m}`} min
          </button>
        ))}
        <label class="chip-mini chip-clock">
          Heure…
          <input
            type="time"
            value={`${pad(new Date(value).getHours())}:${pad(new Date(value).getMinutes())}`}
            aria-label="Heure exacte"
            onChange={(e) => e.currentTarget.value && set(atClock(value, e.currentTarget.value))}
          />
        </label>
      </div>
    </Sheet>
  );
}
