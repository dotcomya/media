// Une adresse, en carte (carrousel) ou en ligne (listes). Toute la surface
// ouvre la fiche ; le cœur est un bouton à part.

import type { Ranked } from '../../domain/ranking';
import { formatDistance } from '../../domain/geo';
import type { Restaurant } from '../../domain/types';
import { store, toggleFavorite, openRestaurant } from '../state';
import { useStore } from '../store';
import { HeartButton } from '../ui/Button';
import { cuisineLine, Halal, Open, photoOf, priceShort } from '../ui/facts';
import { Photo } from '../ui/Photo';

export function openFrom(el: Element, r: Restaurant, source: string) {
  const photo = el.querySelector('.photo') ?? el;
  openRestaurant(r.id, source, photo.getBoundingClientRect());
}

function Meta({ x }: { x: Ranked }) {
  const price = priceShort(x.restaurant);
  return (
    <span className="spot-meta">
      {cuisineLine(x.restaurant, 1)}
      {price && <span>{price}</span>}
      {x.distance !== undefined && <span>{formatDistance(x.distance)}</span>}
    </span>
  );
}

export function SpotCard({ x, source }: { x: Ranked; source: string }) {
  const r = x.restaurant;
  const saved = useStore(store, (s) => s.favorites.includes(r.id));
  return (
    <article className="card" data-id={r.id}>
      <button type="button" className="card-open" onClick={(e) => openFrom(e.currentTarget, r, source)}>
        <Photo id={photoOf(r)} alt="" anchor={r.id} />
        {x.sponsored && <span className="ad">Sponsorisé</span>}
        <span className="card-body">
          <strong>{r.name}</strong>
          <Meta x={x} />
          <span className="spot-line">
            <Open status={x.open} />
            <Halal status={x.halal} />
          </span>
        </span>
      </button>
      <HeartButton on={saved} name={r.name} onToggle={() => toggleFavorite(r.id)} className="on-photo" />
    </article>
  );
}

export function SpotRow({ x, source }: { x: Ranked; source: string }) {
  const r = x.restaurant;
  const saved = useStore(store, (s) => s.favorites.includes(r.id));
  return (
    <article className="row" data-id={r.id}>
      <button type="button" className="row-open" onClick={(e) => openFrom(e.currentTarget, r, source)}>
        <Photo id={photoOf(r)} alt="" anchor={`row-${r.id}`} />
        <span className="row-body">
          <strong>{r.name}</strong>
          <Meta x={x} />
          <span className="spot-line">
            <Open status={x.open} />
            <Halal status={x.halal} />
          </span>
          {x.sponsored && <span className="ad is-inline">Sponsorisé</span>}
        </span>
      </button>
      <HeartButton on={saved} name={r.name} onToggle={() => toggleFavorite(r.id)} />
    </article>
  );
}
