import { useEffect, useState } from 'preact/hooks';
import { useNow } from '../hooks';
import { formatClock, formatSpan, formatStopwatch } from '../lib/format';
import { awakeSince } from '../lib/summary';
import { HOUR, MINUTE } from '../lib/time';
import { currentSleep, endSleep, shiftSleep, startSleep, useAppState } from '../store';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { SleepSheet } from './SleepSheet';
import { TimeChips } from './TimeChips';

/** Décalages proposés juste après « Se réveille », quand on a touché le bouton un peu tard. */
const SHIFTS_MIN = [5, 10, 15, 30];
const SHOW_SHIFTS_MS = 8_000;

interface JustWoke {
  id: string;
  /** Heure de l'appui : « il y a 10 min » part de là. */
  base: number;
  minutes: number;
}

/** Début du dodo, réglé comme celui d'une tétée (−5, −15, −30 min…) ; ou un dodo déjà fini. */
function StartSheet({ value, onChange, onClose, onPast }: { value: number; onChange: (ts: number) => void; onClose: () => void; onPast?: () => void }) {
  return (
    <Sheet
      title="Début du dodo"
      onClose={onClose}
      footer={
        <>
          {onPast && (
            <button type="button" class="action" onClick={onPast}>
              Dodo déjà fini…
            </button>
          )}
          <button type="button" class="action action-primary" onClick={onClose}>
            <Icon name="check" size={22} />
            OK
          </button>
        </>
      }
    >
      <TimeChips label="Endormissement" value={value} onChange={onChange} />
    </Sheet>
  );
}

/**
 * Le dodo, dans sa zone à part, sous les repas. Comme une tétée : on choisit le début
 * (« Maintenant » ou plus tôt), « S'endort » lance le chrono, « Se réveille » l'arrête.
 * Un dodo déjà fini se note après coup depuis « Début ».
 */
export function SleepZone() {
  const { sleeps } = useAppState();
  // Début choisi avant « S'endort » ; null = maintenant.
  const [startAt, setStartAt] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'start' | 'past' | null>(null);
  const [woke, setWoke] = useState<JustWoke | null>(null);
  useEffect(() => {
    if (!woke) return;
    const timer = setTimeout(() => setWoke(null), SHOW_SHIFTS_MS);
    return () => clearTimeout(timer);
  }, [woke]);
  const current = currentSleep(sleeps);
  useNow(current ? 1000 : 30_000); // le chrono avance à la seconde pendant le dodo
  const now = Date.now();

  if (current) {
    return (
      <section class="sleep-zone is-asleep" aria-label="Dodo en cours">
        <button type="button" class="when sleep-when" aria-label={`Début du dodo : ${formatClock(current.at)}`} onClick={() => setSheet('start')}>
          <small>Depuis</small>
          <strong>{formatClock(current.at)}</strong>
        </button>
        <span class="sleep-clock" role="timer">
          <span class="emoji" aria-hidden="true">
            😴
          </span>
          {formatStopwatch(now - current.at)}
        </span>
        <button
          type="button"
          class="sleep-btn"
          onClick={() => {
            const base = Date.now();
            setWoke(endSleep(base) ? { id: current.id, base, minutes: 0 } : null);
          }}
        >
          Se réveille
        </button>
        {sheet === 'start' && (
          <StartSheet value={current.at} onChange={(ts) => shiftSleep(current.id, 'start', ts)} onClose={() => setSheet(null)} />
        )}
      </section>
    );
  }

  const awake = awakeSince(sleeps);
  return (
    <section class="sleep-zone" aria-label="Dodo et éveil">
      {woke ? (
        <div class="sleep-shift" role="group" aria-label="Réveil il y a">
          <span>☀️ réveil il y a</span>
          {SHIFTS_MIN.map((m) => (
            <button
              type="button"
              key={m}
              class={`chip-mini${woke.minutes === m ? ' on' : ''}`}
              aria-pressed={woke.minutes === m}
              aria-label={`${m} min`}
              onClick={() => {
                // Absolu, depuis l'appui ; retoucher le même décalage revient à l'heure de l'appui.
                const minutes = woke.minutes === m ? 0 : m;
                setWoke({ ...woke, minutes });
                shiftSleep(woke.id, 'end', woke.base - minutes * MINUTE);
              }}
            >
              {m}
            </button>
          ))}
          <span>min</span>
        </div>
      ) : (
        <>
          <span class="sleep-state">
            <span class="emoji" aria-hidden="true">
              ☀️
            </span>
            <span class="sleep-state-text">
              <small>Éveil</small>
              {awake !== null && <strong>{formatSpan(now - awake)}</strong>}
            </span>
          </span>
          <button type="button" class={`when sleep-when${startAt === null ? '' : ' is-set'}`} onClick={() => setSheet('start')}>
            <small>Début</small>
            <strong>{startAt === null ? 'Maintenant' : formatClock(startAt)}</strong>
          </button>
          <button
            type="button"
            class="sleep-btn"
            onClick={() => {
              startSleep(startAt ?? Date.now());
              setStartAt(null);
            }}
          >
            S’endort
          </button>
        </>
      )}
      {sheet === 'start' && (
        <StartSheet
          value={startAt ?? now}
          onChange={(ts) => setStartAt(Date.now() - ts < MINUTE ? null : ts)}
          onClose={() => setSheet(null)}
          onPast={() => setSheet('past')}
        />
      )}
      {sheet === 'past' && (
        <SleepSheet
          sleep={null}
          start={startAt ?? now - HOUR}
          onClose={() => {
            setSheet(null);
            setStartAt(null);
          }}
        />
      )}
    </section>
  );
}
