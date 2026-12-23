// Espaces insécables avant ? ! ; : » dans les articles : SITE=<nom> node scripts/typo-fr.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const D = `sites/${process.env.SITE || 'retraitelibre'}/content/`;
for (const f of readdirSync(D)) { const s = readFileSync(D + f, 'utf8'); const [, y, ...b] = s.split(/^---$/m); const fr = (t) => t.replace(/ ([?!;»]|:(?=\s|\*))/g, '\u00a0$1');
  writeFileSync(D + f, `---${y.replace(/^title: .*$/m, fr)}---${fr(b.join('---'))}`); }
