// The face on the MCG page: every note is recorded, and questions find the right note or none at all.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { load } from '../site/js/decide.js'; import { find } from '../site/js/find.js'; import { NOTES } from '../site/js/notes.js'; import { SAID, DUNNO } from '../site/js/said.js';
test('every note has a recording that matches its words', () => {
  for (const { id, a } of [...NOTES, { id: 'dunno', a: DUNNO }]) { assert.ok(existsSync(new URL(`../site/audio/mcg/${id}-1.mp3`, import.meta.url)), id); const { t, loud } = SAID[id]; assert.equal(t.length, a.split(' ').length, id); assert.ok(t.every((v, i) => !i || v > t[i - 1]) && t.at(-1) < loud.length / 25, id); assert.doesNotMatch(a, /[–—]/); }
});
test('questions find their note, and private or unrelated ones find nothing', async () => {
  const b = gunzipSync(readFileSync(new URL('../site/media/minilm-1.bin.gz', import.meta.url))), { embed } = await load(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), ask = (q) => find(embed(q)).note;
  for (const [q, id] of [['when will you finish school', 'grad'], ['how do you prevent hallucination', 'facts'], ['have you managed people', 'lead'], ['aws experience', 'cloud'], ['are you a robot', 'how'], ['can you set up kubernetes', 'infra'], ['tell me about the whatsapp summariser', 'phoenix'], ['have you used postgres', 'data'], ['experience with databricks', 'stack'], ['how did the mcg avatar work', 'stood'], ['did you run ai on phones', 'phone'], ['have you built websites', 'sites'], ['do you know rust', null], ['what is your salary', null], ['do you have siblings', null], ['what is the capital of france', null], ['asdfgh', null]]) assert.equal(ask(q), id, q);
});
