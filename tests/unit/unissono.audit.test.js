import test from 'node:test';
import assert from 'node:assert/strict';
import { RegraError } from '../../app/src/core/rng.js';
import * as G from '../../app/src/games/unissono/engine.js';

test('U1', () => {
  const s = G.levelDone(G.levelDone(G.setupTable(6, 42)));
  assert.ok(G.levelDone(s).lives >= s.lives);
});
test('Uníssono: término e imutabilidade em todos os tamanhos', () => {
  for (let n = 2; n <= 6; n++) {
    let s = G.setupTable(n, 42);
    for (let i = 1; i <= G.levelsFor(n); i++) {
      const before = structuredClone(s), next = G.levelDone(s);
      assert.deepEqual(s, before);
      assert.equal(next.phase, i === s.maxLevel ? 'won' : 'play');
      s = next;
    }
    for (const action of [G.levelDone, G.mistake, G.useStar]) assert.throws(() => action(s), RegraError);
    for (const seat of [NaN, '0', n, -1]) assert.throws(() => G.hand(42, 1, n, seat), RegraError);
  }
});
