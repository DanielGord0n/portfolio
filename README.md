# danielgordon.vercel.app

My personal site. Plain HTML, CSS and a little JavaScript, no build step.

```bash
npm start                 # preview the site locally
npm test                  # check the base sequences from the definition
node tools/write-up.mjs   # copy the sequences into the write-up page
```

`site/` is what gets published. Read [DESIGN.md](DESIGN.md) before changing how it looks or what it says.
Vercel deploys `main`; settings and redirects from the old pages are in `vercel.json`.
CSS and JavaScript carry `?v=N` in the page: raise it when they change. Give changed media a new file name.

The wall behind the page is `site/js/wall.js` (plain WebGL2). Its shapes are height maps in `site/media/wall/shapes.png`, made by
`tools/shapes.py` and `tools/face.py`; the still pictures beside them are for the first moment and for browsers without JavaScript.
The small shapes in the project list come from Phosphor Icons (MIT).
The face comes from one photo of me: the height map holds the depth in red and the photo's light and dark in green.
The working example in each section is in `site/js/demos.js`.

`site/draft.html` is the next version, not linked or indexed: `js/open.js` (opening and walk), `js/city.js` (the 3D city, plain WebGL2)
and `js/sort.js` (Guidepoint). `tools/city/get.mjs` downloads the map tiles and `build.mjs` turns them into `media/rome-1.bin.gz`.
Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap; keep the credit on the page. The story audio is the app's own voice.
Typeface: Saira (SIL Open Font License, in `site/fonts`). Only add images whose licence allows them in a public repository.

**Moving to another address:** replace `https://danielgordon.vercel.app` in `site/index.html`, `site/base-sequences.html`,
`site/sitemap.xml` and `site/robots.txt`, then redirect the old address to the new one.
