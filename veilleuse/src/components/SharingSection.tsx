import { useState } from 'preact/hooks';
import { formatClock } from '../lib/format';
import { clearInvite, inviteFrom, inviteUrl } from '../lib/invite';
import { shareText } from '../lib/share';
import { joinFamily, leaveFamily, syncNow } from '../sync/engine';
import { newFamilyCode, normalizeFamilyCode } from '../sync/merge';
import { syncAvailable } from '../sync/remote';
import { showToast, useAppState } from '../store';
import { InviteQr } from './InviteQr';
import { Group, Row } from './List';

const STATUS: Record<string, string> = {
  syncing: 'synchronisation…',
  offline: 'hors ligne',
  error: 'serveur injoignable',
};

/** Partager le suivi avec l'autre parent : un code famille, et les deux téléphones voient les mêmes lignes. */
export function SharingSection() {
  const { sync, profile } = useAppState();
  const [joining, setJoining] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [code, setCode] = useState('');
  // Le code tapé, ou le lien d'invitation collé tel quel.
  const valid = normalizeFamilyCode(code) ?? inviteFrom(code.slice(code.indexOf('#')));
  if (!syncAvailable) return null;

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

  const status = sync.status === 'ok' && sync.lastSyncAt ? `à jour ${formatClock(sync.lastSyncAt)}` : (STATUS[sync.status] ?? '');

  return (
    <Group title="À deux" aside={sync.family ? status : undefined}>
      {sync.family ? (
        <>
          <Row icon="share" label="Inviter l'autre parent" onClick={() => invite(sync.family!)} chevron />
          <Row label="QR code" sub="à viser avec l'autre téléphone" expanded={showQr} onClick={() => setShowQr(!showQr)} chevron />
          {showQr && (
            <div class="row row-qr">
              <InviteQr url={inviteUrl(sync.family)} />
            </div>
          )}
          <Row
            label="Synchroniser maintenant"
            sub={
              <>
                code <span class="family-code">{sync.family}</span>
              </>
            }
            onClick={() => void syncNow()}
          />
          <Row label="Arrêter le partage ici" danger onClick={() => void leaveFamily()} />
        </>
      ) : (
        <>
          <Row label="Créer un code de partage" sub="maman et papa voient les mêmes lignes" onClick={() => void start(newFamilyCode())} chevron />
          {joining ? (
            <div class="row join-row">
              <input
                id="family-code"
                class="row-input"
                type="text"
                value={code}
                placeholder="Code ou lien reçu"
                autocomplete="off"
                autocapitalize="characters"
                spellcheck={false}
                aria-label="Code reçu"
                onInput={(e) => setCode(e.currentTarget.value)}
              />
              <button type="button" class="row-btn" disabled={!valid} onClick={() => valid && void start(valid)}>
                Rejoindre
              </button>
            </div>
          ) : (
            <Row label="J'ai reçu un code" onClick={() => setJoining(true)} chevron />
          )}
        </>
      )}
    </Group>
  );
}
