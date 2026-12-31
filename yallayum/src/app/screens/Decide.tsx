// « On mange où ? » : une phrase à trous déjà remplie, un bouton, trois
// réponses expliquées. On peut appuyer tout de suite, ou changer un mot.

import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { CATEGORY_PHOTOS } from '../../data/photos';
import { localClock } from '../../domain/hours';
import { momentQuestion, PICK_LABELS, type Pick, type Wish } from '../../domain/recommend';
import { SPRING, TWEEN } from '../motion';
import { type AppState, clearTrio, findTrio, now, setWish, showWishOnMap, store, toggleFavorite, wishCount } from '../state';
import { useStore } from '../store';
import { Button, HeartButton, IconButton } from '../ui/Button';
import { Count } from '../ui/Count';
import { cuisineLine, Halal, Open, photoOf } from '../ui/facts';
import { Photo } from '../ui/Photo';
import { PhotoWall } from '../ui/PhotoWall';
import { Words } from '../ui/Words';
import { openFrom } from './Spot';

type Slot = 'who' | 'crave' | 'budget' | 'when' | 'radius';
interface Option {
  value: string | number | undefined;
  /** Dans la phrase. */
  text: string;
  /** Sur le bouton, quand il diffère. */
  short?: string;
  photo?: string;
}

const OPTIONS: Record<Slot, Option[]> = {
  who: [
    { value: undefined, text: 'toute simple', short: 'Peu importe' },
    { value: 'amis', text: 'entre amis' },
    { value: 'date', text: 'en amoureux' },
    { value: 'famille', text: 'en famille' },
    { value: 'rapide', text: 'sur le pouce' },
    { value: 'business', text: 'pour le travail' },
    { value: 'special', text: 'pour marquer le coup' },
  ],
  crave: [
    { value: undefined, text: 'tout', short: 'Tout me va' },
    { value: 'street', text: 'street food', photo: CATEGORY_PHOTOS.street },
    { value: 'orient', text: 'Maghreb ou Moyen-Orient', photo: CATEGORY_PHOTOS.orient },
    { value: 'asie', text: 'cuisine asiatique', photo: CATEGORY_PHOTOS.asie },
    { value: 'afrofood', text: 'cuisine africaine', photo: CATEGORY_PHOTOS.afrofood },
    { value: 'belles_tables', text: 'belle table', photo: CATEGORY_PHOTOS.belles_tables },
    { value: 'grillades', text: 'grillades' },
    { value: 'burger', text: 'burger' },
    { value: 'pizza', text: 'pizza' },
    { value: 'brunch', text: 'brunch' },
    { value: 'patisserie', text: 'sucré' },
  ],
  budget: [
    { value: undefined, text: 'peu importe le prix' },
    { value: 1, text: 'moins de 15 €' },
    { value: 2, text: 'moins de 30 €' },
    { value: 3, text: 'moins de 50 €' },
  ],
  when: [
    { value: 'now', text: 'ouvert maintenant' },
    { value: 'tonight', text: 'ouvert ce soir à 20 h' },
    { value: 'any', text: 'peu importe l’heure' },
  ],
  radius: [
    { value: 1000, text: 'à moins de 1 km' },
    { value: 2000, text: 'à moins de 2 km' },
    { value: 5000, text: 'à moins de 5 km' },
    { value: undefined, text: 'où que ce soit' },
  ],
};

const current = (w: Wish, slot: Slot) => OPTIONS[slot].find((o) => o.value === w[slot]) ?? OPTIONS[slot][0];
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Ce qu'il suffirait de lâcher pour avoir des réponses, chiffré. */
function useWayOut(wish: Wish, matching: number) {
  return useMemo(() => {
    if (matching) return [];
    const tries: [string, Partial<Wish>][] = [
      ['Plus loin', { radius: undefined }],
      ['Sans limite de prix', { budget: undefined }],
      ['À une autre heure', { when: 'any' }],
      ['Une autre envie', { crave: undefined }],
      ['Une autre occasion', { who: undefined }],
    ];
    return tries
      .map(([label, patch]) => ({ label, patch, count: wishCount({ ...wish, ...patch }).matching }))
      .filter((x) => x.count > 0)
      .slice(0, 3);
  }, [wish, matching]);
}

function WishScreen() {
  const wish = useStore(store, (s) => s.wish);
  const position = useStore(store, (s) => s.location.position);
  const area = useStore(store, (s) => s.areaLabel);
  const fixedTime = useStore(store, (s) => s.env.fixedTime);
  const [slot, setSlot] = useState<Slot>('crave');
  const clock = localClock(now(), 'Europe/Paris');
  const question = momentQuestion(clock.minutes);
  const { matching, around } = useMemo(() => wishCount(wish), [wish, position, area, fixedTime]);
  const wayOut = useWayOut(wish, matching);

  /** Le mot à choisir et sa ponctuation ne se séparent jamais en fin de ligne. */
  const blank = (s: Slot, end: string) => (
    <span className="together">
      <button type="button" className="blank" aria-expanded={slot === s} onClick={() => setSlot(s)}>
        {current(wish, s).text}
        {slot === s && <motion.span layoutId="blank-mark" className="blank-mark" transition={SPRING.layout} />}
      </button>
      {end}
    </span>
  );

  return (
    <motion.div className="wish" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={TWEEN.base}>
      <PhotoWall />
      <div className="wish-body">
        <Words text={question} className="display" />
        <p className="sentence">
          Une sortie {blank('who', ',')} envie de {blank('crave', ',')} {blank('budget', ',')} {blank('when', ',')} {blank('radius', '.')}
        </p>

        <div className="options" role="group" aria-label="Choix possibles">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={slot} className="options-list" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={TWEEN.fast}>
              {OPTIONS[slot].map((o) => (
                <button key={String(o.value)} type="button" className={`chip${o.photo ? ' has-photo' : ''}`} aria-pressed={wish[slot] === o.value} onClick={() => setWish({ [slot]: o.value } as Partial<Wish>)}>
                  {o.photo && <Photo id={o.photo} alt="" eager />}
                  {upper(o.short ?? o.text)}
                </button>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="wish-foot">
          <p className="tally" role="status">
            <span className="tally-num">
              <Count value={matching} />
            </span>
            <span>
              {matching > 1 ? 'adresses te vont' : 'adresse te va'}, sur <Count value={around} /> {position ? 'autour de toi' : `autour de ${area}`}
            </span>
          </p>
          <span className="tally-bar" aria-hidden="true">
            <motion.span initial={false} animate={{ scaleX: around ? matching / around : 0 }} transition={SPRING.layout} />
          </span>
          {matching > 0 ? (
            <Button kind="accent" block onClick={() => findTrio()}>
              {matching < 3 ? 'Voir ce qui te va' : 'Trouve-moi 3 adresses'}
            </Button>
          ) : (
            <div className="wayout">
              {wayOut.length ? (
                wayOut.map((w) => (
                  <Button key={w.label} kind="quiet" onClick={() => setWish(w.patch)}>
                    {w.label} ({w.count})
                  </Button>
                ))
              ) : (
                <p>Rien par ici pour cette envie. Change un mot de la phrase, ou de ville depuis la recherche.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const TILT = [-4, 3, -2];

function PickCard({ pick, i }: { pick: Pick; i: number }) {
  const { restaurant: r, halal, open } = pick.ranked;
  const saved = useStore(store, (s) => s.favorites.includes(r.id));
  return (
    <motion.article className={`pick${i === 0 ? ' is-first' : ''}`} initial={{ opacity: 0, y: 180 + i * 60, rotate: TILT[i] }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...SPRING.deal, delay: 0.08 + i * 0.09 }}>
      <button type="button" className="pick-open" onClick={(e) => openFrom(e.currentTarget, r, 'trio')}>
        <span className="pick-photo">
          <Photo id={photoOf(r)} alt="" size={900} eager anchor={`pick-${r.id}`} />
          <span className="pick-role">{PICK_LABELS[pick.role]}</span>
        </span>
        <span className="pick-body">
          <strong>{r.name}</strong>
          <span className="spot-meta">
            {cuisineLine(r)}
            <span>{r.address.neighbourhood ?? r.address.district}</span>
          </span>
          <span className="why">
            {pick.why.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </span>
          <span className="spot-line">
            {!pick.why.some((w) => w.startsWith('Ouvert')) && <Open status={open} />}
            <Halal status={halal} />
          </span>
        </span>
      </button>
      <HeartButton on={saved} name={r.name} onToggle={() => toggleFavorite(r.id)} className="on-photo" />
    </motion.article>
  );
}

/** Reçoit ses trois adresses en propriété : l'écran reste juste pendant qu'il s'efface. */
function TrioScreen({ trio }: { trio: NonNullable<AppState['trio']> }) {
  const wish = useStore(store, (s) => s.wish);
  const n = trio.picks.length;
  const words = (['who', 'crave', 'budget', 'when', 'radius'] as Slot[]).filter((s) => s === 'when' || wish[s] !== undefined).map((s) => current(wish, s).text);
  const left = trio.total - trio.seen.length;
  return (
    <motion.div className="trio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={TWEEN.base}>
      <header className="page-head">
        <IconButton icon="back" label="Revenir à la phrase" onClick={clearTrio} className="is-flat" />
        <h1>{n === 3 ? 'Trois adresses pour toi' : n === 2 ? 'Deux adresses pour toi' : n === 1 ? 'Une adresse pour toi' : 'Rien d’assez sûr'}</h1>
      </header>
      <button type="button" className="recap" onClick={clearTrio}>
        {upper(words.join(', '))}
      </button>
      {trio.exhausted && (
        <p className="note" role="status">
          Tu as tout vu pour cette envie : on reprend depuis le début.
        </p>
      )}
      {n === 0 && (
        <div className="empty">
          <strong>On préfère ne rien te conseiller</strong>
          <p>Les adresses trouvées sont fermées ou leur information halal reste à confirmer. Regarde-les sur la carte pour juger toi-même.</p>
        </div>
      )}
      <div className="picks" key={trio.nonce}>
        {trio.picks.map((p, i) => (
          <PickCard key={p.ranked.restaurant.id} pick={p} i={i} />
        ))}
      </div>
      <div className="trio-foot">
        {n > 0 && left > 0 && (
          <Button kind="primary" icon="refresh" onClick={() => findTrio(true)}>
            {left > 2 ? 'Trois autres' : 'Les dernières'}
          </Button>
        )}
        <Button kind="quiet" icon="map" onClick={showWishOnMap}>
          Voir sur la carte
        </Button>
      </div>
      <p className="fineprint">Choix calculé avec la distance, les horaires, la preuve halal et la complétude des fiches. Aucune adresse sponsorisée ici.</p>
    </motion.div>
  );
}

export function Decide() {
  const trio = useStore(store, (s) => s.trio);
  return (
    <div className="decide">
      <AnimatePresence initial={false}>
        {trio ? <TrioScreen key="trio" trio={trio} /> : <WishScreen key="wish" />}
      </AnimatePresence>
    </div>
  );
}
