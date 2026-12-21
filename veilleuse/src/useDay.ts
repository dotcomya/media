import { useMemo, useRef, useState } from 'preact/hooks';
import { useNow } from './hooks';
import { formatDayTitle } from './lib/format';
import { entriesOfDay } from './lib/summary';
import { DAY, addDays, startOfDay } from './lib/time';
import { useAppState } from './store';

const SWIPE_PX = 60;

/** Tout ce dont la page du jour a besoin : jour affiché, navigation entre les jours, saisies. */
export function useDay() {
  const { entries, sleeps } = useAppState();
  const now = useNow(15_000);
  // Décalage en jours par rapport à aujourd'hui : reste juste si l'app reste ouverte après minuit.
  const [offset, setOffset] = useState(0);

  const today = startOfDay(now);
  const day = addDays(today, offset);
  const list = useMemo(() => entriesOfDay(entries, day), [entries, day]);
  // Jours marqués d'un point dans le bandeau : ceux avec une saisie (Repas), ceux avec un dodo (Dodo).
  const { oldest, marked } = useMemo(() => {
    const repas = new Set<number>();
    const dodo = new Set<number>();
    let oldest = today;
    for (const entry of entries) {
      const d = startOfDay(entry.at);
      repas.add(d);
      oldest = Math.min(oldest, d);
    }
    for (const sleep of sleeps) {
      // Une nuit à cheval sur minuit marque les deux jours.
      const last = Math.min(today, startOfDay(Math.max(sleep.at, (sleep.endAt ?? now) - 1)));
      for (let d = startOfDay(sleep.at); d <= last; d = addDays(d, 1)) dodo.add(d);
      oldest = Math.min(oldest, startOfDay(sleep.at));
    }
    return { oldest, marked: { repas, dodo } };
  }, [entries, sleeps, today]);

  const go = (delta: number) => setOffset((o) => Math.min(0, o + delta));

  // Balayage horizontal : vers la gauche = jour suivant, vers la droite = veille.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swipe = {
    onTouchStart: (e: TouchEvent) => {
      touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e: TouchEvent) => {
      const start = touchStart.current;
      touchStart.current = null;
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 1.5 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
    },
  };

  return {
    entries,
    now,
    day,
    isToday: offset === 0,
    backToToday: () => setOffset(0),
    list,
    marked,
    swipe,
    title: formatDayTitle(day, now),
    strip: {
      today,
      selected: day,
      oldest,
      onSelect: (d: number) => setOffset(Math.min(0, Math.round((d - today) / DAY))),
    },
  };
}

export type DayState = ReturnType<typeof useDay>;
