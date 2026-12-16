// Rappels Nous 3 : à l'heure du prochain repas, une notification sur chaque téléphone de la famille
// qui a activé les rappels (iPhone : app installée sur l'écran d'accueil ; Android : Chrome).
//
// Fonction Supabase (Deno), appelée :
//   - chaque minute par pg_cron (voir supabase/rappels.sql) : envoie les rappels arrivés à échéance ;
//   - par l'app : clé publique (GET ?cle), abonner / désabonner un téléphone, notification d'essai.
// Chiffrement Web Push (RFC 8291) et identification VAPID (RFC 8292) en WebCrypto, sans dépendance.
// Les clés VAPID sont créées au premier appel et gardées dans la base (table veilleuse_push_keys).

const SITE = 'https://dotcomya.github.io/media/';
const ENTRIES = 'veilleuse_entries';
/** Un rappel en retard de plus de 10 min ne sert plus (téléphone éteint, repas noté après coup…). */
const LATE_MS = 10 * 60_000;
/** Au-delà, le service de notification abandonne : un rappel de repas vieux d'un quart d'heure est inutile. */
const TTL_SECONDS = 15 * 60;
const DEFAULT_INTERVAL_MIN = 150;
/** Seuls les vrais services de notification (Apple, Google, Mozilla, Microsoft) reçoivent nos envois. */
const PUSH_HOSTS = /(^|\.)push\.apple\.com$|^fcm\.googleapis\.com$|(^|\.)push\.services\.mozilla\.com$|(^|\.)notify\.windows\.com$/;

declare const Deno:
  | { env: { get(name: string): string | undefined }; serve(handler: (req: Request) => Promise<Response>): unknown }
  | undefined;

type Bytes = Uint8Array<ArrayBuffer>;
const text = new TextEncoder();

// --- base64url -------------------------------------------------------------

export function b64u(bytes: Bytes): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromB64u(value: string): Bytes {
  const s = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

const concat = (...parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
};

// --- Chiffrement du message (RFC 8291, « aes128gcm ») ----------------------

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/**
 * Chiffre un message pour un téléphone (clés p256dh et auth de son abonnement).
 * `fixed` ne sert qu'aux tests (sel et clés d'envoi imposés, comme dans l'exemple de la RFC).
 */
export async function encrypt(payload: Bytes, p256dh: string, auth: string, fixed?: { salt: Bytes; keys: CryptoKeyPair }): Promise<Bytes> {
  const uaPublic = fromB64u(p256dh);
  const keys = fixed?.keys ?? ((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, keys.privateKey, 256));
  const ikm = await hkdf(fromB64u(auth), shared, concat(text.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, text.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, text.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // Un seul enregistrement : le message, puis l'octet 0x02 qui marque le dernier.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(payload, new Uint8Array([2]))));
  const header = new Uint8Array(21 + asPublic.length);
  header.set(salt);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat(header, sealed);
}

// --- Identification du serveur (VAPID, RFC 8292) ---------------------------

export interface Vapid {
  /** Clé publique brute en base64url : c'est elle que le téléphone reçoit pour s'abonner. */
  publicKey: string;
  privateJwk: JsonWebKey;
}

export async function newVapidKeys(): Promise<Vapid> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  return {
    publicKey: b64u(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))),
    privateJwk: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

export async function vapidAuthorization(endpoint: string, vapid: Vapid, now = Date.now()): Promise<string> {
  const header = b64u(text.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(text.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: SITE })));
  const key = await crypto.subtle.importKey('jwk', { ...vapid.privateJwk, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(`${header}.${claims}`)));
  return `vapid t=${header}.${claims}.${b64u(signature)}, k=${vapid.publicKey}`;
}

export interface Subscription {
  endpoint: string;
  family: string;
  p256dh: string;
  auth: string;
}

export interface Message {
  title: string;
  body: string;
  tag: string;
}

/** Envoie un message à un téléphone ; renvoie le statut HTTP du service de notification. */
export async function sendPush(sub: Subscription, message: Message, vapid: Vapid): Promise<number> {
  const body = await encrypt(text.encode(JSON.stringify(message)), sub.p256dh, sub.auth);
  const response = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidAuthorization(sub.endpoint, vapid),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(TTL_SECONDS),
      Urgency: 'high',
      // Un rappel non encore remis est remplacé par le suivant.
      Topic: message.tag,
    },
    body,
  });
  await response.body?.cancel();
  return response.status;
}

export const validEndpoint = (endpoint: unknown): endpoint is string => {
  try {
    const url = new URL(String(endpoint));
    return url.protocol === 'https:' && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
};

// --- Quand rappeler ---------------------------------------------------------

export interface Row {
  id: string;
  at: number;
  tags: string[];
}

const token = (row: Row | null, key: string): string | undefined =>
  row?.tags.find((t) => t.startsWith(`${key}:`))?.slice(key.length + 1);

const clock = (ms: number) =>
  new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(ms);

/**
 * Le rappel dû maintenant pour une famille, d'après son dernier repas (tétée ou biberon) et
 * le temps entre deux repas de son profil ; null s'il n'est pas encore l'heure, ou trop tard.
 */
export function reminderFor(lastFeed: Row | null, profile: Row | null, now: number): (Message & { feedId: string }) | null {
  if (!lastFeed) return null;
  const every = Number(token(profile, 'every')) || DEFAULT_INTERVAL_MIN;
  const due = Number(lastFeed.at) + every * 60_000;
  if (now < due || now - due > LATE_MS) return null;
  const name = token(profile, 'name')?.trim();
  return {
    feedId: lastFeed.id,
    title: name ? `${name} : c'est l'heure du repas` : "C'est l'heure du repas",
    body: `Dernier repas à ${clock(Number(lastFeed.at))}. Notez le suivant dans Nous 3.`,
    tag: 'repas',
  };
}

// --- Base de données (API REST de Supabase, clé secrète) --------------------

function env(name: string): string {
  const value = Deno?.env.get(name);
  if (!value) throw new Error(`Variable ${name} absente`);
  return value;
}

/** Clé secrète injectée par Supabase : nouveau format (SUPABASE_SECRET_KEYS), sinon l'ancienne service_role. */
function secretKey(): string {
  const keys = Deno?.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    try {
      const parsed = JSON.parse(keys) as Record<string, string>;
      const key = parsed.default ?? Object.values(parsed)[0];
      if (key) return key;
    } catch {
      // Format inattendu : on essaie l'ancienne clé.
    }
  }
  return env('SUPABASE_SERVICE_ROLE_KEY');
}

async function db<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const key = secretKey();
  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  const response = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, { ...init, headers });
  const body = await response.text();
  if (!response.ok) throw new Error(`${path.split('?')[0]} : ${response.status} ${body}`);
  return (body ? JSON.parse(body) : null) as T;
}

let cachedKeys: Vapid | null = null;

async function vapidKeys(): Promise<Vapid> {
  if (cachedKeys) return cachedKeys;
  const read = () => db<{ public_key: string; private_jwk: JsonWebKey }[]>('veilleuse_push_keys?select=public_key,private_jwk&id=eq.1');
  let rows = await read();
  if (!rows.length) {
    const fresh = await newVapidKeys();
    await db('veilleuse_push_keys', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ id: 1, public_key: fresh.publicKey, private_jwk: fresh.privateJwk }),
    });
    rows = await read(); // si deux appels se croisent, tout le monde garde la même paire
  }
  cachedKeys = { publicKey: rows[0].public_key, privateJwk: rows[0].private_jwk };
  return cachedKeys;
}

/** Envoie à tous les téléphones d'une famille ; oublie ceux qui se sont désabonnés. */
async function sendToFamily(subs: Subscription[], message: Message): Promise<number> {
  const vapid = await vapidKeys();
  let sent = 0;
  for (const sub of subs) {
    const status = await sendPush(sub, message, vapid).catch(() => 0);
    if (status >= 200 && status < 300) sent++;
    if (status === 404 || status === 410) {
      await db(`veilleuse_push?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' });
    }
  }
  return sent;
}

/** Chaque minute : les rappels arrivés à échéance, une seule fois par repas. */
export async function everyMinute(now = Date.now()): Promise<{ families: number; sent: number }> {
  const subs = await db<Subscription[]>('veilleuse_push?select=endpoint,family,p256dh,auth');
  const families = [...new Set(subs.map((s) => s.family))];
  let sent = 0;
  for (const family of families) {
    const f = encodeURIComponent(family);
    const [lastFeed] = await db<Row[]>(
      `${ENTRIES}?select=id,at,tags&family=eq.${f}&deleted_at=is.null&tags=ov.%7Bfeed,bottle%7D&order=at.desc&limit=1`,
    );
    const [profile] = await db<Row[]>(`${ENTRIES}?select=id,at,tags&family=eq.${f}&tags=cs.%7Bprofile%7D&limit=1`);
    const reminder = reminderFor(lastFeed ?? null, profile ?? null, now);
    if (!reminder) continue;
    const [already] = await db<{ feed_id: string }[]>(`veilleuse_push_sent?select=feed_id&family=eq.${f}`);
    if (already?.feed_id === reminder.feedId) continue;
    // Noté avant l'envoi : un appel suivant ne renverra pas le même rappel.
    await db('veilleuse_push_sent?on_conflict=family', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ family, feed_id: reminder.feedId, sent_at: new Date(now).toISOString() }),
    });
    const { feedId: _feedId, ...message } = reminder;
    sent += await sendToFamily(subs.filter((s) => s.family === family), message);
  }
  return { families: families.length, sent };
}

// --- Appels HTTP -----------------------------------------------------------

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const validFamily = (family: unknown): family is string => typeof family === 'string' && /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(family);

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  try {
    if (req.method === 'GET' && new URL(req.url).searchParams.has('cle')) return json({ publicKey: (await vapidKeys()).publicKey });
    const body = (req.method === 'POST' ? await req.json().catch(() => ({})) : {}) as Record<string, any>;
    switch (body.action) {
      case 'abonner': {
        const sub = body.subscription;
        if (!validFamily(body.family) || !validEndpoint(sub?.endpoint) || !sub?.keys?.p256dh || !sub?.keys?.auth) {
          return json({ error: 'abonnement invalide' }, 400);
        }
        await db('veilleuse_push?on_conflict=endpoint', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ endpoint: sub.endpoint, family: body.family, p256dh: sub.keys.p256dh, auth: sub.keys.auth }),
        });
        return json({ ok: true });
      }
      case 'desabonner':
        if (!validEndpoint(body.endpoint)) return json({ error: 'adresse invalide' }, 400);
        await db(`veilleuse_push?endpoint=eq.${encodeURIComponent(body.endpoint)}`, { method: 'DELETE' });
        return json({ ok: true });
      case 'essai': {
        if (!validFamily(body.family) || !validEndpoint(body.endpoint)) return json({ error: 'essai invalide' }, 400);
        const subs = await db<Subscription[]>(
          `veilleuse_push?select=endpoint,family,p256dh,auth&endpoint=eq.${encodeURIComponent(body.endpoint)}&family=eq.${encodeURIComponent(body.family)}`,
        );
        const sent = await sendToFamily(subs, { title: 'Nous 3', body: 'Les rappels fonctionnent sur ce téléphone.', tag: 'essai' });
        return json({ sent });
      }
      default:
        return json(await everyMinute());
    }
  } catch (error) {
    console.error(error);
    return json({ error: String(error) }, 500);
  }
}

if (typeof Deno !== 'undefined') Deno.serve(handle);
