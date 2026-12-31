import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../../app/src/games/pato/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const max = p.MAX_BID; // limite prático do motor (antes: Number.MAX_SAFE_INTEGER)
const cards = Array.from({ length: 12 }, (_, i) => ({
  id: 'c' + i, tema: 'Tema ' + i, pontos: 1,
  perguntas: Array.from({ length: 6 }, (_, j) => ({ texto: i + '-' + j, resposta: 8 })),
}));

function checked(s) {
  const ids = [...s.monte, ...s.collections.flat(), ...s.discard];
  if (s.current !== null) ids.push(s.current);
  assert.deepEqual(ids.sort(), Object.keys(s.cards).sort());
  assert.ok(p.checkPartition(s));
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  return s;
}

function start(modules = {}, options = {}, seed = 42) {
  return checked(p.setup({ players: ['A', 'B'], rounds: 1, starter: 0, modules, ...options }, cards, seed));
}

function play(state, ...steps) {
  return steps.reduce((s, [action, ...args]) => {
    const before = structuredClone(s);
    const after = checked(p[action](s, ...args));
    assert.deepEqual(s, before);
    return after;
  }, state);
}

const choose = ['choose', 5];
const offer = [['challenge'], ['offerBet', true]];

test('10 jogadores, volta completa, Dobrei ilimitado e reprodução por semente', () => {
  const players = Array.from({ length: 10 }, (_, i) => 'P' + i);
  function run(seed) {
    const initial = start({ dobrei: true }, { players, starter: null }, seed);
    const s = play(initial, choose, ...Array.from({ length: 13 }, (_, i) => ['bid', 2 ** i]),
      ['challenge'], ['next']);
    const expected = Array(10).fill(1);
    expected[(initial.starter + 1) % 10]++;
    assert.deepEqual(s.dobrei, expected);
    assert.equal(s.result.dobreiPerdido, (initial.starter + 2) % 10);
    assert.deepEqual(s.end.losers, [s.result.dobreiPerdido]);
    return s;
  }
  assert.deepEqual(run(7), run(7));
  assert.notDeepEqual(run(7).monte, run(8).monte);
});

test('dupla, recusas sucessivas obrigam aumento e aposta mantida esgota o monte', () => {
  let s = play(start({ aposta: true }, { rounds: 2, deckSize: 2 }), choose);
  for (let i = 0; i < 6; i++) {
    s = play(s, ['bid', i], ...offer, ['answerBet', false]);
    assert.equal(s.turn, (i + 1) % 2);
    assert.throws(() => p.challenge(s), RegraError);
    assert.throws(() => p.bid(s, i), RegraError);
  }
  s = play(s, ['bid', 8], ...offer, ['answerBet', true], ['next']);
  assert.equal(s.collections[1].length, 2);
  assert.equal(s.end.reason, 'monte-vazio');
});

test('limite seguro é contestável e valor acima é inválido', () => {
  const s = play(start(), choose, ['bid', max - 1], ['bid', max]);
  assert.throws(() => p.bid(s, max + 1), RegraError);
  assert.deepEqual(play(s, ['challenge'], ['next']).end.losers, [1]);
});

test('recusa no limite seguro não pode deixar a rodada sem ação legal', () => {
  const s = play(start({ aposta: true }), choose, ['bid', max], ...offer);
  assert.throws(() => p.answerBet(s, false), RegraError);
});

for (const value of [7, 8, 9]) {
  test('Na Mosca sem reserva, palpite ' + value, () => {
    const s = play(start({ mosca: true }, { deckSize: 1 }), choose,
      ['bid', value], ['challenge', 'mosca'], ['next']);
    assert.equal(s.end.reason, value === 8 ? 'rodadas' : 'mosca');
    if (value === 8) assert.equal(s.discard.length, 1);
    else assert.deepEqual(s.end.losers, [1]);
  });
}

const record = { bidder: 1, value: 8, previous: 4 };
for (const invalid of [{ bidder: 2 }, { previous: 8 }, { previousBidder: 1 }, { previousBidder: -1 }]) {
  test('mesa rejeita ' + JSON.stringify(invalid), () => {
    const s = play(start({}, { mode: 'mesa' }), choose);
    assert.throws(() => p.mesa(s, { ...record, ...invalid }), RegraError);
  });
}

test('mesa rejeita desafiante inexistente com erro de regra', () => {
  const s = play(start({}, { mode: 'mesa' }), choose, ['mesa', record]);
  assert.throws(() => p.challenge(s, 'nem', 2), RegraError);
});

test('assistido impede registro direto que pula o jogador inicial', () => {
  const s = play(start(), choose);
  assert.throws(() => p.mesa(s, { bidder: 1, value: 0 }), RegraError);
});

test('setup rejeita jogador inicial fora da turma', () => {
  assert.throws(() => start({}, { starter: 2 }), RegraError);
});

test('partição rejeita substituição por id desconhecido', () => {
  const s = start();
  s.monte[0] = 'estranha';
  assert.equal(p.checkPartition(s), false);
});
