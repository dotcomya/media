// Titre qui arrive mot à mot. Réservé aux deux écrans que l'on voit une fois :
// l'accueil et la question « On mange où ? ». Les lecteurs d'écran lisent la
// phrase entière d'un coup.

import { motion, useReducedMotion } from 'motion/react';
import { CURVES } from '../motion';

export function Words({ text, as = 'h1', className, delay = 0 }: { text: string; as?: 'h1' | 'h2'; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  const Tag = as;
  if (reduced) return <Tag className={className}>{text}</Tag>;
  // « où ? » reste d'un seul tenant : l'espace avant la ponctuation est insécable.
  const words = text.replace(/ ([?!:;])/g, '\u00a0$1').split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${text}-${i}`} aria-hidden="true">
          <motion.span
            className="word"
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.55, ease: CURVES.out as [number, number, number, number], delay: delay + i * 0.07 }}
          >
            {w}
          </motion.span>{' '}
        </span>
      ))}
    </Tag>
  );
}
