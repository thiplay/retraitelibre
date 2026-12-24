// npm run cms : écrit .pages.yml, les réglages de l'éditeur Pages CMS, à partir des site.json. À relancer si une rubrique ou une section change.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
const sites = readdirSync('sites').filter((s) => existsSync(`sites/${s}/site.json`)).map((s) => [s, JSON.parse(readFileSync(`sites/${s}/site.json`, 'utf8'))]);
const champs = (s, x) => [
  { name: 'title', label: 'Titre', type: 'string', required: true },
  { name: 'seoTitle', label: 'Titre pour Google', type: 'string', required: true, description: '65 signes au maximum. Différent pour chaque article.' },
  { name: 'description', label: 'Résumé', type: 'text', required: true, description: 'De 70 à 160 signes. Affiché dans Google et en tête de certaines listes.' },
  { name: 'category', label: 'Rubrique', type: 'select', required: true, options: { values: Object.entries(x.rubriques).map(([value, r]) => ({ value, label: r.nom })) } },
  { name: 'section', label: 'Section', type: 'select', description: 'Choisir une section de la même rubrique.', options: { values: Object.values(x.rubriques).flatMap((r) => r.groupes.map((g) => ({ value: g.id, label: `${r.nom} : ${g.titre}` }))) } },
  { name: 'date', label: 'Date de publication', type: 'date', required: true, description: 'Une date future programme l’article : il sort ce jour-là, le matin.' },
  { name: 'brouillon', label: 'Brouillon (caché sur le site)', type: 'boolean', default: false },
  { name: 'image', label: 'Photo', type: 'image', required: true, options: { media: `photos-${s}` } },
  { name: 'imageAlt', label: 'Description de la photo', type: 'string', required: true, description: 'Ce que l’on voit, en une phrase, pour les personnes qui ne voient pas l’image.' },
  { name: 'body', label: 'Texte', type: 'rich-text', description: 'Commencer les grandes parties par un titre de niveau 2.', options: { media: `photos-${s}` } },
];
const config = {
  media: sites.map(([s, x]) => ({ name: `photos-${s}`, label: `Photos ${x.nom}`, input: `sites/${s}/photos`, output: '../photos', extensions: ['jpg', 'jpeg', 'png', 'webp'], rename: 'safe', maxsize: '10MB' })),
  content: sites.map(([s, x]) => ({
    name: `articles-${s}`, label: `Articles ${x.nom}`, type: 'collection', path: `sites/${s}/content`, subfolders: false,
    filename: { template: '{primary}.md', field: 'create' }, // nom du fichier = URL
    operations: { rename: false, delete: false }, // une URL en ligne ne change pas et ne disparaît pas sans redirection
    view: { fields: ['title', 'category', 'date', 'brouillon'], primary: 'title', sort: ['date', 'title'], search: ['title', 'description'], default: { sort: 'date', order: 'desc' } },
    fields: champs(s, x),
  })),
  settings: { content: { merge: true }, commit: { identity: 'user' } }, // merge : garde les champs absents du formulaire (faq, sources…)
};
writeFileSync('.pages.yml', '# Écrit par « npm run cms ». Ne pas modifier à la main.\n' + stringify(config, { lineWidth: 0, aliasDuplicateObjects: false }));
console.log(`.pages.yml : ${sites.length} site(s)`);
