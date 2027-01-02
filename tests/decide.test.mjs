// The browser's version of the model must give the same numbers as the Python one it was packed from.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { load, odds, TEAMS } from '../site/js/decide.js';
const at = (p) => new URL(p, import.meta.url), b = gunzipSync(readFileSync(at('../site/media/minilm-1.bin.gz'))), near = await load(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), want = JSON.parse(readFileSync(at('./decide.json')));
test('matches the original model', () => { for (const [t, v] of Object.entries(want)) near(t).forEach((n, i) => assert.ok(Math.abs(n - v[i]) < .002, `${t} ${TEAMS[i]}`)); });
test('is unsure about messages that fit no team', () => { for (const t of ['Do you have pizza?', 'my cat is sleeping', 'who won the game last night']) assert.ok(Math.max(...odds(near(t)).slice(0, 4)) < .6, t); });
test('probabilities add up to one', () => assert.ok(Math.abs(odds(near('refund please')).reduce((a, c) => a + c) - 1) < 1e-9));
