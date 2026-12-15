import { useState } from 'preact/hooks';
import { formatClock } from '../lib/format';
import { clearInvite, inviteFrom, inviteUrl } from '../lib/invite';
import { shareText } from '../lib/share';
import { joinFamily, leaveFamily, syncNow } from '../sync/engine';
import { newFamilyCode, normalizeFamilyCode } from '../sync/merge';
import { syncAvailable } from '../sync/remote';
import { showToast, useAppState } from '../store';
import { Icon } from './Icon';
import { InviteQr } from './InviteQr';

const STATUS: Record<string, string> = {
  syncing: 'Synchronisation…',
  offline: 'Hors ligne : les saisies partiront au retour du réseau.',
  error: 'Le serveur ne répond pas ; nouvel essai dans un instant.',
};

/** Partager le suivi avec l'autre parent : un code famille, et les deux téléphones voient les mêmes lignes. */
export function SharingSection() {
  const { sync, profile } = useAppState();
  const [joining, setJoining] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [code, setCode] = useState('');
  // Le code tapé, ou le lien d'invitation collé tel quel.
  const valid = normalizeFamilyCode(code) ?? inviteFrom(code.slice(code.indexOf('#')));

  const start = async (family: string) => {
    await joinFamily(family);
    setJoining(false);
    setCode('');
    clearInvite();
  };

  // Le lien suffit : ouvert sur l'autre téléphone (iPhone ou Android), il propose de rejoindre en un appui.
  const invite = async (family: string) => {
    const who = profile.babyName.trim() ? `de ${profile.babyName.trim()} ` : '';
    const text = `Rejoins le carnet ${who}sur Nous 3 : ${inviteUrl(family)}\n(code ${family})`;
    try {
      if ((await shareText('Nous 3', text)) === 'copied') showToast('Lien copié, prêt à envoyer');
    } catch {
      showToast('Recopiez le code affiché');
    }
  };

  return (
    <div class="field">
      <span class="field-label">Partage avec l'autre parent</span>
      {!syncAvailable ? (
        <p class="hint">
          Bientôt : maman et papa verront les mêmes lignes, chacun sur son téléphone. En attendant, tout reste sur ce téléphone.
        </p>
      ) : sync.family ? (
        <>
          <p class="family-code" aria-label="Code de partage">
            {sync.family}
          </p>
          <p class="hint">
            {sync.status === 'ok' && sync.lastSyncAt
              ? `Partagé : les deux téléphones voient les mêmes lignes. Synchronisé à ${formatClock(sync.lastSyncAt)}.`
              : (STATUS[sync.status] ?? 'Partagé : les deux téléphones voient les mêmes lignes.')}
          </p>
          <button type="button" class="action action-primary" onClick={() => invite(sync.family!)}>
            <Icon name="share" />
            Inviter l'autre parent (lien)
          </button>
          <button type="button" class="action" aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>
            {showQr ? 'Masquer le QR code' : 'Afficher le QR code'}
          </button>
          {showQr && (
            <div class="invite-qr-box">
              <InviteQr url={inviteUrl(sync.family)} />
              <p class="hint">À viser avec l'appareil photo de l'autre téléphone, puis toucher le lien qui apparaît.</p>
            </div>
          )}
          <button type="button" class="action" onClick={() => void syncNow()}>
            Synchroniser maintenant
          </button>
          <button type="button" class="action action-danger" onClick={() => void leaveFamily()}>
            Arrêter le partage sur ce téléphone
          </button>
        </>
      ) : (
        <>
          <p class="hint">Avec un code commun, maman et papa voient et complètent les mêmes lignes, chacun sur son téléphone.</p>
          <button type="button" class="action" onClick={() => void start(newFamilyCode())}>
            Créer un code de partage
          </button>
          {joining ? (
            <div class="join">
              <input
                id="family-code"
                class="input"
                type="text"
                value={code}
                placeholder="Code ou lien reçu"
                autocomplete="off"
                autocapitalize="characters"
                spellcheck={false}
                aria-label="Code reçu"
                onInput={(e) => setCode(e.currentTarget.value)}
              />
              <button type="button" class="action action-primary" disabled={!valid} onClick={() => valid && void start(valid)}>
                Rejoindre
              </button>
            </div>
          ) : (
            <button type="button" class="action" onClick={() => setJoining(true)}>
              J'ai reçu un code
            </button>
          )}
        </>
      )}
    </div>
  );
}
