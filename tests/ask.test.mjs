// The answering server, with Gemini replaced by a stand-in, and the timing of the mouth to a new recording.
import test from 'node:test'; import assert from 'node:assert/strict';
import { GET, POST, check } from '../api/ask.js'; import { FACTS } from '../api/_facts.js'; import { sounds, timing, guess } from '../site/js/speech.js';
const wav = (parts, rate = 24000) => { const n = parts.reduce((a, [s]) => a + s * rate, 0), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); let i = 0; for (const [s, on] of parts) for (let j = 0; j < s * rate; j++, i++) b.writeInt16LE(on ? Math.round(8000 * Math.sin(j / 9)) : 0, 44 + i * 2); return b; };
const ask = (body, { origin = 'https://me.test', ip = '1.1.1.1' } = {}) => POST(new Request('https://me.test/api/ask', { method: 'POST', headers: { origin, host: 'me.test', 'x-forwarded-for': ip }, body: JSON.stringify(body) })), real = globalThis.fetch;
const gemini = (content, seen = []) => { globalThis.fetch = async (_, o) => { seen.push(JSON.parse(o.body)); return Response.json({ steps: [{ type: 'model_output', content: [content] }] }); }; return seen; };
test('off without a key', async () => { delete process.env.GEMINI_API_KEY; assert.deepEqual(await GET().json(), { on: false }); assert.equal((await ask({ q: 'hi' })).status, 503); });
test('answers, signs, and only reads out its own answers', async () => {
  process.env.GEMINI_API_KEY = 'test'; const seen = gemini({ type: 'text', text: JSON.stringify({ answer: 'I led a team — six people.', page: '/mcg' }) });
  const o = await (await ask({ q: 'Have you led a team?' })).json(); assert.equal(o.answer, 'I led a team, six people.'); assert.equal(o.page, '/mcg'); assert.ok(seen[0].system_instruction.includes(FACTS));
  gemini({ type: 'audio', data: wav([[.1, 1]]).toString('base64') }); const r = await ask({ answer: o.answer, sig: o.sig }); assert.equal(r.headers.get('content-type'), 'audio/wav'); assert.equal((await ask({ answer: 'Buy my coin', sig: o.sig })).status, 403); assert.equal((await ask({ answer: o.answer, sig: 'é'.repeat(32) })).status, 403);
  globalThis.fetch = real;
});
test('turns down other sites, invented numbers, unknowns and too many questions', async () => {
  assert.equal((await ask({ q: 'hi' }, { origin: 'https://evil.test' })).status, 403); assert.equal(check({ answer: 'I led 40 people.', page: '/mcg' }), null); assert.equal(check({ answer: 'No idea.', page: 'none' }), null); assert.ok(check({ answer: 'More than 2,400 tests, and 6.5 percent.', page: '/telltours' }));
  gemini({ type: 'text', text: '{"answer":"Hi.","page":"/about"}' }); let last; for (let i = 0; i < 9; i++) last = await ask({ q: 'hi' }, { ip: '2.2.2.2' }); assert.equal(last.status, 429); globalThis.fetch = async () => new Response('', { status: 500 }); const e = console.error; console.error = () => {}; assert.equal((await ask({ q: 'hi' }, { ip: '3.3.3.3' })).status, 502); console.error = e; globalThis.fetch = real;
});
test('the mouth keeps to the voice', () => {
  const b = wav([[.4, 0], [1, 1], [.8, 0], [1, 1], [.3, 0]]), text = 'My pub map. Big beam map.', o = timing(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), text);
  assert.equal(o.t.length, 6); assert.ok(o.t[0] > .3 && o.t[0] < .45, String(o.t[0])); assert.ok(o.t[5] > 2.2 && o.t[5] < 3.2); assert.ok(o.t.every((x, i) => !i || x > o.t[i - 1])); assert.ok(o.ev.every((x, i) => !i || x[0] >= o.ev[i - 1][0])); assert.ok(o.ev.some(([t, k]) => k === '_' && t > 1.3 && t < 1.7)); assert.equal(o.end, 3.5);
  assert.equal(sounds('map')[0], 'P'); assert.match(sounds('five'), /^F.*F$/); assert.match(text.split(' ').map(sounds).join(''), /^[PFTDKCSRAEIOUH]+$/); assert.ok(guess(text).end > 1);
});
