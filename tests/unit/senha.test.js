import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../app/src/games/senha/engine.js';
import { toCode, fromCode } from '../../app/src/core/mesa.js';
import { RegraError } from '../../app/src/core/rng.js';

const WORDS = Array.from({ length: 60 }, (_, i) => `Palavra${i}`);
const count = (a, v) => a.filter((x) => x === v).length;

test('código da mesa: ida e volta, normaliza e rejeita inválidos', () => {
  for (const seed of [0, 1, 31, 32, 12345, 2 ** 25 - 1]) assert.equal(fromCode(toCode(seed)), seed);
  assert.equal(fromCode(toCode(999).toLowerCase()), 999);
  assert.throws(() => fromCode('ABC'), RegraError);
  assert.throws(() => fromCode('AB0CD'), /inválido/);
});

test('chave de equipes: 9/8/7/1 e determinística pela semente', () => {
  for (let seed = 0; seed < 200; seed++) {
    const k = S.keyFor('equipes', seed), first = S.TIMES[k.start];
    assert.equal(count(k.cells, first), 9); assert.equal(count(k.cells, S.TIMES[1 - k.start]), 8);
    assert.equal(count(k.cells, 'neutro'), 7); assert.equal(count(k.cells, 'armadilha'), 1);
  }
  assert.deepEqual(S.keyFor('equipes', 42), S.keyFor('equipes', 42));
});

test('chave da dupla: 9 alvos e 3 armadilhas por lado, 15 alvos distintos', () => {
  for (let seed = 0; seed < 200; seed++) {
    const [A, B] = S.keyFor('dupla', seed).sides;
    for (const side of [A, B]) { assert.equal(count(side, 'alvo'), 9); assert.equal(count(side, 'armadilha'), 3); }
    assert.equal(A.filter((c, i) => c === 'alvo' || B[i] === 'alvo').length, 15);
  }
});

test('outro aparelho com o mesmo código vê a mesma grade e a mesma chave', () => {
  const a = S.setup({ mode: 'equipes' }, WORDS, 777), b = S.setup({ mode: 'equipes' }, [...WORDS].reverse(), fromCode(toCode(777)));
  assert.deepEqual(S.key(a), S.key(b));
  assert.deepEqual(a.grid.slice().sort(), a.grid.slice().sort());
  const c = S.setup({ mode: 'equipes' }, WORDS, fromCode(toCode(777)));
  assert.deepEqual(c.grid, a.grid);
});

test('pista: uma palavra, fora da grade, número 0–9', () => {
  const s = S.setup({ mode: 'equipes' }, WORDS, 1);
  assert.throws(() => S.giveClue(s, 'duas palavras', 2), /UMA/);
  assert.throws(() => S.giveClue(s, s.grid[3].toUpperCase(), 1), /grade/);
  assert.throws(() => S.giveClue(s, 'ok', 10), /0 a 9/);
  assert.equal(S.giveClue(s, 'Fruta', 2).guessesLeft, 3);
});

test('equipes: acerto continua, neutro passa a vez, adversária conta para ela, armadilha perde', () => {
  let s = S.setup({ mode: 'equipes' }, WORDS, 5);
  const k = S.key(s).cells, mine = S.TIMES[s.turn], other = S.TIMES[1 - s.turn];
  s = S.giveClue(s, 'Pista', 2);
  s = S.guess(s, k.indexOf(mine));
  assert.equal(s.phase, 'guess'); assert.equal(s.left[S.TIMES.indexOf(mine)], 8);
  assert.throws(() => S.guess(s, k.indexOf(mine)), /revelada/);
  const t = S.guess(s, k.indexOf(other));
  assert.equal(t.phase, 'clue'); assert.equal(S.TIMES[t.turn], other); assert.equal(t.left[S.TIMES.indexOf(other)], 7);
  const n = S.guess(s, k.indexOf('neutro')); assert.equal(S.TIMES[n.turn], other);
  const x = S.guess(s, k.indexOf('armadilha')); assert.equal(x.end.winner, other); assert.equal(x.end.why, 'armadilha');
});

test('equipes: limite de n+1 palpites e vitória ao revelar todas', () => {
  let s = S.setup({ mode: 'equipes' }, WORDS, 6);
  const k = S.key(s).cells, mine = S.TIMES[s.turn];
  const idx = k.map((c, i) => (c === mine ? i : -1)).filter((i) => i >= 0);
  s = S.giveClue(s, 'Pista', 1);
  s = S.guess(s, idx[0]); s = S.guess(s, idx[1]);
  assert.equal(s.phase, 'clue', 'após n+1 acertos a vez passa');
  let w = S.setup({ mode: 'equipes' }, WORDS, 6);
  w = S.giveClue(w, 'Tudo', 0);
  for (const i of idx) w = S.guess(w, i);
  assert.equal(w.end.winner, mine);
});

test('dupla: alvo da chave de quem deu a pista, neutro só daquele lado, armadilha perde', () => {
  let s = S.setup({ mode: 'dupla', players: ['A', 'B'] }, WORDS, 8);
  const [A, B] = S.key(s).sides;
  s = S.giveClue(s, 'Pista', 3);
  const alvo = A.indexOf('alvo');
  s = S.guess(s, alvo); assert.equal(s.found, 1); assert.equal(s.phase, 'guess');
  const neutroA_alvoB = A.findIndex((c, i) => c === 'neutro' && B[i] === 'alvo');
  const t = S.guess(s, neutroA_alvoB);
  assert.equal(t.turnsLeft, 8); assert.equal(t.giver, 1); assert.deepEqual(t.neutralFor[neutroA_alvoB], [true, false]);
  // agora B dá pista e A pode achar a mesma palavra como alvo de B
  let u = S.giveClue(t, 'Outra', 1);
  u = S.guess(u, neutroA_alvoB); assert.equal(u.revealed[neutroA_alvoB], 'alvo');
  assert.equal(S.guess(s, A.indexOf('armadilha')).end.winner, 'derrota');
});

test('dupla: acaba em derrota quando as rodadas se esgotam; vitória com 15 alvos', () => {
  let s = S.setup({ mode: 'dupla', players: ['A', 'B'] }, WORDS, 9);
  for (let k = 0; k < 9; k++) s = S.stopGuessing(S.giveClue(s, 'Nada', 1));
  assert.equal(s.end.winner, 'derrota'); assert.equal(s.end.why, 'tempo');
  let w = S.setup({ mode: 'dupla', players: ['A', 'B'], turns: 11 }, WORDS, 9);
  const [A, B] = S.key(w).sides;
  for (const side of [0, 1]) {
    if (w.phase !== 'clue') break;
    if (w.giver !== side) w = S.stopGuessing(S.giveClue(w, 'Passo', 1));
    w = S.giveClue(w, 'Todas', 9);
    for (const [i, c] of (side === 0 ? A : B).entries()) if (c === 'alvo' && w.revealed[i] !== 'alvo' && w.phase === 'guess') w = S.guess(w, i);
    if (w.phase === 'guess') w = S.stopGuessing(w);
  }
  assert.equal(w.end?.winner, 'vitoria');
});

test('estado não guarda a chave (só a semente) e é serializável', () => {
  const s = S.setup({ mode: 'equipes' }, WORDS, 10);
  assert.ok(!('cells' in s) && !('sides' in s));
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(s))), JSON.stringify(s));
});
