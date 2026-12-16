import { useEffect, useState } from 'preact/hooks';
import { formatClock, formatStopwatch } from '../lib/format';
import { HOUR } from '../lib/time';
import type { ActiveFeed, Entry } from '../model';
import { cancelFeed, finishFeed, setFeedSides } from '../store';
import { Icon } from './Icon';
import { SidePicker } from './SidePicker';
import { Emoji } from './Tag';


/**
 * Tétée chronométrée : remplace la zone de saisie tant qu'elle dure. Le temps est calculé
 * depuis l'heure de début enregistrée : il reste juste si l'app est fermée puis rouverte.
 */
export function FeedTimer({ active, onLogged }: { active: ActiveFeed; onLogged: (entry: Entry) => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = now - active.startedAt;

  return (
    <section class="composer feed-timer" aria-label="Tétée en cours">
      <div class="feed-timer-main">
        <div class="feed-timer-clock">
          <small>
            <Emoji tag="feed" size={15} /> Tétée depuis {formatClock(active.startedAt)}
          </small>
          <strong role="timer">{formatStopwatch(elapsed)}</strong>
        </div>
        <SidePicker sides={active.sides} onChange={setFeedSides} />
      </div>
      {elapsed > HOUR && <p class="hint feed-timer-hint">Plus d'une heure : oubli ? Terminez, puis touchez la ligne pour corriger la durée.</p>}
      <div class="composer-actions">
        <button type="button" class="action feed-timer-cancel" onClick={cancelFeed}>
          Annuler
        </button>
        <button
          type="button"
          class="action action-primary action-validate"
          onClick={() => {
            const entry = finishFeed();
            if (entry) onLogged(entry);
          }}
        >
          <Icon name="stop" size={20} />
          Terminer
        </button>
      </div>
    </section>
  );
}
