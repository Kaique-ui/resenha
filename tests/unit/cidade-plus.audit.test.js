import test from 'node:test';
import assert from 'node:assert/strict';
import { RegraError } from '../../app/src/core/rng.js';
import * as G from '../../app/src/games/cidade-plus/engine.js';

import { readFileSync } from 'node:fs';
const list = JSON.parse(readFileSync(new URL('../../app/content/cidade-plus/papeis.json', import.meta.url))).papeis;
const names = ['A', 'B', 'C', 'D', 'E'];
function noite() {
  let s = G.setup(names, { assassino: 1, cidadao: 4 }, list, 42);
  for (const _ of names) s = G.revealed(s);
  return s;
}
const dia = () => G.toDay(noite());

for (const [id, motivo, counts] of [
  ['C1', 'total acima do dobro dos vivos', { 0: 6, 1: 5 }],
  ['C2', 'contagem negativa ignorada', { 0: -1, 1: 1 }],
  ['C3', 'NaN ignorado', { 0: NaN, 1: 1 }],
  ['C4', 'texto convertido em voto', { 0: '1' }],
]) {
  test(`${id} (${motivo})`, () => {
    assert.throws(() => G.tally(dia(), counts), RegraError);
  });
}
test('C5', () => {
  assert.throws(() => G.setup(names, { assassino: 1.5, cidadao: 3.5 }, list, 42), RegraError);
});
test('C6', () => {
  assert.throws(() => G.step(noite(), NaN), RegraError);
});
test('C7', () => {
  assert.throws(() => G.useCharge(G.finish(noite(), 'cidade'), 0), RegraError);
});
test('C8', () => {
  assert.throws(() => G.useCharge(noite(), 0, 0.5), RegraError);
});
test('C9', () => {
  const s = G.kill(G.tally(dia(), { 0: 1, 1: 1 }), 0);
  assert.throws(() => G.resolveTie(s, 0), RegraError);
});
test('Cidade+: empate sem eliminação preserva vivos e entrada', () => {
  const s = dia(), before = structuredClone(s);
  const f = G.resolveTie(G.tally(s, { 0: 2, 1: 2 }), null);
  assert.deepEqual(f.alive, before.alive);
  assert.deepEqual(s, before);
});
