// État de l'application mobile et actions.
//
// Tout ce qui doit survivre à l'ouverture d'une fiche (zone, filtres, tri,
// sélection, hauteur de la feuille, cadrage de la carte) vit ici et non dans
// les composants : revenir d'une fiche retrouve exactement l'écran quitté.

import { CERTIFIERS, RESTAURANTS } from '../data/demo';
import { buildEvent, type EventName, type TrackedEvent } from '../domain/analytics';
import { activeFilterKeys, EMPTY_FILTERS, removeFilter, type FilterKey, type Filters } from '../domain/filters';
import { bboxAround, bboxOf, distanceMeters, inBBox, scaleBBox } from '../domain/geo';
import { addDays, localClock, zonedInstant } from '../domain/hours';
import { CONTRIBUTION_LABELS, type Contribution, type ContributionKind } from '../domain/moderation';
import { PLACES, placeBBox, type Place } from '../domain/places';
import { isDiscoverable } from '../domain/publication';
import { interpret, type Interpretation } from '../domain/query';
import { eligible, recommend, wishToFilters, type Pick, type Wish } from '../domain/recommend';
import { search, type SearchResponse } from '../domain/search';
import type { SortKey } from '../domain/ranking';
import type { BBox, LatLng, Restaurant } from '../domain/types';
import { createStore, storage } from './store';
import { vibrate } from './haptics';

export type Tab = 'map' | 'decide' | 'saved';
export type GpsMode = 'real' | 'simulated' | 'denied' | 'unavailable' | 'imprecise';
export type NetworkMode = 'online' | 'offline';
export type NavApp = 'apple' | 'google' | 'waze' | 'citymapper';

export interface LocationState {
  status: 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable';
  position?: LatLng;
  accuracy?: number;
  simulated?: boolean;
  /** Ville choisie à la main, quand la position n'est pas partagée. */
  city?: Place;
}

export interface Env {
  /** Heure simulée (ms) ; absent = heure réelle. */
  fixedTime?: number;
  fixedLabel?: string;
  gps: GpsMode;
  network: NetworkMode;
  reducedMotion: boolean;
  textScale: number;
  theme: 'system' | 'light' | 'dark';
}

export type Overlay =
  | { kind: 'search' }
  | { kind: 'filters' }
  | { kind: 'route'; restaurantId: string }
  | { kind: 'report'; restaurantId?: string; preset?: ContributionKind }
  | { kind: 'halal-help' }
  | { kind: 'city' };

export interface Page {
  kind: 'restaurant' | 'link' | 'settings';
  id: string;
  /** Rectangle de la photo touchée : la fiche s'ouvre depuis elle. */
  from?: DOMRect;
}

export interface AppState {
  tab: Tab;
  onboarded: boolean;
  location: LocationState;
  // Recherche
  query: string;
  interpretation?: Interpretation;
  filters: Filters;
  sort: SortKey;
  area: BBox;
  areaLabel: string;
  origin?: LatLng;
  originIsUser: boolean;
  response: SearchResponse;
  /** La carte a bougé depuis la dernière recherche. */
  areaDirty: boolean;
  showUncertain: boolean;
  /** Carte au centre du carrousel, donc épingle mise en avant. */
  selectedId?: string;
  view: 'carousel' | 'list';
  // « On mange où ? »
  wish: Wish;
  trio?: { picks: Pick[]; seen: string[]; total: number; exhausted: boolean; nonce: number };
  /** Cadrage de la carte demandé par une action (vol vers une ville, recentrage). */
  camera?: { bbox?: BBox; center?: LatLng; zoom?: number; nonce: number };
  /** Résultats affichés hors ligne : date de la dernière réponse du serveur. */
  cachedAt?: number;
  // Navigation
  pages: Page[];
  overlay?: Overlay;
  toast?: { text: string; action?: { label: string; run: () => void }; nonce: number };
  // Personnel (stocké sur le téléphone)
  favorites: string[];
  visited: string[];
  recent: string[];
  /** Dernières fiches ouvertes, sur ce téléphone seulement. */
  viewed: string[];
  consent: { analytics: boolean; history: boolean };
  prefs: { navApp?: NavApp };
  contributions: Contribution[];
  events: TrackedEvent[];
  env: Env;
}

const PARIS = PLACES.find((p) => p.id === 'paris')!;
const REPUBLIQUE = PLACES.find((p) => p.id === 'republique')!;
const ARTIFACT = typeof __ARTIFACT__ !== 'undefined' && __ARTIFACT__;

const savedEnv = storage.read<Partial<Env>>('env', {});

const initialEnv: Env = {
  gps: ARTIFACT ? 'simulated' : 'real',
  network: 'online',
  reducedMotion: false,
  textScale: 1,
  theme: 'system',
  ...savedEnv,
  // L'heure simulée ne survit pas à un rechargement : on revient au présent.
  fixedTime: undefined,
  fixedLabel: undefined,
};

export const store = createStore<AppState>({
  tab: 'map',
  onboarded: storage.read('onboarded', false),
  location: { status: 'idle' },
  query: '',
  filters: EMPTY_FILTERS,
  sort: 'relevance',
  area: placeBBox(PARIS),
  areaLabel: 'Paris',
  origin: PARIS.center,
  originIsUser: false,
  response: { results: [], uncertain: [], areaEmpty: false },
  areaDirty: false,
  showUncertain: false,
  view: 'carousel',
  wish: storage.read<Wish>('wish', { when: 'now', radius: 2000 }),
  pages: [],
  favorites: storage.read('favorites', [] as string[]),
  visited: storage.read('visited', [] as string[]),
  recent: storage.read('recent', [] as string[]),
  viewed: storage.read('viewed', [] as string[]),
  consent: storage.read('consent', { analytics: false, history: true }),
  prefs: storage.read('prefs', {}),
  contributions: storage.read('contributions', [] as Contribution[]),
  events: [],
  env: initialEnv,
});

// Les tests de bout en bout lisent l'état en développement (jamais en production).
if (import.meta.env.DEV) (window as unknown as { __yy: unknown }).__yy = { store, runSearch: (patch: Partial<AppState>) => runSearch(patch), setEnv: (patch: Partial<Env>) => setEnv(patch), nextParisTime: (d: number, t: string) => nextParisTime(d, t) };

// ─── Temps ──────────────────────────────────────────────────────────────────

export function now(): Date {
  return new Date(store.get().env.fixedTime ?? Date.now());
}

export function today(): string {
  return localClock(now(), 'Europe/Paris').date;
}

// ─── Mesure d'audience (journal visible dans le banc d'essai) ───────────────

export function track(name: EventName, props: Record<string, unknown> = {}) {
  const s = store.get();
  const e = buildEvent(name, props, { analytics: s.consent.analytics }, now());
  if (!e) return;
  store.set({ events: [e, ...s.events].slice(0, 120) });
}

// ─── Recherche ──────────────────────────────────────────────────────────────

export const CATALOG: Restaurant[] = RESTAURANTS;

export function restaurantById(id: string): Restaurant | undefined {
  return CATALOG.find((r) => r.id === id);
}

function filtersWithInterpretation(f: Filters, i?: Interpretation): Filters {
  if (!i) return f;
  return {
    ...f,
    cuisines: [...new Set([...f.cuisines, ...i.cuisines])],
    occasions: [...new Set([...f.occasions, ...i.occasions])],
    amenities: [...new Set([...f.amenities, ...i.amenities])],
    priceMax: i.priceMax ?? f.priceMax,
    openNow: f.openNow || i.openNow,
    openAt: i.openAt ?? f.openAt,
  };
}

/** Relance la recherche avec l'état courant (zone, filtres, tri, requête). */
export function runSearch(extra: Partial<AppState> = {}) {
  store.set(extra);
  const s = store.get();
  if (s.env.network === 'offline') {
    // Hors ligne : on garde les derniers résultats ; le bandeau de l'accueil dit qu'ils peuvent être anciens.
    store.set({ areaDirty: false });
    return;
  }
  const response = search(
    CATALOG,
    {
      area: s.area,
      origin: s.origin,
      originIsUser: s.originIsUser,
      text: s.interpretation?.text ?? '',
      dishTerms: s.interpretation?.dishTerms ?? [],
      filters: s.filters,
      sort: s.sort,
      now: now(),
    },
    CERTIFIERS,
  );
  const selectedStillThere = s.selectedId && response.results.some((r) => r.restaurant.id === s.selectedId);
  store.set({
    response,
    areaDirty: false,
    cachedAt: Date.now(),
    // Le carrousel a toujours une carte au centre : c'est elle que la carte montre.
    selectedId: selectedStillThere ? s.selectedId : response.results[0]?.restaurant.id,
  });
}

export function setFilters(next: Filters, changed?: FilterKey) {
  const before = store.get().filters;
  runSearch({ filters: next });
  if (changed) {
    const added = activeFilterKeys(next).includes(changed) && !activeFilterKeys(before).includes(changed);
    track('filter_applied', { filter: changed, action: added ? 'add' : 'remove', results: store.get().response.results.length });
  }
}

export function clearFilters() {
  runSearch({ filters: EMPTY_FILTERS, interpretation: undefined, query: '' });
  track('filter_applied', { filter: 'all', action: 'clear_all', results: store.get().response.results.length });
}

export function dropFilter(key: FilterKey) {
  const s = store.get();
  // Un filtre venu de la requête comprise disparaît aussi de la puce correspondante.
  let i = s.interpretation;
  if (i) {
    i = { ...i };
    if (key === 'cuisines') i.cuisines = [];
    if (key === 'occasions') i.occasions = [];
    if (key === 'amenities') i.amenities = [];
    if (key === 'priceMax') i.priceMax = undefined;
    if (key === 'openNow') i.openNow = false;
    if (key === 'openAt') i.openAt = undefined;
  }
  setFilters(removeFilter(s.filters, key), key);
  store.set({ interpretation: i });
}

/** Applique une requête comprise : lieu → zone, le reste → filtres stricts. */
export function submitQuery(raw: string) {
  const s = store.get();
  const origin = s.location.position ?? mapCenter(s.area);
  const i = interpret(raw, { origin });
  const patch: Partial<AppState> = { query: raw, interpretation: i, filters: filtersWithInterpretation({ ...s.filters, openNow: s.filters.openNow }, i) };
  if (i.place) {
    const area = placeBBox(i.place);
    Object.assign(patch, { area, areaLabel: i.place.name, origin: i.place.center, originIsUser: false, camera: { bbox: area, nonce: Date.now() } });
  } else if (i.nearMe && s.location.position) {
    const area = bboxAround(s.location.position, 900);
    Object.assign(patch, { area, areaLabel: 'Autour de toi', origin: s.location.position, originIsUser: true, camera: { bbox: area, nonce: Date.now() } });
  } else if (i.text && !i.cuisines.length && !i.occasions.length) {
    // Recherche d'un nom : on cherche dans tout le catalogue chargé, pas seulement la carte.
    const matches = CATALOG.filter(isDiscoverable).filter((r) => r.name.toLowerCase().includes(i.text));
    const bbox = bboxOf(matches.map((m) => m.location));
    if (bbox) Object.assign(patch, { area: scaleBBox(bbox, 1.6), areaLabel: `« ${i.text} »`, camera: { bbox: scaleBBox(bbox, 1.6), nonce: Date.now() } });
  }
  runSearch({ ...patch, selectedId: undefined, tab: 'map', view: 'carousel' });
  const r = store.get().response;
  track('search_submitted', {
    results: r.results.length,
    zero_query: r.results.length === 0 ? raw : undefined,
    understood_place: !!i.place,
    understood_cuisine: i.cuisines.length > 0,
    understood_occasion: i.occasions.length > 0,
  });
  if (s.consent.history && raw.trim()) {
    const recent = [raw.trim(), ...s.recent.filter((q) => q !== raw.trim())].slice(0, 8);
    store.set({ recent });
    storage.write('recent', recent);
  }
}

export function choosePlace(place: Place) {
  const area = placeBBox(place);
  runSearch({
    area,
    areaLabel: place.name,
    origin: place.center,
    originIsUser: false,
    camera: { bbox: area, nonce: Date.now() },
    location: { ...store.get().location, city: place },
    selectedId: undefined,
  });
}

export function mapCenter(b: BBox): LatLng {
  return { lat: (b[1] + b[3]) / 2, lng: (b[0] + b[2]) / 2 };
}

/** « Rechercher dans cette zone » : la zone visible devient la zone de recherche. */
export function searchVisibleArea(bbox: BBox) {
  const s = store.get();
  const center = mapCenter(bbox);
  const userInside = s.location.position && inBBox(s.location.position, bbox);
  runSearch({
    area: bbox,
    areaLabel: 'Cette zone',
    origin: userInside ? s.location.position : center,
    originIsUser: !!userInside,
  });
  track('map_area_searched', { results: store.get().response.results.length });
}

export function expandArea() {
  const s = store.get();
  const area = scaleBBox(s.area, 2.5);
  runSearch({ area, areaLabel: `${s.areaLabel} et alentours`, camera: { bbox: area, nonce: Date.now() } });
}

// ─── Position ───────────────────────────────────────────────────────────────

const COVERAGE_RADIUS = 30_000;

function nearestRestaurantDistance(p: LatLng): number {
  return Math.min(...CATALOG.filter(isDiscoverable).map((r) => distanceMeters(p, r.location)));
}

/** Cadre la position et les cinq résultats les plus proches : on voit d'emblée où aller, pas une rue vide. */
function frameNearest(position: LatLng) {
  const near = store
    .get()
    .response.results.map((r) => r.restaurant.location)
    .sort((a, b) => distanceMeters(position, a) - distanceMeters(position, b))
    .slice(0, 5)
    .filter((p) => distanceMeters(position, p) < 3000);
  store.set({ camera: { bbox: bboxOf([position, ...near]) ?? bboxAround(position, 600), nonce: Date.now() } });
}

function applyLocation(position: LatLng, accuracy: number, simulated: boolean) {
  const area = bboxAround(position, Math.max(800, Math.min(accuracy, 2500)));
  const covered = nearestRestaurantDistance(position) < COVERAGE_RADIUS;
  store.set({ location: { status: 'granted', position, accuracy, simulated } });
  track('location_permission_result', { result: 'granted' });
  if (!covered) {
    runSearch({ area: placeBBox(PARIS), areaLabel: 'Paris', origin: PARIS.center, originIsUser: false, camera: { bbox: placeBBox(PARIS), nonce: Date.now() } });
    toast('Aucune adresse de la démo près de toi. On t’affiche Paris.', { label: 'Voir Paris', run: () => choosePlace(PARIS) });
    return;
  }
  runSearch({ area, areaLabel: 'Autour de toi', origin: position, originIsUser: true, selectedId: undefined });
  frameNearest(position);
  if (accuracy > 1000) toast(`Position approximative (± ${(accuracy / 1000).toFixed(1).replace('.', ',')} km)`);
}

export function requestLocation() {
  const { env } = store.get();
  store.set({ location: { ...store.get().location, status: 'locating' } });
  const fail = (status: 'denied' | 'unavailable') => {
    store.set({ location: { ...store.get().location, status } });
    track('location_permission_result', { result: status });
    toast(status === 'denied' ? 'Position refusée. Choisis une ville, tout reste accessible.' : 'Position indisponible pour le moment. Choisis une ville.', {
      label: 'Choisir',
      run: () => openOverlay({ kind: 'city' }),
    });
  };
  const sim = (p: LatLng, acc: number) => setTimeout(() => applyLocation(p, acc, true), 450);
  if (env.gps === 'simulated') return sim({ lat: REPUBLIQUE.center.lat + 0.0012, lng: REPUBLIQUE.center.lng - 0.0015 }, 25);
  if (env.gps === 'imprecise') return sim(REPUBLIQUE.center, 1800);
  if (env.gps === 'denied') return setTimeout(() => fail('denied'), 300);
  if (env.gps === 'unavailable') return setTimeout(() => fail('unavailable'), 600);
  if (!('geolocation' in navigator)) return fail('unavailable');
  navigator.geolocation.getCurrentPosition(
    (pos) => applyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }, pos.coords.accuracy, false),
    (err) => fail(err.code === 1 ? 'denied' : 'unavailable'),
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 60_000 },
  );
}

/** « Autour de moi » : la zone devient le voisinage de la position, demandée si besoin. */
export function searchAroundMe() {
  const { location } = store.get();
  if (location.status === 'granted' && location.position) {
    const area = bboxAround(location.position, 900);
    runSearch({ area, areaLabel: 'Autour de toi', origin: location.position, originIsUser: true, selectedId: undefined });
    frameNearest(location.position);
  } else {
    requestLocation();
  }
}

export function recenter() {
  const { location } = store.get();
  if (location.status === 'granted' && location.position) {
    frameNearest(location.position);
  } else {
    requestLocation();
  }
}

// ─── Navigation dans l'app ──────────────────────────────────────────────────

export function openRestaurant(id: string, source: string, from?: DOMRect) {
  const s = store.get();
  const ranked = s.response.results.find((r) => r.restaurant.id === id);
  const viewed = s.consent.history ? [id, ...s.viewed.filter((v) => v !== id)].slice(0, 12) : s.viewed;
  // La carte suit la fiche ouverte : au retour, l'épingle est la bonne.
  store.set({ pages: [...s.pages, { kind: 'restaurant', id, from }], viewed, selectedId: ranked ? id : s.selectedId });
  storage.write('viewed', viewed);
  track('restaurant_opened', { restaurant_id: id, source, sponsored: ranked?.sponsored ?? false, distance: bucket(id) });
}

/** Ferme les fiches et montre l'adresse sur la carte, sans perdre la recherche. */
export function showOnMap(id: string) {
  const s = store.get();
  const r = restaurantById(id);
  if (!r) return;
  const listed = s.response.results.some((x) => x.restaurant.id === id);
  store.set({ pages: [], overlay: undefined, tab: 'map', view: 'carousel' });
  if (!listed) {
    const area = bboxAround(r.location, 900);
    runSearch({ filters: EMPTY_FILTERS, interpretation: undefined, query: '', area, areaLabel: r.address.neighbourhood ?? r.address.district, origin: s.location.position ?? r.location, originIsUser: !!s.location.position });
  }
  store.set({ selectedId: id, camera: { center: r.location, zoom: 15.5, nonce: Date.now() } });
}

export function openPage(page: Page) {
  store.set({ pages: [...store.get().pages, page] });
}

export function closePage() {
  store.set({ pages: store.get().pages.slice(0, -1) });
}

export function openOverlay(overlay: Overlay) {
  store.set({ overlay });
}

export function closeOverlay() {
  store.set({ overlay: undefined });
}

export function toast(text: string, action?: { label: string; run: () => void }) {
  store.set({ toast: { text, action, nonce: Date.now() } });
}

export function setTab(tab: Tab) {
  store.set({ tab, pages: [], view: 'carousel' });
}

function bucket(id: string) {
  const s = store.get();
  const r = restaurantById(id);
  if (!r || !s.location.position) return 'inconnue';
  const d = distanceMeters(s.location.position, r.location);
  return d < 500 ? '<500m' : d < 1000 ? '500m-1km' : d < 3000 ? '1-3km' : d < 10000 ? '3-10km' : '>10km';
}

export function distanceBucketFor(id: string) {
  return bucket(id);
}

// ─── Favoris, carnet ────────────────────────────────────────────────────────

export function toggleFavorite(id: string) {
  const s = store.get();
  const on = s.favorites.includes(id);
  const index = s.favorites.indexOf(id);
  const favorites = on ? s.favorites.filter((f) => f !== id) : [id, ...s.favorites];
  setFavorites(favorites);
  vibrate(on ? 8 : [10, 30, 14]);
  if (on) {
    toast('Retiré de ta liste.', {
      label: 'Annuler',
      run: () => {
        const back = [...store.get().favorites];
        back.splice(Math.min(index, back.length), 0, id);
        setFavorites(back);
      },
    });
  } else {
    track('favorite_added', { restaurant_id: id, signed_in: false });
    toast('Ajouté à ta liste.', s.favorites.length === 0 ? { label: 'Voir', run: () => setTab('saved') } : undefined);
  }
}

export function setFavorites(favorites: string[]) {
  store.set({ favorites });
  storage.write('favorites', favorites);
}

export function toggleVisited(id: string) {
  const s = store.get();
  const visited = s.visited.includes(id) ? s.visited.filter((v) => v !== id) : [id, ...s.visited];
  store.set({ visited });
  storage.write('visited', visited);
}

// ─── Consentements ──────────────────────────────────────────────────────────

export function setConsent(patch: Partial<AppState['consent']>) {
  const consent = { ...store.get().consent, ...patch };
  store.set({ consent });
  storage.write('consent', consent);
  if (patch.history === false) {
    store.set({ recent: [], viewed: [] });
    storage.write('recent', []);
    storage.write('viewed', []);
  }
}

// ─── Contributions ──────────────────────────────────────────────────────────

export function submitContribution(c: Omit<Contribution, 'id' | 'status' | 'createdAt' | 'history'>) {
  const s = store.get();
  const at = now().toISOString();
  const contribution: Contribution = {
    ...c,
    id: `k-${Date.now().toString(36)}`,
    status: 'received',
    createdAt: at,
    history: [{ at, status: 'received' }],
  };
  const contributions = [contribution, ...s.contributions];
  store.set({ contributions });
  storage.write('contributions', contributions);
  track('report_submitted', { kind: c.kind });
  toast(
    s.env.network === 'offline'
      ? 'Enregistré : envoi dès le retour du réseau.'
      : `${CONTRIBUTION_LABELS[c.kind]} : reçu. On vérifie avant toute modification.`,
  );
}

// ─── « On mange où ? » ──────────────────────────────────────────────────────

/** Zone de décision : autour de la position, sinon autour du lieu affiché. */
function wishRequest(wish: Wish) {
  const s = store.get();
  const origin = s.location.position ?? s.origin ?? PARIS.center;
  return {
    area: bboxAround(origin, wish.radius ?? 12_000),
    origin,
    originIsUser: !!s.location.position,
    text: '',
    dishTerms: [],
    filters: wishToFilters(wish),
    sort: 'relevance' as const,
    now: now(),
  };
}

/** Combien d'adresses répondent à cette envie, et sur combien autour. */
export function wishCount(wish: Wish): { matching: number; around: number } {
  const req = wishRequest(wish);
  // Le chiffre annoncé est celui des adresses que l'app accepte de conseiller.
  const count = (r: typeof req) => eligible(search(CATALOG, r, CERTIFIERS).results, today()).length;
  const matching = count(req);
  const around = count({ ...req, filters: { ...EMPTY_FILTERS, radius: wish.radius } });
  return { matching, around };
}

export function setWish(patch: Partial<Wish>) {
  const wish = { ...store.get().wish, ...patch };
  store.set({ wish });
  storage.write('wish', wish);
}

export function findTrio(more = false) {
  const s = store.get();
  const req = wishRequest(s.wish);
  const results = eligible(search(CATALOG, req, CERTIFIERS).results, today());
  const known = [...s.favorites, ...s.visited, ...s.viewed].map(restaurantById).flatMap((r) => (r ? [r.cuisines[0]] : []));
  const ctx = { today: today(), originIsUser: req.originIsUser, when: s.wish.when, knownCuisines: known };
  let seen = more ? (s.trio?.seen ?? []) : [];
  let picks = recommend(results, { ...ctx, exclude: seen });
  // Tout a été montré : on repart du début, en le disant.
  const exhausted = more && picks.length === 0;
  if (exhausted) {
    seen = [];
    picks = recommend(results, ctx);
  }
  store.set({ trio: { picks, seen: [...seen, ...picks.map((p) => p.ranked.restaurant.id)], total: results.length, exhausted, nonce: Date.now() } });
  vibrate(12);
  track('search_submitted', { results: results.length, zero_query: undefined, understood_place: false, understood_cuisine: !!s.wish.crave, understood_occasion: !!s.wish.who });
}

export function clearTrio() {
  store.set({ trio: undefined });
}

/** Reporte l'envie sur la carte, avec les mêmes filtres. */
export function showWishOnMap() {
  const req = wishRequest(store.get().wish);
  store.set({ tab: 'map', view: 'carousel' });
  runSearch({ filters: req.filters, interpretation: undefined, query: '', area: req.area, areaLabel: req.originIsUser ? 'Autour de toi' : store.get().areaLabel, origin: req.origin, originIsUser: req.originIsUser, camera: { bbox: req.area, nonce: Date.now() }, selectedId: undefined });
}

// ─── Banc d'essai ───────────────────────────────────────────────────────────

export function setEnv(patch: Partial<Env>) {
  const env = { ...store.get().env, ...patch };
  store.set({ env });
  const { fixedTime: _t, fixedLabel: _l, ...persist } = env;
  storage.write('env', persist);
  if ('fixedTime' in patch || 'network' in patch) runSearch();
}

/** Prochaine occurrence d'un jour et d'une heure à Paris (« samedi 00:30 »). */
export function nextParisTime(weekday: number, time: string): number {
  const t = today();
  for (let i = 0; i < 8; i++) {
    const d = addDays(t, i);
    const day = new Date(`${d}T12:00:00Z`).getUTCDay() || 7;
    if (day === weekday) {
      const at = zonedInstant(d, time, 'Europe/Paris');
      if (at.getTime() > Date.now() - 60_000 || i > 0) return at.getTime();
    }
  }
  return Date.now();
}

export function finishOnboarding() {
  store.set({ onboarded: true });
  storage.write('onboarded', true);
}

export function resetDemo() {
  storage.clear();
  location.hash = '';
  location.reload();
}
