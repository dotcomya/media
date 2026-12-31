// Grandes envies de l'accueil. Elles ne remplacent pas la taxonomie : chacune
// n'est qu'un raccourci vers des filtres existants (cuisines ou occasions), que
// l'on retrouve cochés dans les filtres détaillés.

import type { Filters } from './filters';

export interface Category {
  id: string;
  label: string;
  cuisines: string[];
  occasions: string[];
}

export const CATEGORIES: Category[] = [
  { id: 'orient', label: 'Maghreb, Moyen-Orient', cuisines: ['moyen-orient', 'turque', 'maghrebine'], occasions: [] },
  { id: 'asie', label: 'Asie', cuisines: ['asiatique', 'sous-continent'], occasions: [] },
  { id: 'afrofood', label: 'Afrofood', cuisines: ['africaine'], occasions: [] },
  { id: 'street', label: 'Street food', cuisines: [], occasions: ['street'] },
  { id: 'belles_tables', label: 'Belles tables', cuisines: [], occasions: ['special'] },
  { id: 'famille', label: 'En famille', cuisines: [], occasions: ['famille'] },
];

export function category(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function isCategoryActive(f: Filters, c: Category): boolean {
  return c.cuisines.every((x) => f.cuisines.includes(x)) && c.occasions.every((x) => f.occasions.includes(x));
}

/**
 * Une seule grande envie à la fois : en choisir une remplace la précédente. Les
 * cuisines et occasions cochées à la main dans les filtres restent en place.
 */
export function toggleCategory(f: Filters, c: Category): Filters {
  const on = isCategoryActive(f, c);
  const owned = CATEGORIES.filter((x) => isCategoryActive(f, x));
  const cuisines = f.cuisines.filter((x) => !owned.some((o) => o.cuisines.includes(x)));
  const occasions = f.occasions.filter((x) => !owned.some((o) => o.occasions.includes(x)));
  return on ? { ...f, cuisines, occasions } : { ...f, cuisines: [...cuisines, ...c.cuisines], occasions: [...occasions, ...c.occasions] };
}
