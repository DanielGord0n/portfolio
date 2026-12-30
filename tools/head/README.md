# The 3D me

Fits Google's GNM v4 head (Apache License 2.0, https://github.com/google/GNM) to photos and packs it for the browser.
The files in `site/media/me/` are a changed version of that model: fitted, cut down, with its own skin, hair and clothes.

Run in this order from a working folder holding `models/` (the GNM download and a depth, matting and hair segmentation model) and `photos/`:

1. `lm.py` finds the face landmarks in each photo, `mats.py` the depth and the cut-outs.
2. `fit.py` finds the head shape and the camera of every photo. `ov.py` and `ras.py` are helpers.
3. `hair.py` works out the hair and its strands, `bake.py` the skin, `lids.py` the closed eyelids.
4. `export.py` writes `out/`: the head, 62 face shapes and the textures.

Photos are private and stay out of this repository. The mouth timings come from `tools/model/mouth.py`.
