// npm run cms : écrit .pages.yml, les réglages de l'éditeur Pages CMS, à partir des site.json. À relancer si une rubrique ou une section change.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
const sites = readdirSync('sites').filter((s) => existsSync(`sites/${s}/site.json`)).map((s) => [s, JSON.parse(readFileSync(`sites/${s}/site.json`, 'utf8'))]);
const volet = (name, label, fields) => ({ name, label, type: 'object', required: true, collapsible: true, fields });
const champs = (s, x) => [
  { name: 'title', label: 'Titre H1', type: 'string', required: true },
  volet('image', 'Image à la une', [
    { name: 'photo', label: 'Photo', type: 'image', required: true, description: 'Format paysage, 1 200 pixels de large ou plus, 10 Mo au maximum. Le site la recadre et la compresse tout seul.', options: { media: `photos-${s}` } },
    { name: 'alt', label: 'Description de l’image', type: 'string', required: true, description: 'Ce que l’on voit, en une phrase. Exemple : « Couple de dos face à la mer ».' },
  ]),
  { name: 'essentiel', label: 'L’essentiel', type: 'string', list: true, description: 'Facultatif. 3 à 5 réponses courtes, affichées en encadré avant le contenu.' },
  // Hors volet : le contenu s'écrit sous l'en-tête du fichier, pas dedans.
  { name: 'body', label: 'Contenu', type: 'rich-text', required: true, description: 'Titres : H2 pour les grandes parties, H3 pour les sous-parties.', options: { media: `photos-${s}` } },
  { name: 'faq', label: 'Questions fréquentes', type: 'object', list: { collapsible: { collapsed: true, summary: '{index}. {q}' } }, description: 'Facultatif. Affichées sous le contenu.', fields: [
    { name: 'q', label: 'Question', type: 'string', required: true },
    { name: 'a', label: 'Réponse', type: 'text', required: true },
  ] },
  volet('classement', 'Classement', [
    { name: 'category', label: 'Rubrique', type: 'select', required: true, options: { values: Object.entries(x.rubriques).map(([value, r]) => ({ value, label: r.nom })) } },
    { name: 'section', label: 'Section', type: 'select', description: 'À choisir dans la même rubrique.', options: { values: Object.values(x.rubriques).flatMap((r) => r.groupes.map((g) => ({ value: g.id, label: `${r.nom} : ${g.titre}` }))) } },
  ]),
  volet('publication', 'Publication', [
    { name: 'date', label: 'Date et heure de publication', type: 'date', required: true, description: 'Dans le futur : l’article est programmé et sort tout seul. Heure de Paris.', options: { time: true, timezone: 'Europe/Paris', format: "yyyy-MM-dd'T'HH:mm:ssXXX" } },
    { name: 'updated', label: 'Mis à jour le', type: 'date', default: '', description: 'À remplir seulement après une vraie mise à jour : cette date remplace alors la date de publication sur l’article.', options: { format: 'yyyy-MM-dd' } },
    { name: 'auteur', label: 'Auteur', type: 'reference', description: 'Vide : « Par la rédaction ». Pour ajouter une personne : menu « Auteurs ».', options: { collection: `auteurs-${s}`, value: '{basename}', label: '{fields.nom}', search: 'fields.nom' } },
    { name: 'brouillon', label: 'Brouillon', type: 'boolean', default: false, description: 'Activé : l’article reste caché, même après sa date.' },
  ]),
  volet('meta', 'Méta éléments', [
    // Pas de compteur dans Pages CMS : la longueur est contrôlée à l'enregistrement.
    { name: 'title', label: 'Title', type: 'string', pattern: { regex: '^.{0,65}$', message: 'Title trop long : 65 caractères au maximum, espaces compris.' }, description: 'Titre affiché dans Google. 65 caractères au maximum. Vide : reprend le titre H1.' },
    { name: 'description', label: 'Meta description', type: 'text', pattern: { regex: '^[\\s\\S]{0,160}$', message: 'Meta description trop longue : 160 caractères au maximum, espaces compris.' }, description: 'Facultatif. Texte affiché sous le titre dans Google. 160 caractères au maximum. Vide : Google choisit un extrait de l’article.' },
    { name: 'url', label: 'URL', type: 'string', pattern: { regex: '^[a-z0-9-]*$', message: 'Minuscules sans accent, chiffres et tirets seulement.' }, description: `Fin de l’adresse, après ${x.url.replace('https://', '')}/blog/. Vide : créée à partir du titre. Ne plus la changer une fois l’article en ligne.` },
  ]),
];
const config = {
  media: sites.map(([s, x]) => ({ name: `photos-${s}`, label: `Photos ${x.nom}`, input: `sites/${s}/photos`, output: '../photos', extensions: ['jpg', 'jpeg', 'png', 'webp'], rename: 'safe', maxsize: '10MB' })),
  content: sites.flatMap(([s, x]) => [{
    name: `articles-${s}`, label: `Articles ${x.nom}`, type: 'collection', path: `sites/${s}/content`, subfolders: false,
    filename: '{primary}.md', // l'URL affichée vient de meta.url, sinon de ce nom
    create: { label: 'Nouvel article' },
    operations: { rename: false, delete: false }, // une URL en ligne ne change pas et ne disparaît pas sans redirection
    view: { fields: ['title', 'classement.category', 'publication.date', 'publication.brouillon'], primary: 'title', sort: ['publication.date', 'title'], search: ['title'], default: { sort: 'publication.date', order: 'desc' } },
    fields: champs(s, x),
  }, {
    name: `auteurs-${s}`, label: `Auteurs ${x.nom}`, type: 'collection', path: `sites/${s}/auteurs`, subfolders: false, format: 'yaml', filename: '{primary}.yml',
    create: { label: 'Nouvel auteur' },
    operations: { rename: false, delete: false }, // un article peut y être relié
    view: { fields: ['nom', 'fonction', 'principal'], primary: 'nom', sort: ['nom'], search: ['nom'] },
    fields: [
      { name: 'nom', label: 'Nom', type: 'string', required: true, description: 'Une vraie personne, qui a donné son accord.' },
      { name: 'fonction', label: 'Fonction', type: 'string', description: 'Exemple : « Conseillère en gestion de patrimoine ».' },
      { name: 'bio', label: 'Présentation', type: 'text', description: 'Une ou deux phrases, affichées à la fin de ses articles.' },
      { name: 'photo', label: 'Photo', type: 'image', options: { media: `photos-${s}` } },
      { name: 'principal', label: 'Rédacteur principal', type: 'boolean', default: false, description: 'Activé : la personne apparaît dans l’encart de la page « Qui sommes-nous ? ».' },
    ],
  }]),
  settings: { content: { merge: true }, commit: { identity: 'user' } }, // merge : garde les champs absents du formulaire (faq, sources…)
};
writeFileSync('.pages.yml', '# Écrit par « npm run cms ». Ne pas modifier à la main.\n' + stringify(config, { lineWidth: 0, aliasDuplicateObjects: false }));
console.log(`.pages.yml : ${sites.length} site(s)`);
