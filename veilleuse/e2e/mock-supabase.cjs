// Faux serveur Supabase pour les tests : la même API REST que la table veilleuse_entries
// (upsert « la plus récente gagne », lecture par famille depuis un repère), en mémoire.
// Usage : node e2e/mock-supabase.cjs   (port 54321, clé « test-key »)
const http = require('http');

const KEY = 'test-key';
// Clé publique d'exemple de la RFC 8291 (un vrai point P-256).
const PUBLIC_KEY = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
const calls = [];
const rows = new Map();
let clock = Date.now();
const stamp = () => new Date(++clock).toISOString();
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type, prefer, x-family, authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Expose-Headers': 'Content-Range',
};

http
  .createServer((req, res) => {
    const send = (status, body, extra = {}) => {
      res.writeHead(status, { ...cors, 'Content-Type': 'application/json', ...extra });
      res.end(body === undefined ? '' : JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') return send(204);
    const url = new URL(req.url, 'http://localhost');
    // Appels reçus par la fausse fonction des rappels, pour les tests.
    if (url.pathname === '/__rappels') return send(200, calls);
    if (url.pathname.endsWith('/functions/v1/nous3-rappels')) {
      if (req.method === 'GET') return send(200, { publicKey: PUBLIC_KEY });
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        const call = JSON.parse(body || '{}');
        calls.push(call);
        send(200, call.action === 'essai' ? { sent: 1 } : { ok: true });
      });
      return;
    }
    if (!url.pathname.endsWith('/rest/v1/veilleuse_entries')) return send(404, { message: 'not found' });
    if (req.headers.apikey !== KEY) return send(401, { message: 'bad key' });
    const family = req.headers['x-family'] || '';

    if (req.method === 'GET') {
      const since = (url.searchParams.get('synced_at') || '').replace(/^gt\./, '');
      const limit = Number(url.searchParams.get('limit') || 1000);
      const liveOnly = url.searchParams.get('deleted_at') === 'is.null';
      const all = [...rows.values()]
        .filter((r) => r.family === family && (!since || r.synced_at > since) && (!liveOnly || r.deleted_at == null))
        .sort((a, b) => (a.synced_at < b.synced_at ? -1 : 1));
      // Comme PostgREST avec « Prefer: count=exact » : le total dans Content-Range.
      const count = (req.headers.prefer || '').includes('count=exact') ? { 'Content-Range': `0-${Math.max(0, Math.min(limit, all.length) - 1)}/${all.length}` } : {};
      return send(200, all.slice(0, limit), count);
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        const incoming = JSON.parse(body);
        if (incoming.some((r) => r.family !== family)) return send(403, { message: 'row-level security' });
        for (const row of incoming) {
          const old = rows.get(row.id);
          if (old && old.family !== family) return send(403, { message: 'row-level security' });
          // Comme le déclencheur veilleuse_touch : une version plus ancienne ne remplace pas la plus récente.
          if (old && row.updated_at < old.updated_at) continue;
          rows.set(row.id, { ...row, synced_at: stamp() });
        }
        send(201);
      });
      return;
    }
    send(405, { message: 'method' });
  })
  .listen(54321, () => console.log('faux Supabase sur http://localhost:54321'));
