// Rappels : une notification à l'heure du prochain repas, envoyée par le serveur (fonction
// Supabase « nous3-rappels », voir supabase/rappels.sql) à chaque téléphone abonné de la famille.
import { isIOS, isInstalled } from './platform';

const BASE = import.meta.env.VITE_SYNC_URL as string | undefined;
const KEY = import.meta.env.VITE_SYNC_KEY as string | undefined;
const FUNCTION = BASE ? `${BASE}/functions/v1/nous3-rappels` : null;

/** Pourquoi les rappels ne sont pas possibles ici ; null s'ils le sont. */
export function pushBlocker(): 'server' | 'install-ios' | 'browser' | null {
  if (!FUNCTION || !KEY) return 'server';
  // Sur iPhone, seules les apps installées sur l'écran d'accueil reçoivent des notifications.
  if (isIOS() && !isInstalled()) return 'install-ios';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'browser';
  return null;
}

let serverCheck: Promise<boolean> | null = null;

/** Le serveur des rappels est-il installé ? (Vérifié une fois ; un échec sera revérifié plus tard.) */
export function pushServerReady(): Promise<boolean> {
  serverCheck ??= call<{ publicKey?: string }>(undefined, '?cle').then(
    (r) => Boolean(r.publicKey),
    () => false,
  );
  return serverCheck.then((ok) => {
    if (!ok) serverCheck = null;
    return ok;
  });
}

async function call<T>(body?: object, query = ''): Promise<T> {
  const response = await fetch(`${FUNCTION}${query}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: KEY!, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`Rappels : le serveur a répondu ${response.status}`);
  return response.json() as Promise<T>;
}

function fromB64u(value: string): Uint8Array<ArrayBuffer> {
  const s = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) =>
  !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);

async function subscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/**
 * Active les rappels sur ce téléphone. À appeler directement depuis l'appui du parent :
 * l'iPhone n'accepte la demande d'autorisation que dans ce cas.
 */
export async function enablePush(family: string): Promise<'ok' | 'denied'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  const registration = await navigator.serviceWorker.ready;
  const { publicKey } = await call<{ publicKey: string }>(undefined, '?cle');
  const key = fromB64u(publicKey);
  let sub = await registration.pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await call({ action: 'abonner', family, subscription: sub.toJSON() });
  return 'ok';
}

/** Redit au serveur à quelle famille appartient ce téléphone (après avoir rejoint un autre carnet). */
export async function refreshPush(family: string): Promise<void> {
  const sub = await subscription();
  if (sub) await call({ action: 'abonner', family, subscription: sub.toJSON() });
}

export async function disablePush(): Promise<void> {
  const sub = await subscription();
  if (!sub) return;
  await call({ action: 'desabonner', endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe();
}

/** Notification d'essai, sur ce téléphone seulement. */
export async function testPush(family: string): Promise<boolean> {
  const sub = await subscription();
  if (!sub) return false;
  const { sent } = await call<{ sent: number }>({ action: 'essai', family, endpoint: sub.endpoint });
  return sent > 0;
}
