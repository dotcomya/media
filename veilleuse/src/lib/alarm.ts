// Le réveil : un vrai minuteur de l'Horloge du téléphone, réglé sur l'heure du prochain repas.
//
// iPhone : par un raccourci de l'app Raccourcis, créé une fois par le parent. Un site web ne peut
// pas régler l'Horloge lui-même, mais il peut lancer un raccourci en lui passant une valeur (schéma
// d'URL documenté par Apple). Le raccourci démarre un minuteur : il sonne comme une alarme et ne
// laisse rien derrière lui, alors qu'une alarme créée par Raccourcis reste dans la liste d'Horloge.
//
// Android : Chrome refuse d'ouvrir le minuteur de l'Horloge pour une page web, mais il ouvre une
// appli qui l'accepte. La petite appli « Nous 3 Réveil » (dossier android/, installée une fois)
// reçoit nous3://minuteur?minutes=150 et lance aussitôt le minuteur de l'Horloge.
import { isAndroid } from './platform';

/** Nom exact du raccourci à créer dans l'app Raccourcis. */
export const ALARM_SHORTCUT = 'Réveil tétée';

/** L'appli Android, et le fichier à télécharger pour l'installer (servi avec le site). */
export const ANDROID_APP = 'fr.nous3.reveil';
export const ANDROID_APK = 'nous3-reveil.apk';
/** Adresse où Chrome renvoie si l'appli n'est pas installée : Nous 3 rouvre alors son guide. */
export const ANDROID_MISSING_HASH = '#reveil-android';

/** Minutes jusqu'à `at`, arrondies, au moins 1. */
export function minutesUntil(at: number, now = Date.now()): number {
  return Math.max(1, Math.round((at - now) / 60_000));
}

/** « shortcuts://run-shortcut?name=R%C3%A9veil%20t%C3%A9t%C3%A9e&input=text&text=150 » */
export function shortcutUrl(at: number, now = Date.now()): string {
  const params = `name=${encodeURIComponent(ALARM_SHORTCUT)}&input=text&text=${minutesUntil(at, now)}`;
  return `shortcuts://run-shortcut?${params}`;
}

/** « intent://minuteur?minutes=150#Intent;scheme=nous3;package=fr.nous3.reveil;S.browser_fallback_url=…;end » */
export function androidTimerUrl(at: number, now = Date.now(), fallback = `${location.origin}${location.pathname}${ANDROID_MISSING_HASH}`): string {
  return (
    `intent://minuteur?minutes=${minutesUntil(at, now)}` +
    `#Intent;scheme=nous3;package=${ANDROID_APP};S.browser_fallback_url=${encodeURIComponent(fallback)};end`
  );
}

/** Le lien qui règle le réveil sur ce téléphone. */
export function alarmUrl(at: number, now = Date.now(), android = isAndroid()): string {
  return android ? androidTimerUrl(at, now) : shortcutUrl(at, now);
}

/** Lance le réveil ; à appeler pendant un appui (iOS et Chrome n'ouvrent une autre app que sur un geste). */
export function openAlarm(at: number): void {
  const link = Object.assign(document.createElement('a'), { href: alarmUrl(at), hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
}
