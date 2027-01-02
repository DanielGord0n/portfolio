// Puts the shared head, menu and footer around each file in pages/ and writes the finished page to site/.
// The first line of a page is its settings, as JSON. Run: node tools/pages.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { SEQUENCES } from '../site/js/sequences.js';
const V = 40, SITE = 'https://danielgordon.vercel.app', at = (p) => new URL(`../${p}`, import.meta.url), text = (p) => readFileSync(at(p), 'utf8');
const logo = text('pages/_logo.svg'), person = text('pages/_person.html');
const seqs = SEQUENCES.map(({ name, rows }) => `  <h3>${name}</h3>\n<details class="raw"><summary>Show as text</summary><button type="button" class="txt copy" hidden>Copy</button><pre tabindex="0" aria-label="${name}, four rows">${rows.map((r, i) => `${'ABCD'[i]} ${r}`).join('\n')}</pre></details>`).join('\n');
const paper = `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@type': 'TechArticle', headline: 'The first base sequences BS(45,44), BS(46,45) and BS(47,46)', url: `${SITE}/base-sequences`, datePublished: '2026-12-29', inLanguage: 'en-CA', image: `${SITE}/media/og-2027-03.jpg`, author: { '@type': 'Person', '@id': `${SITE}/#daniel`, name: 'Daniel Gordon', url: `${SITE}/` }, about: ['Base sequences', 'Combinatorics', 'High-performance computing'], citation: ['https://arxiv.org/abs/2506.20296', 'https://arxiv.org/abs/1003.1454'], isBasedOn: 'https://github.com/DanielGord0n/base-sequence-search' })}\n</script>`;
const TINT = { index: ['#14171b', '#14171b'], telltours: ['#10242f', '#d3dfe4'], guidepoint: ['#000000', '#ffffff'], wellnessliving: ['#e6ebe9', '#e6ebe9'], 'base-sequences': ['#06251a', '#dfe4e2'] };
// The four rows of BS(47,46) as a drawing: a cross for +1, a dash for -1
const signs = (() => { const W = 47, c = 20, y0 = [0, 1, 2, 3]; let plus = '', minus = ''; SEQUENCES.at(-1).rows.forEach((row, r) => [...row].forEach((ch, i) => { const x = i * c + c / 2, y = y0[r] * 30 + 15; minus += `M${x - 6} ${y}h12`; if (ch === '+') plus += `M${x} ${y - 6}v12`; })); return `<svg class="signs" viewBox="0 0 ${W * c} 120" role="img" aria-label="The four rows of BS(47,46), drawn as plus and minus signs"><path d="${minus}"/><path d="${plus}"/></svg>`; })();
const urls = [];
for (const f of readdirSync(at('pages')).filter((f) => /^[^_].*\.html$/.test(f))) {
  const src = text(`pages/${f}`), cut = src.indexOf('\n'), p = JSON.parse(src.slice(0, cut)), name = f.replace('.html', ''), url = `${SITE}/${name === 'index' ? '' : name}`;
  const body = src.slice(cut + 1).replace(/(<!-- sequences -->\n)[\s\S]*?(\s*<!-- end -->)/, (_, a, b) => a + seqs + b).replace('<!-- signs -->', signs).trim();
  const link = (href, label, key) => `<a href="${href}"${p.nav === key ? ' aria-current="page"' : ''}>${label}</a>`;
  if (!p.noindex) urls.push(url);
  writeFileSync(at(`site/${f}`), `<!doctype html>
<html lang="en-CA" data-page="${name}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title}</title>
<meta name="description" content="${p.description}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="${(TINT[name] || ['#0b3d2a', '#dfe4e2'])[0]}">
<meta name="theme-color" content="${(TINT[name] || ['#0b3d2a', '#dfe4e2'])[1]}" media="(prefers-color-scheme: light)">
<meta property="og:type" content="${p.article ? 'article' : 'website'}">
<meta property="og:title" content="${p.title}">
<meta property="og:description" content="${p.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/media/og-2027-03.jpg">
<meta property="og:image:alt" content="Daniel Gordon, AI engineer near Toronto.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/${p.plain ? 'schibsted' : 'familjen'}-1.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/${p.plain ? 'plain' : 'site'}.css?v=${V}">
${(p.css || []).map((c) => `<link rel="stylesheet" href="/css/${c}.css?v=${V}">\n`).join('')}${(p.js || []).map((j) => `<script type="module" src="/js/${j}.js?v=${V}"></script>\n`).join('')}<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/*.pdf"}}]},"eagerness":"moderate"}]}</script>
${p.person ? person + '\n' : ''}${p.article ? paper + '\n' : ''}</head>
<body class="${p.class}">
<a class="skip" href="#main">Skip to the page</a>
<header class="bar"><a class="mark" href="/" aria-label="Daniel Gordon, home page">${logo}<span>Daniel Gordon</span></a><nav aria-label="Main">${link('/#work', 'Work', 'work').replace('="page"', '="true"')}${link('/experience', 'Experience', 'experience')}${link('/about', 'About', 'about')}<a href="#contact">Contact</a></nav></header>
${body}
${p.next ? `<nav aria-label="Next project"><a class="next" href="${p.next[0]}"><span>Next project</span><b>${p.next[1]}</b><span>${p.next[2]}</span></a></nav>\n` : ''}<footer class="end" id="contact"><h2>Get in touch</h2><a class="mail" href="mailto:gordondan2@gmail.com">gordondan2@gmail.com</a><p class="links"><a href="https://www.linkedin.com/in/daniel-gordon2/">LinkedIn</a><a href="https://github.com/DanielGord0n">GitHub</a><a href="/Daniel_Gordon_Resume.pdf">Resume</a><a href="https://dgdevs.com">DG Devs</a></p></footer>
</body>
</html>
`);
}
writeFileSync(at('site/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
