// « On mange où ? » : une envie en une phrase, trois réponses expliquées.
//
// Trois rôles, toujours les mêmes, pour que le choix soit vite fait :
//   simple     la plus proche qui convient, sans se ruiner ;
//   discovery  une cuisine que la personne n'a pas encore ouverte ;
//   quality    la mieux étayée (coup de cœur, preuve halal, fiche complète).
//
// Règles non négociables, vérifiées par recommend.test.ts :
// - une adresse sous campagne sponsorisée n'entre jamais dans les trois ;
// - une adresse dont l'information halal est « à confirmer » non plus ;
// - chaque raison affichée découle d'une donnée de la fiche, jamais d'une note
//   ou d'une popularité que nous n'avons pas ;
// - moins de trois réponses honnêtes ? On en montre moins.

import { category } from './categories';
import { EMPTY_FILTERS, type Filters } from './filters';
import { formatDate } from './format';
import { formatDistance } from './geo';
import { completeness, isCampaignActive, type Ranked } from './ranking';
import { cuisine } from './taxonomy';
import { TRUST_LEVELS } from './halal';
import type { ISODate, PriceLevel } from './types';

// ─── L'envie ────────────────────────────────────────────────────────────────

export type When = 'now' | 'tonight' | 'any';

export interface Wish {
  /** Occasion (« amis », « date »…). */
  who?: string;
  /** Grande envie ou cuisine ; absent = « on verra bien ». */
  crave?: string;
  budget?: PriceLevel;
  when: When;
  /** Rayon à vol d'oiseau, en mètres. */
  radius?: number;
}

/** Une envie n'est qu'une façon d'écrire des filtres : même moteur, mêmes règles. */
export function wishToFilters(w: Wish): Filters {
  const c = w.crave ? category(w.crave) : undefined;
  return {
    ...EMPTY_FILTERS,
    cuisines: c ? c.cuisines : w.crave ? [w.crave] : [],
    // Les occasions se cumulent en « ou » dans les filtres : quand l'envie en porte
    // une (« street food »), elle passe avant l'occasion de la sortie.
    occasions: c?.occasions.length ? c.occasions : w.who ? [w.who] : [],
    priceMax: w.budget,
    openNow: w.when === 'now',
    openAt: w.when === 'tonight' ? '20:00' : undefined,
    radius: w.radius,
  };
}

/** La question du moment, selon l'heure locale. */
export function momentQuestion(minutes: number): string {
  if (minutes < 5 * 60) return 'Encore faim ?';
  if (minutes < 11 * 60) return 'On brunche où ?';
  if (minutes < 15 * 60) return 'Ce midi, on mange où ?';
  if (minutes < 18 * 60) return 'Un petit creux ?';
  if (minutes < 23 * 60) return 'Ce soir, on teste quoi ?';
  return 'Encore faim ?';
}

// ─── Les trois réponses ─────────────────────────────────────────────────────

export type PickRole = 'simple' | 'discovery' | 'quality';

export const PICK_LABELS: Record<PickRole, string> = {
  simple: 'La plus simple',
  discovery: 'La découverte',
  quality: 'La belle adresse',
};

export interface Pick {
  role: PickRole;
  ranked: Ranked;
  /** Deux ou trois raisons, chacune tirée d'une donnée de la fiche. */
  why: string[];
}

export interface RecommendContext {
  today: ISODate;
  originIsUser: boolean;
  /** Moment demandé : « ce soir » se dit dans les raisons. */
  when?: Wish['when'];
  /** Cuisines déjà ouvertes, enregistrées ou testées sur ce téléphone. */
  knownCuisines: string[];
  /** Adresses déjà proposées (« Trois autres »). */
  exclude?: string[];
}

/** « Japonaise » → « asiatique » : sert à ne pas proposer deux fois la même famille. */
export function cuisineRoot(id: string): string {
  let c = cuisine(id);
  while (c?.parent) c = cuisine(c.parent);
  return c?.id ?? id;
}

const rootOf = (x: Ranked) => cuisineRoot(x.restaurant.cuisines[0]);

/**
 * Ce que l'app accepte de conseiller : ni sponsorisé, ni halal à confirmer, ni
 * fermé pour travaux. Une adresse simplement fermée à cette heure reste
 * valable : c'est la phrase (« ouvert maintenant », « ce soir ») qui l'exige ou non.
 */
export function eligible(list: Ranked[], today: ISODate): Ranked[] {
  return list.filter((x) => !isCampaignActive(x.restaurant, today) && x.halal.level !== 'unconfirmed' && !(x.open.state === 'closed' && x.open.reason === 'temporarily_closed'));
}

function best(list: Ranked[], score: (x: Ranked) => number): Ranked | undefined {
  return [...list].sort((a, b) => score(b) - score(a) || a.restaurant.id.localeCompare(b.restaurant.id))[0];
}

const CHEAP: Record<PriceLevel, number> = { 1: 1, 2: 0.6, 3: 0.2, 4: 0 };

function openLine(x: Ranked, when?: Wish['when']): string | undefined {
  if (when === 'tonight') return 'Ouvert ce soir à 20 h';
  if (x.open.state !== 'open' || !x.open.closesAt) return undefined;
  return x.open.confidence === 'confirmed' ? `Ouvert jusqu’à ${x.open.closesAt}` : undefined;
}

function distanceLine(x: Ranked, originIsUser: boolean): string | undefined {
  if (x.distance === undefined) return undefined;
  return `À ${formatDistance(x.distance)} ${originIsUser ? 'de toi' : 'du centre de la zone'}, à vol d’oiseau`;
}

function priceLine(x: Ranked): string | undefined {
  const p = x.restaurant.price;
  return p?.min !== undefined && p.max !== undefined ? `Entre ${p.min} et ${p.max} € par personne` : undefined;
}

function halalLine(x: Ranked): string | undefined {
  const { level, claim, lastCheckedAt } = x.halal;
  if (!claim || !lastCheckedAt) return undefined;
  if (level === 'certified') return `Certificat halal contrôlé le ${formatDate(lastCheckedAt)}`;
  if (level === 'team_verified') return `Justificatifs halal contrôlés le ${formatDate(lastCheckedAt)}`;
  return `Halal déclaré par le restaurant le ${formatDate(lastCheckedAt)}`;
}

const compact = (lines: (string | undefined)[], max: number) => lines.filter((l): l is string => !!l).slice(0, max);

export function recommend(ranked: Ranked[], ctx: RecommendContext): Pick[] {
  const excluded = new Set(ctx.exclude ?? []);
  const pool = eligible(ranked, ctx.today).filter((x) => !excluded.has(x.restaurant.id));
  const known = new Set(ctx.knownCuisines.map(cuisineRoot));
  const picks: Pick[] = [];

  const simple = best(pool, (x) => 0.65 * Math.exp(-(x.distance ?? 5000) / 700) + 0.2 * (x.open.state === 'open' && !x.open.closingSoon ? 1 : 0) + 0.15 * (x.restaurant.price ? CHEAP[x.restaurant.price.level] : 0));
  if (!simple) return [];
  picks.push({ role: 'simple', ranked: simple, why: compact([distanceLine(simple, ctx.originIsUser), openLine(simple, ctx.when), priceLine(simple)], 3) });

  const afterSimple = pool.filter((x) => x !== simple);
  const quality = best(
    afterSimple,
    (x) => 0.4 * (x.restaurant.editorialPick ? 1 : 0) + 0.3 * (TRUST_LEVELS[x.halal.level].rank / 3) + 0.15 * completeness(x.restaurant, ctx.today) + 0.15 * Math.exp(-(x.distance ?? 5000) / 2500),
  );

  const afterQuality = afterSimple.filter((x) => x !== quality);
  const taken = new Set([rootOf(simple), ...(quality ? [rootOf(quality)] : [])]);
  const count = new Map<string, number>();
  for (const x of pool) count.set(rootOf(x), (count.get(rootOf(x)) ?? 0) + 1);
  const fresh = afterQuality.filter((x) => !taken.has(rootOf(x)));
  const discovery = best(fresh.length ? fresh : afterQuality, (x) => 0.45 * (known.has(rootOf(x)) ? 0 : 1) + 0.3 * (1 - (count.get(rootOf(x)) ?? 0) / pool.length) + 0.25 * Math.exp(-(x.distance ?? 5000) / 2000));

  if (discovery) {
    const label = cuisine(discovery.restaurant.cuisines[0])?.label ?? '';
    const alone = pool.filter((x) => x.restaurant.cuisines[0] === discovery.restaurant.cuisines[0]).length === 1;
    const novelty = known.size && !known.has(rootOf(discovery)) ? `${label} : tu n’as encore rien ouvert de cette cuisine` : alone ? `${label} : la seule de ta sélection` : `${label}, pour changer`;
    picks.push({ role: 'discovery', ranked: discovery, why: compact([novelty, distanceLine(discovery, ctx.originIsUser), openLine(discovery, ctx.when)], 3) });
  }
  if (quality) {
    picks.push({
      role: 'quality',
      ranked: quality,
      why: compact([quality.restaurant.editorialPick ? 'Coup de cœur de la rédaction' : undefined, halalLine(quality), distanceLine(quality, ctx.originIsUser)], 3),
    });
  }
  return picks;
}
