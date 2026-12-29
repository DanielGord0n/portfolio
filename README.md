# danielgordon.vercel.app

My personal site. One page of HTML, CSS and JavaScript, with no framework, dependencies or build step.

The figure at the top is BS(47,46), a base sequence first found by
[my search program](https://github.com/DanielGord0n/base-sequence-search) in October 2026. The page works out every
total in your browser, so you can slide the rows, flip a sign and see for yourself.

```bash
npm start        # preview the site locally
npm test         # check all three sequences from the definition
node tools/write-up.mjs   # copy the sequences into the write-up page
npm run images   # redraw the share image and icons (needs Playwright)
```

`site/` is what gets published. Read [DESIGN.md](DESIGN.md) before changing how it looks or what it says.
Vercel deploys `main`; settings and redirects from the old pages are in `vercel.json`.
CSS and JavaScript carry `?v=N` in the page: raise it when they change. Give changed media a new file name.

Typefaces: Radio Canada and Radio Canada Big (SIL Open Font License, in `site/fonts`).

**Moving to another address:** replace `https://danielgordon.vercel.app` in `site/index.html`, `site/base-sequences.html`,
`site/sitemap.xml` and `site/robots.txt`, then redirect the old address to the new one.
