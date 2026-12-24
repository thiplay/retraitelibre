// npm run nouveau-site -- mon-site "Mon Site" https://www.mon-site.fr
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [id, nom, url] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(id ?? '') || !nom || !/^https:\/\/[^/]+$/.test(url ?? '')) throw new Error('Usage : npm run nouveau-site -- mon-site "Mon Site" https://www.mon-site.fr');
const D = `sites/${id}`, M = 'sites/retraitelibre';
if (existsSync(D)) throw new Error(`${D} existe déjà`);
mkdirSync(`${D}/content`, { recursive: true }); mkdirSync(`${D}/photos`); mkdirSync(`${D}/auteurs`); writeFileSync(`${D}/auteurs/.gitkeep`, '');
for (const f of ['theme.css', 'polices.ts', 'logo.svg', 'favicon.png', 'photos/accueil.jpg']) cpSync(`${M}/${f}`, `${D}/${f}`);
const m = JSON.parse(readFileSync(`${M}/site.json`, 'utf8'));
writeFileSync(`${D}/site.json`, JSON.stringify({ ...m, nom, url, contact: { ...m.contact, email: null }, enConstruction: true, ga4: null, reseaux: Object.fromEntries(Object.keys(m.reseaux).map((k) => [k, null])), baseline: '[Phrase de présentation]', accueil: { titre: '[Titre]', intro: '[Intro]', seoTitre: nom, description: '[Description]', imageAlt: '[Description de la photo]', aide: { titre: '[Titre]', textes: ['[Texte]'] }, joindre: m.accueil.joindre }, blog: { titre: 'Que cherchez-vous ?', aide: '[Exemples de mots]', description: '[Description]' }, note: '[Avertissement]', editeur: Object.fromEntries(Object.keys(m.editeur).map((k) => [k, null])), redirections: {}, rubriques: { guides: { nom: 'Guides', question: '[Besoin du lecteur]', couleur: '#ffd45c', note: false, intro: '[Intro]', groupes: [] } } }, null, 2) + '\n');
console.log(`${D} créé. À remplacer : theme.css et polices.ts (couleurs, polices), logo.svg, favicon.png, photos/accueil.jpg, puis site.json. Lancer : SITE=${id} npm run dev`);
