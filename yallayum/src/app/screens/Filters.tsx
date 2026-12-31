// Filtres : l'essentiel d'abord (ouvert, budget, preuve halal, envie), le reste
// replié. Le bouton annonce en direct ce qu'on va obtenir.

import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { CERTIFIERS } from '../../data/demo';
import { CATEGORY_PHOTOS } from '../../data/photos';
import { CATEGORIES, isCategoryActive, toggleCategory } from '../../domain/categories';
import { activeFilterKeys, EMPTY_FILTERS, type Filters as F } from '../../domain/filters';
import { TRUST_LEVELS, type HalalFilterLevel } from '../../domain/halal';
import { search } from '../../domain/search';
import { AMENITIES, CUISINE_FAMILIES, CUISINES, OCCASIONS, PRICE_LEVELS } from '../../domain/taxonomy';
import type { PriceLevel } from '../../domain/types';
import { SPRING } from '../motion';
import { CATALOG, closeOverlay, now, openOverlay, setFilters, store } from '../state';
import { useStore } from '../store';
import { Button, Switch } from '../ui/Button';
import { Count } from '../ui/Count';
import { TRUST_ICON } from '../ui/facts';
import { Icon } from '../ui/Icon';
import { Photo } from '../ui/Photo';
import { Sheet } from '../ui/Sheet';

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

const HALAL: { id: HalalFilterLevel; label: string; detail: string }[] = [
  { id: 'any', label: 'Toutes', detail: 'Y compris celles à confirmer' },
  { id: 'declared', label: 'Déclarées ou mieux', detail: 'Le restaurant l’affirme' },
  { id: 'team_verified', label: 'Vérifiées ou certifiées', detail: 'Des justificatifs ont été contrôlés' },
  { id: 'certified', label: 'Certifiées', detail: 'Certificat d’un organisme, en cours de validité' },
];

export function Filters() {
  const saved = useStore(store, (s) => s.filters);
  const [f, setF] = useState<F>(saved);
  const total = useMemo(() => {
    const s = store.get();
    return search(CATALOG, { area: s.area, origin: s.origin, originIsUser: s.originIsUser, text: s.interpretation?.text ?? '', dishTerms: s.interpretation?.dishTerms ?? [], filters: f, sort: s.sort, now: now() }, CERTIFIERS).results.length;
  }, [f]);
  const active = activeFilterKeys(f).length;
  const apply = () => {
    setFilters(f);
    closeOverlay();
  };
  const top = CUISINES.filter((c) => !c.parent);

  return (
    <Sheet
      title="Filtres"
      tall
      onClose={closeOverlay}
      footer={
        <>
          <Button kind="plain" onClick={() => setF({ ...EMPTY_FILTERS })} disabled={!active}>
            Effacer
          </Button>
          <Button kind="primary" onClick={apply} className="grow">
            {total ? (
              <>
                Voir <Count value={total} /> {total > 1 ? 'adresses' : 'adresse'}
              </>
            ) : (
              'Rien ici, voir comment débloquer'
            )}
          </Button>
        </>
      }
    >
      <div className="setting">
        <span>
          Ouvert maintenant
          <small>Horaires confirmés uniquement</small>
        </span>
        <Switch checked={f.openNow} onChange={(openNow) => setF({ ...f, openNow })} label="Ouvert maintenant" />
      </div>

      <fieldset>
        <legend>Budget par personne</legend>
        <div className="segments">
          {([undefined, 1, 2, 3] as (PriceLevel | undefined)[]).map((p) => (
            <button key={String(p)} type="button" className="segment" aria-pressed={f.priceMax === p} onClick={() => setF({ ...f, priceMax: p })}>
              {f.priceMax === p && <motion.span layoutId="budget" className="segment-mark" transition={SPRING.layout} />}
              <span>{p ? `${PRICE_LEVELS[p].max} € max` : 'Tous'}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Envie</legend>
        <div className="tiles">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" className="tile" aria-pressed={isCategoryActive(f, c)} onClick={() => setF(toggleCategory(f, c))}>
              <Photo id={CATEGORY_PHOTOS[c.id]} alt="" eager />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>
          Preuve halal
          <button type="button" className="link" onClick={() => openOverlay({ kind: 'halal-help' })}>
            Comprendre
          </button>
        </legend>
        <div className="levels" role="radiogroup" aria-label="Preuve halal">
          {HALAL.map((h) => (
            <button key={h.id} type="button" role="radio" aria-checked={f.halalMin === h.id} className="level" onClick={() => setF({ ...f, halalMin: h.id })}>
              <Icon name={TRUST_ICON[h.id === 'any' ? 'unconfirmed' : h.id]} size={22} />
              <span>
                {h.label}
                <small>{h.detail}</small>
              </span>
              <span className="radio" aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Occasion et ambiance</legend>
        <div className="wrap">
          {OCCASIONS.map((o) => (
            <button key={o.id} type="button" className="chip" aria-pressed={f.occasions.includes(o.id)} onClick={() => setF({ ...f, occasions: toggle(f.occasions, o.id) })}>
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <details className="more">
        <summary>Toutes les cuisines</summary>
        {CUISINE_FAMILIES.map((fam) => (
          <div key={fam.id} className="wrap">
            <h3>{fam.label}</h3>
            {(fam.id === 'origine' ? CUISINES.filter((c) => c.family === 'origine') : top.filter((c) => c.family === fam.id)).map((c) => (
              <button key={c.id} type="button" className="chip" aria-pressed={f.cuisines.includes(c.id)} onClick={() => setF({ ...f, cuisines: toggle(f.cuisines, c.id) })}>
                {c.label}
              </button>
            ))}
          </div>
        ))}
      </details>

      <details className="more">
        <summary>Services et accès</summary>
        <p className="note">Seules les adresses où l’information est confirmée sortent.</p>
        <div className="wrap">
          {AMENITIES.map((a) => (
            <button key={a.id} type="button" className="chip" aria-pressed={f.amenities.includes(a.id)} onClick={() => setF({ ...f, amenities: toggle(f.amenities, a.id) })}>
              {a.label}
            </button>
          ))}
          <button type="button" className="chip" aria-pressed={f.alcoholFree} onClick={() => setF({ ...f, alcoholFree: !f.alcoholFree })}>
            Sans alcool servi
          </button>
        </div>
      </details>
      <p className="fineprint">{TRUST_LEVELS.unconfirmed.explanation}</p>
    </Sheet>
  );
}
