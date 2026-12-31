// Feuilles : itinéraire, preuve halal, signalement, ville.

import { useState } from 'react';
import { distanceBucket } from '../../domain/analytics';
import { distanceMeters, formatDistance } from '../../domain/geo';
import { TRUST_LEVELS, TRUST_ORDER } from '../../domain/halal';
import { CONTRIBUTION_LABELS, validateSubmission, type ContributionKind } from '../../domain/moderation';
import { PLACES } from '../../domain/places';
import { choosePlace, closeOverlay, restaurantById, requestLocation, store, submitContribution, track, type NavApp } from '../state';
import { storage, useStore } from '../store';
import { Button, CopyButton, Switch } from '../ui/Button';
import { TRUST_ICON } from '../ui/facts';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/Sheet';

export const NAV_APPS: { id: NavApp; label: string; url: (lat: number, lng: number, name: string) => string }[] = [
  { id: 'google', label: 'Google Maps', url: (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` },
  { id: 'apple', label: 'Plans', url: (lat, lng, name) => `https://maps.apple.com/?daddr=${lat},${lng}&q=${encodeURIComponent(name)}` },
  { id: 'waze', label: 'Waze', url: (lat, lng) => `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` },
  { id: 'citymapper', label: 'Citymapper', url: (lat, lng, name) => `https://citymapper.com/directions?endcoord=${lat},${lng}&endname=${encodeURIComponent(name)}` },
];

export function RouteSheet({ restaurantId }: { restaurantId: string }) {
  const r = restaurantById(restaurantId)!;
  const pref = useStore(store, (s) => s.prefs.navApp);
  const position = useStore(store, (s) => s.location.position);
  const [remember, setRemember] = useState(true);
  const address = `${r.address.street}, ${r.address.postcode} ${r.address.city}`;
  const go = (app: NavApp) => {
    track('route_clicked', { restaurant_id: r.id, app, distance: distanceBucket(position ? distanceMeters(position, r.location) : undefined) });
    if (remember) {
      const prefs = { ...store.get().prefs, navApp: app };
      store.set({ prefs });
      storage.write('prefs', prefs);
    }
    closeOverlay();
  };
  const apps = pref ? [...NAV_APPS].sort((a, b) => Number(b.id === pref) - Number(a.id === pref)) : NAV_APPS;
  return (
    <Sheet title={`Aller à ${r.name}`} onClose={closeOverlay}>
      <div className="contact">
        <span>
          {address}
          {position && <small>À {formatDistance(distanceMeters(position, r.location))} à vol d’oiseau. Ton appli calcule le vrai trajet.</small>}
        </span>
        <CopyButton text={address} label="Copier l’adresse" />
      </div>
      <div className="nav-apps">
        {apps.map((app, i) => (
          <a key={app.id} className={`btn ${i === 0 ? 'btn-accent' : 'btn-quiet'}`} href={app.url(r.location.lat, r.location.lng, r.name)} target="_blank" rel="noopener" onClick={() => go(app.id)}>
            <span className="btn-label">
              <span>{app.label}</span>
              <Icon name="external" size={18} />
            </span>
          </a>
        ))}
      </div>
      <div className="setting">
        <span>Proposer la même appli la prochaine fois</span>
        <Switch checked={remember} onChange={setRemember} label="Proposer la même appli la prochaine fois" />
      </div>
    </Sheet>
  );
}

export function HalalHelp() {
  return (
    <Sheet title="Comment lire l’info halal" tall onClose={closeOverlay}>
      <p>YallaYum ne certifie personne. On dit qui atteste, quand on a vérifié, et ce qu’on n’a pas pu confirmer.</p>
      <ul className="trust-list">
        {TRUST_ORDER.map((level) => (
          <li key={level} className={`proof-${level}`}>
            <Icon name={TRUST_ICON[level]} size={28} />
            <div>
              <strong>{TRUST_LEVELS[level].label}</strong>
              <p>{TRUST_LEVELS[level].explanation}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="note">Un certificat expiré disparaît de la fiche le jour même. Une vérification ou une déclaration s’efface au bout d’un an si elle n’est pas renouvelée. Une adresse sponsorisée ne gagne jamais un niveau.</p>
    </Sheet>
  );
}

const REPORTS: ContributionKind[] = ['hours', 'halal_info', 'closed_permanently', 'moved', 'contact', 'other'];

export function ReportSheet({ restaurantId, preset }: { restaurantId?: string; preset?: ContributionKind }) {
  const r = restaurantId ? restaurantById(restaurantId) : undefined;
  const [kind, setKind] = useState<ContributionKind>(preset ?? (r ? 'hours' : 'new_restaurant'));
  const [form, setForm] = useState({ name: '', address: '', source: '', message: '' });
  const [errors, setErrors] = useState<string[]>([]);
  const isNew = kind === 'new_restaurant';
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value }) });
  const send = () => {
    const c = {
      kind,
      restaurantId: r?.id,
      payload: isNew ? { name: form.name, address: form.address } : kind === 'halal_info' ? { halal: form.source } : {},
      halalSource: form.source || undefined,
      message: form.message,
    };
    const errs = validateSubmission(c);
    if (kind === 'halal_info' && !form.source.trim()) errs.push('Dis-nous d’où vient l’information : certificat affiché, échange avec le gérant…');
    setErrors(errs);
    if (errs.length) return;
    submitContribution(c);
    closeOverlay();
  };
  return (
    <Sheet
      title={isNew ? 'Proposer une adresse' : `Corriger ${r?.name ?? 'une fiche'}`}
      tall
      onClose={closeOverlay}
      footer={
        <Button kind="primary" block onClick={send}>
          Envoyer
        </Button>
      }
    >
      <p>Rien n’est publié tout seul : l’équipe vérifie avant de modifier une fiche.</p>
      {!isNew && (
        <fieldset>
          <legend>Qu’est-ce qui cloche ?</legend>
          <div className="wrap">
            {REPORTS.map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {CONTRIBUTION_LABELS[k]}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {isNew && (
        <>
          <label className="field">
            Nom du restaurant
            <input autoComplete="off" {...field('name')} />
          </label>
          <label className="field">
            Rue et ville
            <input autoComplete="off" {...field('address')} />
          </label>
        </>
      )}
      {(isNew || kind === 'halal_info') && (
        <label className="field">
          D’où vient l’information halal ?
          <input placeholder="Certificat affiché, échange avec le gérant…" {...field('source')} />
        </label>
      )}
      <label className="field">
        {isNew ? 'Autre chose à savoir ? (facultatif)' : 'Détails'}
        <textarea rows={4} maxLength={2000} {...field('message')} />
      </label>
      {errors.length > 0 && (
        <div className="errors" role="alert">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}
    </Sheet>
  );
}

const COVERED = ['paris', 'saint-denis-93', 'montreuil-93', 'saint-ouen', 'aubervilliers', 'pantin', 'bagnolet', 'vincennes', 'ivry', 'boulogne', 'levallois'];

export function CitySheet() {
  const status = useStore(store, (s) => s.location.status);
  return (
    <Sheet title="Où est-ce qu’on cherche ?" onClose={closeOverlay}>
      <Button
        kind="accent"
        icon="locate"
        block
        pending={status === 'locating'}
        pendingLabel="On te cherche"
        onClick={() => {
          requestLocation();
          closeOverlay();
        }}
      >
        Autour de moi
      </Button>
      {status === 'denied' && <p className="note">La position est refusée. Tu peux la réautoriser dans les réglages du navigateur, ou choisir une ville.</p>}
      <div className="wrap">
        {COVERED.map((id) => {
          const p = PLACES.find((x) => x.id === id)!;
          return (
            <button key={id} type="button" className="chip" onClick={() => (store.set({ tab: 'map' }), choosePlace(p), closeOverlay())}>
              {p.name}
            </button>
          );
        })}
      </div>
      <p className="note">Cette version de démonstration couvre Paris et la proche banlieue.</p>
    </Sheet>
  );
}
