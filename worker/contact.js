// Reçoit le formulaire de contact et l'envoie à la boîte du site. Rien n'est enregistré ici.
const MAX = { nom: 100, email: 200, message: 5000 };
const net = (v) => String(v ?? '').trim();

export function verifier(d) {
  const e = {};
  if (!d.nom) e.nom = 'Indiquez votre nom.';
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$/.test(d.email)) e.email = 'Indiquez une adresse e-mail complète, par exemple nom@exemple.fr.';
  if (!d.message) e.message = 'Écrivez votre message.';
  for (const k in MAX) if (d[k].length > MAX[k]) e[k] = `Texte trop long : ${MAX[k]} signes au maximum.`;
  return e;
}

/** @param site { nom, url, email } @param envoyer fonction d'envoi (message) => Promise */
export async function contact(req, site, envoyer) {
  const json = (req.headers.get('accept') ?? '').includes('application/json');
  const non = (status, erreur, champs) => json
    ? Response.json({ erreur, champs }, { status })
    : new Response(`${[erreur, ...Object.values(champs ?? {})].join('\n')}\n\nRevenez à la page précédente : votre texte y est encore.`, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const oui = () => json ? Response.json({ ok: true }) : new Response(null, { status: 303, headers: { location: '/message-envoye' } });

  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  if (req.headers.get('origin') !== new URL(req.url).origin) return non(403, 'Envoi refusé.');
  if (Number(req.headers.get('content-length') ?? 0) > 40000) return non(413, 'Message trop long.');
  let f; try { f = await req.formData(); } catch { return non(400, 'Formulaire illisible.'); }
  if (net(f.get('site_web'))) return oui(); // champ piège : rempli par les robots, invisible pour les visiteurs
  const d = { nom: net(f.get('nom')).replace(/\s+/g, ' '), email: net(f.get('email')), message: net(f.get('message')) };
  const champs = verifier(d);
  if (Object.keys(champs).length) return non(422, 'Le message n’est pas parti : un champ est à corriger.', champs);
  if (!site.email) return non(503, 'Le formulaire n’est pas encore en service.');
  try {
    await envoyer({
      to: site.email,
      from: { email: `formulaire@${new URL(site.url).hostname.replace(/^www\./, '')}`, name: `${site.nom}, formulaire` },
      replyTo: { email: d.email, name: d.nom },
      subject: `Message de ${d.nom} via ${site.nom}`,
      text: `${d.message}\n\n--\n${d.nom}\n${d.email}\n\nPour répondre, utilisez simplement « Répondre ».`,
    });
  } catch (x) { console.error('envoi du formulaire', x?.code, x?.message); return non(502, 'Votre message n’a pas pu partir. Réessayez dans quelques minutes.'); }
  return oui();
}
