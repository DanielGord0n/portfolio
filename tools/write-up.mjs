// Fills the sequences in site/base-sequences.html from site/js/sequences.js, so they can't be mistyped.
import { readFileSync, writeFileSync } from 'node:fs';
import { SEQUENCES } from '../site/js/sequences.js';
const file = new URL('../site/base-sequences.html', import.meta.url);
const text = SEQUENCES.map(({ name, rows }) =>
  `  <h3>${name}</h3>\n<pre tabindex="0" aria-label="${name}, four rows">${rows.map((r, i) => `${'ABCD'[i]} ${r}`).join('\n')}</pre>`).join('\n');
const html = readFileSync(file, 'utf8').replace(/(<!-- sequences -->\n)[\s\S]*?(\s*<!-- end -->)/, (_, a, b) => `${a}${text}${b}`);
writeFileSync(file, html);
