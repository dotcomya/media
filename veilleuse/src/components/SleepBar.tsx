import { useEffect, useState } from 'preact/hooks';
import { useNow } from '../hooks';
import { formatClock, formatSpan } from '../lib/format';
import { awakeSince, sleepInDay } from '../lib/summary';
import { MINUTE, startOfDay } from '../lib/time';
import { currentSleep, endSleep, shiftSleep, startSleep, useAppState } from '../store';

/** Décalages proposés juste après l'appui, quand on a touché le bouton un peu tard. */
const SHIFTS_MIN = [5, 10, 15, 30];
const SHOW_SHIFTS_MS = 30_000;

interface JustTapped {
  edge: 'start' | 'end';
  id: string;
  /** Heure de l'appui : « il y a 10 min » part de là. */
  base: number;
  minutes: number;
}

/**
 * Dodo en un appui : « S'endort » quand bébé s'endort, « Se réveille » à son réveil.
 * À gauche, depuis combien de temps bébé dort ou est éveillé, et le dodo du jour.
 * Juste après l'appui, « Il y a 5 · 10 · 15 · 30 min » rattrape un appui tardif.
 */
export function SleepBar() {
  const { sleeps } = useAppState();
  const [tapped, setTapped] = useState<JustTapped | null>(null);
  useEffect(() => {
    if (!tapped) return;
    const timer = setTimeout(() => setTapped(null), SHOW_SHIFTS_MS);
    return () => clearTimeout(timer);
  }, [tapped]);
  useNow(30_000); // rafraîchit l'affichage ; l'heure lue est toujours la vraie
  const now = Date.now();
  const current = currentSleep(sleeps);
  const awake = current ? null : awakeSince(sleeps);
  const today = sleepInDay(sleeps, startOfDay(now), now);

  const title = current ? `Dodo · ${formatSpan(now - current.at)}` : awake !== null ? `Éveil · ${formatSpan(now - awake)}` : 'Éveil';
  const detail = current
    ? // Le total du jour n'apprend rien tant qu'il se résume au dodo en cours.
      `depuis ${formatClock(current.at)}${today - (now - Math.max(current.at, startOfDay(now))) >= MINUTE ? ` · ${formatSpan(today)} aujourd'hui` : ''}`
    : today
      ? `${formatSpan(today)} de dodo aujourd'hui`
      : 'Un appui quand bébé s’endort';

  return (
    <section class={`sleepbar${current ? ' is-asleep' : ''}`} aria-label="Dodo et éveil">
      <span class="sleepbar-state">
        <span class="emoji" aria-hidden="true">
          {current ? '😴' : '☀️'}
        </span>
        <span class="sleepbar-text">
          <strong>{title}</strong>
          <small>{detail}</small>
        </span>
      </span>
      <button
        type="button"
        class="sleepbar-btn"
        onClick={() => {
          const base = Date.now();
          if (current) {
            endSleep(base);
            setTapped({ edge: 'end', id: current.id, base, minutes: 0 });
          } else {
            setTapped({ edge: 'start', id: startSleep(base).id, base, minutes: 0 });
          }
        }}
      >
        {current ? 'Se réveille' : 'S’endort'}
      </button>
      {tapped && (
        <div class="sleep-shift" role="group" aria-label={tapped.edge === 'start' ? 'Endormissement il y a' : 'Réveil il y a'}>
          <span>Il y a</span>
          {SHIFTS_MIN.map((m) => (
            <button
              type="button"
              key={m}
              class={`chip-mini${tapped.minutes === m ? ' on' : ''}`}
              aria-pressed={tapped.minutes === m}
              onClick={() => {
                // Absolu, depuis l'appui ; retoucher le même décalage revient à l'heure de l'appui.
                const minutes = tapped.minutes === m ? 0 : m;
                setTapped({ ...tapped, minutes });
                shiftSleep(tapped.id, tapped.edge, tapped.base - minutes * MINUTE);
              }}
            >
              {m} min
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
