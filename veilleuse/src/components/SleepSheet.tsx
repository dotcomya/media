import { useState } from 'preact/hooks';
import { formatSpan } from '../lib/format';
import { MINUTE } from '../lib/time';
import type { Sleep } from '../model';
import { deleteSleep, saveSleep } from '../store';
import { Icon } from './Icon';
import { Row, TimeStepper } from './List';
import { Sheet } from './Sheet';

/** Corriger un dodo : deux lignes, « S'endort » et « Se réveille », chacune −5 / heure / +5. */
export function SleepSheet({ sleep, onClose }: { sleep: Sleep; onClose: () => void }) {
  const [at, setAt] = useState(sleep.at);
  const [endAt, setEndAt] = useState(sleep.endAt);

  return (
    <Sheet
      title={`Dodo · ${formatSpan((endAt ?? Date.now()) - at)}`}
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
