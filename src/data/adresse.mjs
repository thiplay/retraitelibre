/** Fin de l'URL d'un article : meta.url, sinon le nom du fichier, sans accent ni majuscule. */
export const adresse = (fichier, data) => String(data?.meta?.url || fichier.replace(/\.md$/, '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
