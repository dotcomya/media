import { TAGS, isFeed, type Entry, type Sleep, type Tag } from '../model';
import { HOUR, MINUTE, addDays, isInDay } from './time';

/** Délai conseillé entre deux repas (tétée ou biberon). */
export const FEED_INTERVAL_MS = 2 * HOUR + 30 * MINUTE;

/** Nombre de saisies de la journée contenant chaque étiquette. */
export type DaySummary = Record<Tag, number>;

/** Saisies non supprimées d'une journée, de la plus récente à la plus ancienne. */
export function entriesOfDay(entries: Entry[], dayStart: number): Entry[] {
  return entries.filter((e) => e.deletedAt === null && isInDay(e.at, dayStart)).sort((a, b) => b.at - a.at);
}

export function summarizeDay(entries: Entry[], dayStart: number): DaySummary {
  const summary = Object.fromEntries(TAGS.map((tag) => [tag, 0])) as DaySummary;
  for (const entry of entriesOfDay(entries, dayStart)) for (const tag of entry.tags) summary[tag]++;
  return summary;
}

/**
 * Pour chaque saisie, l'heure du prochain repas à ce moment-là : dernier repas
 * (tétée ou biberon) jusqu'à cette saisie incluse, + 2 h 30. id → ms.
 */
export function nextFeedByEntry(entries: Entry[], interval = FEED_INTERVAL_MS): Map<string, number> {
  const result = new Map<string, number>();
  let lastFeedAt: number | null = null;
  for (const entry of entries.filter((e) => e.deletedAt === null).sort((a, b) => a.at - b.at)) {
    if (isFeed(entry)) lastFeedAt = entry.at;
    if (lastFeedAt !== null) result.set(entry.id, lastFeedAt + interval);
  }
  return result;
}

/** Temps de dodo pris sur une journée (un dodo à cheval sur minuit compte pour les deux jours). */
export function sleepInDay(sleeps: Sleep[], dayStart: number, now = Date.now()): number {
  const dayEnd = addDays(dayStart, 1);
  return sleeps
    .filter((s) => s.deletedAt === null)
    .reduce((total, s) => total + Math.max(0, Math.min(s.endAt ?? now, dayEnd, now) - Math.max(s.at, dayStart)), 0);
}

/** Les dodos d'une journée (une nuit à cheval sur minuit apparaît les deux jours), du plus récent au plus ancien. */
export function sleepsOfDay(sleeps: Sleep[], dayStart: number): Sleep[] {
  const dayEnd = addDays(dayStart, 1);
  return sleeps
    .filter((s) => s.deletedAt === null && s.at < dayEnd && (s.endAt ?? Infinity) > dayStart)
    .sort((a, b) => b.at - a.at);
}

/** Fin du dernier dodo : bébé est éveillé depuis. null s'il dort, ou si aucun dodo n'est noté. */
export function awakeSince(sleeps: Sleep[]): number | null {
  const live = sleeps.filter((s) => s.deletedAt === null);
  if (live.some((s) => s.endAt === null)) return null;
  const ends = live.map((s) => s.endAt as number);
  return ends.length ? Math.max(...ends) : null;
}

/** Une journée en chiffres : saisies par étiquette, repas, lait donné au biberon, dodo. */
export interface DayStats {
  day: number;
  counts: DaySummary;
  /** Saisies avec une tétée ou un biberon (une tétée complétée d'un biberon compte pour un repas). */
  meals: number;
  ml: number;
  /** Nombre de saisies : 0 = rien de noté ce jour-là. */
  total: number;
  /** Temps de dodo ce jour-là, en ms. */
  sleepMs: number;
}

export function dayStats(entries: Entry[], dayStart: number, sleeps: Sleep[] = [], now = Date.now()): DayStats {
  const list = entriesOfDay(entries, dayStart);
  return {
    day: dayStart,
    counts: summarizeDay(entries, dayStart),
    meals: list.filter(isFeed).length,
    ml: list.reduce((sum, e) => sum + (e.tags.includes('bottle') ? (e.ml ?? 0) : 0), 0),
    total: list.length,
    sleepMs: sleepInDay(sleeps, dayStart, now),
  };
}

/** Moyennes par jour (repas, lait, et chaque étiquette). */
export type DayAverage = Record<Tag | 'meals' | 'ml', number>;

export interface WeekStats {
  /** Les 7 derniers jours, du plus récent (aujourd'hui) au plus ancien. */
  days: DayStats[];
  /** Moyenne sur les jours terminés où quelque chose a été noté ; null s'il n'y en a pas. */
  average: DayAverage | null;
  /** Dodo moyen par jour (ms), sur les jours terminés où un dodo est noté ; null sinon. */
  sleepAverage: number | null;
  /** Temps entre deux repas sur la semaine : moyenne et plus longue pause, null s'il n'y a pas assez de repas. */
  gaps: { mean: number; longest: number } | null;
}

// Au-delà, c'est sans doute un oubli de saisie plutôt qu'une vraie pause entre deux repas.
const MAX_GAP_MS = 12 * HOUR;

export function weekStats(entries: Entry[], today: number, sleeps: Sleep[] = [], now = Date.now()): WeekStats {
  const days = Array.from({ length: 7 }, (_, i) => dayStats(entries, addDays(today, -i), sleeps, now));
  const complete = days.slice(1).filter((d) => d.total > 0);
  const mean = (list: DayStats[], pick: (d: DayStats) => number) => list.reduce((sum, d) => sum + pick(d), 0) / list.length;
  const slept = days.slice(1).filter((d) => d.sleepMs > 0);
  const average = complete.length
    ? ({
        meals: mean(complete, (d) => d.meals),
        ml: mean(complete, (d) => d.ml),
        ...Object.fromEntries(TAGS.map((tag) => [tag, mean(complete, (d) => d.counts[tag])])),
      } as DayAverage)
    : null;
  const sleepAverage = slept.length ? mean(slept, (d) => d.sleepMs) : null;

  const start = addDays(today, -6);
  const feeds = entries
    .filter((e) => e.deletedAt === null && isFeed(e) && e.at >= start && e.at < addDays(today, 1))
    .map((e) => e.at)
    .sort((a, b) => a - b);
  const spans = feeds.slice(1).map((t, i) => t - feeds[i]).filter((span) => span > 0 && span <= MAX_GAP_MS);
  const gaps = spans.length
    ? { mean: spans.reduce((a, b) => a + b, 0) / spans.length, longest: Math.max(...spans) }
    : null;

  return { days, average, sleepAverage, gaps };
}
