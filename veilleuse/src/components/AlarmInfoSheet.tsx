import { formatClock } from '../lib/format';
import { isAndroid } from '../lib/platform';
import { MINUTE } from '../lib/time';
import { useAppState } from '../store';
import { Sheet } from './Sheet';

/**
 * Réveil hors iPhone : une page web ne peut pas régler l'Horloge d'Android (Chrome refuse
 * d'ouvrir le minuteur pour elle). On donne le moyen le plus court de le faire soi-même.
 */
export function AlarmInfoSheet({ at, onClose }: { at: number; onClose: () => void }) {
  const { settings } = useAppState();
  const minutes = Math.max(1, Math.round((at - Date.now()) / MINUTE));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const spoken = h ? `${h} heure${h > 1 ? 's' : ''}${m ? ` ${m}` : ''}` : `${m} minute${m > 1 ? 's' : ''}`;
  const phone = isAndroid() ? 'Android' : 'ce téléphone';

  return (
    <Sheet
      title={`Prochain repas à ${formatClock(at)}`}
      onClose={onClose}
      footer={
        <button type="button" class="action action-primary" onClick={onClose}>
          OK
        </button>
      }
    >
      <p class="guide-text">
        Sur {phone}, Nous 3 ne peut pas régler le réveil lui-même : le téléphone ne le permet pas à une app web. Le plus
        rapide :
      </p>
      <ul class="alarm-tips">
        <li>
          Dites <strong>« Ok Google, minuteur de {spoken} »</strong>
        </li>
        <li>
          Ou app <strong>Horloge</strong> › Minuteur › <strong>{`${h}:${String(m).padStart(2, '0')}`}</strong>
        </li>
      </ul>
      <p class="guide-tip">
        {settings.pushOn
          ? `Rappels activés : une notification arrivera aussi à ${formatClock(at)}.`
          : 'Pour recevoir une notification à cette heure : Réglages › Activer les rappels.'}
      </p>
    </Sheet>
  );
}
