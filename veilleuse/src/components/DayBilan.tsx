import { formatSpan } from '../lib/format';
import { plural } from '../lib/share';
import type { DayStats } from '../lib/summary';
import { TAGS, TAG_LABELS } from '../model';
import { Icon } from './Icon';
import { Emoji } from './Tag';

/** Dodo du jour en bref : « 9h10 », « 45min », « 0 ». */
function shortSleep(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return m ? `${m}min` : '0';
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

/** Le bilan du jour affiché, d'un coup d'œil (repas, couches, dodo) ; un appui ouvre les 7 derniers jours. */
export function DayBilan({ stats, onOpen }: { stats: DayStats; onOpen: () => void }) {
  const spoken = [
    ...TAGS.map((tag) => plural(stats.counts[tag], TAG_LABELS[tag].toLowerCase())),
    stats.sleepMs ? `${formatSpan(stats.sleepMs)} de dodo` : 'pas de dodo noté',
  ].join(', ');
  return (
    <button type="button" class="bilan" aria-label={`Bilan : ${spoken}. Voir les 7 derniers jours`} onClick={onOpen}>
      {TAGS.map((tag) => (
        <span key={tag} class={`bilan-item${stats.counts[tag] ? '' : ' is-zero'}`} aria-hidden="true">
          <Emoji tag={tag} size={14} />
          {stats.counts[tag]}
          {tag === 'bottle' && stats.ml > 0 && <small>{stats.ml} ml</small>}
        </span>
      ))}
      <span class={`bilan-item bilan-sleep${stats.sleepMs ? '' : ' is-zero'}`} aria-hidden="true">
        <span class="emoji" style={{ fontSize: '14px' }}>
          😴
        </span>
        {shortSleep(stats.sleepMs)}
      </span>
      <Icon name="next" size={14} />
    </button>
  );
}
