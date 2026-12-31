import test from 'node:test';
import assert from 'node:assert/strict';
import { RegraError } from '../../app/src/core/rng.js';
import * as G from '../../app/src/games/impostor/engine.js';

const palavras = ['pera', 'uva'].map((palavra, id) => ({ palavra, id, categoria: 'fruta' }));
const partida = () => G.setup(['A', 'B', 'C', 'D'], { vote: 'aberto' }, { palavras }, 42);
function votar() {
  let s = partida();
  for (const _ of s.players) s = G.revealed(s);
  return G.startVote(G.toDebate(s));
}
test('I-A', () => {
  assert.throws(() => G.secretFor(partida(), NaN), RegraError);
});
test('I-B', () => {
  assert.throws(() => G.openTally(votar(), { 0: '2', 1: 2 }), RegraError);
});
test('I-C', () => {
  assert.throws(() => G.openTally(votar(), { 0: 2, '00': 1, 1: 1 }), RegraError);
});
test('I-D', () => {
  const s = votar(), i = s.deal.impostors[0];
  const g = G.openTally(s, { [i]: 3, [(i + 1) % 4]: 1 });
  assert.throws(() => G.judgeGuess(g, 'false'), RegraError);
});
test('Impostor: segundo empate encerra e só pontua o impostor', () => {
  const s = votar(), before = structuredClone(s), empate = { 0: 2, 1: 2 };
  const f = G.openTally(s, empate);
  assert.throws(() => G.openTally(f, { 2: 2 }), RegraError);
  const end = G.nextRound(G.openTally(f, empate));
  assert.equal(end.phase, 'end');
  assert.deepEqual(end.scores, s.players.map((_, i) => G.isImpostor(s, i) ? 2 : 0));
  assert.deepEqual(s, before);
});
