// The page says these are base sequences. This checks it from the definition.
import test from 'node:test';
import assert from 'node:assert/strict';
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
