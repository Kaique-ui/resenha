import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../app/src/games/cofre/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const duel = { mode: 'duelo', players: ['Ana', 'Bia'], attempts: 8 };
const code = [0, 0, 1, 1];

test('Cofre conta cada ocorrência uma vez, priorizando exatos', () => {
  for (const [guess, exact, partial] of [
    [[1, 1, 0, 0], 0, 4], [[0, 1, 0, 0], 1, 2], [[1, 1, 1, 1], 2, 0],
    [[0, 2, 0, 1], 2, 1], [code, 4, 0],
  ]) assert.deepEqual(C.feedback(code, guess), { exact, partial });
});

test('Cofre valida configuração, fase, segredo e tentativa', () => {
  for (const options of [{ rounds: 3 }, { rounds: 8 }, { players: ['A'] }, { attempts: 9 },
    { length: 5, colors: 4, repeats: false }, { colors: 9 }, { repeats: 1 }])
    assert.throws(() => C.setup({ ...duel, ...options }, 1), RegraError);
  const s = C.setup({ ...duel, repeats: false }, 1);
  const playing = C.setCode(s, [0, 1, 2, 3]);
  assert.throws(() => C.guess(s, code), RegraError);
  assert.throws(() => C.setCode(playing, code), RegraError);
  for (const bad of [null, code, [1], [1, 2, 3, 6], [1, 2, 3, -1], [1, 2, 3, 0.5]]) {
    assert.throws(() => C.setCode(s, bad), RegraError);
    assert.throws(() => C.guess(playing, bad), RegraError);
  }
});

test('Duelo pontua falha, alterna papéis e termina com maior placar', () => {
  let s = C.setCode(C.setup(duel, 0), code);
  for (let i = 0; i < 8; i++) s = C.guess(s, [1, 1, 0, 0]);
  assert.equal(s.phase, 'round-end');
  assert.deepEqual(s.scores, [9, 0]);
  assert.throws(() => C.guess(s, code), RegraError);
  s = C.nextRound(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([s.maker, s.breaker, s.secret, s.rows], [1, 0, null, []]);
  s = C.nextRound(C.guess(C.setCode(s, code), code));
  assert.deepEqual(s.scores, [9, 1]);
  assert.deepEqual(s.winners, [0]);
  assert.equal(s.phase, 'end');
});

test('Rodadas pares garantem o mesmo número de segredos e permitem empate', () => {
  for (const rounds of [2, 4, 6]) {
    let s = C.setup({ ...duel, rounds }, 2);
    for (let i = 0; i < rounds; i++) {
      assert.equal(s.maker, i % 2);
      s = C.nextRound(C.guess(C.setCode(s, code), code));
    }
    assert.deepEqual(s.winners, [0, 1]);
  }
});

test('Solo e coop sorteiam de forma reproduzível e registram tentativas sem mutação', () => {
  for (const mode of ['solo', 'coop']) {
    const config = { mode, players: ['Ana'], repeats: false };
    const s = C.setup(config, 42);
    assert.equal(new Set(s.secret).size, 4);
    const end = C.nextRound(C.guess(s, s.secret));
    assert.deepEqual(s, C.setup(config, 42));
    assert.deepEqual(end.rows, [{ code: s.secret, exact: 4, partial: 0 }]);
    assert.deepEqual(end.result, { solved: true, used: 1 });
    assert.equal(end.phase, 'end');
  }
});
