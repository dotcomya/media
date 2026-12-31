// Premier lancement : un seul écran, une seule question, deux portes d'entrée.

import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { TWEEN } from '../motion';
import { finishOnboarding, openOverlay, requestLocation, store } from '../state';
import { useStore } from '../store';
import { Button } from '../ui/Button';
import { PhotoWall } from '../ui/PhotoWall';
import { Words } from '../ui/Words';

export function Welcome() {
  const status = useStore(store, (s) => s.location.status);
  const asked = useRef(false);
  useEffect(() => {
    if (!asked.current || status === 'locating' || status === 'idle') return;
    finishOnboarding();
  }, [status]);
  return (
    <motion.div className="welcome" initial={false} exit={{ opacity: 0, scale: 1.03 }} transition={{ ...TWEEN.base, duration: 0.42 }}>
      <PhotoWall />
      <div className="welcome-body">
        <p className="wordmark">
          <span>Yalla</span> <span>Yum</span>
        </p>
        <Words text="On mange où ?" className="display is-huge" delay={0.15} />
        <p className="welcome-lede">Une bonne adresse halal près de toi, avec la preuve et sa date. Sans ouvrir dix applis.</p>
        <Button
          kind="accent"
          icon="locate"
          block
          pending={status === 'locating'}
          pendingLabel="On te cherche"
          onClick={() => {
            asked.current = true;
            requestLocation();
          }}
        >
          Voir autour de moi
        </Button>
        <Button
          kind="quiet"
          block
          onClick={() => {
            finishOnboarding();
            openOverlay({ kind: 'city' });
          }}
        >
          Choisir une ville
        </Button>
        <p className="fineprint">Démonstration : restaurants et organismes fictifs, rues réelles, photos d’illustration.</p>
      </div>
    </motion.div>
  );
}
