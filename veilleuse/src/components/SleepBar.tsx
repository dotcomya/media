import { useNow } from '../hooks';
import { formatClock, formatSpan } from '../lib/format';
import { awakeSince, sleepInDay } from '../lib/summary';
import { MINUTE, startOfDay } from '../lib/time';
import { currentSleep, endSleep, startSleep, useAppState } from '../store';

/**
 * Dodo en un appui : « S'endort » quand bébé s'endort, « Se réveille » à son réveil.
 * À gauche, depuis combien de temps bébé dort ou est éveillé, et le dodo du jour.
 */
export function SleepBar() {
  const { sleeps } = useAppState();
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
      <button type="button" class="sleepbar-btn" onClick={() => (current ? endSleep() : startSleep())}>
        {current ? 'Se réveille' : 'S’endort'}
      </button>
    </section>
  );
}
