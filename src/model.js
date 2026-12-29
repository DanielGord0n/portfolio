// The model: average the words' vectors, then one linear layer and a softmax. Trained by tools/train.py.
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const read = (m) => {
  const at = new Map(m.words.split(' ').map((w, i) => [w, i])), weight = bytes(m.weight), vec = new Int8Array(bytes(m.vectors).buffer), D = m.dim;
  return (text) => {
    const v = new Float64Array(D); let known = 0;
    for (const w of text.toLowerCase().match(/[a-z0-9+]+/g) || []) { const i = at.get(w); if (i === undefined || !weight[i]) continue; known++; for (let k = 0; k < D; k++) v[k] += vec[i * D + k] * weight[i]; }
    if (!known) return null;
    const n = Math.hypot(...v), z = m.coef.map((c, j) => c.reduce((s, x, k) => s + x * v[k] / n, m.bias[j])), top = Math.max(...z), e = z.map((q) => Math.exp(q - top)), t = e.reduce((a, b) => a + b);
    return Object.fromEntries(m.names.map((name, j) => [name, e[j] / t]));
  };
};
