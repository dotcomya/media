// Une photo, sa couleur d'attente, et rien d'autre : pas de squelette qui
// clignote, la teinte moyenne de l'image tient la place jusqu'à son arrivée. En
// grand format, la vignette déjà en cache fait le lien : l'ouverture d'une fiche
// ne passe jamais par un aplat.

import { useState } from 'react';
import colors from '../../data/photo-colors.json';
import { photoUrl } from '../../data/photos';

interface Props {
  id?: string;
  alt: string;
  size?: 480 | 900;
  className?: string;
  eager?: boolean;
  /** Repère de l'ouverture depuis la photo (voir Place). */
  anchor?: string;
}

export function Photo({ id, alt, size = 480, className = '', eager, anchor }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const color = id ? (colors as Record<string, string>)[id.split('-')[0]] : undefined;
  return (
    <span className={`photo ${className}`} style={{ backgroundColor: color, backgroundImage: id && size === 900 ? `url("${photoUrl(id, 480)}")` : undefined }} data-anchor={anchor}>
      {id && state !== 'failed' && (
        <img
          src={photoUrl(id, size)}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          data-ready={state === 'ready' || undefined}
          ref={(el) => {
            if (el?.complete && el.naturalWidth) setState('ready');
          }}
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
        />
      )}
    </span>
  );
}
