// Installation en un appui sur Android : Chrome propose l'installation par l'événement
// « beforeinstallprompt », qu'on garde de côté pour l'ouvrir quand le parent touche « Installer ».
// (Sur iPhone, il n'existe pas : on explique « Partager → Sur l'écran d'accueil ».)

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** À appeler au démarrage, avant que Chrome n'émette l'événement. */
export function listenForInstall(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export const canInstall = (): boolean => deferred !== null;

export function onInstallChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Ouvre la fenêtre d'installation de Chrome ; true si le parent a accepté. */
export async function install(): Promise<boolean> {
  if (!deferred) return false;
  const prompt = deferred;
  deferred = null;
  notify();
  await prompt.prompt();
  return (await prompt.userChoice).outcome === 'accepted';
}
