// Point d'entrée Cloudflare : le site est servi en fichiers, seuls /api/contact et /planning passent par du code.
import { contact } from './contact.js';
import { publier } from './publication.js';
import { planning } from './planning.js';
import site from '../.astro/contact.mjs'; // écrit par « npm run build » à partir de site.json
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname === '/api/contact') return contact(req, site, (m) => env.EMAIL.send(m));
    if (new URL(req.url).pathname === '/planning') return planning(req, site, env.PLANNING_CODE);
    return env.ASSETS.fetch(req);
  },
  // DEPLOY_HOOK : secret du Worker, adresse du deploy hook (Settings > Builds). Sans lui, rien ne se passe.
  async scheduled(e, env) { await publier(site, e.scheduledTime, env.DEPLOY_HOOK); },
};
