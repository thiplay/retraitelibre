/** Fin de l'URL d'un article : meta.url, sinon le nom du fichier, sans accent ni majuscule. */
export const adresse = (fichier, data) => String(data?.meta?.url || fichier.replace(/\.md$/, '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** L'éditeur range l'en-tête par volets (image, classement, publication, meta) ; le reste du code lit des champs simples. */
export const aplatir = ({ image, classement, publication, meta, ...d }) => ({ ...d, ...classement, ...publication, image: image?.photo, imageAlt: image?.alt ?? '', seoTitle: meta?.title || d.title, description: meta?.description });
