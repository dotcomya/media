// Recherche : un seul champ. Ce qui a été compris s'affiche avant de valider,
// les adresses sortent dès la deuxième lettre.

import { motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { autocomplete, interpret, placeById } from '../../domain/query';
import { isDiscoverable } from '../../domain/publication';
import { cuisine } from '../../domain/taxonomy';
import { TWEEN } from '../motion';
import { CATALOG, choosePlace, closeOverlay, mapCenter, openRestaurant, restaurantById, searchAroundMe, setConsent, setFilters, store, submitQuery } from '../state';
import { useStore } from '../store';
import { IconButton } from '../ui/Button';
import { photoOf } from '../ui/facts';
import { Icon, type IconName } from '../ui/Icon';
import { Photo } from '../ui/Photo';
import { useFocusTrap } from '../ui/Sheet';

const IDEAS = ['Grillades moins de 15 €', 'Dîner en amoureux', 'Ramen ouvert maintenant', 'Brunch à Montreuil', 'Entre amis après 23 h'];

function Line({ icon, photo, label, detail, onClick }: { icon?: IconName; photo?: string; label: string; detail?: string; onClick: () => void }) {
  return (
    <button type="button" className="line" onClick={onClick}>
      {photo ? <Photo id={photo} alt="" className="is-thumb" eager /> : <span className="line-icon">{icon && <Icon name={icon} size={20} />}</span>}
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
    </button>
  );
}

export function Search() {
  const query = useStore(store, (s) => s.query);
  const recent = useStore(store, (s) => s.recent);
  const viewed = useStore(store, (s) => s.viewed);
  const position = useStore(store, (s) => s.location.position);
  const area = useStore(store, (s) => s.area);
  const [value, setValue] = useState(query);
  const input = useRef<HTMLInputElement>(null);
  const root = useFocusTrap(closeOverlay, 'input');
  const origin = position ?? mapCenter(area);
  const groups = useMemo(() => autocomplete(value, CATALOG.filter(isDiscoverable), origin), [value]);
  const understood = useMemo(() => (value.trim().length > 2 ? interpret(value, { origin }) : undefined), [value]);
  const chips = understood?.chips.filter((c) => c.kind !== 'text') ?? [];
  const submit = (q: string) => {
    if (!q.trim()) return;
    submitQuery(q);
    closeOverlay();
  };
  const choose = (id: string) => {
    const place = placeById(id);
    if (!place) return;
    store.set({ query: '', interpretation: undefined, tab: 'map' });
    choosePlace(place);
    closeOverlay();
  };
  const found = groups.places.length + groups.restaurants.length + groups.cuisines.length + groups.occasions.length;

  return (
    <motion.div ref={root} className="search" role="dialog" aria-modal="true" aria-label="Rechercher" tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={TWEEN.fast}>
      <form
        className="search-field"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
      >
        <IconButton icon="back" label="Fermer la recherche" onClick={closeOverlay} className="is-flat" />
        <input ref={input} type="search" enterKeyHint="search" autoComplete="off" aria-label="Rechercher" placeholder="Un plat, un quartier, une envie" value={value} onChange={(e) => setValue(e.target.value)} />
        {value && (
          <IconButton
            icon="close"
            label="Effacer"
            className="is-flat"
            onClick={() => {
              setValue('');
              input.current?.focus();
            }}
          />
        )}
      </form>

      <div className="search-body">
        {chips.length > 0 && (
          <button type="button" className="understood" onClick={() => submit(value)}>
            <span>
              Chercher <strong>{chips.map((c) => c.label).join(', ')}</strong>
              {understood?.text ? <> et « {understood.text} »</> : null}
            </span>
            <Icon name="arrow" size={20} />
          </button>
        )}
        {understood && understood.placeAlternatives.length > 0 && (
          <p className="note">
            {understood.place?.name} en {understood.place?.context}.{' '}
            {understood.placeAlternatives.map((p) => (
              <button key={p.id} type="button" className="link" onClick={() => choose(p.id)}>
                Plutôt {p.name}, {p.context} ?
              </button>
            ))}
          </p>
        )}

        {!value && (
          <>
            <Line icon="locate" label="Autour de moi" onClick={() => (searchAroundMe(), store.set({ tab: 'map' }), closeOverlay())} />
            {recent.length > 0 && (
              <section>
                <h2>Tes recherches</h2>
                {recent.slice(0, 4).map((q) => (
                  <Line key={q} icon="history" label={q} onClick={() => submit(q)} />
                ))}
                <button type="button" className="link is-muted" onClick={() => setConsent({ history: false })}>
                  Effacer et ne plus les garder
                </button>
              </section>
            )}
            {viewed.length > 0 && (
              <section>
                <h2>Vues récemment</h2>
                {viewed.slice(0, 3).map((id) => {
                  const r = restaurantById(id);
                  return r && <Line key={id} photo={photoOf(r)} label={r.name} detail={r.address.district} onClick={() => (closeOverlay(), openRestaurant(id, 'recent'))} />;
                })}
              </section>
            )}
            <section>
              <h2>Tu peux écrire comme tu parles</h2>
              {IDEAS.map((q) => (
                <Line key={q} icon="search" label={q} onClick={() => submit(q)} />
              ))}
            </section>
          </>
        )}

        {value && groups.restaurants.length > 0 && (
          <section>
            <h2>Adresses</h2>
            {groups.restaurants.map((g) => {
              const r = restaurantById(g.id);
              return <Line key={g.id} photo={r && photoOf(r)} label={g.label} detail={g.detail} onClick={() => (closeOverlay(), openRestaurant(g.id, 'search'))} />;
            })}
          </section>
        )}
        {value && groups.places.length > 0 && (
          <section>
            <h2>Lieux</h2>
            {groups.places.map((p) => (
              <Line key={p.id} icon="pin" label={p.label} detail={p.detail} onClick={() => choose(p.id)} />
            ))}
          </section>
        )}
        {value && groups.cuisines.length + groups.occasions.length > 0 && (
          <section>
            <h2>Envies</h2>
            {groups.cuisines.map((c) => (
              <Line key={c.id} icon={cuisine(c.id)?.icon} label={c.label} onClick={() => (setFilters({ ...store.get().filters, cuisines: [c.id] }, 'cuisines'), store.set({ tab: 'map', query: '', interpretation: undefined }), closeOverlay())} />
            ))}
            {groups.occasions.map((o) => (
              <Line key={o.id} icon="heart" label={o.label} onClick={() => (setFilters({ ...store.get().filters, occasions: [o.id] }, 'occasions'), store.set({ tab: 'map', query: '', interpretation: undefined }), closeOverlay())} />
            ))}
          </section>
        )}
        {value.trim().length > 1 && found === 0 && chips.length === 0 && (
          <div className="empty" role="status">
            <strong>Pas de « {value.trim()} » pour l’instant</strong>
            <p>Essaie un plat, un quartier ou une occasion. Si l’adresse existe, dis-le-nous et on la vérifie.</p>
            <button type="button" className="link" onClick={() => store.set({ overlay: { kind: 'report' } })}>
              Proposer une adresse
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
