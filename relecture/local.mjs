// Essai de la version test sur ce poste, sans Cloudflare : npm run build, puis npm run relecture (http://localhost:4393).
// Codes locaux : « client » et « nous ». Commentaires en mémoire, perdus à l'arrêt. Remplace env.ASSETS et la base par des équivalents simples.
import { registerHooks } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
registerHooks({ load: (u, c, n) => u.endsWith('.html') ? { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(readFileSync(new URL(u), 'utf8'))}` } : n(u, c) });
const { default: worker, Retours } = await import('./worker.js');
const db = new DatabaseSync(':memory:');
const base = new Retours({ storage: { sql: { exec: (q, ...v) => { const l = db.prepare(q).all(...v); return { toArray: () => l }; } } } });
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain; charset=utf-8' };
const ASSETS = { fetch: async (req) => {
  const p = decodeURIComponent(new URL(req.url).pathname); let f = [p === '/' ? '/index.html' : p, `${p}.html`].map((x) => `dist${x}`).find((x) => !x.includes('..') && existsSync(x) && statSync(x).isFile()), status = 200;
  if (!f) { f = 'dist/404.html'; status = 404; }
  return new Response(readFileSync(f), { status, headers: { 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream' } });
} };
const env = { ACCES_CODE: 'client', RETOURS_CODE: 'nous', ASSETS, RETOURS: { idFromName: (n) => n, get: () => ({ fetch: (u, o) => base.fetch(new Request(u, o)) }) } };
const PORT = Number(process.env.PORT || 4393);
createServer(async (q, s) => {
  try {
    const corps = []; for await (const c of q) corps.push(c);
    const r = await worker.fetch(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(corps) }), env);
    s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e); s.writeHead(500).end('Erreur'); }
}).listen(PORT, 'localhost', () => console.log(`Version test : http://localhost:${PORT}`));
