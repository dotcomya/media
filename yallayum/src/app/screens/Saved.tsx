// Ma liste : les adresses gardées, classées à la main. On attrape une ligne par
// sa poignée, les voisines s'écartent avant même qu'on la lâche (dnd-kit).
// Au clavier : Espace pour prendre, flèches pour déplacer, Espace pour poser.

import { move } from '@dnd-kit/helpers';
import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import { useMemo } from 'react';
import { CERTIFIERS } from '../../data/demo';
import { rankOne } from '../../domain/ranking';
import { formatDistance } from '../../domain/geo';
import type { Restaurant } from '../../domain/types';
import { vibrate } from '../haptics';
import { now, openPage, restaurantById, setFavorites, setTab, store, toggleFavorite } from '../state';
import { useStore } from '../store';
import { Button, HeartButton, IconButton } from '../ui/Button';
import { cuisineLine, Halal, Open, photoOf } from '../ui/facts';
import { Icon } from '../ui/Icon';
import { Photo } from '../ui/Photo';
import { openFrom } from './Spot';

function SavedRow({ r, index }: { r: Restaurant; index: number }) {
  const { ref, handleRef, isDragging } = useSortable({ id: r.id, index, transition: { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' } });
  const position = useStore(store, (s) => s.location.position);
  const visited = useStore(store, (s) => s.visited.includes(r.id));
  const x = useMemo(() => rankOne(r, { now: now(), origin: position, originIsUser: true, text: '', dishTerms: [], occasions: [], certifiers: CERTIFIERS }), [r, position]);
  return (
    <li ref={ref} className="saved-row" data-dragging={isDragging || undefined}>
      <button ref={handleRef} type="button" className="handle" aria-label={`Déplacer ${r.name}`}>
        <Icon name="grip" size={22} />
      </button>
      <button type="button" className="row-open" onClick={(e) => openFrom(e.currentTarget, r, 'saved')}>
        <Photo id={photoOf(r)} alt="" anchor={`row-${r.id}`} />
        <span className="row-body">
          <strong>{r.name}</strong>
          <span className="spot-meta">
            {cuisineLine(r, 1)}
            {x.distance !== undefined && <span>{formatDistance(x.distance)}</span>}
            {visited && <span>Testé</span>}
          </span>
          <span className="spot-line">
            <Open status={x.open} />
            <Halal status={x.halal} />
          </span>
        </span>
      </button>
      <HeartButton on name={r.name} onToggle={() => toggleFavorite(r.id)} />
    </li>
  );
}

// La poignée ne sert qu'à ça : elle répond tout de suite, sans l'appui long que la
// bibliothèque impose au doigt par défaut. Ailleurs sur la ligne, la page défile.
const SENSORS = [PointerSensor.configure({ activationConstraints: () => undefined }), KeyboardSensor];

export function Saved() {
  const favorites = useStore(store, (s) => s.favorites);
  const viewed = useStore(store, (s) => s.viewed);
  const rows = favorites.map(restaurantById).filter((r): r is Restaurant => !!r);
  const recent = viewed.filter((id) => !favorites.includes(id)).map(restaurantById).filter((r): r is Restaurant => !!r).slice(0, 8);
  return (
    <div className="page saved">
      <header className="page-head">
        <h1>Ma liste</h1>
        <IconButton icon="gear" label="Réglages" onClick={() => openPage({ kind: 'settings', id: 'settings' })} className="is-flat" />
      </header>
      <div className="page-body">
        {rows.length > 1 && <p className="note">Attrape une adresse par sa poignée pour mettre ta prochaine sortie en haut.</p>}
        {rows.length > 0 ? (
          <DragDropProvider
            sensors={SENSORS}
            onDragStart={() => vibrate(10)}
            onDragEnd={(event) => {
              if (event.canceled) return;
              vibrate(6);
              setFavorites(move(favorites, event));
            }}
          >
            <ol className="saved-list">
              {rows.map((r, i) => (
                <SavedRow key={r.id} r={r} index={i} />
              ))}
            </ol>
          </DragDropProvider>
        ) : (
          <div className="empty is-page">
            <strong>Garde ce qui te fait envie</strong>
            <p>Touche le cœur sur une adresse : elle t’attend ici, sur ce téléphone, sans compte.</p>
            <Button kind="primary" onClick={() => setTab('decide')}>
              Trouver une adresse
            </Button>
          </div>
        )}
        {recent.length > 0 && (
          <section className="nearby">
            <h2>Vues récemment</h2>
            <div className="nearby-list">
              {recent.map((r) => (
                <button key={r.id} type="button" className="mini" onClick={(e) => openFrom(e.currentTarget, r, 'recent')}>
                  <Photo id={photoOf(r)} alt="" anchor={`near-${r.id}`} />
                  <strong>{r.name}</strong>
                  <small>{cuisineLine(r, 1)}</small>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
