// The page says these are base sequences. This checks it from the definition.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEQUENCES } from '../site/js/sequences.js';

for (const { name, rows } of SEQUENCES) {
  test(`${name} is a base sequence`, () => {
    const [long, short] = name.match(/\d+/g).map(Number);
    assert.deepEqual(rows.map((r) => r.length), [long, long, short, short]);
    assert.ok(rows.every((r) => /^[+-]+$/.test(r)));
    for (let s = 1; s < long; s++) {
      let total = 0;
      for (const r of rows) for (let i = 0; i + s < r.length; i++) total += r[i] === r[i + s] ? 1 : -1;
      assert.equal(total, 0, `shift ${s}`);
    }
  });
}

test('the write-up prints the same sequences', () => {
  const page = readFileSync(new URL('../site/base-sequences.html', import.meta.url), 'utf8');
  for (const { rows } of SEQUENCES) rows.forEach((r, i) => assert.ok(page.includes(`${'ABCD'[i]} ${r}`)));
});

test('structured data parses', () => {
  for (const f of ['index', 'base-sequences']) {
    const page = readFileSync(new URL(`../site/${f}.html`, import.meta.url), 'utf8');
    assert.ok(JSON.parse(page.match(/ld\+json">([\s\S]*?)<\/script>/)[1])['@context']);
  }
});
