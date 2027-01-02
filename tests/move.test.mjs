import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const at = (f) => new URL(`../site/${f}`, import.meta.url), load = async (f) => import(`data:text/javascript,${encodeURIComponent(readFileSync(at(`js/${f}.js`), 'utf8').replace(/^import .*$/gm, ''))}`);
const { HEAD } = await load('move'), { SAID } = await load('said'), { NOTES } = await load('notes'), files = readdirSync(at('media/me'));

test('every recorded answer with a film has its film and head movement', () => {
  const name = readFileSync(at('js/person.js'), 'utf8').match(/say-\$\{id\}(-\d+\.mp4)/)[1];
  for (const id of Object.keys(SAID).filter((id) => NOTES.find((n) => n.id === id)?.film !== false)) {
    const end = SAID[id].loud.length / 25, head = HEAD[id].length / 4 / 12.5;
    assert.ok(Number.isInteger(HEAD[id].length / 4) && head > end - .5, `${id}: ${head.toFixed(2)} for ${end}`);
    assert.ok(files.includes(`say-${id}${name}`), `no film for ${id}`);
  }
});

test('the head loads only files that are there', () => {
  const s = readFileSync(at('js/head.js'), 'utf8') + readFileSync(at('js/person.js'), 'utf8'), v = s.match(/head-(\d+)\.bin\.gz/)[1];
  for (const f of ['skin', 'skin-s', 'hair', 'cloth', 'eyes', 'mouth', 'nape', 'shapes']) assert.ok(files.includes(`${f}-${v}.webp`), f);
});
