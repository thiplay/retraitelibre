import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import site from '@site/site.json';
import { adresse } from './data/adresse.mjs';
// L'éditeur peut écrire un champ vidé de plusieurs façons : toutes veulent dire « absent ».
const vide = (v: unknown) => { const x = Array.isArray(v) ? v.filter((i) => i !== null && i !== '') : v; return x === null || x === '' || (Array.isArray(x) && !x.length) ? undefined : x; };
const facultatif = <T extends z.ZodType>(t: T) => z.preprocess(vide, t.optional());
const auteurs = defineCollection({
  loader: glob({ pattern: '*.yml', base: `./sites/${import.meta.env.SITE_SLUG}/auteurs`, generateId: ({ entry }) => entry.replace(/\.yml$/, '') }),
  schema: ({ image }) => z.object({ nom: z.string(), fonction: facultatif(z.string()), bio: facultatif(z.string()), photo: facultatif(image()), principal: z.boolean().nullish().transform((b) => !!b) }),
});
const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: `./sites/${import.meta.env.SITE_SLUG}/content`, generateId: ({ entry, data }) => adresse(entry, data) }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // Quatre volets de l'éditeur, remis à plat par aplatir()
      image: z.object({ photo: image(), alt: z.string().nullish() }),
      classement: z.object({
        category: z.string().refine((c) => c in site.rubriques, 'Rubrique absente de site.json'),
        section: z.string().nullish(), // id d'un groupe de la rubrique (site.json) : l'article s'y range tout seul
      }),
      publication: z.object({
        date: z.coerce.date(), // une date future = article programmé
        updated: facultatif(z.coerce.date()),
        auteur: facultatif(z.string()), // nom d'un fichier de auteurs/ ; vide : la rédaction
        brouillon: z.boolean().nullish().transform((b) => !!b),
      }),
      meta: z.object({ title: z.string().nullish(), description: facultatif(z.string()), url: z.string().nullish() }), // title vide : titre de l'article ; description vide : pas de balise, Google choisit un extrait ; url vide : nom du fichier
      partenaire: z.string().optional(), // article sponsorisé : mention affichée
      offre: z.object({ titre: z.string(), texte: z.string(), bouton: z.string(), url: z.url() }).optional(), // lien rémunéré, toujours signalé
      essentiel: facultatif(z.array(z.string())),
      sources: z.array(z.object({ label: z.string(), url: z.url() })).optional(),
      faq: facultatif(z.array(z.object({ q: z.string(), a: z.string() }))),
    }).transform(({ image, classement, publication, meta, ...d }) => ({ ...d, ...classement, ...publication, image: image.photo, imageAlt: image.alt ?? '', seoTitle: meta.title || d.title, description: meta.description })),
});
export const collections = { articles, auteurs };
