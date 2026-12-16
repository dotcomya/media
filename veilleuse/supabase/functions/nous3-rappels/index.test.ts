import { beforeAll, describe, expect, it } from 'vitest';

type Mod = typeof import('./index');
let m: Mod;
const text = new TextEncoder();

// --- Faux Supabase (API REST minimale) et faux services de notification ----------------
const tables: Record<string, any[]> = { veilleuse_push: [], veilleuse_push_sent: [], veilleuse_push_keys: [], veilleuse_entries: [] };
const pushed: { endpoint: string; headers: Headers; body: Uint8Array }[] = [];
const pushStatus: Record<string, number> = {};

function fakeFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  const url = new URL(String(input));
  const method = init.method ?? 'GET';
  if (url.hostname !== 'projet.supabase.co') {
    pushed.push({ endpoint: url.href, headers: new Headers(init.headers), body: init.body as Uint8Array });
    return Promise.resolve(new Response(null, { status: pushStatus[url.href] ?? 201 }));
  }
  const table = url.pathname.split('/').pop()!;
  const rows = tables[table];
  const filters = [...url.searchParams].filter(([k]) => !['select', 'order', 'limit', 'on_conflict'].includes(k));
  const match = (row: any) =>
    filters.every(([k, v]) => {
      if (v.startsWith('eq.')) return String(row[k]) === decodeURIComponent(v.slice(3));
      if (v === 'is.null') return row[k] === null;
      const wanted = v.slice(3).replace(/[{}]/g, '').split(',');
      if (v.startsWith('ov.')) return wanted.some((t) => row[k].includes(t));
      if (v.startsWith('cs.')) return wanted.every((t) => row[k].includes(t));
      throw new Error(`filtre inconnu ${k}=${v}`);
    });
  if (method === 'GET') {
    let list = rows.filter(match);
    if (url.searchParams.get('order') === 'at.desc') list = list.sort((a, b) => b.at - a.at);
    if (url.searchParams.get('limit')) list = list.slice(0, Number(url.searchParams.get('limit')));
    return Promise.resolve(Response.json(list));
  }
  if (method === 'DELETE') {
    tables[table] = rows.filter((r) => !match(r));
    return Promise.resolve(new Response(null, { status: 204 }));
  }
  // POST : insertion, ou fusion sur la colonne on_conflict.
  const key = url.searchParams.get('on_conflict') ?? 'id';
  const prefer = new Headers(init.headers).get('Prefer') ?? '';
  for (const row of [JSON.parse(String(init.body))].flat()) {
    const i = rows.findIndex((r) => r[key] === row[key]);
    if (i < 0) rows.push(row);
    else if (prefer.includes('merge-duplicates')) rows[i] = { ...rows[i], ...row };
  }
  return Promise.resolve(new Response(null, { status: 201 }));
}

beforeAll(async () => {
  (globalThis as any).Deno = {
    env: { get: (k: string) => ({ SUPABASE_URL: 'https://projet.supabase.co', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_test"}' })[k] },
    serve: () => undefined,
  };
  globalThis.fetch = fakeFetch as typeof fetch;
  m = await import('./index');
});

// --- Déchiffrement côté téléphone (pour vérifier ce qui est envoyé) ----------------------
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

async function phoneKeys() {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return { pair, p256dh: m.b64u(raw), auth: m.b64u(auth), raw, authBytes: auth };
}

async function decrypt(body: Uint8Array, phone: Awaited<ReturnType<typeof phoneKeys>>) {
  const salt = body.slice(0, 16);
  const idlen = body[20];
  const asPublic = body.slice(21, 21 + idlen);
  const asKey = await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, phone.pair.privateKey, 256));
  const info = new Uint8Array([...text.encode('WebPush: info\0'), ...phone.raw, ...asPublic]);
  const ikm = await hkdf(phone.authBytes, shared, info, 32);
  const cek = await hkdf(salt, ikm, text.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, text.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, body.slice(21 + idlen)));
  expect(plain[plain.length - 1]).toBe(2);
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)));
}

describe('chiffrement Web Push', () => {
  it('reproduit l’exemple de la RFC 8291 octet pour octet', async () => {
    const asPublic = m.fromB64u('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
    const jwk = { kty: 'EC', crv: 'P-256', d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', x: m.b64u(asPublic.slice(1, 33)), y: m.b64u(asPublic.slice(33)) };
    const keys = {
      privateKey: await crypto.subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']),
      publicKey: await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, true, []),
    };
    const out = await m.encrypt(
      m.fromB64u('V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24'),
      'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
      'BTBZMqHH6r4Tts7J_aSIgg',
      { salt: m.fromB64u('DGv6ra1nlYgDCS1FRnbzlw'), keys },
    );
    expect(m.b64u(out)).toBe(
      'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
    );
  });

  it('signe l’en-tête VAPID (JWT ES256 vérifiable, bon destinataire, expiration < 24 h)', async () => {
    const vapid = await m.newVapidKeys();
    const header = await m.vapidAuthorization('https://web.push.apple.com/QGuQyavXutnMH', vapid, 1_000_000_000_000);
    const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(header)!;
    expect(k).toBe(vapid.publicKey);
    const [h, c, s] = jwt.split('.');
    const claims = JSON.parse(new TextDecoder().decode(m.fromB64u(c)));
    expect(claims).toEqual({ aud: 'https://web.push.apple.com', exp: 1_000_000_000 + 12 * 3600, sub: 'https://dotcomya.github.io/media/' });
    const pub = await crypto.subtle.importKey('raw', m.fromB64u(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, m.fromB64u(s), text.encode(`${h}.${c}`))).toBe(true);
  });

  it('n’envoie qu’aux services de notification connus', () => {
    expect(m.validEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(m.validEndpoint('https://web.push.apple.com/abc')).toBe(true);
    expect(m.validEndpoint('https://evil.example.com/abc')).toBe(false);
    expect(m.validEndpoint('http://fcm.googleapis.com/abc')).toBe(false);
  });
});

describe('quand rappeler', () => {
  const H = 3_600_000;
  const feed = { id: 'f1', at: 10 * H, tags: ['feed'] };
  const profile = { id: 'p', at: 0, tags: ['profile', 'name:Lou', 'every:180'] };

  it('à l’heure du prochain repas (temps entre deux repas du profil), pas avant, pas trop tard', () => {
    expect(m.reminderFor(feed, profile, 13 * H - 60_000)).toBeNull();
    expect(m.reminderFor(feed, profile, 13 * H)).toMatchObject({ feedId: 'f1', title: "Lou : c'est l'heure du repas", tag: 'repas' });
    expect(m.reminderFor(feed, profile, 13 * H + 11 * 60_000)).toBeNull();
    expect(m.reminderFor(feed, null, 12.5 * H)).toMatchObject({ title: "C'est l'heure du repas" }); // 2 h 30 par défaut
    expect(m.reminderFor(null, profile, 13 * H)).toBeNull();
  });
});

describe('fonction complète (fausse base, faux téléphones)', () => {
  it('abonne, rappelle une seule fois par repas, sur les deux téléphones, et oublie un téléphone désinstallé', async () => {
    const call = (body?: unknown, query = '') =>
      m.handle(new Request(`https://projet.supabase.co/functions/v1/nous3-rappels${query}`, body ? { method: 'POST', body: JSON.stringify(body) } : {}));
    const family = 'K7QM-2XRP-HW4D';
    const iphone = await phoneKeys();
    const pixel = await phoneKeys();
    const { publicKey } = await (await call(undefined, '?cle')).json();
    expect(m.fromB64u(publicKey)).toHaveLength(65);
    expect((await (await call(undefined, '?cle')).json()).publicKey).toBe(publicKey); // gardée en base

    const subscribe = (endpoint: string, p: typeof iphone) =>
      call({ action: 'abonner', family, subscription: { endpoint, keys: { p256dh: p.p256dh, auth: p.auth } } });
    expect((await subscribe('https://web.push.apple.com/iphone', iphone)).status).toBe(200);
    expect((await subscribe('https://fcm.googleapis.com/fcm/send/pixel', pixel)).status).toBe(200);
    expect((await subscribe('https://evil.example.com/x', pixel)).status).toBe(400);

    // Tétée à 10 h, prochain repas 2 h 30 plus tard.
    const tenAm = Date.now() - 150 * 60_000 - 30_000;
    tables.veilleuse_entries.push({ id: 'old', family, at: tenAm - 3 * 3_600_000, tags: ['bottle'], deleted_at: null });
    tables.veilleuse_entries.push({ id: 'feed1', family, at: tenAm, tags: ['feed', 'side:left'], deleted_at: null });
    tables.veilleuse_entries.push({ id: 'autre', family: 'AAAA-BBBB-CCCC', at: tenAm + 60_000, tags: ['feed'], deleted_at: null });

    expect(await (await call({ action: 'minute' })).json()).toEqual({ families: 1, sent: 2 });
    expect(pushed.map((p) => p.endpoint)).toEqual(['https://web.push.apple.com/iphone', 'https://fcm.googleapis.com/fcm/send/pixel']);
    expect(pushed[0].headers.get('Content-Encoding')).toBe('aes128gcm');
    expect(pushed[0].headers.get('Authorization')).toMatch(/^vapid t=.+, k=/);
    expect(pushed[0].headers.get('TTL')).toBe('900');
    const message = await decrypt(pushed[0].body, iphone);
    expect(message).toMatchObject({ title: "C'est l'heure du repas", tag: 'repas' });
    expect(message.body).toMatch(/^Dernier repas à \d\d:\d\d\./);
    expect((await decrypt(pushed[1].body, pixel)).title).toBe("C'est l'heure du repas");

    // La minute suivante : déjà envoyé pour ce repas.
    expect(await (await call({ action: 'minute' })).json()).toEqual({ families: 1, sent: 0 });

    // Nouveau repas, échu ; le Pixel a désinstallé l'app (410) : il est oublié.
    tables.veilleuse_entries.push({ id: 'feed2', family, at: tenAm + 30_000, tags: ['bottle'], deleted_at: null });
    pushStatus['https://fcm.googleapis.com/fcm/send/pixel'] = 410;
    expect(await (await call({ action: 'minute' })).json()).toEqual({ families: 1, sent: 1 });
    expect(tables.veilleuse_push.map((s) => s.endpoint)).toEqual(['https://web.push.apple.com/iphone']);

    // Essai : seulement sur le téléphone qui le demande.
    pushed.length = 0;
    expect(await (await call({ action: 'essai', family, endpoint: 'https://web.push.apple.com/iphone' })).json()).toEqual({ sent: 1 });
    expect((await decrypt(pushed[0].body, iphone)).body).toBe('Les rappels fonctionnent sur ce téléphone.');

    // Désabonner.
    await call({ action: 'desabonner', endpoint: 'https://web.push.apple.com/iphone' });
    expect(tables.veilleuse_push).toHaveLength(0);
  });
});
