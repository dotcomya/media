import { useMemo } from 'preact/hooks';
import { formatSpan } from '../lib/format';
import { formatAverage, shareText, weekSummaryText } from '../lib/share';
import { weekStats, type DayStats } from '../lib/summary';
import { HOUR, startOfDay } from '../lib/time';
import { TAGS, type Tag } from '../model';
import { showToast, useAppState } from '../store';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Emoji } from './Tag';

const shortDay = (ts: number) =>
  new Date(ts).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace(/^./, (c) => c.toUpperCase());

/** Un nombre et, dessous, une fine barre proportionnelle au maximum de la colonne (piste : 70 % de la case). */
function Cell({ value, max, label }: { value: number; max: number; label?: string }) {
  return (
    <span class="week-cell">
      <span>{label ?? value}</span>
      <i style={{ width: `${max ? (value / max) * 70 : 0}%` }} />
    </span>
  );
}

/** Les 7 derniers jours, pour les rendez-vous : moyennes, pauses entre repas, et le détail jour par jour. */
export function WeekSheet({ onClose }: { onClose: () => void }) {
  const { entries, profile, sleeps } = useAppState();
  const today = startOfDay(Date.now());
  const { days, average, sleepAverage, gaps } = useMemo(() => weekStats(entries, today, sleeps), [entries, today, sleeps]);
  const withMilk = days.some((d) => d.ml > 0);
  const withSleep = days.some((d) => d.sleepMs > 0);
  const maxSleep = Math.max(0, ...days.map((d) => d.sleepMs));
  const max = (pick: (d: DayStats) => number) => Math.max(0, ...days.map(pick));
  const maxima = Object.fromEntries(TAGS.map((tag) => [tag, max((d) => d.counts[tag])])) as Record<Tag, number>;
  const maxMl = max((d) => d.ml);

  const send = async () => {
    try {
      const text = weekSummaryText(entries, today, profile.babyName.trim(), sleeps);
      if ((await shareText('Bilan des 7 derniers jours', text)) === 'copied') showToast('Bilan copié, prêt à coller');
    } catch {
      showToast('Partage indisponible');
    }
  };

  return (
    <Sheet
      title="7 derniers jours"
      onClose={onClose}
      footer={
        <button type="button" class="action action-primary" onClick={send}>
          <Icon name="share" size={20} />
          Envoyer au pédiatre
        </button>
      }
    >
      {average || sleepAverage !== null ? (
        <>
          <p class="field-label">Par jour en moyenne</p>
          <div class="kpis">
            {average && (
              <>
                <span class="kpi">
                  <strong>{formatAverage(average.meals)}</strong>
                  repas
                </span>
                {withMilk && (
                  <span class="kpi">
                    <strong>{Math.round(average.ml)}</strong>
                    ml de lait
                  </span>
                )}
                <span class="kpi">
                  <strong>{formatAverage(average.pee)}</strong>
                  pipis
                </span>
                <span class="kpi">
                  <strong>{formatAverage(average.poop)}</strong>
                  cacas
                </span>
              </>
            )}
            {sleepAverage !== null && (
              <span class="kpi">
                <strong>{formatAverage(sleepAverage / HOUR)}</strong>
                h de dodo
              </span>
            )}
          </div>
        </>
      ) : (
        <p class="hint">Les moyennes apparaîtront après une première journée complète.</p>
      )}
      {gaps && (
        <p class="week-gaps">
          Entre deux repas : <strong>{formatSpan(gaps.mean)}</strong> en moyenne,{' '}
          <strong>{formatSpan(gaps.longest)}</strong> au plus long.
        </p>
      )}

      <div
        class="week"
        style={{ '--cols': 4 + Number(withMilk) + Number(withSleep) }}
        role="table"
        aria-label="Détail des 7 derniers jours"
      >
        <div class="week-row week-head" role="row">
          <span role="columnheader">Jour</span>
          {TAGS.map((tag) => [
            <span role="columnheader" key={tag}>
              <Emoji tag={tag} size={15} />
            </span>,
            tag === 'bottle' && withMilk && (
              <span role="columnheader" key="ml">
                ml
              </span>
            ),
          ])}
          {withSleep && (
            <span role="columnheader" aria-label="Dodo, en heures">
              😴 h
            </span>
          )}
        </div>
        {days.map((d, i) => (
          <div class={`week-row${d.total || d.sleepMs ? '' : ' is-empty'}`} role="row" key={d.day}>
            <span role="cell" class="week-day">
              {i === 0 ? 'Auj.' : shortDay(d.day)}
              {i === 0 && <small>en cours</small>}
            </span>
            {TAGS.map((tag) => [
              <span role="cell" key={tag}>
                {d.total ? <Cell value={d.counts[tag]} max={maxima[tag]} /> : '—'}
              </span>,
              tag === 'bottle' && withMilk && (
                <span role="cell" key="ml">
                  {d.total ? <Cell value={d.ml} max={maxMl} /> : '—'}
                </span>
              ),
            ])}
            {withSleep && (
              <span role="cell">
                {d.sleepMs ? <Cell value={d.sleepMs} max={maxSleep} label={formatAverage(d.sleepMs / HOUR)} /> : '—'}
              </span>
            )}
          </div>
        ))}
      </div>
      <p class="hint">Les moyennes ne comptent que les journées terminées où quelque chose a été noté.</p>
    </Sheet>
  );
}
