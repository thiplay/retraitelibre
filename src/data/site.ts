import { getCollection, type CollectionEntry } from 'astro:content';
import site from '@site/site.json';
export type Article = CollectionEntry<'articles'>;
type Rubrique = { nom: string; question: string; intro: string; couleur: string; note: boolean; action?: { titre: string; texte: string; bouton: string; lien: string }; groupes: { titre: string; slugs: string[] }[] };
export const SITE = site;
export const RUBRIQUES = site.rubriques as Record<string, Rubrique>;
export const EDITEUR = site.editeur as Record<string, string | null>;
/** En ligne : ni brouillons, ni articles datés dans le futur. En local (npm run dev) : tout est visible. */
export async function articlesPublies() {
  const now = Date.now();
  return (await getCollection('articles', ({ data }) => import.meta.env.DEV || (!data.brouillon && data.date.getTime() <= now))).sort((a, b) => +b.data.date - +a.data.date || a.id.localeCompare(b.id));
}
export const dateFr = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const minutes = (a: Article) => Math.max(1, Math.round((a.body ?? '').split(/\s+/).length / 200));
