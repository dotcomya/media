import { useEffect, useState } from 'preact/hooks';
import { canInstall, install, onInstallChange } from '../lib/install';
import { isAndroid, isIOS, isInstalled } from '../lib/platform';
import { Icon } from './Icon';

/**
 * Installer Nous 3 sur ce téléphone : un appui sur Android (fenêtre de Chrome),
 * et sur iPhone la marche à suivre dans Safari. Rien si l'app est déjà installée.
 */
export function InstallButton() {
  const [available, setAvailable] = useState(canInstall);
  useEffect(() => onInstallChange(() => setAvailable(canInstall())), []);

  if (isInstalled()) return null;
  if (available) {
    return (
      <button type="button" class="action action-primary" onClick={() => void install()}>
        <Icon name="download" />
        Installer Nous 3 sur ce téléphone
      </button>
    );
  }
  if (isIOS()) {
    return <p class="hint">Pour l'installer : dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».</p>;
  }
  if (isAndroid()) {
    return <p class="hint">Pour l'installer : dans Chrome, menu ⋮, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».</p>;
  }
  return null;
}
