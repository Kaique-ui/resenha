import test from 'node:test';
import assert from 'node:assert/strict';
import * as q from '../../app/src/games/quem/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

function setup(mode, n = 2, size = 40, cfg = {}, exclude = []) {
  const players = Array.from({ length: n }, (_, i) => 'P' + i);
  const cards = Array.from({ length: size }, (_, i) => ({
    id: 'id' + i, nome: 'Nome ' + i, categoria: 'teste',
  }));
  return q.setup({ mode, players, seconds: 30, ...cfg }, cards, 6, exclude);
}

function restore(s) {
  const copy = JSON.parse(JSON.stringify(s));
  assert.deepEqual(copy, s);
  return copy;
}

test('Quem: pausas e retomadas duplicadas preservam o saldo após JSON', () => {
  let s = q.begin(setup('tempo'), 0);
  for (let i = 1; i <= 5; i++) {
    const now = i * 1000 + (i - 1) * 60000;
    s = restore(q.pause(q.pause(s, now), now + 100));
    s = q.tick(s, now + 60000);
    assert.equal(q.remaining(s, now + 60000), 30000 - i * 1000);
    s = restore(q.resume(q.resume(s, now + 60000), now + 60100));
    assert.equal(s.deadline, 30000 + i * 60000);
  }
  assert.equal(q.tick(s, s.deadline).phase, 'turn-end');
});

test('Quem: prazo vence antes de resposta, pulo ou palpite', () => {
  const s = q.begin(setup('tempo'), 100);
  for (const now of [30100, 30101]) {
    const expected = q.tick(s, now);
    assert.equal(expected.lastTurn.reason, 'tempo');
    assert.deepEqual(expected.scores, [0, 0]);
    assert.deepEqual(q.guess(s, true, now), expected);
    assert.deepEqual(q.answer(s, 'sim', now), expected);
    assert.deepEqual(q.skip(s, now), expected);
  }
});

test('Quem: expire exportada preserva o estado de entrada', () => {
  const s = q.begin(setup('tempo'), 0);
  const before = restore(s);
  q.expire(s, 30000);
  assert.deepEqual(s, before);
});

test('Quem: equipes 3 × 2 alternam com igual número de turnos e empate', () => {
  let s = setup('equipes', 5, 40, { rounds: 1 });
  for (const actor of [0, 1, 2, 3, 4, 1]) {
    assert.equal(s.actor, actor);
    s = q.guess(q.begin(s, 0), true, 1);
    s = restore(q.tick(s, 30000));
    if (s.phase === 'turn-end') s = q.ready(s);
  }
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.scores, [6, 6]);
  assert.deepEqual(s.end.winners, [0, 1]);
});

test('Quem: equipe não pode substituir participante por índice inexistente', () => {
  assert.throws(() => setup('equipes', 4, 40, { teams: [[0, 1], [2, 4]] }), RegraError);
});

function free() {
  let s = setup('livre', 20, 20);
  assert.equal(new Set(s.assigned).size, 20);
  for (let i = 0; i < 20; i++) {
    const others = q.othersFor(s, i);
    assert.equal(others.length, 19);
    assert.ok(others.every(x => x.i !== i && x.nome !== s.catalog[s.assigned[i]].nome));
    s = restore(q.distributed(s));
  }
  return s;
}

test('Quem: livre com 20, privacidade e desistência no fim', () => {
  let s = q.markFree(free(), 0, 'desistiu');
  assert.throws(() => q.markFree(s, 0, 'acerto'), RegraError);
  for (let i = 19; i > 0; i--) s = restore(q.markFree(s, i, 'acerto'));
  assert.deepEqual(s.end.winners, [19]);
  assert.deepEqual(s.end.ranking.at(-1), [0]);
});

test('Quem: livre rejeita acerto de participante inexistente', () => {
  const s = free();
  assert.throws(() => q.markFree(s, 20, 'acerto'), RegraError);
});

test('Quem: última carta pontua e encerra sem novo saque', () => {
  let s = q.begin(setup('tempo', 2, 2), 0);
  s = q.guess(q.hint(s), true, 1);
  s = restore(q.guess(s, true, 2));
  assert.equal(s.phase, 'end');
  assert.equal(s.lastTurn.reason, 'sem-cartas');
  assert.deepEqual(s.scores, [3, 0]);
  assert.throws(() => setup('classico', 2, 1), RegraError);
});

test('Quem: Q5 exclui vistas até o limite de duas cartas por pessoa', () => {
  const seen = ['id0', 'id1'];
  const s = setup('classico', 2, 6, {}, seen);
  assert.ok([...s.used, ...s.deck].every(id => !seen.includes(id)));
  const reset = setup('classico', 2, 5, {}, seen);
  assert.equal(reset.used.length + reset.deck.length, 5);
});
