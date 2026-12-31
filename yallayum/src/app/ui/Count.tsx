// Les nombres roulent chiffre par chiffre (NumberFlow) quand ils changent sous
// les yeux : résultats, adresses possibles. Un nombre qui ne change pas reste
// du texte.

import NumberFlow from '@number-flow/react';
import { CURVES } from '../motion';

const ease = `cubic-bezier(${CURVES.out.join(',')})`;

export function Count({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  return (
    <NumberFlow
      className={className}
      value={value}
      suffix={suffix}
      locales="fr-FR"
      willChange
      transformTiming={{ duration: 420, easing: ease }}
      spinTiming={{ duration: 420, easing: ease }}
      opacityTiming={{ duration: 180, easing: 'ease-out' }}
    />
  );
}
