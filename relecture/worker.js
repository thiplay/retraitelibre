// Version test : le site construit, protégé par un code, avec l'outil de commentaires ajouté à chaque page au moment de l'envoi.
// ACCES_CODE ouvre le site et les commentaires. RETOURS_CODE ouvre en plus la page /_relecture/retours.
import site from '../.astro/contact.mjs'; // écrit par « npm run build »
import { contact } from '../worker/contact.js';
import { Retours } from './retours.js';
import outil from './outil.html';
import pageCode from './connexion.html';
import pageRetours from './retours.html';
export { Retours };

const enc = new TextEncoder(), DUREE = 90 * 86400;
const hex = (b) => [...new Uint8Array(b)].map((o) => o.toString(16).padStart(2, '0')).join('');
const signe = async (code, texte) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(texte)));
const egal = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i); return d === 0; };
const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const PRIVE = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const html = (t, status = 200) => new Response(t, { status, headers: { ...PRIVE, 'Content-Type': 'text/html; charset=utf-8' } });
const json = (d, status = 200) => Response.json(d, { status, headers: PRIVE });
const net = (v, max) => String(v ?? '').trim().slice(0, max);
const nombre = (v, min, max) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;
// Lien de partage Loom, trouvé dans le champ prévu ou dans la remarque : seul l'identifiant est gardé.
const loom = (t) => { const s = /https:\/\/(?:www\.)?loom\.com\/(?:share|embed)\/([\w-]{8,200})/i.exec(t)?.[1]; return s ? `https://www.loom.com/share/${/[0-9a-f]{32}$/i.exec(s)?.[0] ?? s}` : null; };

async function role(req, env) {
  const [r, s = ''] = (/(?:^|;\s*)relecture=([^;]*)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '').split('.');
  const code = { client: env.ACCES_CODE, nous: env.RETOURS_CODE }[r];
  return code && egal(s, await signe(code, `relecture:${r}`)) ? r : null;
}
const demande = (vers, erreur = '', status = 401) => html(pageCode.replaceAll('{{NOM}}', () => x(site.nom)).replace('{{VERS}}', () => x(vers)).replace('{{ERREUR}}', () => erreur ? `<p class="err" id="e" role="alert">${x(erreur)}</p>` : ''), status);

async function entrer(req, env, base, url) {
  const f = await req.formData().catch(() => new FormData()), recu = net(f.get('code'), 200);
  const cible = (() => { try { const u = new URL(String(f.get('vers') || '/'), url); return u.origin === url.origin ? u.pathname + u.search + u.hash : '/'; } catch { return '/'; } })();
  const qui = await signe(env.RETOURS_CODE, `ip:${req.headers.get('cf-connecting-ip') ?? ''}`);
  if (await base({ op: 'bloque', qui })) return demande(cible, 'Trop d’essais. Réessayez dans un quart d’heure.', 429);
  for (const [r, code] of [['nous', env.RETOURS_CODE], ['client', env.ACCES_CODE]]) if (egal(await signe(code, recu), await signe(code, code)))
    return new Response(null, { status: 303, headers: { ...PRIVE, Location: cible, 'Set-Cookie': `relecture=${r}.${await signe(code, `relecture:${r}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DUREE}` } });
  await base({ op: 'rate', qui });
  return demande(cible, 'Ce code n’est pas le bon. Vérifiez les majuscules et les tirets.');
}

async function api(req, base, url, qui) {
  const proprio = qui === 'nous', id = Number(url.pathname.split('/')[3] ?? 0);
  if (req.method === 'GET') {
    const page = url.searchParams.get('page');
    if (!page && !proprio) return json({ erreur: 'Accès refusé.' }, 403);
    return json({ proprio, retours: await base({ op: 'liste', page }) });
  }
  if (req.headers.get('origin') !== url.origin) return json({ erreur: 'Envoi refusé.' }, 403);
  const brut = await req.text(); if (brut.length > 20000) return json({ erreur: 'Commentaire trop long.' }, 413);
  let d; try { d = JSON.parse(brut || '{}') ?? {}; } catch { return json({ erreur: 'Envoi illisible.' }, 400); }
  if (req.method === 'POST' && !id) {
    const r = { page: net(d.page, 300), prenom: net(d.prenom, 60), texte: net(d.texte, 3000), ancre: net(d.ancre, 600) || null, extrait: net(d.extrait, 160) || null, x: nombre(d.x, 0, 1), y: nombre(d.y, 0, 1), largeur: nombre(d.largeur, 0, 10000), video: loom(net(d.video, 500)) ?? loom(net(d.texte, 3000)) };
    if (net(d.video, 500) && !loom(net(d.video, 500))) return json({ erreur: 'Ce lien n’est pas un lien de partage Loom. Il commence par https://www.loom.com/share/' }, 422);
    if (!r.prenom || (!r.texte && !r.video) || !/^\/(?!\/)/.test(r.page)) return json({ erreur: 'Indiquez votre prénom, et une remarque ou une vidéo.' }, 422);
    const n = await base({ op: 'ajoute', r });
    return n.plein ? json({ erreur: 'La liste est pleine.' }, 507) : json({ ...n, video: r.video }, 201);
  }
  if (id && req.method === 'PATCH' && proprio) return (await base({ op: 'traite', id, traite: !!d.traite })) ? json({ ok: true }) : json({ erreur: 'Commentaire introuvable.' }, 404);
  if (id && req.method === 'DELETE') return (await base({ op: 'supprime', id, cle: net(d.cle, 60), proprio })) ? json({ ok: true }) : json({ erreur: 'Vous pouvez supprimer seulement vos propres commentaires.' }, 403);
  return json({ erreur: 'Demande inconnue.' }, 405);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), chemin = url.pathname;
    if (!env.ACCES_CODE || !env.RETOURS_CODE || env.ACCES_CODE === env.RETOURS_CODE) return html('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Version test</title><p>Version test pas encore prête : les deux codes d’accès, différents, sont à créer dans Cloudflare.</p></html>', 503);
    if (chemin === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: PRIVE });
    const base = async (d) => (await env.RETOURS.get(env.RETOURS.idFromName('retours')).fetch('https://retours/', { method: 'POST', body: JSON.stringify(d) })).json();
    if (chemin === '/_relecture/entrer' && req.method === 'POST') return req.headers.get('origin') === url.origin ? entrer(req, env, base, url) : demande('/', 'Envoi refusé. Réessayez depuis cette page.', 403);
    const qui = await role(req, env);
    if (/^\/_relecture\/api(\/\d+)?$/.test(chemin)) return qui ? api(req, base, url, qui) : json({ erreur: 'Votre accès a expiré. Rechargez la page et entrez le code.' }, 401);
    if (chemin === '/_relecture/retours') return qui === 'nous' ? html(pageRetours.replaceAll('{{NOM}}', () => x(site.nom))) : demande(chemin);
    if (!qui) return demande(chemin.startsWith('/_') ? '/' : chemin + url.search);
    if (chemin === '/api/contact') return contact(req, { ...site, email: null }); // pas d'envoi depuis la version test
    const entetes = new Headers(req.headers); entetes.delete('if-none-match'); entetes.delete('if-modified-since');
    const page = req.method === 'GET' && (req.headers.get('accept') ?? '').includes('text/html');
    const r = await env.ASSETS.fetch(page ? new Request(req, { headers: entetes }) : req), h = new Headers(r.headers);
    h.set('X-Robots-Tag', 'noindex, nofollow');
    if (!(h.get('content-type') ?? '').includes('text/html') || !r.body) return new Response(r.body, { status: r.status, headers: h });
    const t = await r.text(), fin = t.lastIndexOf('</body>');
    for (const k of ['content-length', 'etag', 'last-modified', 'content-encoding']) h.delete(k);
    h.set('Cache-Control', 'private, no-store');
    return new Response(fin < 0 ? t : t.slice(0, fin) + outil + t.slice(fin), { status: r.status, headers: h });
  },
};
