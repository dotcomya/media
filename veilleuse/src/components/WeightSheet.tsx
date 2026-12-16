import { useMemo, useState } from 'preact/hooks';
import { ageInWeeks, formatAge, formatKg, formatPercentile, parseDate, parseWeight, percentileOf, toDateValue } from '../lib/growth';
import { DAY, HOUR } from '../lib/time';
import type { Sex, Weight } from '../model';
import { addWeight, deleteWeight, saveWeight, useAppState } from '../store';
import { Icon } from './Icon';
import { Row } from './List';
import { BabyRows } from './SettingsSheet';
import { Sheet } from './Sheet';
import { WeightChart } from './WeightChart';

const shortDate = (ts: number) => new Date(ts).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

/** « 33e », « 1er », « < 1er », « > 99e » : le percentile en abrégé, pour la liste. */
function shortPercentile(p: number): string {
  if (p < 1) return '< 1er';
  if (p > 99) return '> 99e';
  const n = Math.round(p);
  return `${n}${n === 1 ? 'er' : 'e'}`;
}

/** Ajouter ou corriger une pesée : le poids en grand (clavier numérique), puis le jour d'un appui. */
function WeightForm({ weight, birthDate, onDone }: { weight: Weight | null; birthDate: string; onDone: () => void }) {
  const [text, setText] = useState(weight ? String(weight.grams / 1000).replace('.', ',') : '');
  const today = toDateValue(Date.now());
  const yesterday = toDateValue(Date.now() - DAY);
  const [date, setDate] = useState(weight ? toDateValue(weight.at) : today);
  const grams = parseWeight(text);
  const beforeBirth = date < birthDate;

  const save = () => {
    if (!grams || beforeBirth) return;
    const unchanged = weight && toDateValue(weight.at) === date;
    const at = unchanged ? weight.at : date === today ? Date.now() : parseDate(date) + 12 * HOUR;
    if (weight) saveWeight({ ...weight, grams, at });
    else addWeight(grams, at);
    onDone();
  };

  const other = date !== today && date !== yesterday;

  return (
    <Sheet
      title={weight ? 'Modifier la pesée' : 'Nouvelle pesée'}
      onClose={onDone}
      footer={
        <>
          {weight ? (
            <button
              type="button"
              class="action action-danger"
              onClick={() => {
                deleteWeight(weight);
                onDone();
              }}
            >
              <Icon name="trash" size={22} />
              Supprimer
            </button>
          ) : (
            <button type="button" class="action" onClick={onDone}>
              Annuler
            </button>
          )}
          <button type="button" class="action action-primary" disabled={!grams || beforeBirth} onClick={save}>
            <Icon name="check" size={22} />
            Enregistrer
          </button>
        </>
      }
    >
      <label class="weight-input">
        <input
          id="weight-kg"
          type="text"
          inputMode="decimal"
          placeholder="4,25"
          autocomplete="off"
          enterkeyhint="done"
          aria-label="Poids en kg"
          autoFocus
          value={text}
          onInput={(e) => setText(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
        <span>kg</span>
      </label>
      {text.trim() !== '' && !grams && <p class="hint weight-hint">Entre 1 et 25 kg, ou en grammes (4250).</p>}
      <div class="segmented weight-day" role="group" aria-label="Jour de la pesée">
        <button type="button" class={date === today ? 'on' : undefined} aria-pressed={date === today} onClick={() => setDate(today)}>
          Aujourd'hui
        </button>
        <button type="button" class={date === yesterday ? 'on' : undefined} aria-pressed={date === yesterday} onClick={() => setDate(yesterday)}>
          Hier
        </button>
        <label class={`weight-other${other ? ' on' : ''}`}>
          {other ? shortDate(parseDate(date)) : 'Autre date'}
          <input type="date" min={birthDate} max={today} value={date} aria-label="Date de la pesée" onChange={(e) => setDate(e.currentTarget.value || today)} />
        </label>
      </div>
      {beforeBirth && <p class="hint weight-hint">Cette date est avant la naissance.</p>}
    </Sheet>
  );
}

const SEX_CURVES: Record<Sex, string> = { girl: 'filles', boy: 'garçons' };

/** Suivi du poids sur les courbes de l'OMS : le graphique, les pesées, et « Ajouter un poids ». */
export function WeightSheet({ onClose }: { onClose: () => void }) {
  const { profile, weights } = useAppState();
  const sorted = useMemo(() => [...weights].sort((a, b) => a.at - b.at), [weights]);
  const [editing, setEditing] = useState<Weight | 'new' | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { birthDate, sex } = profile;

  if (editing && birthDate) {
    return <WeightForm weight={editing === 'new' ? null : editing} birthDate={birthDate} onDone={() => setEditing(null)} />;
  }

  const selected = sorted.find((w) => w.id === selectedId) ?? sorted[sorted.length - 1];
  const describe = (w: Weight) => {
    const weeks = ageInWeeks(birthDate!, w.at);
    return { weeks, percentile: percentileOf(sex!, weeks, w.grams / 1000) };
  };

  return (
    <Sheet
      title="Courbe de poids"
      onClose={onClose}
      footer={
        birthDate && sex ? (
          <button type="button" class="action action-primary" onClick={() => setEditing('new')}>
            <Icon name="growth" size={22} />
            Ajouter un poids
          </button>
        ) : undefined
      }
    >
      {!birthDate || !sex ? (
        <>
          <p class="guide-text">Pour les courbes de l'OMS : sa date de naissance et son sexe.</p>
          <div class="group-rows">
            <BabyRows />
          </div>
        </>
      ) : (
        <>
          {selected ? (
            <p class="weight-now">
              <strong>{formatKg(selected.grams)}</strong>
              <span>
                {formatAge(describe(selected).weeks)} · {formatPercentile(describe(selected).percentile)}
              </span>
            </p>
          ) : (
            <p class="guide-text">Ajoutez une première pesée, le poids de naissance par exemple.</p>
          )}
          <WeightChart sex={sex} birthDate={birthDate} weights={sorted} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
          <p class="who-note">OMS · {SEX_CURVES[sex]} · courbes du 3e au 97e percentile</p>

          {sorted.length > 0 && (
            <div class="group-rows weight-list" aria-label="Pesées">
              {[...sorted].reverse().map((w) => (
                <Row key={w.id} label={shortDate(w.at)} sub={formatAge(describe(w).weeks)} onClick={() => setEditing(w)}>
                  <span class="weight-kg">
                    {formatKg(w.grams)}
                    <small>{shortPercentile(describe(w).percentile)}</small>
                  </span>
                </Row>
              ))}
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}
