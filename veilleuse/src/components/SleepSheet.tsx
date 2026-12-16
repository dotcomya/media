import { useState } from 'preact/hooks';
import { formatSpan } from '../lib/format';
import { MINUTE } from '../lib/time';
import type { Sleep } from '../model';
import { addSleep, deleteSleep, saveSleep } from '../store';
import { Icon } from './Icon';
import { Row, TimeStepper } from './List';
import { Sheet } from './Sheet';

/**
 * Corriger un dodo (ou en noter un après coup, `sleep` absent) : deux lignes, « S'endort » et
 * « Se réveille », chacune −5 / heure / +5 ; la durée dans le titre.
 */
export function SleepSheet({ sleep, start, onClose }: { sleep: Sleep | null; start?: number; onClose: () => void }) {
  const [at, setAt] = useState(sleep?.at ?? start ?? Date.now() - 60 * MINUTE);
  const [endAt, setEndAt] = useState(sleep ? sleep.endAt : Date.now());

  return (
    <Sheet
      title={`Dodo · ${formatSpan((endAt ?? Date.now()) - at)}`}
      onClose={onClose}
      footer={
        <>
          {sleep ? (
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
          ) : (
            <button type="button" class="action" onClick={onClose}>
              Annuler
            </button>
          )}
          <button
            type="button"
            class="action action-primary"
            onClick={() => {
              if (sleep) saveSleep({ ...sleep, at, endAt });
              else addSleep(at, endAt ?? Date.now());
              onClose();
            }}
          >
            <Icon name="check" size={22} />
            Enregistrer
          </button>
        </>
      }
    >
      <div class="group-rows sleep-rows">
        <TimeStepper name="S’endort" label="😴 S’endort" value={at} max={(endAt ?? Date.now()) - MINUTE} onChange={setAt} />
        {endAt === null ? (
          <Row label="☀️ Se réveille">dort encore</Row>
        ) : (
          <TimeStepper name="Se réveille" label="☀️ Se réveille" value={endAt} min={at + MINUTE} onChange={setEndAt} />
        )}
      </div>
    </Sheet>
  );
}
