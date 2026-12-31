// Verre liquide : un seul élément le porte, la barre de recherche posée sur la
// carte. Le bord agit comme une lentille : les noms de rues qui passent dessous
// se courbent. L'effet complet demande un moteur Chromium ; ailleurs il reste un
// verre dépoli. Transparence réduite demandée : fond opaque (voir styles.css).

import LiquidGlass from 'liquid-glass-react';
import type { ReactNode } from 'react';

export function Glass({ children }: { children: ReactNode }) {
  return (
    <div className="glass-host">
      <LiquidGlass
        className="lens"
        mode="shader"
        displacementScale={62}
        aberrationIntensity={0.5}
        blurAmount={0}
        saturation={150}
        elasticity={0}
        cornerRadius={28}
        padding="0"
        style={{ position: 'absolute', top: '50%', left: '50%', width: '100%' }}
      >
        {children}
      </LiquidGlass>
    </div>
  );
}
