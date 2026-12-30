# The 3D me

Fits Google's GNM v4 head (Apache License 2.0, https://github.com/google/GNM) to photos and packs it for the browser.
The files in `site/media/me/` are a changed version of that model: fitted, cut down, with its own skin, hair and clothes.

Run in this order from a working folder holding `models/` (the GNM download and a depth, matting and hair segmentation model) and `photos/`:

1. `lm.py` finds the face landmarks in each photo, `mats.py` the depth and the cut-outs.
2. `fit.py` finds the head shape and the camera of every photo. `ov.py` and `ras.py` are helpers.
3. `hair.py` works out the hair and its strands, `bake.py` the skin, `lids.py` the closed eyelids.
4. `export.py` writes `out/`: the head, 62 face shapes and the textures.

Photos are private and stay out of this repository. The mouth timings come from `tools/model/mouth.py`.

## How it moves

`speech/` measures how two people move their lips, jaw, head and brows in public recordings of speeches (about nine minutes), and learns which movement goes with which sound. For each recorded answer it picks stretches of that movement whose sound matches best, then makes sure every vowel opens, every "oo" is round and every p, b and m closes. `track.py`, `an.py`, `mj.py` and `fitw.py` do the measuring, `af.py` the sound, `us.py` the mouth, `hd.py` the head and brows, and `pack.py` writes `site/js/move.js`.

Only the movement is used. The recordings are not in this repository or on the site, and no one's face or voice is copied from them. After recording a new answer, run `af.py`, `us.py`, `hd.py` and `pack.py`.
