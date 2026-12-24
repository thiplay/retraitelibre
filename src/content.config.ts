import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import site from '@site/site.json';
import { adresse } from './data/adresse.mjs';
const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: `./sites/${import.meta.env.SITE_SLUG}/content`, generateId: ({ entry, data }) => adresse(entry, data) }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      meta: z.object({ title: z.string().nullish(), description: z.string(), url: z.string().nullish() }), // title vide : titre de l'article ; url vide : nom du fichier
      category: z.string().refine((c) => c in site.rubriques, 'Rubrique absente de site.json'),
      section: z.string().nullish(), // id d'un groupe de la rubrique (site.json) : l'article s'y range tout seul
      date: z.coerce.date(), // une date future = article programmé
      updated: z.coerce.date().optional(),
      image: image(),
      imageAlt: z.string().nullish().transform((t) => t ?? ''),
      brouillon: z.boolean().default(false),
      partenaire: z.string().optional(), // article sponsorisé : mention affichée
      offre: z.object({ titre: z.string(), texte: z.string(), bouton: z.string(), url: z.url() }).optional(), // lien rémunéré, toujours signalé
      essentiel: z.array(z.string()).optional(),
      sources: z.array(z.object({ label: z.string(), url: z.url() })).optional(),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
    }).transform((d) => ({ ...d, seoTitle: d.meta.title || d.title, description: d.meta.description })),
});
export const collections = { articles };
