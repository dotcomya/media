// Le téléphone utilisé : le réveil passe par l'app Raccourcis, qui n'existe que sur iPhone et iPad.

/** iPhone ou iPad (un iPad récent se présente comme un Mac tactile). */
export function isIOS(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export const isAndroid = (): boolean => /Android/.test(navigator.userAgent);

/** L'app est lancée depuis son icône (installée), pas dans un onglet du navigateur. */
export function isInstalled(): boolean {
  return matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
