import { useState } from 'preact/hooks';
import { isIOS, isInstalled } from '../lib/platform';
import { joinFamily } from '../sync/engine';
import { useAppState } from '../store';
import { Icon } from './Icon';
import { InstallButton } from './InstallButton';
import { Sheet } from './Sheet';

/**
 * Ouvert depuis le lien d'invitation de l'autre parent : un appui pour rejoindre le carnet
 * partagé (puis, sur Android, un appui pour installer l'app).
 */
export function JoinSheet({ code, onClose }: { code: string; onClose: () => void }) {
  const { sync } = useAppState();
  const [joined, setJoined] = useState(sync.family === code);
  const other = sync.family && sync.family !== code ? sync.family : null;

  // Confirmé tout de suite ; la première synchronisation continue en arrière-plan.
  const join = () => {
    void joinFamily(code);
    setJoined(true);
    // Sur iPhone, l'app de l'écran d'accueil a son propre stockage : on garde le code sous la main.
    if (isIOS() && !isInstalled()) void navigator.clipboard?.writeText(code).catch(() => {});
  };

  return (
    <Sheet
      title="Carnet partagé"
      onClose={onClose}
      footer={
        joined ? (
          <button type="button" class="action" onClick={onClose}>
            Voir le carnet
          </button>
        ) : (
          <>
            <button type="button" class="action" onClick={onClose}>
              Plus tard
            </button>
            <button type="button" class="action action-primary" onClick={join}>
              <Icon name="check" size={22} />
              Rejoindre
            </button>
          </>
        )
      }
    >
      {joined ? (
        <>
          <p class="guide-text">
            <strong>C'est fait.</strong> Les tétées, couches, dodos et pesées de l'autre parent arrivent sur ce téléphone en
            quelques secondes, et tout ce que vous notez part chez lui.
          </p>
          <InstallButton />
          {isIOS() && !isInstalled() && (
            <p class="hint">
              Si vous utilisez Nous 3 depuis l'écran d'accueil : ouvrez-le, Réglages, « J'ai reçu un code », et collez
              (le code est copié).
            </p>
          )}
        </>
      ) : (
        <>
          <p class="guide-text">
            L'autre parent vous invite à partager son carnet. Un appui, et ce téléphone affiche les mêmes tétées, couches,
            dodos et pesées.
          </p>
          <p class="family-code" aria-label="Code du carnet">
            {code}
          </p>
          {other && (
            <p class="hint">
              Ce téléphone partageait le carnet {other} : il passera sur celui-ci, et ses lignes y seront ajoutées.
            </p>
          )}
        </>
      )}
    </Sheet>
  );
}
