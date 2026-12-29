# danielgordon.vercel.app

My personal site: ride a snowboard down a mountain through my work. HTML, CSS and three.js, with everything in the scene
built in code.

```bash
npm install
npm run build    # bundle src/ into site/js/run.js (committed, so Vercel needs no build)
npm start        # preview the site locally
npm test         # check the base sequences from the definition
node tools/write-up.mjs   # copy the sequences into the write-up page
```

`site/` is what gets published. Read [DESIGN.md](DESIGN.md) before changing how it looks or what it says.
Vercel deploys `main`; settings and redirects from the old pages are in `vercel.json`.
CSS and JavaScript carry `?v=N` in the page: raise it when they change. Give changed media a new file name.

Typefaces: Big Shoulders Display and Familjen Grotesk (SIL Open Font License, in `site/fonts`).

**Moving to another address:** replace `https://danielgordon.vercel.app` in `site/index.html`, `site/base-sequences.html`,
`site/sitemap.xml` and `site/robots.txt`, then redirect the old address to the new one.
