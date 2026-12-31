import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../../app/src/games/noite/engine.js';
import { RegraError, shuffle, pick } from '../../app/src/core/rng.js';

const names = n => Array.from({ length: n }, (_, i) => 'P' + i);
const setup = (n, comp, seed = 1) => N.setup(names(n), comp, seed);
const resume = s => JSON.parse(JSON.stringify(s));
const wolf = 'lobisomem';
const fool = 'bobo-da-corte';

function deal(...deck) {
  const n = deck.length - 3;
  const comp = {};
  for (const id of deck) comp[id] = (comp[id] ?? 0) + 1;
  const s = setup(n, comp);
  const positions = [...s.players.keys(), 'A', 'B', 'C'];
  s.initial = Object.fromEntries(positions.map((p, i) => [p, deck[i]]));
  s.cards = { ...s.initial };
  return s;
}

function night(s, choices = {}) {
  while (s.phase === 'act') {
    const { role, count, options } = N.actPrompt(s, s.seat);
    const fallback = count === 2 ? options.slice(0, 2) : options[0] ?? null;
    s = N.act(s, s.seat, choices[role] ?? fallback);
  }
  return s;
}
function day(s) {
  while (s.phase === 'receipt') s = N.confirmReceipt(s, s.seat);
  return s;
}

test('votos circulares, inocente eliminado e lobo eliminado', () => {
  const a = day(night(deal('cidadao', 'detetive', 'vigia', wolf, wolf, 'amnesico')));
  const b = day(night(deal(wolf, 'detetive', 'vigia', wolf, 'cidadao', 'amnesico')));
  const circle = { 0: 1, 1: 2, 2: 0 };
  assert.equal(N.vote(a, circle).winners, 'cidade');
  assert.equal(N.vote(b, circle).winners, 'lobos');
  assert.equal(N.vote(a, [1, 0, 0]).winners, null);
  assert.equal(N.vote(b, [1, 0, 0]).winners, 'cidade');
  assert.throws(() => N.vote(a, [0, 1, 2]), RegraError);
  assert.throws(() => N.vote(a, [1, 0]), RegraError);
});

test('duas trocas no assento original, consultas iniciais e retomada privada', () => {
  const start = deal('fotografo', 'vigia', 'amnesico', wolf, 'ilusionista', 'detetive',
    'oraculo', 'cidadao', wolf, 'cartografo');
  let s = resume(night(start, { fotografo: 2, vigia: 2, ilusionista: [2, 3], detetive: 2 }));
  assert.deepEqual(s.swaps, [[2, 3], [2, 'A']]);
  assert.equal(s.cards.A, wolf);
  assert.equal(s.cards[2], 'cidadao');
  assert.equal(s.cards[3], 'amnesico');
  assert.deepEqual(s.initial, start.initial);
  for (const [i, expected] of [2, true, true, [], null, false, 1].entries()) {
    assert.deepEqual(N.receiptFor(s, i).result, expected);
    s = resume(N.confirmReceipt(s, i));
    assert.throws(() => N.receiptFor(s, i), RegraError);
    assert.throws(() => N.act(s, i, null), RegraError);
  }
  assert.equal(s.swaps.length, 2);
  assert.equal(N.vote(s, Array(7).fill(null)).winners, 'cidade');
});

test('empates preservam o lobo e Bobo final divide vitória', () => {
  const s = day(night(deal(wolf, 'cidadao', 'vigia', 'detetive', wolf, 'amnesico', 'ilusionista')));
  assert.equal(N.vote(s, [null, 0, 0, null]).eliminated, null);
  assert.equal(N.vote(s, [1, 0, 0, 1]).eliminated, null);
  const b = night(deal(wolf, fool, 'vigia', 'ilusionista', 'cartografo', 'bibliotecario',
    wolf, 'detetive', 'amnesico'), { ilusionista: [1, 2], cartografo: [1, 2], bibliotecario: 'amnesico' });
  assert.deepEqual(b.receipts.slice(4).map(r => r.result), [false, false]);
  const end = N.vote(day(b), [2, 2, 0, 2, 2, null]);
  assert.equal(end.boboWins, true);
  assert.equal(end.winners, 'lobos');
});

test('Gêmeos e lobo sozinhos, escolhas inválidas e ordem privada', () => {
  let s = deal('oraculo', 'ilusionista', 'detetive', 'gemeos', wolf, wolf, 'gemeos', 'amnesico');
  assert.throws(() => N.actPrompt(s, 1), RegraError);
  for (const bad of [['A', 'A'], ['A', 'D'], null]) assert.throws(() => N.act(s, 0, bad), RegraError);
  s = N.act(s, 0, ['A', 'B']);
  for (const bad of [[1, 2], [0, 0], [2, 5]]) assert.throws(() => N.act(s, 1, bad), RegraError);
  s = N.act(s, 1, [0, 2]);
  assert.throws(() => N.act(s, 2, 2), RegraError);
  assert.deepEqual(night(s).receipts.slice(3).map(r => r.result), ['centro', []]);
});

test('composições cumulativas e limites', () => {
  const deck = [wolf, wolf, 'cidadao', 'detetive', 'amnesico', 'vigia',
    'ilusionista', 'oraculo', 'cartografo', 'fotografo'];
  for (let n = 3; n <= 7; n++) {
    assert.deepEqual(Object.values(setup(n).initial).sort(), deck.slice(0, n + 3).sort());
  }
  for (const n of [2, 8]) assert.throws(() => setup(n), RegraError);
  assert.throws(() => setup(5, { ...setup(5).comp, cidadao: 0, gemeos: 1 }), RegraError);
  assert.throws(() => setup(5, { ...setup(5).comp, cidadao: 0, [fool]: 1 }), RegraError);
});

test('2.000 partidas determinísticas, puras e serializáveis', () => {
  const rng = { seed: 140 };
  function step(fn, s, ...args) {
    const before = JSON.stringify(s);
    const next = fn(s, ...args);
    assert.equal(JSON.stringify(s), before);
    assert.deepEqual(resume(next), next);
    return next;
  }
  for (let seed = 0; seed < 2000; seed++) {
    const n = 3 + seed % 5;
    const comp = setup(n).comp;
    const variant = Math.floor(seed / 5) % 6;
    if (n >= 5 && variant % 2) Object.assign(comp, { oraculo: 0, bibliotecario: 1 });
    if (n >= 5 && variant >= 4) Object.assign(comp, { cidadao: 0, vigia: 0, gemeos: 2 });
    else if (n >= 6 && variant >= 2) Object.assign(comp, { cidadao: 0, [fool]: 1 });
    let s = setup(n, comp, seed);
    const seats = [...s.players.keys()];
    for (const i of seats) {
      const { count, options } = N.actPrompt(s, i);
      const choice = count === 2 ? shuffle(rng, options).slice(0, 2) : count ? pick(rng, options) : null;
      s = step(N.act, s, i, choice);
    }
    for (const i of seats) s = step(N.confirmReceipt, s, i);
    s = step(N.vote, s, seats.map(i => pick(rng, [null, ...seats.filter(j => j !== i)])));
    assert.equal(s.phase, 'end');
    assert.deepEqual(Object.values(s.finalCards).sort(), Object.values(s.initial).sort());
  }
});
