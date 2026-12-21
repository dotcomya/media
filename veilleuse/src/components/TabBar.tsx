import type { View } from '../model';

interface Props {
  view: View;
  onChange: (view: View) => void;
  /** Sous le nom de l'onglet : « tétée · 12 min », « dort · 27 min », « 11h28 au total »… */
  repasNote: string | null;
  dodoNote: string | null;
  /** Bébé dort en ce moment : l'onglet Dodo le montre même depuis les repas. */
  asleep: boolean;
}

const TABS: { view: View; emoji: string; label: string }[] = [
  { view: 'repas', emoji: '🍼', label: 'Repas' },
  { view: 'dodo', emoji: '😴', label: 'Dodo' },
];

/** Deux onglets, sous le pouce : les repas et les couches d'un côté, les dodos de l'autre. */
export function TabBar({ view, onChange, repasNote, dodoNote, asleep }: Props) {
  return (
    <nav class="tabs" role="tablist" aria-label="Affichage">
      {TABS.map((tab) => {
        const note = tab.view === 'repas' ? repasNote : dodoNote;
        const on = tab.view === view;
        return (
          <button
            type="button"
            key={tab.view}
            role="tab"
            aria-selected={on}
            class={`tab tab-${tab.view}${on ? ' on' : ''}${tab.view === 'dodo' && asleep ? ' is-live' : ''}`}
            onClick={() => onChange(tab.view)}
          >
            <span class="emoji" aria-hidden="true">
              {tab.emoji}
            </span>
            <span class="tab-text">
              <strong>{tab.label}</strong>
              {note && <small>{note}</small>}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
