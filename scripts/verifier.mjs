// Contrôle d'un site avant build : SITE=<nom> npm run check. Les erreurs bloquent, les alertes non.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { adresse, aplatir } from '../src/data/adresse.mjs';
const S = process.env.SITE || 'retraitelibre', D = `sites/${S}`, err = [], al = [];
const site = JSON.parse(readFileSync(`${D}/site.json`, 'utf8'));
const A = readdirSync(`${D}/content`).filter((f) => f.endsWith('.md')).map((f) => {
  const [, y, ...b] = readFileSync(`${D}/content/${f}`, 'utf8').replace(/\r/g, '').split(/^---$/m);
  let d = {}; try { d = parse(y) ?? {}; } catch (e) { err.push(`${f} : en-tête illisible (${e.message.split('\n')[0]})`); }
  if (d.meta?.url && !/^[a-z0-9-]+$/.test(d.meta.url)) err.push(`${f} : URL « ${d.meta.url} » à corriger (minuscules sans accent, chiffres, tirets)`);
  const plat = aplatir(d), v = (k) => String(plat[k] ?? '');
  return { id: adresse(f, d), v, body: b.join('---') };
});
const dehors = (a) => a.v('brouillon') === 'true' || new Date(a.v('date')) > new Date();
const ok = new Set(['/', '/blog', '/contact', '/cookies', '/mentions-legales', '/a-propos-de-nous', ...Object.keys(site.rubriques).map((r) => `/${r}`), ...A.filter((a) => !dehors(a)).map((a) => `/blog/${a.id}`)]);
const vus = { seoTitle: {}, description: {} }, an = new Date().getFullYear();
for (const a of A) {
  if (!existsSync(`${D}/content/${a.v('image')}`)) err.push(`${a.id} : image introuvable`);
  if (!(a.v('category') in site.rubriques)) err.push(`${a.id} : rubrique « ${a.v('category')} » absente de site.json`);
  if (/^# /m.test(a.body)) al.push(`${a.id} : titre de niveau 1 dans le texte, affiché en niveau 2`);
  if (A.some((b) => b !== a && b.id === a.id)) err.push(`${a.id} : deux articles ont la même URL`);
  if (!dehors(a) && /\[[^\]]+\](?!\()/.test(a.body)) err.push(`${a.id} : info entre crochets à compléter, ou passer brouillon: true`);
  for (const [, u] of a.body.matchAll(/\]\((\/[^)#\s]*)/g)) if (!ok.has(u)) (dehors(a) ? al : err).push(`${a.id} : lien interne vers une page absente ${u}`);
  for (const k in vus) { const t = a.v(k); if (!t) continue; if (vus[k][t]) err.push(`${a.id} : même ${k} que ${vus[k][t]}`); vus[k][t] = a.id; }
  if (a.v('seoTitle').length > 65) al.push(`${a.id} : titre Google long (${a.v('seoTitle').length} caractères)`);
  if (a.v('description') && (a.v('description').length > 160 || a.v('description').length < 70)) al.push(`${a.id} : description de ${a.v('description').length} caractères (viser 70 à 160)`);
  if (!a.v('imageAlt')) al.push(`${a.id} : imageAlt vide`);
  const y = [...(a.v('title') + a.v('seoTitle')).matchAll(/20\d\d/g)].find(([x]) => +x < an); if (y) al.push(`${a.id} : année ${y[0]} dans le titre`);
}
for (const [r, x] of Object.entries(site.rubriques)) for (const g of x.groupes) for (const s of g.slugs) if (!A.some((a) => a.id === s && a.v('category') === r)) err.push(`site.json : ${s} n'est pas un article de ${r}`);
for (const [k, v] of Object.entries(site.reseaux ?? {})) if (v && !/^https:\/\/[^\s]+\.[^\s]+\/\S+/.test(v)) err.push(`site.json, réseau ${k} : adresse complète attendue (https://…)`);
if (!site.contact.email) (site.enConstruction ? al : err).push('site.json, contact.email : adresse qui reçoit le formulaire à remplir');
else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.contact.email)) err.push('site.json, contact.email : adresse invalide');
for (const [r, x] of Object.entries(site.rubriques)) { const ids = x.groupes.map((g) => g.id); if (ids.some((i) => !/^[a-z0-9-]+$/.test(i ?? '')) || new Set([...ids, 'autres-guides']).size !== ids.length + 1) err.push(`site.json : dans ${r}, chaque section doit avoir un id unique (minuscules, chiffres, tirets)`); }
for (const a of A) {
  const maj = a.v('updated'), au = a.v('auteur');
  if (au && !existsSync(`${D}/auteurs/${au}.yml`)) err.push(`${a.id} : auteur « ${au} » sans fiche dans auteurs/`);
  if (maj && (new Date(maj) > new Date() || new Date(maj) < new Date(new Date(a.v('date')).toDateString()))) al.push(`${a.id} : date de mise à jour dans le futur ou avant la publication`);
  if (['tous', 'page'].includes(a.id)) err.push(`${a.id} : nom de fichier réservé`);
  const g = site.rubriques[a.v('category')]?.groupes ?? [], s = a.v('section');
  if (s && !g.some((x) => x.id === s)) err.push(`${a.id} : section « ${s} » absente de la rubrique ${a.v('category')}`);
  if (!s && g.length && !g.some((x) => x.slugs.includes(a.id))) al.push(`${a.id} : sans section, il ira dans « Autres guides »`);
}
for (const k of ['aide', 'cles']) { const b = site.accueil[k]; if (b?.image && !existsSync(`sites/${S}/photos/${b.image}`)) err.push(`site.json, accueil.${k} : photo ${b.image} introuvable`); for (const r of Object.keys(b?.items ?? {})) if (!(r in site.rubriques)) err.push(`site.json, accueil.cles : rubrique ${r} inconnue`); }
const sansAdresse = Object.entries(site.reseaux ?? {}).filter(([, v]) => !v).map(([k]) => k);
if (sansAdresse.length) (site.enConstruction ? al : err).push(`réseaux sociaux sans adresse (à remplir, ou à retirer de site.json) : ${sansAdresse.join(', ')}`);
const vides = Object.entries(site.editeur).filter(([, v]) => !v).map(([k]) => k);
if (vides.length) (site.enConstruction ? al : err).push(`mentions légales à compléter : ${vides.join(', ')}`);
al.forEach((x) => console.log('alerte  ' + x)); err.forEach((x) => console.error('ERREUR  ' + x));
console.log(`${S} : ${A.length} articles, ${err.length} erreur(s), ${al.length} alerte(s)`);
process.exit(err.length ? 1 : 0);
