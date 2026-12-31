// Fond vivant : trois colonnes de plats qui défilent très lentement (90 s la
// boucle), sous un voile nuit qui garde le texte lisible. Immobile si la
// personne a demandé moins d'animations ou si l'onglet est caché.

import { photoUrl, WALL } from '../../data/photos';

const COLUMNS = [WALL.slice(0, 4), WALL.slice(4, 8), WALL.slice(8, 12)];

export function PhotoWall() {
  return (
    <div className="wall" aria-hidden="true">
      <div className="wall-grid">
        {COLUMNS.map((col, i) => (
          <div key={i} className="wall-col" data-dir={i % 2 ? 'down' : 'up'}>
            {[...col, ...col].map((id, k) => (
              <img key={k} src={photoUrl(id, 480)} alt="" draggable={false} decoding="async" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
