import { useState } from 'preact/hooks';
import { formatClock, formatSpan } from '../lib/format';
import type { Sleep } from '../model';
import { deleteSleep, saveSleep } from '../store';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { TimeChips } from './TimeChips';

/** Corriger un dodo : l'heure d'endormissement, celle du réveil, ou le supprimer. */
export function SleepSheet({ sleep, onClose }: { sleep: Sleep; onClose: () => void }) {
  const [at, setAt] = useState(sleep.at);
  const [endAt, setEndAt] = useState(sleep.endAt);
  const invalid = endAt !== null && endAt <= at;

  return (
    <Sheet
      title={`Dodo de ${formatClock(sleep.at)}`}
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
            disabled={invalid}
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
      <TimeChips label="Endormissement" value={at} onChange={setAt} />
      {endAt !== null ? (
        <TimeChips label="Réveil" value={endAt} onChange={setEndAt} />
      ) : (
        <p class="hint">Dodo en cours : touchez « Se réveille » en bas de l'écran au réveil.</p>
      )}
      {invalid ? (
        <p class="hint">Le réveil doit venir après l'endormissement.</p>
      ) : (
        endAt !== null && <p class="hint">Durée : {formatSpan(endAt - at)}.</p>
      )}
    </Sheet>
  );
}
