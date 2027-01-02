# danielgordon.vercel.app

My personal site. Plain HTML, CSS and a little JavaScript. The pages are put together by one small script.

```bash
npm start                 # preview the site locally
npm test                  # check the base sequences from the definition
node tools/pages.mjs      # rebuild site/*.html after changing anything in pages/
```

`site/` is what gets published. Read [DESIGN.md](DESIGN.md) before changing how it looks or what it says.
Vercel deploys `main`; settings and redirects from the old pages are in `vercel.json`.
CSS and JavaScript carry `?v=N` in the page: raise it when they change. Give changed media a new file name.

Edit the words in `pages/`, never in `site/*.html`: `tools/pages.mjs` adds the menu, footer, search data and sitemap.

- Home and Guidepoint use the plain look: `"plain": true` in the page's first line loads `css/plain.css` instead of `css/site.css`. The other pages still have the earlier look.
- Home: `js/front.js` runs the recording, the film and the example questions. `js/ask.js` handles the questions, here and on the MCG page. The earlier opening, a wall of pins, is still here but no page shows it: `js/pins.js`, `js/wall.js` and height maps in `site/media/wall/`, made by
  `tools/shapes.py` and `tools/face.py`.
- TellTours: `js/walk.js` moves the camera through `js/toronto.js` (Toronto from map data, plain WebGL2); `js/facts.js` is the fact check.
- Guidepoint: `js/industry.js` is the page. `js/scorer.js` runs a small language model (all-MiniLM-L6-v2, Apache 2.0) in a worker and `js/judge.js` turns its output into six scores. The example and test questions are in `tools/industries/`; run `node tools/industries/build.mjs --write` after changing them.
- MCG: `js/ask.js` is the page: a photo of me, with the answers as words and a computer's voice. `js/face.js` says which 3D face to show, and it's empty for now, so none is loaded. The last one is still here: `js/person.js` runs it (looking around, blinking, talking: each recorded answer is one small film of the mouth with the voice in it, `media/me/say-*.mp4`) and `js/head.js` draws it (plain WebGL2, files in `media/me/`).
  `js/asker.js` runs the same language model and `js/find.js` picks one of the notes in `tools/model/notes.json`; below a set closeness it picks none.
  After editing the notes, run `tools/model/notes.mjs`, and `tools/model/voice.mjs`. A note marked `"film": false` uses the general mouth shapes; for any other, make its mouth film (`tools/head/README.md`).
  `api/ask.js` lets it answer any question in its own words, from `api/_facts.js`. It is off until `GEMINI_API_KEY` is set in Vercel's settings (project, Settings, Environment Variables, then redeploy). Use a key from a Google project with no billing, so nothing can ever be charged.
  - Each answer names the facts it used. The server turns down a number, name or employer that those facts don't have, asks once more, then says it has no note.
  - Google's free daily limits are per model, so a second model takes over when the first runs out. After that, and for visitors in the EEA, Switzerland and the UK (Google allows only its paid plan there), typed questions go to the recorded notes.
  - When the free voice runs out, `js/own.js` speaks with Phonon (`js/phonon/`, Apache 2.0) inside the visitor's browser. It's a 65 MB download from Hugging Face, so phones show the answer as text instead. It doesn't run on our server on purpose: using up Vercel's free processor time would pause the whole site.
- WellnessLiving: `js/servers.js` is the page and `js/traffic.js` the queue model and its chart (2D canvas).
- Math: `js/zero.js` is the page and `js/slide.js` draws the rows and counts matching signs.
- `media/tt-*` are stills of the TellTours scene, drawn by `js/toronto.js` with the name in the sky.

The small shapes in the project list come from Phosphor Icons (MIT).
The 3D face, which no page shows now, is Google's open GNM head model (Apache License 2.0), changed to fit photos of me. The mouth, teeth and eyelids are pictures made from one of them with Ditto (Apache License 2.0). `tools/head/` has the steps. The photos aren't in this repository.
The pin portrait comes from one photo of me: the height map holds the depth in red and the photo's light and dark in green.

`tools/city/get.mjs` downloads the map tiles and `build.mjs` turns them into `media/toronto-1.bin.gz`.
The Toronto photo on the home page is by Chicken4War (Wikimedia Commons, CC BY-SA 4.0), cropped and resized; keep its credit.
Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap; keep the credit on the page. The story audio is the app's own voice.
Typefaces: Familjen Grotesk and Schibsted Grotesk (SIL Open Font License, in `site/fonts`). Only add images whose licence allows them in a public repository.

**Moving to another address:** replace `https://danielgordon.vercel.app` in `tools/pages.mjs`, `pages/`
and `site/robots.txt`, then redirect the old address to the new one.

`tools/model/pack.py` packs the model to 4 bits a weight (`media/minilm-1.bin.gz`, 11 MB, loaded only when someone types), `kernel.wat` is its math, and `examples.mjs` works out the example answers. `npm test` checks the browser version against the original.
