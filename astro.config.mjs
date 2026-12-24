// Socle commun : un seul code, un dossier par site dans /sites. Choix du site : SITE=<nom> npm run build
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { existsSync, readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SITE = process.env.SITE || 'retraitelibre';
const dossier = `./sites/${SITE}`;
if (!existsSync(`${dossier}/site.json`)) throw new Error(`Site inconnu : ${dossier}/site.json est introuvable.`);
const site = JSON.parse(readFileSync(`${dossier}/site.json`, 'utf8'));
const maj = Object.fromEntries(readdirSync(`${dossier}/content`).filter((f) => f.endsWith('.md')).map((f) => {
  const t = readFileSync(`${dossier}/content/${f}`, 'utf8');
  return [`/blog/${f.slice(0, -3)}`, (t.match(/^updated: *(\S+)/m) ?? t.match(/^date: *(\S+)/m))?.[1]];
}));
const fichiers = {
  name: 'fichiers-du-site',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = (f) => fileURLToPath(new URL(f, dir));
      writeFileSync(out('_redirects'), Object.entries({ '/sitemap.xml': '/sitemap-index.xml', ...site.redirections }).map(([a, b]) => `${a} ${b} 301`).join('\n') + '\n');
      writeFileSync(out('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap-index.xml\n`);
      // Fichiers à nom unique (images, polices, scripts) : gardés un an par le navigateur.
      writeFileSync(out('_headers'), '/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n\n/blog/tous\n  X-Robots-Tag: noindex\n');
      // Réglages lus par worker/index.js au déploiement.
      writeFileSync('./.astro/contact.mjs', `export default ${JSON.stringify({ nom: site.nom, url: site.url, email: site.contact.email ?? null })};\n`);
      copyFileSync(`${dossier}/favicon.png`, out('favicon.png'));
    },
  },
};
export default defineConfig({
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
