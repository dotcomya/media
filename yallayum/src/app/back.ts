// Le geste « retour » du téléphone ferme ce qui est ouvert, dans l'ordre, au
// lieu de quitter l'app. Chaque écran ouvert vaut une entrée d'historique,
// sans changer l'adresse.

import { clearTrio, closeOverlay, closePage, store, type AppState } from './state';

const depth = (s: AppState) => s.pages.length + (s.overlay ? 1 : 0) + (s.view === 'list' ? 1 : 0) + (s.tab === 'decide' && s.trio ? 1 : 0);

function closeTop() {
  const s = store.get();
  if (s.overlay) closeOverlay();
  else if (s.pages.length) closePage();
  else if (s.tab === 'decide' && s.trio) clearTrio();
  else if (s.view === 'list') store.set({ view: 'carousel' });
}

export function installBack(): () => void {
  let known = depth(store.get());
  let skip = 0;
  const sync = () => {
    const d = depth(store.get());
    if (d === known) return;
    const diff = d - known;
    known = d;
    try {
      if (diff > 0) for (let i = 0; i < diff; i++) history.pushState({ yy: d }, '');
      else {
        skip++;
        history.go(diff);
      }
    } catch {
      // Historique indisponible (page embarquée) : les boutons de l'écran suffisent.
    }
  };
  const pop = () => {
    if (skip) return void skip--;
    if (!known) return;
    known--;
    closeTop();
    known = depth(store.get());
  };
  const off = store.subscribe(sync);
  window.addEventListener('popstate', pop);
  return () => {
    off();
    window.removeEventListener('popstate', pop);
  };
}
