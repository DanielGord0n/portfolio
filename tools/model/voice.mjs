// Records the answers in notes.json with a computer voice: site/audio/mcg/<id>.mp3 and site/js/said.js (when each word is said, and how loud).
// Needs a text-to-speech address that takes {text, voice, languageCode} and answers with an mp3. Run: TTS_URL=... node tools/model/voice.mjs. Clips already made are kept in tools/model/.voice.
import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const at = (p) => new URL(p, import.meta.url).pathname, API = process.env.TTS_URL, VOICE = process.env.VOICE || 'en-US-Chirp3-HD-Puck', FPS = 25, RATE = 24000;
export const DUNNO = 'I don’t have a note about that. Email me and I’ll answer it myself.';
const notes = [...JSON.parse(readFileSync(at('./notes.json'))).filter((n) => n.a), { id: 'dunno', a: DUNNO }]; mkdirSync(at('./.voice'), { recursive: true }); mkdirSync(at('../../site/audio/mcg'), { recursive: true });
const sounds = (w) => Math.max(1, (w.toLowerCase().replace(/e\b/, '').match(/[aeiouy]+/g) || []).length) + (/[A-Z]{2}/.test(w) ? w.length - 1 : 0) + (/\d/.test(w) ? w.replace(/\D/g, '').length * 1.6 : 0) + .35, out = {};
for (const { id, a } of notes) {
  const raw = at(`./.voice/${createHash('sha1').update(VOICE + a).digest('hex')}.mp3`), mp3 = at(`../../site/audio/mcg/${id}-1.mp3`);
  if (!existsSync(raw)) { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: a.replace('\u2011', '-'), voice: VOICE, languageCode: 'en-US' }) }); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); writeFileSync(raw, Buffer.from(await r.arrayBuffer())); await new Promise((d) => setTimeout(d, 3200)); }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-17:TP=-1.5', '-ac', '1', '-ar', '24000', '-b:a', '48k', mp3]);
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1e8 }), s = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~1))), w = RATE / FPS, env = [];
  for (let i = 0; i < s.length; i += w) { let e = 0, n = 0; for (let j = i; j < Math.min(i + w, s.length); j++, n++) e += s[j] ** 2; env.push(Math.sqrt(e / n)); }
  const top = [...env].sort((x, y) => x - y)[Math.floor(env.length * .95)], on = env.map((v) => v > top * .06), words = a.split(' ');
  // the longest silences are the ends of sentences; inside a sentence, time is shared out by syllables
  const ends = words.flatMap((x, i) => (/[.?!]$/.test(x) && i < words.length - 1 ? [i] : [])), gaps = []; let g = -1; on.forEach((v, i) => { if (!v) { if (g < 0) g = i; } else { if (g > 0) gaps.push([g, i]); g = -1; } });
  const cut = gaps.sort((x, y) => y[1] - y[0] - (x[1] - x[0])).slice(0, ends.length).sort((x, y) => x[0] - y[0]); let from = on.indexOf(true), first = 0; const t = [];
  [...ends, words.length - 1].forEach((last, k) => { const to = cut[k] ? cut[k][0] : on.lastIndexOf(true) + 1, part = words.slice(first, last + 1).map(sounds), sum = part.reduce((x, y) => x + y, 0); let v = 0; for (const p of part) { t.push(+((from + (to - from) * v / sum) / FPS).toFixed(2)); v += p; } from = cut[k]?.[1] ?? to; first = last + 1; });
  out[id] = { t, loud: env.map((v) => Math.min(9, Math.round(v / top * 9))).join('') }; console.log(id, (s.length / RATE).toFixed(1), 's', `${ends.length} stops`, cut.map(([x, y]) => (y - x) / FPS).join(' '));
}
writeFileSync(at('../../site/js/said.js'), `// Written by tools/model/voice.mjs. t: when each word starts, in seconds. loud: how loud the voice is, 0 to 9, ${FPS} times a second.\nexport const DUNNO = ${JSON.stringify(DUNNO)};\nexport const SAID = ${JSON.stringify(out)};\n`);
