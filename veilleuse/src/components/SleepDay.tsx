import { useMemo } from 'preact/hooks';
import { formatClock, formatShortSpan, formatSpan } from '../lib/format';
import { plural } from '../lib/share';
import { sleepInDay, sleepsOfDay } from '../lib/summary';
import { addDays } from '../lib/time';
import type { Sleep } from '../model';
import { Icon } from './Icon';

/** Le dodo du jour en tête de l'onglet : « 😴 11h28 · 5 dodos » ; un appui ouvre les 7 derniers jours. */
export function SleepBilan({ ms, count, onOpen }: { ms: number; count: number; onOpen: () => void }) {
  const spoken = ms ? `${formatSpan(ms)} de dodo, ${plural(count, 'dodo')}` : 'pas de dodo noté';
  return (
    <button type="button" class="bilan bilan-dodo" aria-label={`Bilan : ${spoken}. Voir les 7 derniers jours`} onClick={onOpen}>
      <span class={`bilan-item bilan-sleep${ms ? '' : ' is-zero'}`} aria-hidden="true">
        <span class="emoji" style={{ fontSize: '14px' }}>
          😴
        </span>
        {formatShortSpan(ms)}
      </span>
      {count > 0 && (
        <span class="bilan-item" aria-hidden="true">
          <small>{plural(count, 'dodo')}</small>
        </span>
      )}
      <Icon name="next" size={14} />
    </button>
  );
}

const TICKS = [0, 6, 12, 18, 24];

/** La journée de minuit à minuit, les dodos en lavande : on voit d'un coup d'œil quand bébé a dormi. */
function SleepTimeline({ day, sleeps, now, isToday }: { day: number; sleeps: Sleep[]; now: number; isToday: boolean }) {
  const dayEnd = addDays(day, 1);
  // Une journée de changement d'heure dure 23 ou 25 h : on place tout en proportion.
  const at = (ts: number) => (100 * (Math.min(Math.max(ts, day), dayEnd) - day)) / (dayEnd - day);
  return (
    <div class="sleep-line" aria-hidden="true">
      <div class="sleep-track">
        {isToday && <span class="sleep-future" style={{ left: `${at(now)}%` }} />}
        {TICKS.slice(1, -1).map((h) => (
          <span key={h} class="sleep-grid" style={{ left: `${(100 * h) / 24}%` }} />
        ))}
        {sleeps.map((s) => (
          <span
            key={s.id}
            class={`sleep-block${s.endAt === null ? ' is-live' : ''}`}
            style={{ left: `${at(s.at)}%`, width: `${at(s.endAt ?? now) - at(s.at)}%` }}
          />
        ))}
        {isToday && <span class="sleep-now" style={{ left: `${at(now)}%` }} />}
      </div>
      <div class="sleep-ticks">
        {TICKS.map((h) => (
          <span key={h} style={{ left: `${(100 * h) / 24}%` }}>
            {h}h
          </span>
        ))}
      </div>
    </div>
  );
}

interface Props {
  day: number;
  sleeps: Sleep[];
  now: number;
  isToday: boolean;
  swipe: Record<string, (e: TouchEvent) => void>;
  onEdit: (sleep: Sleep) => void;
}

/**
 * L'onglet Dodo : la journée en barre de 24 h, puis les dodos du plus récent au plus ancien,
 * avec le temps d'éveil entre deux dodos. Un appui sur un dodo l'ouvre pour corriger les heures.
 */
export function SleepDay({ day, sleeps, now, isToday, swipe, onEdit }: Props) {
  const list = useMemo(() => sleepsOfDay(sleeps, day), [sleeps, day]);
  const dayEnd = addDays(day, 1);
  return (
    <>
      <div {...swipe}>
        <SleepTimeline day={day} sleeps={list} now={now} isToday={isToday} />
      </div>
      <div class="log sleep-log" {...swipe}>
        <div class="log-body">
          {list.length ? (
            list.map((sleep, i) => {
              const live = sleep.endAt === null;
              const earlier = list[i + 1];
              // Éveil entre ce dodo et le précédent (rien s'ils se chevauchent).
              const awake = earlier?.endAt != null && sleep.at > earlier.endAt ? sleep.at - earlier.endAt : 0;
              // Un dodo à cheval sur minuit garde sa durée entière (23:23 → 05:25 = 6 h 02), mais le total
              // du jour ne compte que la part entre minuit et minuit : on la montre, pour que le total se lise.
              const before = sleep.at < day;
              const after = (sleep.endAt ?? now) > dayEnd;
              const counted = formatSpan(sleepInDay([sleep], day, now));
              const note =
                before || after
                  ? `compté ce jour : ${counted}${before && after ? '' : before ? ', après minuit' : ', avant minuit'}`
                  : null;
              return [
                <button
                  type="button"
                  key={sleep.id}
                  class={`log-row sleep-row${live ? ' is-live' : ''}${note ? ' has-note' : ''}`}
                  aria-label={[
                    live
                      ? `Dort depuis ${formatClock(sleep.at)}, ${formatSpan(now - sleep.at)}`
                      : `Dodo de ${formatClock(sleep.at)} à ${formatClock(sleep.endAt as number)}, ${formatSpan((sleep.endAt as number) - sleep.at)}`,
                    note,
                  ]
                    .filter(Boolean)
                    .join(' ; ')}
                  onClick={() => onEdit(sleep)}
                >
                  <span class="sleep-range">
                    <span>
                      {sleep.at < day && <small>la veille </small>}
                      {formatClock(sleep.at)}
                    </span>
                    <span class="sleep-arrow">→</span>
                    {live ? (
                      <span class="sleep-open">maintenant</span>
                    ) : (
                      <span>
                        {formatClock(sleep.endAt as number)}
                        {(sleep.endAt as number) > dayEnd && <small> le lendemain</small>}
                      </span>
                    )}
                  </span>
                  <span class="sleep-dur">{formatSpan((sleep.endAt ?? now) - sleep.at)}</span>
                  {note && <small class="sleep-note">{note}</small>}
                </button>,
                awake > 0 && (
                  <div key={`${sleep.id}-awake`} class="wake-gap">
                    <span class="emoji" aria-hidden="true">
                      ☀️
                    </span>
                    éveil {formatSpan(awake)}
                  </div>
                ),
              ];
            })
          ) : (
            <p class="empty">{isToday ? "Aucun dodo noté pour l'instant." : 'Aucun dodo noté ce jour-là.'}</p>
          )}
        </div>
      </div>
    </>
  );
}

/** Dodo pris aujourd'hui / ce jour-là, et le nombre de dodos (pour le bilan en tête). */
export function useSleepBilan(sleeps: Sleep[], day: number, now: number) {
  return useMemo(() => ({ ms: sleepInDay(sleeps, day, Date.now()), count: sleepsOfDay(sleeps, day).length }), [sleeps, day, now]);
}
