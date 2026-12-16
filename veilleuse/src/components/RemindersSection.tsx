import { useEffect, useState } from 'preact/hooks';
import { disablePush, enablePush, pushBlocker, pushServerReady, testPush } from '../lib/push';
import { showToast, updateSettings, useAppState } from '../store';
import { Group, Row, SwitchRow } from './List';

/**
 * Rappels : une notification à l'heure du prochain repas, sur chaque téléphone qui les active.
 * Rien ne s'affiche tant que le serveur des rappels n'est pas installé dans Supabase.
 */
export function RemindersSection() {
  const { settings, sync } = useAppState();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const blocker = pushBlocker();
  useEffect(() => {
    if (blocker !== 'server') void pushServerReady().then(setReady);
  }, []);
  if (blocker === 'server' || !ready) return null;
  const family = sync.family;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error(error);
      showToast('Rappels : le serveur ne répond pas');
    } finally {
      setBusy(false);
    }
  };

  const toggle = (on: boolean) =>
    run(async () => {
      if (!on) {
        await disablePush();
        updateSettings({ pushOn: false });
        return;
      }
      if ((await enablePush(family!)) === 'denied') {
        showToast('Notifications refusées : autorisez-les dans les réglages du téléphone');
        return;
      }
      updateSettings({ pushOn: true });
      showToast('Rappels activés sur ce téléphone');
    });

  return (
    <Group title="Rappels">
      {blocker === 'install-ios' ? (
        <Row label="Notification à l'heure du repas" sub="installez d'abord l'app (Partager › Sur l'écran d'accueil)" />
      ) : blocker === 'browser' ? (
        <Row label="Notification à l'heure du repas" sub="ce navigateur ne les reçoit pas" />
      ) : !family ? (
        <Row label="Notification à l'heure du repas" sub="créez d'abord un code de partage" />
      ) : (
        <>
          <SwitchRow
            label="Notification à l'heure du repas"
            sub="même si le repas est noté sur l'autre téléphone"
            on={settings.pushOn}
            disabled={busy}
            onChange={toggle}
          />
          {settings.pushOn && (
            <Row
              label="Essayer une notification"
              onClick={() =>
                run(async () => {
                  showToast((await testPush(family)) ? 'Essai envoyé : la notification arrive' : 'Essai non remis : réactivez les rappels');
                })
              }
            />
          )}
        </>
      )}
    </Group>
  );
}
