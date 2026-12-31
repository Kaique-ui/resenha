import test from 'node:test';
import assert from 'node:assert/strict';
import { RegraError } from '../../app/src/core/rng.js';
import * as G from '../../app/src/games/senha/engine.js';

const words = Array.from({ length: 25 }, (_, i) => 'palavra' + i);
test('S1', () => {
  assert.throws(() => G.setup({ mode: 'dupla', players: 'AB' }, words, 42), RegraError);
});
for (const mode of ['dupla', 'equipes']) {
  test('Senha: chave ausente no JSON antes e depois de jogar em ' + mode, () => {
    const s = G.setup({ mode }, words, 42);
    const key = G.key(s), cells = key.cells ?? key.sides[0];
    const before = structuredClone(s);
    const g = G.giveClue(s, 'janela', 2);
    for (const i of [NaN, '0', 25, -1]) assert.throws(() => G.guess(g, i), RegraError);
    const end = G.guess(g, cells.indexOf('armadilha'));
    assert.equal(end.phase, 'end');
    assert.deepEqual(s, before);
    for (const state of [s, g, end]) {
      const json = JSON.stringify(state);
      for (const side of key.sides ?? [cells]) assert.ok(!json.includes(JSON.stringify(side)));
      assert.deepEqual(G.key(JSON.parse(json)), key);
    }
  });
}
