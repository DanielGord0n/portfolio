"""Finds the sounds in each recording and when they start: writes site/js/mouth.js, which moves the 3D mouth.
Needs numpy, onnxruntime, ffmpeg and the folder of onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX (Apache 2.0).
Run after voice.mjs: python tools/model/mouth.py path/to/model"""
import json, pathlib, subprocess, sys
import numpy as np, onnxruntime as ort
ROOT = pathlib.Path(__file__).resolve().parents[2]; M = pathlib.Path(sys.argv[1])
vocab = {v: k for k, v in json.loads((M / 'vocab.json').read_text()).items()}
# each sound becomes one of these mouth shapes, or two for a vowel that glides
SHAPES = '_PFTDKCSRAEIOUH'
GLIDES = {'aɪ': 'AI', 'eɪ': 'EI', 'oʊ': 'OU', 'aʊ': 'AU', 'ɔɪ': 'OI', 'əʊ': 'OU'}
ONE = {**dict.fromkeys('pbm', 'P'), **dict.fromkeys('fv', 'F'), **dict.fromkeys('θð', 'T'), **dict.fromkeys('tdnlɾʔ', 'D'), **dict.fromkeys('kɡgŋx', 'K'), **dict.fromkeys('ʃʒ', 'C'), **dict.fromkeys('sz', 'S'),
       **dict.fromkeys('ɹɚɝɜr', 'R'), **dict.fromkeys('ɑaʌæɐ', 'A'), **dict.fromkeys('ɛəeᵻ', 'E'), **dict.fromkeys('iɪj', 'I'), **dict.fromkeys('ɔoɒ', 'O'), **dict.fromkeys('uʊw', 'U'), 'h': 'H'}
def shape(p):
    for k, v in GLIDES.items():
        if p.startswith(k): return v
    if p[:2] in ('tʃ', 'dʒ'): return 'C'
    return ONE.get(p[0], '')
net = ort.InferenceSession(str(M / 'onnx/model_int8.onnx'), providers=['CPUExecutionProvider']); out = {}
for f in sorted((ROOT / 'site/audio/mcg').glob('*-1.mp3')):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, '<i2').astype('f4') / 32768
    y = net.run(None, {net.get_inputs()[0].name: ((x - x.mean()) / (x.std() + 1e-7))[None]})[0][0]; step = len(x) / 16000 / len(y); ids = y.argmax(1); blank = next(k for k, v in vocab.items() if v == '<pad>')
    loud = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); quiet = loud < np.percentile(loud, 95) * .05; ev = []; last = blank
    for i, k in enumerate(ids):
        if k != last and k != blank and not vocab[k].startswith('<'):
            for n, s in enumerate(shape(vocab[k])): ev.append([i * step - .02 + n * .085, s])
        last = k
    # a pause closes the mouth
    q = 0
    for i in range(0, len(x), 160):
        if quiet[i]: q += 1
        else:
            if q >= 14: ev.append([(i - q * 160) / 16000 + .05, '_'])
            q = 0
    ev.append([len(x) / 16000 - .12, '_']); ev.sort(); keep = []
    for t, s in ev:
        if keep and s == keep[-1][1]: continue
        keep.append([round(max(0, t), 2), s])
    out[f.stem[:-2]] = ''.join(f'{s}{round(t * 100)}' for t, s in keep); print(f.stem, ''.join(s for _, s in keep), ' '.join(vocab[k] for i, k in enumerate(ids) if k != blank and (i == 0 or ids[i - 1] != k))[:150])
(ROOT / 'site/js/mouth.js').write_text('// Written by tools/model/mouth.py: the mouth shape for each sound, and when it starts, in hundredths of a second.\nexport const MOUTH = ' + json.dumps(out, separators=(',', ':')) + ';\n')
