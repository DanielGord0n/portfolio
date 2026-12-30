import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const load = async (f) => import(`data:text/javascript,${encodeURIComponent(readFileSync(new URL(`../site/js/${f}.js`, import.meta.url), 'utf8').replace(/^import .*$/gm, ''))}`);
const { MOVE, PARTS, HEAD } = await load('move'), { MOUTH } = await load('mouth'), { SAID } = await load('said');

test('every recorded answer has movement for the mouth, head and brows', () => {
  for (const id of Object.keys(SAID)) {
    assert.ok(MOVE[id] && HEAD[id] && MOUTH[id], id);
    const end = Number(MOUTH[id].match(/(\d+)$/)[1]) / 100, mouth = MOVE[id].length / PARTS.length / 25, head = HEAD[id].length / 4 / 12.5;
    assert.ok(Number.isInteger(MOVE[id].length / PARTS.length) && Number.isInteger(HEAD[id].length / 4), id);
    assert.ok(mouth > end - .3 && head > end - .3, `${id}: ${mouth.toFixed(2)} and ${head.toFixed(2)} for ${end}`);
  }
});
