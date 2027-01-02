# The 3D me

Fits Google's GNM v4 head (Apache License 2.0, https://github.com/google/GNM) to photos and packs it for the browser.
The files in `site/media/me/` are a changed version of that model: fitted, cut down, with its own skin, hair and clothes.

Run in this order from a working folder holding `models/` (the GNM download and a depth, matting and hair segmentation model) and `photos/`:

1. `lm.py` finds the face landmarks in each photo, `mats.py` the depth and the cut-outs.
2. `fit.py` finds the head shape and the camera of every photo. `ov.py` and `ras.py` are helpers.
3. `hair.py` works out the hair and its strands, `bake.py` the skin, `lids.py` the closed eyelids.
4. `export.py` writes `out/`: the head, its brow shapes and the pictures. `face/retouch.py` cleans the skin and `face/nape.py` adds the hair behind the neck.

Photos are private and stay out of this repository.

## The mouth and the eyes

A modelled mouth looked like plastic next to skin from a photo, so the mouth, teeth, eyelids and eyes are pictures, laid onto the head from the photo's own camera. The mesh still turns and moves its brows. The scripts are in `face/`, and they run on a processor with no graphics card.

Ditto (https://github.com/antgroup/ditto-talkinghead, Apache License 2.0) moves the face in one photo to match a sound.

1. `dmot.py` turns each recording into mouth movement for a head that stays still. `tune.py` keeps the lower teeth tucked away, `smile.py` adds a smile.
2. `wren.py` draws every answer, `ladder.py` the open, round and smiling shapes used when there is no recording (`shapes`), `eyes2.py` the lids closing in steps. `dren.py` is a helper.
3. `lift.py` puts the drawn face back on the photo's pixels and brings the photo's own detail back. `patch.py` packs the eyes and the resting mouth, `mpack.py` and `film.sh` make one film per answer, voice included.

## How the head moves

`speech/` measures how two people move their head and brows in public recordings of speeches (about nine minutes). For each recorded answer it picks stretches whose sound matches best. `track.py`, `an.py`, `mj.py` and `fitw.py` do the measuring, `af.py` the sound, `hd.py` the head and brows, and `pack.py` writes `site/js/move.js`.

Only the movement is used. The recordings are not in this repository or on the site, and no one's face or voice is copied from them.
