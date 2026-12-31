import { useSyncExternalStore } from 'react';

const query = typeof window === 'undefined' ? undefined : window.matchMedia('(min-width: 820px)');

/** Grand écran : l'app tient dans un panneau à gauche, la carte prend le reste. */
export function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      query?.addEventListener('change', cb);
      return () => query?.removeEventListener('change', cb);
    },
    () => !!query?.matches,
  );
}
