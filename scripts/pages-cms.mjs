// npm run cms : écrit .pages.yml, les réglages de l'éditeur Pages CMS, à partir des site.json. À relancer si une rubrique ou une section change.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
const sites = readdirSync('sites').filter((s) => existsSync(`sites/${s}/site.json`)).map((s) => [s, JSON.parse(readFileSync(`sites/${s}/site.json`, 'utf8'))]);
const champs = (s, x) => [
  // L'article
  { name: 'title', label: 'Titre H1', type: 'string', required: true },
  { name: 'image', label: 'Image à la une', type: 'image', required: true, options: { media: `photos-${s}` } },
  { name: 'imageAlt', label: 'Description de l’image', type: 'string', required: true, description: 'Ce que l’on voit, en une phrase. Exemple : « Couple de dos face à la mer ».' },
  { name: 'body', label: 'Contenu', type: 'rich-text', required: true, description: 'Titres : H2 pour les grandes parties, H3 pour les sous-parties.', options: { media: `photos-${s}` } },
  // Classement
  { name: 'category', label: 'Rubrique', type: 'select', required: true, options: { values: Object.entries(x.rubriques).map(([value, r]) => ({ value, label: r.nom })) } },
  { name: 'section', label: 'Section', type: 'select', description: 'À choisir dans la même rubrique.', options: { values: Object.values(x.rubriques).flatMap((r) => r.groupes.map((g) => ({ value: g.id, label: `${r.nom} : ${g.titre}` }))) } },
  // Publication
  { name: 'date', label: 'Date et heure de publication', type: 'date', required: true, description: 'Dans le futur : l’article est programmé et sort tout seul. Heure de Paris.', options: { time: true, timezone: 'Europe/Paris', format: "yyyy-MM-dd'T'HH:mm:ssXXX" } },
  { name: 'brouillon', label: 'Brouillon', type: 'boolean', default: false, description: 'Activé : l’article reste caché, même après sa date.' },
  { name: 'meta', label: 'Méta éléments', type: 'object', required: true, collapsible: { collapsed: false }, fields: [
    { name: 'title', label: 'Title', type: 'string', description: 'Titre affiché dans Google. 65 signes au maximum. Vide : reprend le titre H1.' },
    { name: 'description', label: 'Meta description', type: 'text', required: true, description: 'Texte affiché sous le titre dans Google. De 70 à 160 signes.' },
    { name: 'url', label: 'URL', type: 'string', pattern: { regex: '^[a-z0-9-]*$', message: 'Minuscules sans accent, chiffres et tirets seulement.' }, description: `Fin de l’adresse, après ${x.url.replace('https://', '')}/blog/. Vide : créée à partir du titre. Ne plus la changer une fois l’article en ligne.` },
  ] },
];
const config = {
  media: sites.map(([s, x]) => ({ name: `photos-${s}`, label: `Photos ${x.nom}`, input: `sites/${s}/photos`, output: '../photos', extensions: ['jpg', 'jpeg', 'png', 'webp'], rename: 'safe', maxsize: '10MB' })),
  content: sites.map(([s, x]) => ({
    name: `articles-${s}`, label: `Articles ${x.nom}`, type: 'collection', path: `sites/${s}/content`, subfolders: false,
    filename: '{primary}.md', // l'URL affichée vient de meta.url, sinon de ce nom
    create: { label: 'Nouvel article' },
    operations: { rename: false, delete: false }, // une URL en ligne ne change pas et ne disparaît pas sans redirection
    view: { fields: ['title', 'category', 'date', 'brouillon'], primary: 'title', sort: ['date', 'title'], search: ['title'], default: { sort: 'date', order: 'desc' } },
    fields: champs(s, x),
  })),
  settings: { content: { merge: true }, commit: { identity: 'user' } }, // merge : garde les champs absents du formulaire (faq, sources…)
};
writeFileSync('.pages.yml', '# Écrit par « npm run cms ». Ne pas modifier à la main.\n' + stringify(config, { lineWidth: 0, aliasDuplicateObjects: false }));
console.log(`.pages.yml : ${sites.length} site(s)`);
