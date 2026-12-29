# danielgordon.vercel.app

My personal site. Type what you need, and a small model in the browser sorts my work to fit. HTML, CSS and three.js.

```bash
npm install
npm run build    # bundle src/ into site/js/ (committed, so Vercel needs no build)
python3 tools/train.py <vectors>   # retrain the model from tools/phrases.json (setup is in the file)
npm start        # preview the site locally
npm test         # check the base sequences from the definition
node tools/write-up.mjs   # copy the sequences into the write-up page
```

`site/` is what gets published. Read [DESIGN.md](DESIGN.md) before changing how it looks or what it says.
Vercel deploys `main`; settings and redirects from the old pages are in `vercel.json`.
CSS and JavaScript carry `?v=N` in the page: raise it when they change. Give changed media a new file name.

Typeface: Mona Sans (SIL Open Font License, in `site/fonts`). Word vectors: spaCy `en_core_web_md` (MIT).

Photo: `site/media/rome-day.webp` is cropped from
[a photo by Sanjib Chaudhary](https://commons.wikimedia.org/wiki/File:A_daytime_view_of_Colosseum,_Rome_4.jpg), and
`rome-night.webp` is a night version made from it with ChatGPT. Both are CC BY-SA 4.0. Only add images here whose licence
allows them in a public repository. Paid stock photos usually are not.

**Moving to another address:** replace `https://danielgordon.vercel.app` in `site/index.html`, `site/base-sequences.html`,
`site/sitemap.xml` and `site/robots.txt`, then redirect the old address to the new one.
