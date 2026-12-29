import { useState } from 'preact/hooks';
import { allItems } from '../db';
import { toCsv } from '../lib/csv';
import { daySummaryText, shareFile, shareText } from '../lib/share';
import { MINUTE, startOfDay } from '../lib/time';
import { formatSpan } from '../lib/format';
import { FEED_INTERVALS_MIN, SEX_LABELS, isEntry, type Entry, type Sex, type Sleep, type Weight } from '../model';
import { toDateValue } from '../lib/growth';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import { showToast, updateProfile, updateSettings, useAppState } from '../store';
import { InstallRow } from './InstallButton';
import { Group, Row, Segmented, SwitchRow } from './List';
import { RemindersSection } from './RemindersSection';
import { isAndroid, isIOS } from '../lib/platform';
import { LogoMark, Wordmark } from './Logo';
import { SharingSection } from './SharingSection';
import { Sheet } from './Sheet';

async function exportCsv(): Promise<void> {
  const items = await allItems();
  const csv = toCsv(
    items.filter(isEntry),
    items.filter((item): item is Weight => item.kind === 'weight'),
    items.filter((item): item is Sleep => item.kind === 'sleep'),
  );
  const date = new Date().toISOString().slice(0, 10);
  const file = new File([csv], `nous3-${date}.csv`, { type: 'text/csv' });
  const result = await shareFile(file);
  if (result === 'downloaded') showToast('Fichier CSV téléchargé');
}

async function shareToday(entries: Entry[], babyName: string, sleeps: Sleep[]): Promise<void> {
  const result = await shareText('Résumé de la journée', daySummaryText(entries, startOfDay(Date.now()), babyName, sleeps));
  if (result === 'copied') showToast('Résumé copié, prêt à coller');
}

interface Props {
  onClose: () => void;
  onOpenWeek: () => void;
  onOpenWeight: () => void;
}

export function SettingsSheet({ onClose, onOpenWeek, onOpenWeight }: Props) {
  const { settings, entries, persisted, sync, profile, sleeps } = useAppState();
  const [theme, setThemeState] = useState(getTheme);
  const chooseTheme = (value: Theme) => {
    setTheme(value);
    setThemeState(value);
  };
  const android = isAndroid();

  return (
    <Sheet title="Réglages" onClose={onClose}>
      <Group title="Bébé" aside={sync.family ? 'partagé' : undefined}>
        <Row label="Prénom">
          <input
            class="row-input"
            type="text"
            key={profile.babyName}
            defaultValue={profile.babyName}
            placeholder="facultatif"
            aria-label="Prénom du bébé"
            autocomplete="off"
            enterkeyhint="done"
            onChange={(e) => updateProfile({ babyName: e.currentTarget.value.trim() })}
          />
        </Row>
        <BabyRows />
        <Row label="Entre deux repas">
          <select
            class="row-select"
            aria-label="Temps entre deux repas"
            value={profile.feedIntervalMin}
            onChange={(e) => updateProfile({ feedIntervalMin: Number(e.currentTarget.value) })}
          >
            {FEED_INTERVALS_MIN.map((min) => (
              <option key={min} value={min}>
                {formatSpan(min * MINUTE)}
              </option>
            ))}
          </select>
        </Row>
      </Group>

      <SharingSection />

      {(isIOS() || android) && (
        <Group title="Réveil">
          <SwitchRow label="Réveil après chaque repas" on={settings.autoAlarm} onChange={(autoAlarm) => updateSettings({ autoAlarm })} />
          <Row
            label={android ? 'Réinstaller le réveil' : 'Revoir le guide du raccourci'}
            onClick={() => {
              updateSettings({ alarmReady: false });
              showToast('Le guide s’affichera au prochain réveil');
            }}
            chevron
          />
        </Group>
      )}

      <RemindersSection />

      <Group title="Suivi">
        <Row icon="chart" label="Bilan des 7 derniers jours" onClick={onOpenWeek} chevron />
        <Row icon="growth" label="Courbe de poids" onClick={onOpenWeight} chevron />
        <Row
          icon="share"
          label="Partager le résumé du jour"
          onClick={() => shareToday(entries, profile.babyName.trim(), sleeps).catch(() => showToast('Partage indisponible'))}
        />
        <Row icon="download" label="Exporter tout (CSV)" onClick={() => exportCsv().catch(() => showToast("L'export a échoué"))} />
      </Group>

      <Group title="Application">
        <Row label="Thème">
          <Segmented
            label="Thème"
            value={theme}
            options={[
              { value: 'dark', label: 'Sombre' },
              { value: 'light', label: 'Clair' },
            ]}
            onChange={chooseTheme}
          />
        </Row>
        <SwitchRow label="Petit mot du jour" sub="Tombe du logo une fois par jour" on={settings.drops} onChange={(drops) => updateSettings({ drops })} />
        <InstallRow />
      </Group>

      <footer class="settings-foot">
        <LogoMark size={26} />
        <span>
          <Wordmark /> · {entries.length} entrée{entries.length > 1 ? 's' : ''}
          {sync.family ? ', partagées' : ''}
          {persisted ? ' · stockage protégé' : ''}
        </span>
      </footer>
    </Sheet>
  );
}

/** Date de naissance et sexe, en lignes : pour placer bébé sur les courbes de poids de l'OMS. */
export function BabyRows() {
  const { profile } = useAppState();
  return (
    <>
      <Row label="Naissance">
        <input
          class="row-input"
          type="date"
          max={toDateValue(Date.now())}
          value={profile.birthDate ?? ''}
          aria-label="Date de naissance"
          onChange={(e) => e.currentTarget.value && updateProfile({ birthDate: e.currentTarget.value })}
        />
      </Row>
      <Row label="Sexe">
        <Segmented
          label="Sexe (les courbes de l'OMS diffèrent)"
          value={profile.sex}
          options={(['girl', 'boy'] as Sex[]).map((sex) => ({ value: sex, label: SEX_LABELS[sex] }))}
          onChange={(sex) => updateProfile({ sex })}
        />
      </Row>
    </>
  );
}
