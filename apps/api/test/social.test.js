const test = require('node:test');
const assert = require('node:assert');
const { NEXT } = require('../src/services/socialWorkflow');

test('le workflow suit les 7 étapes', () => {
  let s = 'SUBMITTED'; const path = [s];
  for (const n of ['RECEIVED', 'EVALUATED', 'VALIDATED', 'ASSIGNED', 'FOLLOWED', 'CLOSED']) { assert.ok(NEXT[s].includes(n), `${s}→${n}`); s = n; path.push(s); }
  assert.strictEqual(path.at(-1), 'CLOSED');
});
test('on ne saute pas d\'étape et CLOSED est final', () => {
  assert.ok(!NEXT.SUBMITTED.includes('CLOSED'));
  assert.ok(!NEXT.RECEIVED.includes('ASSIGNED'));
  assert.deepStrictEqual(NEXT.CLOSED, []);
});
