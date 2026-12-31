import test from 'node:test';
import assert from 'node:assert/strict';
import { RegraError } from '../../app/src/core/rng.js';
import * as G from '../../app/src/games/onde/engine.js';

const locais = Array.from({ length: 10 }, (_, id) => ({ id, nome: 'L' + id, funcoes: ['A'] }));
function partida() {
  let s = G.setup(['A', 'B', 'C'], {}, locais, 42);
  for (const _ of s.players) s = G.revealed(s, 0);
  return s;
}

test('O1', () => {
  assert.throws(() => G.secretFor(partida(), -1), RegraError);
});
test('O2', () => {
  const s = G.pause(partida(), 1);
  assert.deepEqual(G.timeUp(s, s.deadline), s);
});
test('O3', () => {
  const s = partida(), f = G.timeUp(s, s.deadline);
  const i = G.finalAccuser(f);
  assert.throws(() => G.accuse(f, (i + 1) % 3, i, s.deadline), RegraError);
});
test('O4', () => {
  const s = G.accuse(partida(), 0, 1, 1);
  assert.throws(() => G.voteResult(s, 'false'), RegraError);
});
test('O5', () => {
  assert.throws(() => G.resume(G.pause(partida(), 1), '2'), RegraError);
});
test('Onde: três abstenções encerram a final sem modificar a entrada', () => {
  const s = partida(), before = structuredClone(s);
  let f = G.timeUp(s, s.deadline);
  for (const _ of s.players) f = G.skipFinal(f);
  assert.equal(f.outcome.result, 'escapou');
  assert.equal(f.scores[s.deal.spies[0]], 2);
  assert.deepEqual(s, before);
});
