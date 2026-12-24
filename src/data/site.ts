import { getCollection, type CollectionEntry } from 'astro:content';
import site from '@site/site.json';
export type Article = CollectionEntry<'articles'>;
type Rubrique = { nom: string; question: string; intro: string; couleur: string; note: boolean; action?: { titre: string; texte: string; bouton: string; lien: string }; groupes: { id: string; titre: string; slugs: string[] }[] };
export const SITE = site;
export const RUBRIQUES = site.rubriques as Record<string, Rubrique>;
export const EDITEUR = site.editeur as Record<string, string | null>;
/** Réseaux dont l'adresse est remplie : [nom, URL]. */
export const RESEAUX = Object.entries(site.reseaux as Record<string, string | null>).filter((r): r is [string, string] => !!r[1]);
/** En ligne : ni brouillons, ni articles datés dans le futur. En local (npm run dev) : tout est visible. */
export async function articlesPublies() {
  const now = Date.now();
  return (await getCollection('articles', ({ data }) => import.meta.env.DEV || (!data.brouillon && data.date.getTime() <= now))).sort((a, b) => +b.data.date - +a.data.date || a.id.localeCompare(b.id));
}
/** Sections d'une rubrique : d'abord les articles choisis dans site.json, puis ceux qui portent `section`, du plus récent au plus ancien. */
export function sections(rubrique: string, tous: Article[]) {
  const liste = tous.filter((a) => a.data.category === rubrique), groupes = RUBRIQUES[rubrique].groupes;
  const une = liste.find((a) => a.id === groupes[0]?.slugs[0]) ?? liste[0];
  const places = new Set(groupes.flatMap((g) => g.slugs));
  const ranges = groupes.map((g) => ({ id: g.id, titre: g.titre, items: [...g.slugs.flatMap((s) => liste.find((a) => a.id === s) ?? []), ...liste.filter((a) => !places.has(a.id) && a.data.section === g.id)] }));
  const vus = new Set(ranges.flatMap((g) => g.items));
  // Une section a sa propre page seulement quand la rubrique ne peut plus tout montrer.
  const s = [...ranges, { id: 'autres-guides', titre: 'Autres guides', items: liste.filter((a) => !vus.has(a)) }].map((g) => { const visibles = g.items.filter((a) => a !== une); return { ...g, visibles, page: visibles.length > site.pagination.section }; });
  return { liste, une, sections: s };
}
/** Découpe en pages : [{ n, items }], toujours au moins une page. */
export const decouper = <T>(l: T[], par = site.pagination.page) => Array.from({ length: Math.max(1, Math.ceil(l.length / par)) }, (_, i) => ({ n: i + 1, items: l.slice(i * par, (i + 1) * par) }));
export const dateFr = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
export const minutes = (a: Article) => Math.max(1, Math.round((a.body ?? '').split(/\s+/).length / 200));
