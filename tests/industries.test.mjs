// The Guidepoint page's numbers have to be what the test really gave.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { NAMES, TESTED } from '../site/js/tested.js'; import { SURE } from '../site/js/judge.js';
test('the page states what the test found', () => { const page = readFileSync(new URL('../pages/guidepoint.html', import.meta.url), 'utf8'), top = TESTED.map(([, want, o]) => { const p = Math.max(...o); return { p, right: o.indexOf(p) === want }; }), sent = top.filter((t) => t.p >= SURE);
  assert.equal(NAMES.length, 6); assert.ok(sent.every((t) => t.right)); assert.ok(page.includes(`answers ${sent.length} of the ${TESTED.length} questions and gets none wrong. The other ${TESTED.length - sent.length} go`)); });
