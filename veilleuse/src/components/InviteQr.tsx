import { encode } from 'uqr';

/** QR code du lien d'invitation, à lire avec l'appareil photo de l'autre téléphone. */
export function InviteQr({ url }: { url: string }) {
  const { data, size } = encode(url, { border: 2 });
  // Un seul tracé : un petit carré par module noir.
  const path = data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x},${y}h1v1h-1z`] : []))).join('');
  return (
    <svg class="invite-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code du lien d'invitation" shape-rendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
