// Contrôle du site construit : node scripts/controle-dist.mjs <fichier d'anciennes URL>
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
const F = readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.html')).map((f) => f.replaceAll('\\', '/'));
const page = (u) => u === '/' ? existsSync('dist/index.html') : existsSync(`dist${u}.html`) || (/\.\w+$/.test(u) && existsSync('dist' + u));
const red = readFileSync('dist/_redirects', 'utf8').trim().split('\n').map((l) => l.split(' '));
const cible = (u) => { for (const [a, b] of red) { const m = u.match(new RegExp('^' + a.replace(/:\w+/g, '([^/]+)') + '$')); if (m) return b.replace(/:\w+/, m[1]); } };
let pb = 0; const dit = (...x) => { pb++; console.log(...x); };
for (const l of readFileSync(process.argv[2], 'utf8').trim().split(/\s+/)) { const u = new URL(l).pathname.replace(/\/$/, '') || '/', c = cible(u); if (c ? !page(c) : !page(u)) dit('ANCIENNE URL PERDUE', u); }
for (const f of F) { const h = readFileSync('dist/' + f, 'utf8'); if (f === 'blog/tous.html') continue; const n = (h.match(/<h1/g) || []).length; if (n !== 1) dit(f, n, 'H1'); if (!/rel="canonical" href="https:[^"]+"/.test(h) || /canonical" href="[^"]*\.html"/.test(h)) dit(f, 'canonical'); if (!/<title>[^<]+/.test(h)) dit(f, 'title');
  for (const [, u] of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) if (!page(u)) dit(f, 'lien cassé', u); for (const [, j] of h.matchAll(/ld\+json">(.*?)<\/script>/gs)) JSON.parse(j); }
console.log(`${F.length} pages, ${pb} problème(s), page la plus lourde ${Math.round(Math.max(...F.map((f) => statSync('dist/' + f).size)) / 1024)} Ko`);
