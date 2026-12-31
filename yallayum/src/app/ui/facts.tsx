// Les informations d'une adresse, écrites partout de la même façon.

import type { Ranked } from '../../domain/ranking';
import type { HalalStatus, TrustLevel } from '../../domain/halal';
import { TRUST_LEVELS } from '../../domain/halal';
import type { OpenStatus } from '../../domain/hours';
import { cuisine, PRICE_LEVELS } from '../../domain/taxonomy';
import type { Restaurant } from '../../domain/types';
import { Icon, type IconName } from './Icon';

export const TRUST_ICON: Record<TrustLevel, IconName> = { certified: 'seal', team_verified: 'shield', declared: 'speech', unconfirmed: 'question' };

/**
 * Niveau de preuve halal : icône, mot, jamais une couleur seule. Le plein est
 * réservé au certificat contrôlé, le trait aux autres niveaux.
 */
export function Halal({ status, long }: { status: Pick<HalalStatus, 'level'>; long?: boolean }) {
  const info = TRUST_LEVELS[status.level];
  return (
    <span className={`halal halal-${status.level}`}>
      <Icon name={TRUST_ICON[status.level]} size={16} />
      {long ? info.label : `Halal ${HALAL_SHORT[status.level]}`}
    </span>
  );
}

const HALAL_SHORT: Record<TrustLevel, string> = { certified: 'certifié', team_verified: 'vérifié', declared: 'déclaré', unconfirmed: 'à confirmer' };

export function openText(s: OpenStatus): string {
  if (s.state === 'open') return s.confidence === 'stale' ? `Ouvert, à vérifier` : s.closingSoon ? `Ferme à ${s.closesAt}` : `Ouvert jusqu’à ${s.closesAt}`;
  if (s.state === 'unknown') return 'Horaires à confirmer';
  if (s.reason === 'temporarily_closed') return 'Fermé temporairement';
  if (!s.nextOpening) return 'Fermé';
  const { dayOffset, time } = s.nextOpening;
  return dayOffset === 0 ? `Ouvre à ${time}` : dayOffset === 1 ? `Ouvre demain à ${time}` : 'Fermé';
}

export function Open({ status }: { status: OpenStatus }) {
  const tone = status.state === 'open' ? (status.closingSoon || status.confidence === 'stale' ? 'soon' : 'open') : status.state === 'unknown' ? 'unknown' : 'closed';
  return <span className={`open open-${tone}`}>{openText(status)}</span>;
}

export function cuisineLine(r: Restaurant, max = 2): string {
  return r.cuisines.slice(0, max).map((c) => cuisine(c)?.label ?? c).join(', ');
}

export function priceShort(r: Restaurant): string | undefined {
  if (!r.price) return undefined;
  return r.price.min !== undefined && r.price.max !== undefined ? `${r.price.min} à ${r.price.max} €` : PRICE_LEVELS[r.price.level].range;
}

export function photoOf(r: Restaurant, i = 0): string | undefined {
  return r.media[i]?.src;
}

export type { Ranked };
