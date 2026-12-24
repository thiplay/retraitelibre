// Point d'entrée Cloudflare : le site est servi en fichiers, seul /api/contact passe par du code.
import { contact } from './contact.js';
import site from '../.astro/contact.mjs'; // écrit par « npm run build » à partir de site.json
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname === '/api/contact') return contact(req, site, (m) => env.EMAIL.send(m));
    return env.ASSETS.fetch(req);
  },
};
