import test from 'node:test';
import assert from 'node:assert/strict';
import { RegraError } from '../../app/src/core/rng.js';
import * as G from '../../app/src/games/mimica/engine.js';

const teams = [{ members: ['A', 'B'] }, { members: ['C', 'D'] }];
const cards = Array.from({ length: 12 }, (_, id) => ({ id: 'c' + id, texto: 'cena' + id, pontos: 3 }));
const jogar = (cfg = {}) => G.startTurn(G.setup(teams, cfg, cards, [], 42), 0);

test('M-A', () => {
  assert.throws(() => G.hit(jogar(), NaN), RegraError);
});
test('M-B', () => {
  const s = G.pause(jogar(), 10);
  assert.deepEqual(G.expire(s, s.deadline), s);
});
test('M-C', () => {
  let s = jogar({ mode: 'relampago', goal: 'tabuleiro', boardSize: 16 });
  for (let i = 0; i < 6; i++) s = G.hit(s, i);
  const f = G.toggleLast(G.giveUp(s), 0);
  assert.equal(f.scores[0], 15);
  assert.equal(f.pos[0], 15);
});
test('M-D', () => {
  const s = G.hit(jogar(), 1);
  assert.deepEqual(G.toggleLast(JSON.parse(JSON.stringify(s)), 0), G.toggleLast(s, 0));
});
test('M-E', () => {
  assert.throws(() => G.setup(teams.slice(0, 1), { mode: 'coop', coopGoal: -1 }, cards, [], 42), RegraError);
});
test('M-F', () => {
  assert.throws(() => G.toggleLast(G.hit(jogar(), 1), '0'), RegraError);
});
test('M-G', () => {
  assert.throws(() => G.startTurn(G.setup(teams, {}, cards, [], 42), '1000'), RegraError);
});
test('Mimicando: no prazo exato e depois dele não há pontos', () => {
  const s = jogar(), before = structuredClone(s);
  for (const now of [s.deadline, s.deadline + 1]) {
    const f = G.hit(s, now);
    assert.equal(f.phase, 'turn-end');
    assert.equal(f.scores[0], 0);
  }
  assert.deepEqual(s, before);
});
