// Racine : la carte toujours montée dessous, les écrans dessus. Trois entrées :
// la carte, « On mange où ? », ma liste.

import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { BBox } from '../domain/types';
import { installBack } from './back';
import { SPRING, TWEEN } from './motion';
import { Decide } from './screens/Decide';
import { Filters } from './screens/Filters';
import { MapHome } from './screens/MapHome';
import { MapView } from './screens/MapView';
import { Place } from './screens/Place';
import { Saved } from './screens/Saved';
import { Search } from './screens/Search';
import { Settings } from './screens/Settings';
import { CitySheet, HalalHelp, ReportSheet, RouteSheet } from './screens/sheets';
import { Welcome } from './screens/Welcome';
import { openPage, requestLocation, runSearch, setTab, store, type Overlay, type Tab } from './state';
import { useStore } from './store';
import { Icon, type IconName } from './ui/Icon';
import { useWide } from './ui/useWide';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'map', label: 'Carte', icon: 'map' },
  { id: 'decide', label: 'On mange où ?', icon: 'plate' },
  { id: 'saved', label: 'Ma liste', icon: 'heart' },
];

function Nav() {
  const tab = useStore(store, (s) => s.tab);
  const night = useStore(store, (s) => s.tab === 'decide' && !s.trio);
  return (
    <nav className="nav" aria-label="Navigation" data-night={night || undefined}>
      {TABS.map((t) => (
        <button key={t.id} type="button" className={`nav-item${t.id === 'decide' ? ' is-main' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
          <Icon name={t.icon} size={22} filled={t.id === 'saved' && tab === 'saved'} />
          <span>{t.label}</span>
          {tab === t.id && t.id !== 'decide' && <motion.span layoutId="nav-mark" className="nav-mark" transition={SPRING.layout} />}
        </button>
      ))}
    </nav>
  );
}

function Toast() {
  const toast = useStore(store, (s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => store.get().toast?.nonce === toast.nonce && store.set({ toast: undefined }), toast.action ? 6000 : 3800);
    return () => clearTimeout(t);
  }, [toast?.nonce]);
  return (
    <div className="toast-zone" role="status" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.nonce} className="toast" initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={TWEEN.base}>
            <span>{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  store.set({ toast: undefined });
                  toast.action!.run();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OverlayView({ o }: { o: Overlay }) {
  switch (o.kind) {
    case 'search':
      return <Search />;
    case 'filters':
      return <Filters />;
    case 'route':
      return <RouteSheet restaurantId={o.restaurantId} />;
    case 'report':
      return <ReportSheet restaurantId={o.restaurantId} preset={o.preset} />;
    case 'halal-help':
      return <HalalHelp />;
    case 'city':
      return <CitySheet />;
  }
}

/** Thème : choix de la personne, sinon celui de la page hôte, sinon le système. */
function useDark(theme: 'system' | 'light' | 'dark'): boolean {
  const auto = useSyncExternalStore(
    (cb) => {
      const mq = matchMedia('(prefers-color-scheme: dark)');
      const mo = new MutationObserver(cb);
      mq.addEventListener('change', cb);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      return () => {
        mq.removeEventListener('change', cb);
        mo.disconnect();
      };
    },
    () => {
      const host = document.documentElement.dataset.theme;
      return host === 'dark' || (host !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    },
  );
  return theme === 'system' ? auto : theme === 'dark';
}

/** #r-<slug> : lien direct vers une fiche. */
function openFromHash() {
  const m = location.hash.match(/^#\/?r[-/]([a-z0-9-]+)$/);
  if (m) openPage({ kind: 'link', id: m[1] });
}

export function App() {
  const wide = useWide();
  const env = useStore(store, (s) => s.env);
  const tab = useStore(store, (s) => s.tab);
  const pages = useStore(store, (s) => s.pages);
  const overlay = useStore(store, (s) => s.overlay);
  const onboarded = useStore(store, (s) => s.onboarded);
  const results = useStore(store, (s) => s.response.results);
  const selectedId = useStore(store, (s) => s.selectedId);
  const camera = useStore(store, (s) => s.camera);
  const position = useStore(store, (s) => s.location.position);
  const simulated = useStore(store, (s) => s.location.simulated);
  const view = useStore(store, (s) => s.view);
  const [moved, setMoved] = useState<BBox>();
  const [mapFailed, setMapFailed] = useState(false);
  const dark = useDark(env.theme);
  const still = !!useReducedMotion() || env.reducedMotion;

  useEffect(() => {
    runSearch();
    // Avant le lien : la fiche ouverte par lien a elle aussi son entrée d'historique,
    // sinon la fermer quitterait l'app.
    const off = installBack();
    openFromHash();
    // Déjà venu : on se repositionne sans redemander un geste.
    if (store.get().onboarded && store.get().env.gps !== 'real') requestLocation();
    window.addEventListener('hashchange', openFromHash);
    return () => {
      off();
      window.removeEventListener('hashchange', openFromHash);
    };
  }, []);

  useEffect(() => setMoved(undefined), [results]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = dark ? 'dark' : 'light';
    root.style.fontSize = env.textScale === 1 ? '' : `${env.textScale * 100}%`;
    root.toggleAttribute('data-still', env.reducedMotion);
  }, [dark, env.textScale, env.reducedMotion]);

  const busy = pages.length > 0 || !!overlay;
  return (
    <MotionConfig reducedMotion={env.reducedMotion ? 'always' : 'user'}>
      <div className="app" data-wide={wide || undefined}>
        <MapView
          results={results}
          selectedId={selectedId}
          user={position && { position, simulated }}
          camera={camera}
          initialArea={store.get().area}
          pad={wide ? { top: 0, bottom: 0, left: 440 } : { top: 128, bottom: 356, left: 0 }}
          dark={dark}
          still={still}
          onSelect={(id) => {
            store.set({ selectedId: id });
            if (wide) document.querySelector(`.home-panel [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
          }}
          onUserMove={setMoved}
          onStatus={(s) => setMapFailed(s === 'failed')}
        />
        <div className="stage">
          <main className="screens" inert={busy || !onboarded}>
            {tab === 'map' && <MapHome wide={wide} still={still} moved={moved} onSearched={() => setMoved(undefined)} mapFailed={mapFailed} />}
            {tab === 'decide' && <Decide />}
            {tab === 'saved' && <Saved />}
            {!(view === 'list' && tab === 'map' && !wide) && <Nav />}
          </main>
          <AnimatePresence>{pages.map((p, i) => (p.kind === 'settings' ? <Settings key={`settings-${i}`} /> : <Place key={`${p.id}-${i}`} page={p} />))}</AnimatePresence>
          <AnimatePresence>{overlay && <OverlayView key={overlay.kind} o={overlay} />}</AnimatePresence>
          <Toast />
        </div>
        <AnimatePresence>{!onboarded && <Welcome key="welcome" />}</AnimatePresence>
      </div>
    </MotionConfig>
  );
}
