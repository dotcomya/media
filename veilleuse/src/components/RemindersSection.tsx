import { useState } from 'preact/hooks';
import { disablePush, enablePush, pushBlocker, testPush } from '../lib/push';
import { showToast, updateSettings, useAppState } from '../store';
import { Icon } from './Icon';

/** Rappels : une notification à l'heure du prochain repas, sur chaque téléphone qui les active. */
export function RemindersSection() {
  const { settings, sync } = useAppState();
  const [busy, setBusy] = useState(false);
  const blocker = pushBlocker();
  const family = sync.family;
  if (blocker === 'server') return null;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error(error);
      showToast("Rappels : le serveur ne répond pas. Sont-ils installés dans Supabase ?");
    } finally {
      setBusy(false);
    }
  };

  const enable = () =>
    run(async () => {
      if ((await enablePush(family!)) === 'denied') {
        showToast('Notifications refusées : autorisez-les dans les réglages du téléphone');
        return;
      }
      updateSettings({ pushOn: true });
      showToast('Rappels activés sur ce téléphone');
    });

  return (
    <div class="field">
      <span class="field-label">Rappels à l'heure du repas</span>
      {blocker === 'install-ios' ? (
        <p class="hint">Sur iPhone, les notifications n'arrivent qu'à l'app installée : Safari, Partager, « Sur l'écran d'accueil », puis ouvrez Nous 3 depuis son icône.</p>
      ) : blocker === 'browser' ? (
        <p class="hint">Ce navigateur ne reçoit pas de notifications. Sur Android, utilisez Chrome.</p>
      ) : !family ? (
        <p class="hint">Les rappels passent par le carnet partagé : créez d'abord un code de partage ci-dessus.</p>
      ) : settings.pushOn ? (
        <>
          <p class="hint">
            Activés sur ce téléphone : une notification à l'heure du prochain repas, que le repas ait été noté ici ou sur
            l'autre téléphone.
          </p>
          <button
            type="button"
            class="action"
            disabled={busy}
            onClick={() =>
              run(async () => {
                showToast((await testPush(family)) ? 'Essai envoyé : la notification arrive' : "Essai non remis : réactivez les rappels");
              })
            }
          >
            <Icon name="alarm" />
            Envoyer une notification d'essai
          </button>
          <button
            type="button"
            class="action action-danger"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await disablePush();
                updateSettings({ pushOn: false });
                showToast('Rappels désactivés sur ce téléphone');
              })
            }
          >
            Désactiver les rappels ici
          </button>
        </>
      ) : (
        <>
          <button type="button" class="action action-primary" disabled={busy} onClick={enable}>
            <Icon name="alarm" />
            Activer les rappels sur ce téléphone
          </button>
          <p class="hint">Chaque parent les active sur son téléphone. Le téléphone demandera l'autorisation d'envoyer des notifications.</p>
        </>
      )}
    </div>
  );
}
