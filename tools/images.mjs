// Draws media/bs47-46.svg (shown without JavaScript), the share image and the touch icon.
// Needs Playwright; the images are committed, so this only runs when the design changes.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { SEQUENCES } from '../site/js/sequences.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const site = new URL('../site/', import.meta.url);
const { rows } = SEQUENCES[2];
const P = 20;
const block = (c, x, y) => {
  const inset = c === '+' ? 1.5 : 6.5;
  return `M${x * P + inset} ${y + inset}h${P - 2 * inset}v${P - 2 * inset}h-${P - 2 * inset}z`;
};

const plain = rows.map((r, n) => [...r].map((c, i) => block(c, i, n * 64.6)).join('')).join('');
writeFileSync(new URL('media/bs47-46.svg', site), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 214"><path fill="#1f4fd8" d="${plain}"/></svg>\n`);

const SHIFT = 9;
const paths = { '#1f4fd8': '', '#e8590c': '', '#b4bfcb': '' };
rows.forEach((r, n) => [...r].forEach((c, i) => {
  const y = n * 58;
  const partner = r[i - SHIFT];
  const colour = partner === undefined ? '#b4bfcb' : partner === c ? '#1f4fd8' : '#e8590c';
  paths[colour] += block(c, i, y) + (partner ? block(partner, i, y + P) : '');
}));
const figure = Object.entries(paths).map(([f, d]) => `<path fill="${f}" d="${d}"/>`).join('');
const font = readFileSync(new URL('fonts/radio-canada-big-latin-wght-normal.woff2', site)).toString('base64');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font});font-weight:400 700}
body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:62px 70px;background:#edf1f5;color:#16202c;font:600 60px/1.08 B;letter-spacing:-.025em;display:flex;flex-direction:column;justify-content:space-between}svg{width:1060px}</style>
<div>Daniel Gordon, AI engineer.<br>Nobody had found this pattern<br>until my program did.</div><svg viewBox="0 0 940 214">${figure}</svg>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('media/og-2026-12.png', site).pathname });
const icon = readFileSync(new URL('favicon.svg', site), 'utf8').replace('rx="6" ', '');
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<style>body{margin:0}svg{display:block;width:180px}</style>${icon}`);
await page.screenshot({ path: new URL('apple-touch-icon.png', site).pathname });
await browser.close();
