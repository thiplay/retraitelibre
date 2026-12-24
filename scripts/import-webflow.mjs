// Import ponctuel : pages HTML Webflow -> Markdown + images.  node scripts/import-webflow.mjs <dossier-html>
import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import sharp from 'sharp';
import fs from 'node:fs';
const D = process.argv[2];
const CAT = { Epargner: 'epargner', Investissement: 'investissement', Transmettre: 'transmettre', Profiter: 'profiter', Aménager: 'amenager' };
// Articles de crédit regroupés dans la même rubrique (l'URL ne change pas)
const MOVE = { 'emprunter-apres-70-ans': 'investissement', 'emprunter-apres-80-ans': 'investissement' };
const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*' });
td.use(gfm);
const clean = (s) => s.replace(/[\u200d\u200b]/g, '').replace(/\s+/g, ' ').trim();
fs.mkdirSync('sites/retraitelibre/content', { recursive: true });
fs.mkdirSync('sites/retraitelibre/photos', { recursive: true });
for (const f of fs.readdirSync(D).filter((f) => f.startsWith('blog__'))) {
  const slug = f.slice(6, -5);
  const $ = cheerio.load(fs.readFileSync(`${D}/${f}`, 'utf8').replace(/[\u200d\u200b]/g, ''));
  const body = $('.article-content').first();
  body.find('code').each((_, e) => $(e).replaceWith($(e).text()));
  body.find('h2 strong,h3 strong,h4 strong').each((_, e) => $(e).replaceWith($(e).html()));
  body.find('h2,h3,h4,li,p').each((_, e) => {
    const h = $(e).html().replace(/^(\s|&nbsp;|<br\s*\/?>)+|(\s|&nbsp;|<br\s*\/?>)+$/g, '');
    h && clean(cheerio.load(h).text()) ? $(e).html(h) : $(e).remove();
  });
  body.find('h2 br,h3 br').replaceWith(' ');
  body.find('a').each((_, e) => {
    const a = $(e), h = (a.attr('href') || '').replace(/^https?:\/\/(www\.)?retraitelibre\.fr/, '') || '/';
    a.attr('href', h.replace(/^\/categorie\//, '/'));
    a.removeAttr('target');
  });
  const md = td.turndown(body.html()).replace(/\u00a0/g, ' ').replace(/^(\s*-) {2,}/gm, '$1 ').replace(/\n{3,}/g, '\n\n').trim();
  const faq = $('.faq_item-question').map((_, q) => ({ q: clean($(q).text()), a: clean($(q).closest('[class*="faq_item"]').parent().find('.faq_item-answer').eq(0).text()) || '' })).get();
  const answers = $('.faq_item-answer').map((_, a) => clean($(a).text())).get();
  faq.forEach((x, i) => (x.a = answers[i] || x.a));
  const src = $('.blog_image').attr('src');
  const buf = Buffer.from(await (await fetch(src)).arrayBuffer());
  await sharp(buf).rotate().resize({ width: 1800, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(`sites/retraitelibre/photos/${slug}.jpg`);
  const h1 = clean($('h1').first().text());
  const d = new Date($('.js-date').first().text() + ' UTC').toISOString().slice(0, 10);
  const category = MOVE[slug] || CAT[clean($('.blog_post_categorie_tag').first().text())];
  const fm = { title: h1, image: { photo: `../photos/${slug}.jpg`, alt: '' }, classement: { category }, publication: { date: d }, meta: { title: clean($('title').text()) || h1, description: clean($('meta[name="description"]').attr('content') || ''), url: slug } };
  let y = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  if (faq.length) y += '\nfaq:\n' + faq.map((x) => `  - q: ${JSON.stringify(x.q)}\n    a: ${JSON.stringify(x.a)}`).join('\n');
  fs.writeFileSync(`sites/retraitelibre/content/${slug}.md`, `---\n${y}\n---\n\n${md}\n`);
  console.log(slug, category, d, clean(body.text()).split(' ').length, 'mots html /', md.split(/\s+/).length, 'md');
}
