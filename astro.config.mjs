// Socle commun : un seul code, un dossier par site dans /sites. Choix du site : SITE=<nom> npm run build
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { existsSync, readFileSync, readdirSync, writeFileSync, copyFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { adresse, aplatir } from './src/data/adresse.mjs';
const SITE = process.env.SITE || 'retraitelibre';
const dossier = `./sites/${SITE}`;
if (!existsSync(`${dossier}/site.json`)) throw new Error(`Site inconnu : ${dossier}/site.json est introuvable.`);
const site = JSON.parse(readFileSync(`${dossier}/site.json`, 'utf8'));
const articles = readdirSync(`${dossier}/content`).filter((f) => f.endsWith('.md')).map((f) => {
  const d = parse(readFileSync(`${dossier}/content/${f}`, 'utf8').split(/^---\r?$/m)[1]) ?? {};
  return { ...aplatir(d), url: `/blog/${adresse(f, d)}` };
});
const maj = Object.fromEntries(articles.map((a) => [a.url, a.updated || a.date]));
let sortie;
const fichiers = {
  name: 'fichiers-du-site',
  hooks: {
    // Vide le dossier de sortie : une page dépubliée ne doit pas y rester. Astro le fait déjà, mais sous Windows
    // rmSync (Node 24.11) ne supprime rien, sans erreur, quand le chemin contient un accent.
    'astro:config:done': ({ config }) => { sortie = fileURLToPath(config.outDir); },
    'astro:build:start': () => { if (existsSync(sortie)) for (const f of readdirSync(sortie, { recursive: true, withFileTypes: true })) if (f.isFile()) unlinkSync(`${f.parentPath}/${f.name}`); },
    'astro:build:done': ({ dir }) => {
      const out = (f) => fileURLToPath(new URL(f, dir));
      writeFileSync(out('_redirects'), Object.entries({ '/sitemap.xml': '/sitemap-index.xml', ...site.redirections }).map(([a, b]) => `${a} ${b} 301`).join('\n') + '\n');
      writeFileSync(out('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap-index.xml\n`);
      // Fichiers à nom unique (images, polices, scripts) : gardés un an par le navigateur.
      writeFileSync(out('_headers'), '/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n\n/blog/tous\n  X-Robots-Tag: noindex\n');
      // Réglages lus par worker/index.js au déploiement.
      writeFileSync('./.astro/contact.mjs', `export default ${JSON.stringify({ nom: site.nom, url: site.url, email: site.contact.email ?? null, programmes: articles.filter((a) => !a.brouillon && new Date(a.date) > new Date()).map((a) => new Date(a.date).toISOString()), planning: articles.map((a) => ({ titre: a.title, date: new Date(a.date).toISOString(), brouillon: !!a.brouillon, rubrique: site.rubriques[a.category].nom, couleur: site.rubriques[a.category].couleur })).sort((a, b) => a.date.localeCompare(b.date)) })};\n`);
      copyFileSync(`${dossier}/favicon.png`, out('favicon.png'));
    },
  },
};
// Un titre de niveau 1 écrit dans un article devient un niveau 2 : le H1 de la page est toujours le champ title.
const titres = { name: 'titres', heading(node, ctx) { if (node.depth === 1) ctx.replaceNode(node, { ...node, depth: 2 }); } };
export default defineConfig({
  markdown: { processor: satteri({ mdastPlugins: [titres] }) },
  site: site.url,
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' }, // URL sans slash final
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [
    sitemap({ filter: (p) => !/\/(cookies|mentions-legales|message-envoye|blog\/tous|404)$/.test(p), serialize: (i) => { const d = maj[new URL(i.url).pathname]; return d ? { ...i, lastmod: d } : i; } }),
    fichiers,
  ],
  vite: { resolve: { alias: { '@site': fileURLToPath(new URL(dossier, import.meta.url)) } }, define: { 'import.meta.env.SITE_SLUG': JSON.stringify(SITE) } },
});
