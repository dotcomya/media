// Le rythme de l'application, en un seul endroit.
//
// Courbes (bezier-easing) : elles démarrent vite et ralentissent longtemps, pour
// que l'interface réponde au doigt avant de se poser. La même table alimente le
// CSS (variables --ease-*), Motion et les vols de la carte : un geste sur la
// carte, une feuille et un bouton ont le même « ralentissement ».
//
// Ressorts (Motion) : sans rebond par défaut. Le rebond est réservé à ce qu'on
// a lancé du doigt ou à une réponse attendue (cœur, interrupteur, cartes).

import BezierEasing from 'bezier-easing';

type Curve = [number, number, number, number];

export const CURVES = {
  /** Entrées, réponses à un appui. */
  out: [0.23, 1, 0.32, 1],
  /** Déplacement d'un point à un autre, déjà à l'écran. */
  inOut: [0.77, 0, 0.175, 1],
  /** Feuilles et pages. */
  drawer: [0.32, 0.72, 0, 1],
  /** Vols de la carte : départ franc, longue arrivée, pour garder ses repères. */
  flight: [0.3, 0.05, 0.12, 1],
} satisfies Record<string, Curve>;

export const flight = BezierEasing(...(CURVES.flight as Curve));

export const SPRING = {
  /** Mise en page, listes, sélection. */
  layout: { type: 'spring', bounce: 0, duration: 0.38 },
  /** Feuilles et fiches, interrompues sans saut. */
  sheet: { type: 'spring', bounce: 0, duration: 0.46 },
  /** Réponse à un geste : cœur, interrupteur, puce. */
  pop: { type: 'spring', bounce: 0.32, duration: 0.42 },
  /** Les trois cartes distribuées. */
  deal: { type: 'spring', bounce: 0.18, duration: 0.7 },
} as const;

export const TWEEN = {
  fast: { duration: 0.16, ease: CURVES.out as Curve },
  base: { duration: 0.24, ease: CURVES.out as Curve },
} as const;

/** Durée d'un vol selon la distance à l'écran : court à côté, jamais interminable. */
export function flightDuration(pixels: number): number {
  return Math.round(Math.min(1100, 320 + pixels * 0.7));
}

/** Où s'arrêterait un geste lâché à cette vitesse (px/s) : décide de fermer ou de revenir. */
export function project(velocity: number, deceleration = 0.994): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

export function installCurves(root: HTMLElement = document.documentElement) {
  for (const [name, c] of Object.entries(CURVES)) root.style.setProperty(`--ease-${name}`, `cubic-bezier(${c.join(', ')})`);
}
