// Réglages : ce qui change vraiment l'usage, puis un banc d'essai pour voir
// l'app dans les situations difficiles (refus de position, hors ligne, nuit).

import { motion } from 'motion/react';
import { DEMO_NOTICE } from '../../data/demo';
import { SPRING } from '../motion';
import { closePage, nextParisTime, openOverlay, resetDemo, searchAroundMe, setConsent, setEnv, store, type Env, type GpsMode } from '../state';
import { useStore } from '../store';
import { Button, IconButton, Switch } from '../ui/Button';

function Segments<T extends string | number>({ id, value, options, onChange, label }: { id: string; value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segments" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} aria-pressed={undefined} className="segment" onClick={() => onChange(v)}>
          {value === v && <motion.span layoutId={id} className="segment-mark" transition={SPRING.layout} />}
          <span>{text}</span>
        </button>
      ))}
    </div>
  );
}

export function Settings() {
  const env = useStore(store, (s) => s.env);
  const history = useStore(store, (s) => s.consent.history);
  const set = (patch: Partial<Env>) => setEnv(patch);
  const moment = env.fixedLabel ?? 'now';
  return (
    <motion.div className="place is-plain" role="dialog" aria-modal="true" aria-label="Réglages" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={SPRING.sheet}>
      <header className="page-head">
        <IconButton icon="back" label="Fermer les réglages" onClick={closePage} className="is-flat" />
        <h1>Réglages</h1>
      </header>
      <div className="page-body settings">
        <section>
          <h2>Affichage</h2>
          <Segments id="theme" label="Thème" value={env.theme} options={[['system', 'Auto'], ['light', 'Jour'], ['dark', 'Nuit']]} onChange={(theme) => set({ theme })} />
          <Segments id="text" label="Taille du texte" value={env.textScale} options={[[1, 'Texte normal'], [1.15, 'Grand'], [1.3, 'Très grand']]} onChange={(textScale) => set({ textScale })} />
          <div className="setting">
            <span>
              Réduire les animations
              <small>Le réglage de ton téléphone est toujours respecté</small>
            </span>
            <Switch checked={env.reducedMotion} onChange={(reducedMotion) => set({ reducedMotion })} label="Réduire les animations" />
          </div>
        </section>

        <section>
          <h2>Ta vie privée</h2>
          <div className="setting">
            <span>
              Garder mes recherches et fiches vues
              <small>Sur ce téléphone seulement, pour les suggestions</small>
            </span>
            <Switch checked={history} onChange={(v) => setConsent({ history: v })} label="Garder mes recherches et fiches vues" />
          </div>
          <Button kind="quiet" onClick={resetDemo}>
            Effacer mes données de ce téléphone
          </Button>
        </section>

        <section>
          <h2>Aide</h2>
          <Button kind="quiet" onClick={() => openOverlay({ kind: 'halal-help' })}>
            Comment lire l’info halal
          </Button>
          <Button kind="quiet" onClick={() => openOverlay({ kind: 'report' })}>
            Proposer une adresse
          </Button>
        </section>

        <section>
          <h2>Simuler une situation</h2>
          <p className="note">Pour éprouver la démo. Rien de tout ça n’existera dans l’app publiée.</p>
          <h3>Il est</h3>
          <Segments
            id="moment"
            label="Heure simulée"
            value={moment}
            options={[['now', 'Maintenant'], ['mercredi 12:30', 'Mer. midi'], ['samedi 20:30', 'Sam. soir'], ['samedi 00:30', 'Minuit passé']]}
            onChange={(v) => {
              if (v === 'now') return set({ fixedTime: undefined, fixedLabel: undefined });
              const [day, time] = v.split(' ');
              set({ fixedTime: nextParisTime(day === 'mercredi' ? 3 : 6, time), fixedLabel: v });
            }}
          />
          <h3>Position</h3>
          <Segments
            id="gps"
            label="Position"
            value={env.gps}
            options={[['simulated', 'République'], ['denied', 'Refusée'], ['imprecise', 'Floue'], ['real', 'Réelle']] as [GpsMode, string][]}
            onChange={(gps) => {
              set({ gps });
              store.set({ location: { status: 'idle' } });
              searchAroundMe();
            }}
          />
          <div className="setting">
            <span>Couper le réseau</span>
            <Switch checked={env.network === 'offline'} onChange={(v) => set({ network: v ? 'offline' : 'online' })} label="Couper le réseau" />
          </div>
        </section>

        <p className="fineprint">
          {DEMO_NOTICE} Photos d’illustration : Unsplash. Carte : OpenFreeMap, OpenMapTiles, contributeurs OpenStreetMap.
        </p>
      </div>
    </motion.div>
  );
}
