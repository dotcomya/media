// Lien d'invitation : l'autre parent l'ouvre (message, ou QR code lu par l'appareil photo)
// et son téléphone propose de rejoindre le carnet partagé en un appui.
import { normalizeFamilyCode } from '../sync/merge';

const KEY = 'rejoindre';

/** https://…/media/#rejoindre=K7QM-2XRP-HW4D */
export function inviteUrl(family: string, base = `${location.origin}${location.pathname}`): string {
  return `${base}#${KEY}=${family}`;
}

/** Le code famille contenu dans l'adresse ouverte, s'il y en a un de valide. */
export function inviteFrom(hash: string): string | null {
  const match = new RegExp(`[#&]${KEY}=([^&]+)`).exec(hash);
  return match ? normalizeFamilyCode(decodeURIComponent(match[1])) : null;
}

/** Retire l'invitation de l'adresse (pour ne pas la reproposer à chaque ouverture). */
export function clearInvite(): void {
  history.replaceState(null, '', `${location.pathname}${location.search}`);
}
