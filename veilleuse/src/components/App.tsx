import { useEffect, useState } from 'preact/hooks';
import { refreshPush } from '../lib/push';
import { clearInvite, inviteFrom } from '../lib/invite';
import { syncAvailable } from '../sync/remote';
import { useAppState } from '../store';
import { DayPage } from './DayPage';
import { DemoBanner } from './DemoBanner';
import { JoinSheet } from './JoinSheet';
import { SettingsSheet } from './SettingsSheet';
import { WeekSheet } from './WeekSheet';
import { WeightSheet } from './WeightSheet';

export function App() {
  const { ready, settings, sync } = useAppState();
  // Rappels activés : le serveur doit savoir à quel carnet ce téléphone appartient (il a pu en changer).
  useEffect(() => {
    if (ready && settings.pushOn && sync.family) void refreshPush(sync.family).catch(() => {});
  }, [ready, sync.family]);
  const [sheet, setSheet] = useState<'settings' | 'week' | 'weight' | null>(null);
  // Ouverte depuis le lien d'invitation de l'autre parent : on propose de rejoindre son carnet.
  const [invite, setInvite] = useState(() => (syncAvailable ? inviteFrom(location.hash) : null));

  // Tant que la base n'est pas lue, on n'affiche que le fond : pas de flash, pas de liste vide trompeuse.
  if (!ready) return <div class="app" />;

  return (
    <div class="app">
      {import.meta.env.VITE_DEMO && <DemoBanner />}
      <main class="screen">
        <DayPage
          onOpenSettings={() => setSheet('settings')}
          onOpenWeek={() => setSheet('week')}
          onOpenWeight={() => setSheet('weight')}
        />
      </main>
      {sheet === 'settings' && (
        <SettingsSheet onClose={() => setSheet(null)} onOpenWeek={() => setSheet('week')} onOpenWeight={() => setSheet('weight')} />
      )}
      {sheet === 'week' && <WeekSheet onClose={() => setSheet(null)} />}
      {invite && (
        <JoinSheet
          code={invite}
          onClose={() => {
            clearInvite();
            setInvite(null);
          }}
        />
      )}
      {sheet === 'weight' && <WeightSheet onClose={() => setSheet(null)} />}
    </div>
  );
}
