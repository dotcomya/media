import { describe, expect, it } from 'vitest';
import { CATEGORIES, category, isCategoryActive, toggleCategory } from './categories';
import { EMPTY_FILTERS } from './filters';
import { rankOne } from './ranking';
import { cuisineRoot, momentQuestion, recommend, wishToFilters } from './recommend';
import { claim, everyDay, hours, restaurant } from './testing';
import type { Restaurant } from './types';

const now = new Date('2026-10-14T18:00:00Z'); // mercredi 20:00 à Paris
const origin = { lat: 48.8674, lng: 2.3636 };
const certifiers = [{ id: 'alpha', name: 'Alpha', shortName: 'Alpha' }];
const at = (m: number) => ({ lat: origin.lat + m / 111_320, lng: origin.lng });
const open = hours(everyDay('11:00', '23:30'));
const ranked = (r: Restaurant) => rankOne(r, { now, origin, originIsUser: true, text: '', dishTerms: [], occasions: [], certifiers });
const ctx = { today: '2026-10-14', originIsUser: true, knownCuisines: [] as string[] };

const near = restaurant({ id: 'near', location: at(200), cuisines: ['libanaise'], price: { level: 1, min: 8, max: 12 }, hours: open, halalClaims: [claim()] });
const pickR = restaurant({ id: 'pick', location: at(1500), cuisines: ['francaise'], editorialPick: true, hours: open, halalClaims: [claim({ kind: 'certification', certifierId: 'alpha', validUntil: '2027-03-01' })] });
const odd = restaurant({ id: 'odd', location: at(900), cuisines: ['ethiopienne'], hours: open, halalClaims: [claim()] });
const other = restaurant({ id: 'other', location: at(400), cuisines: ['syrienne'], hours: open, halalClaims: [claim()] });

describe('Trois réponses à « On mange où ? »', () => {
  it('donne trois rôles distincts, dans l’ordre, sans doublon', () => {
    const picks = recommend([near, pickR, odd, other].map(ranked), ctx);
    expect(picks.map((p) => [p.role, p.ranked.restaurant.id])).toEqual([['simple', 'near'], ['discovery', 'odd'], ['quality', 'pick']]);
  });

  it('explique chaque choix par des données de la fiche', () => {
    const picks = recommend([near, pickR, odd].map(ranked), ctx);
    expect(picks[0].why).toEqual(['À 200 m de toi, à vol d’oiseau', 'Ouvert jusqu’à 23:30', 'Entre 8 et 12 € par personne']);
    expect(picks[2].why[0]).toBe('Coup de cœur de la rédaction');
    expect(picks[2].why[1]).toMatch(/^Certificat halal contrôlé le /);
  });

  it('ne propose jamais une adresse sponsorisée', () => {
    const paid = restaurant({ id: 'paid', location: at(20), hours: open, halalClaims: [claim()], editorialPick: true, sponsored: { id: 'c', from: '2026-10-01', to: '2026-11-01', label: 'Sponsorisé' } });
    expect(recommend([paid, near, odd].map(ranked), ctx).map((p) => p.ranked.restaurant.id)).not.toContain('paid');
  });

  it('ne propose jamais une adresse dont l’information halal est à confirmer, ni une adresse fermée pour travaux', () => {
    const unsure = restaurant({ id: 'unsure', location: at(10), hours: open, halalClaims: [] });
    const closed = restaurant({ id: 'closed', location: at(10), hours: open, halalClaims: [claim()], operating: 'temporarily_closed' });
    expect(recommend([unsure, closed].map(ranked), ctx)).toEqual([]);
  });

  it('accepte une adresse fermée à cette heure quand l’heure importe peu, sans la dire ouverte', () => {
    const later = restaurant({ id: 'later', location: at(10), hours: hours(everyDay('08:00', '10:00')), halalClaims: [claim()] });
    const [pick] = recommend([ranked(later)], { ...ctx, when: 'any' });
    expect(pick.ranked.restaurant.id).toBe('later');
    expect(pick.why.join(' ')).not.toContain('Ouvert');
  });

  it('dit « ce soir » quand on a demandé ce soir', () => {
    expect(recommend([ranked(near)], { ...ctx, when: 'tonight' })[0].why).toContain('Ouvert ce soir à 20 h');
  });

  it('montre moins de trois adresses plutôt que d’en inventer', () => {
    expect(recommend([ranked(near)], ctx).map((p) => p.role)).toEqual(['simple']);
  });

  it('« Trois autres » écarte celles déjà vues', () => {
    const picks = recommend([near, pickR, odd, other].map(ranked), { ...ctx, exclude: ['near', 'pick', 'odd'] });
    expect(picks.map((p) => p.ranked.restaurant.id)).toEqual(['other']);
  });

  it('tient compte des cuisines déjà ouvertes pour la découverte', () => {
    const korean = restaurant({ id: 'kr', location: at(900), cuisines: ['coreenne'], hours: open, halalClaims: [claim()] });
    const picks = recommend([near, pickR, odd, korean].map(ranked), { ...ctx, knownCuisines: ['senegalaise'] });
    const d = picks.find((p) => p.role === 'discovery')!;
    expect(d.ranked.restaurant.id).toBe('kr');
    expect(d.why[0]).toContain('tu n’as encore rien ouvert de cette cuisine');
  });
});

describe('L’envie en une phrase', () => {
  it('se traduit en filtres ordinaires', () => {
    expect(wishToFilters({ who: 'amis', crave: 'asie', budget: 2, when: 'now', radius: 1500 })).toMatchObject({ occasions: ['amis'], cuisines: ['asiatique', 'sous-continent'], priceMax: 2, openNow: true, radius: 1500 });
    expect(wishToFilters({ crave: 'burger', when: 'tonight' })).toMatchObject({ cuisines: ['burger'], openAt: '20:00', openNow: false });
    expect(wishToFilters({ who: 'amis', crave: 'street', when: 'any' }).occasions).toEqual(['street']);
  });
  it('pose la question du moment', () => {
    expect(momentQuestion(12 * 60)).toBe('Ce midi, on mange où ?');
    expect(momentQuestion(20 * 60)).toBe('Ce soir, on teste quoi ?');
    expect(momentQuestion(60)).toBe('Encore faim ?');
  });
  it('remonte à la famille de cuisine', () => {
    expect(cuisineRoot('japonaise')).toBe('asiatique');
    expect(cuisineRoot('burger')).toBe('burger');
  });
});

describe('Grandes envies', () => {
  const asie = category('asie')!;
  it('se cochent et se décochent sans toucher aux autres choix', () => {
    const base = { ...EMPTY_FILTERS, cuisines: ['pizza'] };
    const on = toggleCategory(base, asie);
    expect(on.cuisines).toEqual(['pizza', 'asiatique', 'sous-continent']);
    expect(isCategoryActive(on, asie)).toBe(true);
    expect(toggleCategory(on, asie).cuisines).toEqual(['pizza']);
  });
  it('se remplacent l’une l’autre', () => {
    const f = toggleCategory(toggleCategory(EMPTY_FILTERS, asie), category('street')!);
    expect(CATEGORIES.filter((c) => isCategoryActive(f, c)).map((c) => c.id)).toEqual(['street']);
  });
});
