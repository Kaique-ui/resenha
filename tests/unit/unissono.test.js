import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../../app/src/games/unissono/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

test('mãos: tamanho = nível, 1–100, sem repetição entre pessoas, iguais em qualquer aparelho', () => {
  for (const n of [2, 3, 4, 6]) for (let level = 1; level <= U.levelsFor(n); level++) {
    const h = U.dealLevel(1234, level, n);
    assert.equal(h.length, n);
    const all = h.flat();
    assert.ok(h.every((x) => x.length === level));
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.every((c) => c >= 1 && c <= 100));
    assert.deepEqual(U.hand(1234, level, n, n - 1), h[n - 1]);
  }
  assert.notDeepEqual(U.dealLevel(1, 3, 2), U.dealLevel(2, 3, 2));
  assert.throws(() => U.dealLevel(1, 1, 7), RegraError);
  assert.throws(() => U.hand(1, 1, 3, 3), /Assento/);
});

test('mesa: vidas = pessoas, 1 estrela, níveis por tamanho', () => {
  const s = U.setupTable(3, 9);
  assert.equal(s.lives, 3); assert.equal(s.stars, 1); assert.equal(s.maxLevel, 10);
  assert.equal(U.setupTable(2, 9).maxLevel, 12); assert.equal(U.setupTable(4, 9).maxLevel, 8);
});

test('recompensas, limites e vitória ao concluir o último nível', () => {
  let s = U.setupTable(4, 1);
  s = U.levelDone(s); assert.equal(s.level, 2);
  s = U.levelDone(s); assert.equal(s.stars, 2);
  s = U.levelDone(s); assert.equal(s.lives, 5);
  for (let k = 0; k < 10 && s.phase === 'play'; k++) s = U.levelDone(s);
  assert.equal(s.phase, 'won'); assert.ok(s.lives <= U.MAX_LIVES && s.stars <= U.MAX_STARS);
  assert.throws(() => U.levelDone(s), /terminou/);
});

test('erros tiram vidas até a derrota; estrela exige estoque', () => {
  let s = U.setupTable(2, 2);
  s = U.useStar(s); assert.throws(() => U.useStar(s), /Sem estrelas/);
  s = U.mistake(s); assert.equal(s.phase, 'play');
  s = U.mistake(s); assert.equal(s.phase, 'lost');
});

test('mão local: jogar, descartar abaixo após erro e menor carta após estrela', () => {
  const cards = [5, 17, 40, 88];
  assert.deepEqual(U.inHand(cards, [17]), [5, 40, 88]);
  assert.deepEqual(U.discardBelow(cards, [], 41), [5, 17, 40]);
  assert.equal(U.lowest(cards, [5]), 17);
  assert.equal(U.lowest([], []), null);
});
