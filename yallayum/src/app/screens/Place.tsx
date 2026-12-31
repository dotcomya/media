// La fiche. Elle s'ouvre depuis la photo touchée et y retourne. L'ordre suit la
// décision : est-ce ouvert, est-ce loin, combien, qui atteste le halal ; puis
// le reste. L'itinéraire reste sous le pouce.

import { type MotionValue, animate, AnimatePresence, motion, useMotionValue, usePresence, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CERTIFIERS } from '../../data/demo';
import { resolveRestaurantLink, restaurantUrl } from '../../domain/deeplink';
import { formatAgo, formatDate, formatPrice } from '../../domain/format';
import { distanceMeters, formatDistance } from '../../domain/geo';
import { halalHeadline, METHOD_LABELS, SCOPE_LABELS, TRUST_LEVELS } from '../../domain/halal';
import { localClock, upcomingExceptions, weekTable } from '../../domain/hours';
import { isDiscoverable } from '../../domain/publication';
import { rankOne } from '../../domain/ranking';
import { cuisineRoot } from '../../domain/recommend';
import { amenity } from '../../domain/taxonomy';
import type { Restaurant } from '../../domain/types';
import { project, SPRING, TWEEN } from '../motion';
import { CATALOG, closePage, now, openOverlay, openRestaurant, restaurantById, showOnMap, store, toast, toggleFavorite, toggleVisited, today, track, type Page } from '../state';
import { useStore } from '../store';
import { Button, CopyButton, HeartButton, IconButton } from '../ui/Button';
import { cuisineLine, openText, photoOf, TRUST_ICON } from '../ui/facts';
import { Icon } from '../ui/Icon';
import { Photo } from '../ui/Photo';
import { useFocusTrap } from '../ui/Sheet';
import { openFrom } from './Spot';

function useRanked(r: Restaurant) {
  const position = useStore(store, (s) => s.location.position);
  const origin = useStore(store, (s) => s.origin);
  const fixedTime = useStore(store, (s) => s.env.fixedTime);
  return useMemo(() => rankOne(r, { now: now(), origin: position ?? origin, originIsUser: !!position, text: '', dishTerms: [], occasions: [], certifiers: CERTIFIERS }), [r, position, origin, fixedTime]);
}

/** Ouverture depuis la photo, fermeture au doigt : une seule valeur, `p`, de 0 (vignette) à 1 (fiche). */
function useContainer(page: Page, anchorId: string) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const p = useMotionValue(0);
  const pull = useMotionValue(0);
  const [present, remove] = usePresence();
  const from = useRef<{ l: number; t: number; w: number; h: number } | undefined>(undefined);
  const size = useRef({ w: 400, h: 800, hero: 400 });

  const relative = (r?: DOMRect) => {
    const box = root.current?.parentElement?.getBoundingClientRect();
    return r && box && r.width ? { l: r.left - box.left, t: r.top - box.top, w: r.width, h: r.height } : undefined;
  };

  useLayoutEffect(() => {
    const el = root.current!;
    size.current = { w: el.offsetWidth, h: el.offsetHeight, hero: el.querySelector<HTMLElement>('.hero')?.offsetHeight ?? 380 };
    from.current = relative(page.from);
    if (reduced) p.set(1);
    else void animate(p, 1, SPRING.sheet);
  }, []);

  useEffect(() => {
    if (present) return;
    if (reduced) return remove();
    // La vignette d'origine est-elle encore visible ? Sinon la fiche glisse vers le bas.
    const source = [...document.querySelectorAll<HTMLElement>('[data-anchor]')].find((n) => {
      if (n.dataset.anchor?.replace(/^(row|pick|near)-/, '') !== anchorId || root.current?.contains(n)) return false;
      const b = n.getBoundingClientRect();
      return b.width > 0 && b.bottom > 80 && b.top < innerHeight - 60 && b.left < innerWidth && b.right > 0;
    });
    from.current = relative(source?.getBoundingClientRect());
    void animate(pull, 0, SPRING.sheet);
    animate(p, 0, SPRING.sheet).then(remove);
  }, [present]);

  const clipPath = useTransform([p, pull], ([v, d]: number[]) => {
    const f = from.current;
    const { w, h } = size.current;
    const k = 1 - v;
    const drag = Math.min(1, d / 240);
    if (!f) return `inset(0px 0px 0px 0px round ${20 * drag}px)`;
    return `inset(${f.t * k}px ${(w - f.l - f.w) * k}px ${(h - f.t - f.h) * k}px ${f.l * k}px round ${16 * k + 20 * drag}px)`;
  });
  const y = useTransform([p, pull], ([v, d]: number[]) => (from.current ? 0 : (1 - v) * size.current.h) + d * 0.55);
  const scale = useTransform(pull, (d) => 1 - Math.min(0.08, d / 3200));
  const heroTransform = useTransform(p, (v) => {
    const f = from.current;
    if (!f) return 'none';
    const { w, hero } = size.current;
    const s = Math.max(f.w / w, f.h / hero);
    const k = 1 - v;
    return `translate(${(f.l + f.w / 2 - w / 2) * k}px, ${(f.t + f.h / 2 - hero / 2) * k}px) scale(${s + (1 - s) * v})`;
  });
  const bodyOpacity = useTransform(p, [0.66, 0.96], [0, 1]);

  // Tirer vers le bas depuis le haut de la fiche la referme.
  useEffect(() => {
    const el = root.current;
    const scroller = el?.querySelector<HTMLElement>('.place-scroll');
    if (!el || !scroller) return;
    let start: { x: number; y: number; t: number; on: boolean } | undefined;
    let last = { y: 0, t: 0, v: 0 };
    const down = (e: TouchEvent) => {
      start = scroller.scrollTop <= 0 && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, on: false } : undefined;
      last = { y: e.touches[0].clientY, t: e.timeStamp, v: 0 };
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!start.on) {
        if (dy < 6 && Math.abs(dx) < 6) return;
        if (dy <= Math.abs(dx)) return void (start = undefined);
        start.on = true;
      }
      if (e.cancelable) e.preventDefault();
      const dt = Math.max(1, e.timeStamp - last.t);
      last = { y: e.touches[0].clientY, t: e.timeStamp, v: ((e.touches[0].clientY - last.y) / dt) * 1000 };
      pull.set(Math.max(0, dy));
    };
    const up = () => {
      if (!start?.on) return;
      start = undefined;
      if (pull.get() + project(last.v) > 220) closePage();
      else animate(pull, 0, { ...SPRING.sheet, velocity: last.v });
    };
    const cancel = () => {
      start = undefined;
      animate(pull, 0, SPRING.sheet);
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', up);
    el.addEventListener('touchcancel', cancel);
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
    };
  }, []);

  return { root, clipPath, y, scale, heroTransform, bodyOpacity };
}

/** « Bien pour un date ou un déjeuner pro. Ambiance cosy. » */
const OCCASION_TEXT: Record<string, string> = {
  date: 'un date',
  amis: 'une sortie entre amis',
  famille: 'manger en famille',
  rapide: 'un déjeuner rapide',
  business: 'un déjeuner pro',
  special: 'une grande occasion',
};
const VIBE_TEXT: Record<string, string> = { cosy: 'cosy', street: 'street food', chill: 'décontractée', festif: 'animée' };
const join = (xs: string[], last: string) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${last} ${xs[xs.length - 1]}` : xs[0]);

function goodForText(ids: string[]): string {
  const uses = ids.map((o) => OCCASION_TEXT[o]).filter(Boolean);
  const vibes = ids.map((o) => VIBE_TEXT[o]).filter(Boolean);
  return [uses.length ? `Bien pour ${join(uses, 'ou')}.` : '', vibes.length ? `Ambiance ${join(vibes, 'et')}.` : ''].filter(Boolean).join(' ');
}

function Gallery({ r, fade }: { r: Restaurant; fade: MotionValue<number> }) {
  const [at, setAt] = useState(0);
  const n = r.media.length;
  return (
    <>
      <div className="gallery" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {r.media.map((m, i) => (
          <Photo key={m.id} id={m.src} alt={`${m.alt} (photo d’illustration)`} size={900} eager={i === 0} />
        ))}
      </div>
      {r.media.some((m) => m.kind === 'illustration') && (
        <motion.span className="hero-tag" style={{ opacity: fade }}>
          Photo d’illustration
        </motion.span>
      )}
      {n > 1 && (
        <motion.span className="hero-dots" aria-hidden="true" style={{ opacity: fade }}>
          {r.media.map((m, i) => (
            <span key={m.id} data-on={i === at || undefined} />
          ))}
        </motion.span>
      )}
    </>
  );
}

function HalalBlock({ r }: { r: Restaurant }) {
  const { halal } = useRanked(r);
  const day = today();
  const info = TRUST_LEVELS[halal.level];
  const rows: [string, string][] = [];
  if (halal.claim) {
    rows.push(['Vérifié', `${formatDate(halal.lastCheckedAt ?? halal.claim.evidenceDate)}, ${formatAgo(halal.lastCheckedAt ?? halal.claim.evidenceDate, day)}`]);
    rows.push(['Comment', METHOD_LABELS[halal.claim.method]]);
    rows.push(['Ce que ça couvre', halal.scopeNote ? `${SCOPE_LABELS[halal.claim.scope]}. ${halal.scopeNote}` : SCOPE_LABELS[halal.claim.scope]]);
    if (halal.level === 'certified' && halal.validUntil) rows.push(['Valable jusqu’au', formatDate(halal.validUntil)]);
  }
  return (
    <section className={`proof proof-${halal.level}`}>
      <h2>Et le halal ?</h2>
      <div className="proof-head">
        <Icon name={TRUST_ICON[halal.level]} size={28} />
        <strong>{halalHeadline(halal)}</strong>
      </div>
      {rows.length > 0 ? (
        <dl>
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>{info.explanation}</p>
      )}
      {halal.expiredCertification && <p>Le certificat affiché jusqu’ici a expiré le {formatDate(halal.expiredCertification.validUntil!)}. On a demandé le nouveau.</p>}
      {halal.underReview && <p>Une vérification est en cours sur cette fiche.</p>}
      <div className="proof-actions">
        <button type="button" className="link" onClick={() => openOverlay({ kind: 'halal-help' })}>
          Ce que ça veut dire
        </button>
        <button type="button" className="link" onClick={() => openOverlay({ kind: 'report', restaurantId: r.id, preset: 'halal_info' })}>
          Signaler une erreur
        </button>
      </div>
    </section>
  );
}

function Hours({ r }: { r: Restaurant }) {
  const { open } = useRanked(r);
  const [all, setAll] = useState(false);
  if (!r.hours)
    return (
      <section>
        <h2>Horaires</h2>
        <p>Pas encore communiqués. Appelle avant de te déplacer.</p>
      </section>
    );
  const clock = localClock(now(), r.timezone);
  const rows = weekTable(r.hours, clock.weekday);
  const exceptions = upcomingExceptions(r.hours, clock.date);
  return (
    <section>
      <h2>Horaires</h2>
      <button type="button" className="hours-today" aria-expanded={all} onClick={() => setAll(!all)}>
        <span>{openText(open)}</span>
        <motion.span animate={{ rotate: all ? 180 : 0 }} transition={SPRING.layout}>
          <Icon name="down" size={20} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {all && (
          <motion.div className="week" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING.layout}>
            <dl>
              {rows.map((w) => (
                <div key={w.day} data-today={w.isToday || undefined}>
                  <dt>{w.label}</dt>
                  <dd>{w.text}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
      {exceptions.map((x) => (
        <p key={x.date} className="note">
          {x.label} : {x.text.toLowerCase()}.
        </p>
      ))}
      <p className="note">{r.hours.verifiedAt ? `Horaires confirmés ${formatAgo(r.hours.verifiedAt, today())}.` : 'Horaires jamais confirmés.'}</p>
    </section>
  );
}

function Nearby({ r }: { r: Restaurant }) {
  const list = useMemo(() => {
    const root = cuisineRoot(r.cuisines[0]);
    const tags = new Set(r.occasions.map((o) => o.id));
    return CATALOG.filter((x) => x.id !== r.id && isDiscoverable(x))
      .map((x) => ({ x, d: distanceMeters(r.location, x.location), kin: (cuisineRoot(x.cuisines[0]) === root ? 2 : 0) + x.occasions.filter((o) => tags.has(o.id)).length }))
      .filter((c) => c.d < 4000 && c.kin > 0)
      .sort((a, b) => b.kin - a.kin - (b.d - a.d) / 2500)
      .slice(0, 6);
  }, [r.id]);
  if (!list.length) return null;
  return (
    <section className="nearby">
      <h2>Dans le même esprit, pas loin</h2>
      <div className="nearby-list">
        {list.map(({ x, d }) => (
          <button key={x.id} type="button" className="mini" onClick={(e) => openFrom(e.currentTarget, x, 'similar')}>
            <Photo id={photoOf(x)} alt="" anchor={`near-${x.id}`} />
            <strong>{x.name}</strong>
            <small>
              {cuisineLine(x, 1)}, à {formatDistance(d)}
            </small>
          </button>
        ))}
      </div>
    </section>
  );
}

function PlacePage({ page, r }: { page: Page; r: Restaurant }) {
  const c = useContainer(page, r.id);
  const trap = useFocusTrap(closePage);
  const saved = useStore(store, (s) => s.favorites.includes(r.id));
  const visited = useStore(store, (s) => s.visited.includes(r.id));
  const position = useStore(store, (s) => s.location.position);
  const { open, distance } = useRanked(r);
  const [scrolled, setScrolled] = useState(false);
  const [sharing, setSharing] = useState(false);
  const goodFor = goodForText(r.occasions.filter((o) => o.strength === 2).map((o) => o.id));
  const closedForNow = open.state === 'closed' && open.reason === 'temporarily_closed';
  const address = `${r.address.street}, ${r.address.postcode} ${r.address.city}`;

  const share = async () => {
    const url = restaurantUrl(r);
    track('share_clicked', { restaurant_id: r.id });
    setSharing(true);
    try {
      if (navigator.share) {
        try {
          return await navigator.share({ title: r.name, text: `${r.name}, ${cuisineLine(r)}, ${r.address.district}`, url });
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
          // Partage interdit ici (page embarquée) : on copie le lien à la place.
        }
      }
      await navigator.clipboard.writeText(url);
      toast('Lien copié.');
    } catch {
      toast('Le navigateur bloque le partage. Copie l’adresse plus bas.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <motion.div
      ref={(el) => {
        c.root.current = el;
        trap.current = el;
      }}
      className="place"
      role="dialog"
      aria-modal="true"
      aria-label={r.name}
      tabIndex={-1}
      style={{ clipPath: c.clipPath, y: c.y, scale: c.scale }}
    >
      <div className="place-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 300)}>
        <motion.div className="hero" style={{ transform: c.heroTransform }}>
          <Gallery r={r} fade={c.bodyOpacity} />
        </motion.div>
        <motion.div className="place-body" style={{ opacity: c.bodyOpacity }}>
          <header className="place-title">
            <h1>{r.name}</h1>
            <p>
              {cuisineLine(r, 3)}, {r.address.neighbourhood ?? r.address.district}
            </p>
          </header>

          <dl className="facts">
            <div>
              <dt>{open.state === 'open' ? 'Ouvert' : open.state === 'unknown' ? 'Horaires' : 'Fermé'}</dt>
              <dd>{open.state === 'open' ? (open.closesAt ? `jusqu’à ${open.closesAt}` : 'en ce moment') : open.state === 'unknown' ? 'à confirmer' : openText(open).replace(/^Fermé ?/, '') || 'aujourd’hui'}</dd>
            </div>
            <div>
              <dt>{distance === undefined ? 'Quartier' : formatDistance(distance)}</dt>
              <dd>{distance === undefined ? r.address.district : position ? 'de toi, à vol d’oiseau' : 'du centre, à vol d’oiseau'}</dd>
            </div>
            <div>
              <dt>{r.price ? (r.price.min !== undefined ? `${r.price.min} à ${r.price.max} €` : formatPrice(r.price).split(' · ')[1]) : 'Prix'}</dt>
              <dd>{r.price ? 'par personne' : 'non renseigné'}</dd>
            </div>
          </dl>

          <p className="lede">{r.description}</p>
          {(goodFor || r.editorialPick) && (
            <p className="good-for">
              {goodFor} 
              {r.editorialPick && 'Coup de cœur de la rédaction.'}
            </p>
          )}

          <HalalBlock r={r} />
          <Hours r={r} />

          <section>
            <h2>Bon à savoir</h2>
            <ul className="amenities">
              {r.amenities.map((a) => (
                <li key={a}>
                  <Icon name="check" size={18} />
                  {amenity(a)?.label}
                </li>
              ))}
              {r.alcohol === 'not_served' && (
                <li>
                  <Icon name="check" size={18} />
                  Pas d’alcool servi
                </li>
              )}
            </ul>
            {r.alcohol === 'served' && <p>De l’alcool est servi sur place.</p>}
          </section>

          <section>
            <h2>Adresse et contact</h2>
            <div className="contact">
              <span>{address}</span>
              <CopyButton text={address} label="Copier l’adresse" />
            </div>
            {r.contact.phone && (
              <div className="contact">
                <a href={`tel:${r.contact.phone.replace(/\s/g, '')}`}>{r.contact.phone}</a>
                <CopyButton text={r.contact.phone} label="Copier le numéro" />
              </div>
            )}
            {(r.contact.menuUrl || r.contact.bookingUrl || r.contact.website) && (
              <div className="contact is-links">
                {r.contact.menuUrl && (
                  <a href={r.contact.menuUrl} target="_blank" rel="noopener">
                    Voir le menu
                  </a>
                )}
                {r.contact.bookingUrl && (
                  <a href={r.contact.bookingUrl} target="_blank" rel="noopener">
                    Réserver
                  </a>
                )}
                {r.contact.website && (
                  <a href={r.contact.website} target="_blank" rel="noopener">
                    Site
                  </a>
                )}
              </div>
            )}
            <div className="place-more">
              <Button kind="quiet" icon="map" onClick={() => showOnMap(r.id)}>
                Voir sur la carte
              </Button>
              <Button kind="quiet" icon="check" onClick={() => (toggleVisited(r.id), !visited && toast('Noté comme testé.'))} className={visited ? 'is-on' : ''}>
                {visited ? 'Testé' : 'J’ai testé'}
              </Button>
            </div>
          </section>

          <Nearby r={r} />

          <p className="fineprint">
            Fiche mise à jour {formatAgo(r.updatedAt, today())}.{' '}
            <button type="button" className="link" onClick={() => openOverlay({ kind: 'report', restaurantId: r.id })}>
              Une info à corriger ?
            </button>
          </p>
        </motion.div>
      </div>

      <motion.div className="place-top" data-scrolled={scrolled || undefined} style={{ opacity: c.bodyOpacity }}>
        <IconButton icon="back" label="Fermer la fiche" onClick={closePage} className="on-photo" />
        <strong aria-hidden={!scrolled}>{r.name}</strong>
        <button type="button" className="icon-btn on-photo" onClick={share} aria-label="Partager" aria-busy={sharing}>
          {sharing ? <span className="spinner" aria-hidden="true" /> : <Icon name="share" size={22} />}
        </button>
        <HeartButton on={saved} name={r.name} onToggle={() => toggleFavorite(r.id)} className="on-photo" />
      </motion.div>

      <motion.div className="place-foot" style={{ opacity: c.bodyOpacity }}>
        {r.contact.phone && (
          <a className="icon-btn is-outline" href={`tel:${r.contact.phone.replace(/\s/g, '')}`} aria-label={`Appeler ${r.name}`}>
            <Icon name="phone" size={22} />
          </a>
        )}
        <Button kind={closedForNow ? 'quiet' : 'accent'} icon="arrow" onClick={() => openOverlay({ kind: 'route', restaurantId: r.id })} className="grow">
          Y aller
        </Button>
      </motion.div>
    </motion.div>
  );
}

/** Lien partagé vers une adresse fermée, déménagée ou inconnue : expliquer, puis proposer. */
export function LinkPage({ slug }: { slug: string }) {
  const res = resolveRestaurantLink(slug, CATALOG);
  const direct = res.kind === 'restaurant' || res.kind === 'renamed' || res.kind === 'temporarily_closed' ? res.restaurant : undefined;
  if (direct) return <PlacePage page={{ kind: 'restaurant', id: direct.id }} r={direct} />;
  const text =
    res.kind === 'moved'
      ? { t: `${res.from.name.replace(/ \(.*\)/, '')} a déménagé`, d: `L’adresse est maintenant ${res.to.address.street}, ${res.to.address.district}.` }
      : res.kind === 'permanently_closed'
        ? { t: `${res.restaurant.name} a fermé`, d: 'Définitivement, d’après notre dernière vérification. Voici des adresses du même genre, au plus près.' }
        : { t: 'Cette adresse n’est pas disponible', d: 'Le lien est incomplet, ou la fiche n’est pas publiée.' };
  const list = res.kind === 'moved' ? [res.to] : res.kind === 'permanently_closed' ? res.alternatives : [];
  return (
    <motion.div className="place is-plain" role="dialog" aria-modal="true" aria-label={text.t} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={TWEEN.base}>
      <header className="page-head">
        <IconButton icon="back" label="Fermer" onClick={closePage} className="is-flat" />
        <h1>{text.t}</h1>
      </header>
      <div className="page-body">
        <p>{text.d}</p>
        {list.map((x) => (
          <button key={x.id} type="button" className="line" onClick={() => openRestaurant(x.id, 'link')}>
            <Photo id={photoOf(x)} alt="" className="is-thumb" />
            <span>
              {x.name}
              <small>
                {cuisineLine(x)}, {x.address.district}
              </small>
            </span>
          </button>
        ))}
        <Button kind="primary" onClick={() => store.set({ pages: [], tab: 'map' })}>
          Retour à la carte
        </Button>
      </div>
    </motion.div>
  );
}

export function Place({ page }: { page: Page }) {
  const r = restaurantById(page.id);
  if (page.kind === 'link') return <LinkPage slug={page.id} />;
  if (!r) return <LinkPage slug={page.id} />;
  if (r.operating === 'permanently_closed' || r.operating === 'moved') return <LinkPage slug={r.slug} />;
  return <PlacePage page={page} r={r} />;
}
