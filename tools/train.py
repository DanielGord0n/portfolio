"""Trains the small model behind the opening of the site.

    pip install msgpack scikit-learn wordfreq numpy
    python tools/train.py <path to "vocab" in spaCy's en_core_web_md 3.7.1>

Word vectors: spaCy en_core_web_md (MIT licence), cut to common words, squeezed to 56 numbers each and stored as bytes.
A logistic regression on the weighted average of a phrase's words picks a project. It learns from tools/phrases.json.
"""
import base64, json, re, sys
from pathlib import Path
import msgpack, numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_predict
from wordfreq import top_n_list, zipf_frequency

HERE, VOCAB, DIM, M = Path(__file__).parent, Path(sys.argv[1]), 56, (1 << 64) - 1

def key(s):  # spaCy's string hash: MurmurHash64A, seed 1
    d, m = s.encode(), 0xC6A4A7935BD1E995
    h = 1 ^ (len(d) * m & M)
    n = len(d) // 8 * 8
    for i in range(0, n, 8):
        k = int.from_bytes(d[i:i + 8], 'little') * m & M
        k = (k ^ k >> 47) * m & M
        h = (h ^ k) * m & M
    if d[n:]: h = (h ^ int.from_bytes(d[n:], 'little')) * m & M
    h = (h ^ h >> 47) * m & M
    return h ^ h >> 47

rows = msgpack.unpackb((VOCAB / 'key2row').read_bytes(), strict_map_key=False)
vectors = np.load(VOCAB / 'vectors', allow_pickle=False)
phrases = json.loads((HERE / 'phrases.json').read_text())
split = lambda s: re.findall(r"[a-z0-9+]+", s.lower())
used = {w for v in phrases.values() for s in v for w in split(s)}
words = [w for w in dict.fromkeys([*top_n_list('en', 11000), *sorted(used)]) if re.fullmatch(r'[a-z0-9+]+', w) and key(w) in rows]
V = vectors[[rows[key(w)] for w in words]].astype(float)
V /= np.linalg.norm(V, axis=1, keepdims=True) + 1e-9
V -= V.mean(0)
V = V @ np.linalg.svd(V[:8000], full_matrices=False)[2][:DIM].T
V = np.round(V / np.abs(V).max() * 127) / 127
weight = np.array([1e-3 / (1e-3 + 10 ** (zipf_frequency(w, 'en') - 9)) for w in words])
weight = np.where(np.array([zipf_frequency(w, 'en') for w in words]) > 6.2, 0, np.maximum(1, np.round(weight * 255))) / 255
at = {w: i for i, w in enumerate(words)}

def embed(s):
    i = [at[w] for w in split(s) if w in at and weight[at[w]]]
    if not i: return np.zeros(DIM)
    v = (V[i] * weight[i, None]).sum(0)
    return v / (np.linalg.norm(v) + 1e-9)

names = list(phrases)
X = np.array([embed(s) for n in names for s in phrases[n]])
y = np.array([k for k, n in enumerate(names) for _ in phrases[n]])
fit = lambda: LogisticRegression(C=6, max_iter=4000)
print(len(words), 'words;', 'right on phrases it had not seen:', round((cross_val_predict(fit(), X, y, cv=10) == y).mean(), 3))
m = fit().fit(X, y)
out = {'names': names, 'dim': DIM, 'words': ' '.join(words), 'weight': base64.b64encode((weight * 255).round().astype(np.uint8).tobytes()).decode(),
       'vectors': base64.b64encode((V * 127).round().astype(np.int8).tobytes()).decode(), 'coef': np.round(m.coef_, 3).tolist(), 'bias': np.round(m.intercept_, 3).tolist()}
(HERE.parent / 'site/js/model.json').write_text(json.dumps(out, separators=(',', ':')))
for s in ["i need help with my startup's ai strategy", "an app for my trip to spain", "how do i give my sister my bank logins", "can it speak to me like a person", "fastest c++ you have written", "are you free in may", "a robot receptionist", "an agent that reads invoices", "museum", "gardening", "what did you do at university", "sort customer emails automatically", "someone who can lead a team", "large scale search on gpus", "my grandmother's photos", "swimming","someone to automate my reports"]:
    p = m.predict_proba([embed(s)])[0]; o = np.argsort(-p)[:3]; print(f'{s:45}', ', '.join(f'{names[i]} {p[i]:.2f}' for i in o))
