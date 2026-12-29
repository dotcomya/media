import { useEffect, useRef, useState } from 'preact/hooks';
import { isFeed } from '../model';
import { anotherDrop, freshMemory, openingDrop, SIGNATURE, type Drop, type DropFacts, type DropMemory } from '../lib/drops';
import { useAppState } from '../store';
import { LogoMark } from './Logo';

const KEY = 'nous3-petit-mot';
/** Absence au-delà de laquelle un retour dans l'app compte comme une ouverture. */
const AWAY = 60_000;

function load(): DropMemory | null {
  try {
    const memory = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return memory && Array.isArray(memory.order) ? memory : null;
  } catch {
    return null;
  }
}

function save(memory: DropMemory): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Stockage plein ou bloqué : le mot reviendra, sans conséquence.
  }
}

/**
 * Le petit mot : il tombe du logo à chaque ouverture de l'app, et toucher le logo en fait
 * tomber un autre.
 */
export function useDrops(enabled: boolean) {
  const { profile, entries, sleeps } = useAppState();
  const [shown, setShown] = useState<{ drop: Drop; n: number; leaving: boolean } | null>(null);
  const [hop, setHop] = useState(0);
  const timer = useRef(0);

  const facts = useRef<() => DropFacts>(() => ({ now: Date.now(), babyName: '', birthDate: null, feeds: 0, longestSleepMs: 0 }));
  facts.current = () => ({
    now: Date.now(),
    babyName: profile.babyName,
    birthDate: profile.birthDate,
    feeds: entries.filter(isFeed).length,
    longestSleepMs: sleeps.reduce((best, s) => (s.endAt && !s.deletedAt ? Math.max(best, s.endAt - s.at) : best), 0),
  });

  const hide = () => {
    clearTimeout(timer.current);
    setShown((s) => s && { ...s, leaving: true });
    timer.current = window.setTimeout(() => setShown(null), 260);
  };

  const show = (drop: Drop) => {
    clearTimeout(timer.current);
    setHop((n) => n + 1);
    setShown((s) => ({ drop, n: (s?.n ?? 0) + 1, leaving: false }));
    // Le temps de le lire tranquillement, puis il s'en va tout seul.
    timer.current = window.setTimeout(hide, 6000 + drop.text.length * 60);
  };

  useEffect(() => {
    // Les tests automatisés ne le voient pas tomber tout seul (ils le demandent quand il le faut).
    if (!enabled || navigator.webdriver) return;
    let wait = 0;
    let leftAt = 0;
    const open = () => {
      // Laisse d'abord l'app s'afficher.
      wait = window.setTimeout(() => {
        const now = facts.current();
        const { drop, memory } = openingDrop(now, load() ?? freshMemory(now));
        save(memory);
        show(drop);
      }, 700);
    };
    // À chaque ouverture, et à chaque retour dans l'app après plus d'une minute ailleurs
    // (pas en revenant aussitôt de Raccourcis après avoir lancé le réveil).
    const onVisibility = () => {
      clearTimeout(wait);
      if (document.visibilityState === 'hidden') leftAt = Date.now();
      else if (leftAt && Date.now() - leftAt >= AWAY) open();
    };
    open();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(wait);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const more = () => {
    if (!enabled) return;
    const { drop, memory } = anotherDrop(load() ?? freshMemory(facts.current()));
    save(memory);
    show(drop);
  };

  return { shown, hop, more, hide };
}

export function DropCard({ drop, leaving, onClose }: { drop: Drop; leaving: boolean; onClose: () => void }) {
  return (
    <div class={`drop${leaving ? ' is-leaving' : ''}${drop.party ? ' is-party' : ''}`} role="status" onClick={onClose}>
      <span class="drop-icon" aria-hidden="true">
        {drop.party ? '🎉' : <LogoMark size={22} />}
      </span>
      <p class="drop-text">
        {drop.from && <small>{drop.from}</small>}
        {drop.text}
        {drop.signed && <span class="drop-sign"> — {SIGNATURE}</span>}
      </p>
    </div>
  );
}
