// /planning : articles programmés et brouillons, pour espacer les sorties. Page servie par le Worker, jamais écrite dans dist.
// Accès : mot de passe du secret PLANNING_CODE (identifiant libre). Sans ce secret, la page n'existe pas (404).
const TZ = 'Europe/Paris';
const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const jour = (d) => new Date(d).toLocaleDateString('sv-SE', { timeZone: TZ }); // 2027-01-15
const fr = (d, o) => new Date(d).toLocaleString('fr-FR', { timeZone: TZ, ...o });
const ecart = (a, b) => Math.round((Date.parse(jour(b)) - Date.parse(jour(a))) / 864e5);
export function page(site, maintenant) {
  const tous = site.planning, venir = tous.filter((a) => !a.brouillon && Date.parse(a.date) > maintenant), brouillons = tous.filter((a) => a.brouillon);
  const sortis = tous.filter((a) => !a.brouillon && Date.parse(a.date) <= maintenant), dernier = sortis.at(-1);
  const auj = jour(maintenant), mois = [];
  for (let [y, m] = auj.split('-').map(Number), fin = jour(venir.at(-1)?.date ?? maintenant).slice(0, 7), n = 0; n < 12; n++) {
    const cle = `${y}-${String(m).padStart(2, '0')}`; if (cle > fin) break; mois.push([y, m, cle]); if (++m > 12) { m = 1; y++; }
  }
  const puce = (a) => `<span class="art" style="--c:${x(a.couleur)}">${x(fr(a.date, { hour: '2-digit', minute: '2-digit' }))} ${x(a.titre)}</span>`;
  const calendrier = mois.map(([y, m, cle]) => {
    const vide = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, nb = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const jours = Array.from({ length: nb }, (_, i) => { const d = `${cle}-${String(i + 1).padStart(2, '0')}`; return `<div class="j${d === auj ? ' auj' : ''}${d < auj ? ' passe' : ''}"><b>${i + 1}</b>${tous.filter((a) => !a.brouillon && jour(a.date) === d).map(puce).join('')}</div>`; });
    const cases = [...Array(vide).fill('<div></div>'), ...jours], debut = auj.startsWith(cle) ? Math.floor((vide + +auj.slice(8) - 1) / 7) * 7 : 0; // semaines passées masquées
    return `<section><h2>${x(fr(`${cle}-15T12:00:00Z`, { month: 'long', year: 'numeric' }))}</h2><div class="cal">${['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].map((d) => `<i>${d}</i>`).join('')}${cases.slice(debut).join('')}</div></section>`;
  }).join('');
  const liste = venir.map((a, i) => { const av = venir[i - 1] ?? dernier, e = av && ecart(av.date, a.date); return `<li style="--c:${x(a.couleur)}"><b>${x(fr(a.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</b><span>${x(a.titre)}</span><small>${x(a.rubrique)}${av ? `, ${e === 0 ? '<mark>même jour que le précédent</mark>' : `${e} jour${e > 1 ? 's' : ''} après le précédent`}` : ''}</small></li>`; }).join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Planning | ${x(site.nom)}</title><style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;color:#16323c;background:#f3f7f8}main{width:min(1160px,100% - 2rem);margin:2rem auto 4rem}h1{margin:0;font-size:1.9rem}h2{font-size:1.25rem;margin:2.25rem 0 .75rem}h2::first-letter{text-transform:uppercase}
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.cal i{font-style:normal;font-size:.85rem;color:#52676f;padding:0 .4rem}.j{min-height:92px;padding:.4rem;background:#fff;border-radius:8px}.j b{font-size:.85rem}.auj{outline:2px solid #16323c}.passe{opacity:.6}.art{display:block;margin-top:.25rem;padding:.2rem .4rem;border-radius:6px;background:var(--c);font-size:.8rem;line-height:1.3}
ul{list-style:none;margin:0;padding:0;display:grid;gap:.5rem}li{display:grid;padding:.7rem 1rem;background:#fff;border-radius:8px;border-left:6px solid var(--c)}small{color:#52676f;font-size:.9rem}mark{background:#ffd45c;padding:0 .3rem}
@media(max-width:700px){.cal{display:none}section h2{display:none}}</style></head><body><main><h1>Planning des publications</h1><p>${venir.length} article${venir.length > 1 ? 's' : ''} programmé${venir.length > 1 ? 's' : ''}, ${brouillons.length} brouillon${brouillons.length > 1 ? 's' : ''}. Heures de Paris. Pour changer une date, modifiez l’article dans l’éditeur : le planning suit en quelques minutes.</p>${calendrier}<h2>À venir</h2>${liste ? `<ul>${liste}</ul>` : '<p>Aucun article programmé.</p>'}${brouillons.length ? `<h2>Brouillons</h2><ul>${brouillons.map((a) => `<li style="--c:${x(a.couleur)}"><span>${x(a.titre)}</span><small>${x(a.rubrique)}</small></li>`).join('')}</ul>` : ''}</main></body></html>`;
}
const empreinte = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export async function planning(req, site, code, maintenant = Date.now()) {
  const entetes = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', 'Content-Type': 'text/html; charset=utf-8' };
  if (!code) return new Response('Page introuvable', { status: 404, headers: entetes });
  let recu = ''; try { recu = new TextDecoder().decode(Uint8Array.from(atob((req.headers.get('Authorization') ?? '').replace(/^Basic /, '')), (c) => c.charCodeAt(0))).split(':').slice(1).join(':'); } catch { /* en-tête illisible : refusé */ }
  const [a, b] = await Promise.all([empreinte(recu), empreinte(code)]);
  if (a.reduce((d, v, i) => d | (v ^ b[i]), 0)) return new Response('Code demandé', { status: 401, headers: { ...entetes, 'WWW-Authenticate': 'Basic realm="Planning", charset="UTF-8"' } });
  return new Response(page(site, maintenant), { headers: entetes });
}
