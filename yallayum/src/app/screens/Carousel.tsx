// Le carrousel et la carte disent la même chose : la carte au centre est
// l'épingle mise en avant. Défilement natif (il suit le doigt à 120 Hz), la
// sélection ne change que lorsqu'il se pose.

import { useEffect, useRef } from 'react';
import type { Ranked } from '../../domain/ranking';
import { vibrate } from '../haptics';
import { store } from '../state';
import { Button } from '../ui/Button';
import { SpotCard } from './Spot';

const LIMIT = 24;

export function Carousel({ results, selectedId, still, onAll }: { results: Ranked[]; selectedId?: string; still: boolean; onAll: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const settled = useRef<string | undefined>(undefined);
  const timer = useRef(0);
  const shown = results.slice(0, LIMIT);
  // Une épingle touchée hors des premières cartes : on l'ajoute au bout.
  const extra = selectedId && !shown.some((r) => r.restaurant.id === selectedId) ? results.find((r) => r.restaurant.id === selectedId) : undefined;
  const cards = extra ? [...shown, extra] : shown;

  const centered = (): HTMLElement | undefined => {
    const el = scroller.current;
    if (!el) return undefined;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best: HTMLElement | undefined;
    let gap = Infinity;
    for (const c of el.children as unknown as HTMLElement[]) {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (d < gap) [best, gap] = [c, d];
    }
    return best;
  };

  const onScroll = () => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const id = centered()?.dataset.id;
      if (!id || id === store.get().selectedId) return;
      settled.current = id;
      vibrate(6);
      store.set({ selectedId: id });
    }, 90);
  };

  // La sélection vient d'une épingle ou d'une nouvelle recherche : amener sa carte.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !selectedId || settled.current === selectedId) return void (settled.current = undefined);
    const card = el.querySelector<HTMLElement>(`[data-id="${CSS.escape(selectedId)}"]`);
    if (card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  }, [selectedId, results]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="carousel" ref={scroller} onScroll={onScroll} role="list" aria-label="Adresses trouvées">
      {cards.map((x) => (
        <div role="listitem" key={x.restaurant.id} data-id={x.restaurant.id} className="carousel-item" data-current={x.restaurant.id === selectedId || undefined}>
          <SpotCard x={x} source="carousel" />
        </div>
      ))}
      {results.length > LIMIT && (
        <div role="listitem" className="carousel-item is-end">
          <p>Et {results.length - LIMIT} autres dans la zone.</p>
          <Button kind="quiet" icon="list" onClick={onAll}>
            Tout voir en liste
          </Button>
        </div>
      )}
    </div>
  );
}
