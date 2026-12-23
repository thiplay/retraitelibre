// Contrôle d'un site avant build : SITE=<nom> npm run check. Les erreurs bloquent, les alertes non.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const S = process.env.SITE || 'retraitelibre', D = `sites/${S}`, err = [], al = [];
const site = JSON.parse(readFileSync(`${D}/site.json`, 'utf8'));
const A = readdirSync(`${D}/content`).filter((f) => f.endsWith('.md')).map((f) => {
  const [, y, ...b] = readFileSync(`${D}/content/${f}`, 'utf8').replace(/\r/g, '').split(/^---$/m);
  const v = (k) => y.match(new RegExp(`^${k}: *"?(.*?)"?$`, 'm'))?.[1] ?? '';
  return { id: f.slice(0, -3), v, body: b.join('---') };
});
const dehors = (a) => a.v('brouillon') === 'true' || new Date(a.v('date')) > new Date();
const ok = new Set(['/', '/blog', '/contact', '/cookies', '/mentions-legales', '/a-propos-de-nous', ...Object.keys(site.rubriques).map((r) => `/${r}`), ...A.filter((a) => !dehors(a)).map((a) => `/blog/${a.id}`)]);
const vus = { seoTitle: {}, description: {} }, an = new Date().getFullYear();
for (const a of A) {
  if (!existsSync(`${D}/content/${a.v('image')}`)) err.push(`${a.id} : image introuvable`);
  if (!(a.v('category') in site.rubriques)) err.push(`${a.id} : rubrique « ${a.v('category')} » absente de site.json`);
  if (/^# /m.test(a.body)) err.push(`${a.id} : un titre de niveau 1 dans le texte (le H1 vient du champ title)`);
  if (!dehors(a) && /\[[^\]]+\](?!\()/.test(a.body)) err.push(`${a.id} : info entre crochets à compléter, ou passer brouillon: true`);
  for (const [, u] of a.body.matchAll(/\]\((\/[^)#\s]*)/g)) if (!ok.has(u)) (dehors(a) ? al : err).push(`${a.id} : lien interne vers une page absente ${u}`);
  for (const k in vus) { const t = a.v(k); if (vus[k][t]) err.push(`${a.id} : même ${k} que ${vus[k][t]}`); vus[k][t] = a.id; }
  if (a.v('seoTitle').length > 65) al.push(`${a.id} : titre Google long (${a.v('seoTitle').length} signes)`);
  if (a.v('description').length > 160 || a.v('description').length < 70) al.push(`${a.id} : description de ${a.v('description').length} signes (viser 70 à 160)`);
  if (!a.v('imageAlt')) al.push(`${a.id} : imageAlt vide`);
  const y = [...(a.v('title') + a.v('seoTitle')).matchAll(/20\d\d/g)].find(([x]) => +x < an); if (y) al.push(`${a.id} : année ${y[0]} dans le titre`);
}
for (const [r, x] of Object.entries(site.rubriques)) for (const g of x.groupes) for (const s of g.slugs) if (!A.some((a) => a.id === s && a.v('category') === r)) err.push(`site.json : ${s} n'est pas un article de ${r}`);
const vides = Object.entries(site.editeur).filter(([, v]) => !v).map(([k]) => k);
if (vides.length) (site.enConstruction ? al : err).push(`mentions légales à compléter : ${vides.join(', ')}`);
al.forEach((x) => console.log('alerte  ' + x)); err.forEach((x) => console.error('ERREUR  ' + x));
console.log(`${S} : ${A.length} articles, ${err.length} erreur(s), ${al.length} alerte(s)`);
process.exit(err.length ? 1 : 0);
