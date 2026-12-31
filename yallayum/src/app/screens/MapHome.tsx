// Accueil : la carte en plein écran, la recherche posée dessus, et le
// carrousel synchronisé avec les épingles.

import { AnimatePresence, animate, motion, useDragControls, useMotionValue, type PanInfo } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_PHOTOS } from '../../data/photos';
import { CATEGORIES, isCategoryActive, toggleCategory } from '../../domain/categories';
import { activeFilterKeys, filterLabel } from '../../domain/filters';
import { SORT_LABELS, type SortKey } from '../../domain/ranking';
import type { BBox } from '../../domain/types';
import { CERTIFIERS } from '../../data/demo';
import { project, SPRING, TWEEN } from '../motion';
import { clearFilters, dropFilter, expandArea, openOverlay, recenter, runSearch, searchVisibleArea, setFilters, store } from '../state';
import { useStore } from '../store';
import { Button, IconButton } from '../ui/Button';
import { Count } from '../ui/Count';
import { Glass } from '../ui/Glass';
import { Icon } from '../ui/Icon';
import { Photo } from '../ui/Photo';
import { Carousel } from './Carousel';
import { SpotRow } from './Spot';

export function SearchBar() {
  const query = useStore(store, (s) => s.query);
  const filters = useStore(store, (s) => s.filters);
  const count = activeFilterKeys(filters).length;
  return (
    <Glass>
      <div className="searchbar">
        <button type="button" className="searchbar-main" onClick={() => openOverlay({ kind: 'search' })}>
          <Icon name="search" size={22} />
          <span className={query ? '' : 'is-placeholder'}>{query || 'Un plat, un quartier, une envie'}</span>
        </button>
        {(query || count > 0) && <IconButton icon="close" label="Effacer la recherche" onClick={clearFilters} className="is-flat" />}
        <button type="button" className="searchbar-filter" onClick={() => openOverlay({ kind: 'filters' })} aria-label={count ? `Filtres, ${count} actifs` : 'Filtres'}>
          <Icon name="sliders" size={22} />
          {count > 0 && <span className="dot-count">{count}</span>}
        </button>
      </div>
    </Glass>
  );
}

export function CategoryChips() {
  const filters = useStore(store, (s) => s.filters);
  const extra = activeFilterKeys(filters).filter((k) => k !== 'cuisines' && k !== 'occasions' && k !== 'openNow');
  return (
    <div className="chips" role="group" aria-label="Envies">
      <button type="button" className="chip" aria-pressed={filters.openNow} onClick={() => setFilters({ ...filters, openNow: !filters.openNow }, 'openNow')}>
        <Icon name="clock" size={18} />
        Ouvert
      </button>
      {extra.map((k) => (
        <button key={k} type="button" className="chip" aria-pressed="true" aria-label={`Retirer ${filterLabel(k, filters, CERTIFIERS)}`} onClick={() => dropFilter(k)}>
          {filterLabel(k, filters, CERTIFIERS)}
          <Icon name="close" size={16} />
        </button>
      ))}
      {CATEGORIES.map((c) => (
        <button key={c.id} type="button" className="chip has-photo" aria-pressed={isCategoryActive(filters, c)} onClick={() => setFilters(toggleCategory(filters, c), c.cuisines.length ? 'cuisines' : 'occasions')}>
          <Photo id={CATEGORY_PHOTOS[c.id]} alt="" eager />
          {c.label}
        </button>
      ))}
    </div>
  );
}

/** Rien dans la zone : dire pourquoi, et proposer des sorties chiffrées. */
export function NoResults() {
  const response = useStore(store, (s) => s.response);
  const filters = useStore(store, (s) => s.filters);
  const fixes = response.diagnosis?.fixes ?? [];
  const [uncertain, setUncertain] = useState(false);
  if (uncertain && response.uncertain.length) {
    return (
      <div className="empty">
        <strong>Horaires à confirmer</strong>
        <p>Ces adresses correspondent, mais leurs horaires n’ont pas été vérifiés récemment. Un appel évite un détour.</p>
        {response.uncertain.slice(0, 3).map((x) => (
          <SpotRow key={x.restaurant.id} x={x} source="uncertain" />
        ))}
      </div>
    );
  }
  return (
    <div className="empty" role="status">
      <strong>{response.areaEmpty ? 'Pas encore d’adresse ici' : 'Rien ne coche toutes les cases'}</strong>
      <p>
        {response.areaEmpty
          ? 'Cette zone n’est pas couverte pour le moment. Élargis, ou propose une adresse que tu connais.'
          : response.diagnosis?.impossible
            ? fixes.length
              ? 'Cette combinaison n’existe nulle part dans le catalogue. Voici ce qui la débloque.'
              : 'Cette combinaison n’existe nulle part dans le catalogue. Repars d’une envie plus large.'
            : 'Un critère de moins et ça repart.'}
      </p>
      <div className="empty-actions">
        {fixes.map((f) => (
          <Button key={f.label} kind="quiet" onClick={() => (f.kind === 'expand' ? expandArea() : f.kind === 'remove' && f.key ? dropFilter(f.key) : setUncertain(true))}>
            {f.label} ({f.count})
          </Button>
        ))}
        {response.areaEmpty && (
          <>
            <Button kind="quiet" onClick={() => openOverlay({ kind: 'city' })}>
              Changer de ville
            </Button>
            <Button kind="quiet" onClick={() => openOverlay({ kind: 'report' })}>
              Proposer une adresse
            </Button>
          </>
        )}
        {!response.areaEmpty && activeFilterKeys(filters).length > 1 && (
          <Button kind={fixes.length ? 'plain' : 'primary'} onClick={clearFilters}>
            Tout effacer
          </Button>
        )}
      </div>
    </div>
  );
}

export function ResultsList({ source }: { source: string }) {
  const response = useStore(store, (s) => s.response);
  const sort = useStore(store, (s) => s.sort);
  const [limit, setLimit] = useState(20);
  useEffect(() => setLimit(20), [response]);
  if (!response.results.length) return <NoResults />;
  return (
    <div className="results">
      <div className="sorts" role="radiogroup" aria-label="Trier">
        {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={sort === k} className="sort" onClick={() => runSearch({ sort: k })}>
            {SORT_LABELS[k]}
            {sort === k && <motion.span layoutId={`sort-${source}`} className="sort-mark" transition={SPRING.layout} />}
          </button>
        ))}
      </div>
      {response.results.slice(0, limit).map((x) => (
        <SpotRow key={x.restaurant.id} x={x} source={source} />
      ))}
      {response.results.length > limit && (
        <Button kind="quiet" block onClick={() => setLimit(limit + 20)}>
          Voir la suite ({response.results.length - limit})
        </Button>
      )}
      {response.uncertain.length > 0 && (
        <details className="uncertain">
          <summary>
            {response.uncertain.length} {response.uncertain.length > 1 ? 'adresses aux horaires non confirmés' : 'adresse aux horaires non confirmés'}
          </summary>
          {response.uncertain.map((x) => (
            <SpotRow key={x.restaurant.id} x={x} source="uncertain" />
          ))}
        </details>
      )}
    </div>
  );
}

/** « Autour de toi » suit une virgule ; « Paris » garde sa capitale. */
const lowerFirst = (s: string) => (s.startsWith('Autour') ? `a${s.slice(1)}` : s);

function ListSheet({ onClose }: { onClose: () => void }) {
  const total = useStore(store, (s) => s.response.results.length);
  const label = useStore(store, (s) => s.areaLabel);
  const drag = useDragControls();
  const y = useMotionValue(0);
  const end = (_: unknown, info: PanInfo) => {
    if (info.offset.y + project(info.velocity.y) > 260) onClose();
    else animate(y, 0, { ...SPRING.sheet, velocity: info.velocity.y });
  };
  return (
    <motion.section
      className="listsheet"
      aria-label="Liste des adresses"
      style={{ y }}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={SPRING.sheet}
      drag="y"
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.04, bottom: 1 }}
      dragMomentum={false}
      onDragEnd={end}
    >
      <header className="listsheet-head" onPointerDown={(e) => !(e.target as HTMLElement).closest('button') && drag.start(e)}>
        <span className="grab" aria-hidden="true" />
        <h2>
          <Count value={total} /> {total > 1 ? 'adresses' : 'adresse'}, {lowerFirst(label)}
        </h2>
        <Button kind="quiet" icon="map" onClick={onClose}>
          Carte
        </Button>
      </header>
      <div className="listsheet-body">
        <ResultsList source="list" />
      </div>
    </motion.section>
  );
}

interface Props {
  wide: boolean;
  still: boolean;
  moved?: BBox;
  onSearched: () => void;
  mapFailed: boolean;
}

export function MapHome({ wide, still, moved, onSearched, mapFailed }: Props) {
  const results = useStore(store, (s) => s.response.results);
  const selectedId = useStore(store, (s) => s.selectedId);
  const view = useStore(store, (s) => s.view);
  const areaLabel = useStore(store, (s) => s.areaLabel);
  const locating = useStore(store, (s) => s.location.status === 'locating');
  const offline = useStore(store, (s) => s.env.network === 'offline');
  const total = results.length;
  const list = view === 'list' && !wide;
  const label = useMemo(() => (total > 1 ? 'adresses' : 'adresse'), [total]);

  return (
    <div className="home">
      <div className="home-top">
        <SearchBar />
        <CategoryChips />
        <AnimatePresence>
          {moved && !list && (
            <motion.div className="here" initial={{ opacity: 0, y: -8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={TWEEN.base}>
              <Button
                kind="primary"
                icon="refresh"
                onClick={() => {
                  searchVisibleArea(moved);
                  onSearched();
                }}
              >
                Chercher ici
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        {offline && (
          <p className="offline" role="status">
            <Icon name="wifiOff" size={18} /> Hors ligne : dernières adresses connues, à vérifier avant de partir.
          </p>
        )}
      </div>

      {wide ? (
        <div className="home-panel">
          <p className="home-count">
            <Count value={total} /> {label}, {lowerFirst(areaLabel)}
          </p>
          <ResultsList source="list" />
        </div>
      ) : (
        <div className="home-bottom" inert={list}>
          <div className="home-tools">
            <button type="button" className="tool" onClick={() => store.set({ view: 'list' })} disabled={!total}>
              <Icon name="list" size={20} />
              <span>
                <Count value={total} /> {label}
              </span>
            </button>
            <button type="button" className="tool is-round" onClick={recenter} aria-label="Me localiser" aria-busy={locating}>
              {locating ? <span className="spinner" aria-hidden="true" /> : <Icon name="locate" size={22} />}
            </button>
          </div>
          {total ? <Carousel results={results} selectedId={selectedId} still={still} onAll={() => store.set({ view: 'list' })} /> : <NoResults />}
        </div>
      )}
      {mapFailed && (
        <p className="mapfail" role="status">
          La carte ne se charge pas. Les adresses restent là, en liste.
        </p>
      )}
      <AnimatePresence>{list && <ListSheet key="list" onClose={() => store.set({ view: 'carousel' })} />}</AnimatePresence>
    </div>
  );
}
