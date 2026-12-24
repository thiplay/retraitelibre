// Publication à l'heure choisie. Le build écrit les dates à venir dans site.programmes ; toutes les 5 minutes,
// si l'une vient de passer, on demande à Cloudflare de reconstruire le site. Nouvel essai chaque heure tant que l'article n'est pas sorti.
export const PAS = 5 * 60e3;
export function aRelancer(programmes, maintenant) {
  const passees = programmes.map((d) => Date.parse(d)).filter((t) => t <= maintenant);
  return passees.some((t) => maintenant - t < PAS) || (passees.length > 0 && maintenant % 36e5 < PAS);
}
export async function publier(site, maintenant, hook, envoyer = fetch) {
  if (!hook || !aRelancer(site.programmes, maintenant)) return false;
  const r = await envoyer(hook, { method: 'POST' });
  if (!r.ok) throw new Error(`Relance du site refusée : ${r.status}`);
  return true;
}
