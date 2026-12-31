import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../app/src/games/pato/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

// Baralho sintético: carta k tem respostas 10*(k+1) (pergunta 1) e pontos 1..3.
const mk = (n) => Array.from({ length: n }, (_, k) => ({
  id: `c${k}`, tema: `Tema ${k}`, pontos: (k % 3) + 1,
  perguntas: Array.from({ length: 6 }, (_, j) => ({ texto: `P${k}.${j}?`, resposta: 10 * (k + 1) + j })),
}));
const names = (n) => Array.from({ length: n }, (_, i) => `J${i + 1}`);
const start = (opts = {}) => P.setup({ players: names(3), starter: 0, ...opts }, mk(opts.n ?? 20), 42);
const ans = (s) => P.currentQuestion(s).resposta;

test('configuração: 2 a 10 pessoas, nomes distintos, monte suficiente', () => {
  assert.throws(() => P.setup({ players: ['A'] }, mk(20), 1), RegraError);
  assert.throws(() => P.setup({ players: names(11) }, mk(20), 1), RegraError);
  assert.throws(() => P.setup({ players: ['A', 'a'] }, mk(20), 1), RegraError);
  assert.throws(() => P.setup({ players: names(2) }, mk(5), 1), /pelo menos 10/);
  assert.equal(P.setup({ players: names(2) }, mk(20), 1).players.length, 2);
  assert.equal(P.setup({ players: names(10) }, mk(20), 1).players.length, 10);
});

test('sorteio determinístico do primeiro jogador por semente', () => {
  const a = P.setup({ players: names(6) }, mk(20), 7), b = P.setup({ players: names(6) }, mk(20), 7);
  assert.equal(a.starter, b.starter);
  const seen = new Set(Array.from({ length: 60 }, (_, i) => P.setup({ players: names(4) }, mk(20), i).starter));
  assert.equal(seen.size, 4);
});

test('palpites: inteiros, estritamente maiores; igual ao anterior proibido; zero inicial permitido', () => {
  let s = P.choose(start(), 0);
  assert.throws(() => P.bid(s, 2.5), RegraError);
  assert.throws(() => P.bid(s, -1), RegraError);
  s = P.bid(s, 0);
  assert.throws(() => P.bid(s, 0), /maior que 0/);
  s = P.bid(s, 4);
  assert.throws(() => P.bid(s, 3), RegraError);
  assert.equal(s.turn, 2);
});

test('ordem circular a partir de quem começa', () => {
  let s = P.choose(P.setup({ players: names(4), starter: 2 }, mk(20), 1), 0);
  const order = [];
  for (let v = 1; v <= 6; v++) { order.push(s.turn); s = P.bid(s, v); }
  assert.deepEqual(order, [2, 3, 0, 1, 2, 3]);
});

test('não contesta antes de palpite; escolha só 1–6', () => {
  const s0 = start();
  assert.throws(() => P.choose(s0, 6), RegraError);
  assert.throws(() => P.challenge(P.choose(s0, 0)), /Ainda não há palpite/);
});

test('contestação: palpite acima da resposta → quem palpitou leva a carta inteira', () => {
  let s = P.choose(start(), 0); const a = ans(s), card = s.current;
  s = P.bid(s, a + 1); s = P.challenge(s);
  assert.equal(s.result.outcome, 'palpite-alto');
  assert.deepEqual(s.collections[0], [card]);
  assert.equal(s.starter, 1, 'quem contestou começa');
  assert.ok(P.checkPartition(s));
});

test('contestação: palpite igual à resposta → quem contestou leva', () => {
  let s = P.choose(start(), 0); const a = ans(s);
  s = P.bid(s, a - 1); s = P.bid(s, a); s = P.challenge(s);
  assert.equal(s.result.outcome, 'palpite-valido');
  assert.equal(s.collections[2].length, 1);
  assert.equal(s.starter, 2);
});

test('contestação: palpite menor → quem contestou leva', () => {
  let s = P.choose(start(), 0);
  s = P.bid(s, 1); s = P.challenge(s);
  assert.equal(s.collections[1].length, 1); assert.equal(s.starter, 1);
});

function playRound(s, loserIsBidder) {
  s = P.choose(s, 0);
  const a = ans(s);
  s = P.bid(s, loserIsBidder ? a + 5 : 0);
  s = P.challenge(s);
  return P.next(s);
}

test('10 rodadas, cartas sem repetição, coleção preservada e fim', () => {
  for (const n of [2, 10]) {
    let s = P.setup({ players: names(n) }, mk(30), 9);
    for (let r = 0; r < 10; r++) { assert.ok(P.checkPartition(s)); s = playRound(s, r % 2 === 0); }
    assert.equal(s.phase, 'end');
    const got = s.collections.flat();
    assert.equal(got.length, 10); assert.equal(new Set(got).size, 10);
    assert.ok(P.checkPartition(s));
    assert.ok(s.end.losers.length >= 1);
  }
});

const fakeEnd = (cols, modules = {}, dobrei = null) => {
  const s = P.setup({ players: names(cols.length), modules }, mk(20), 1);
  s.collections = cols.map((ids) => ids.map((k) => `c${k}`));
  if (dobrei) s.dobrei = dobrei;
  return s;
};
// pontos: c0=1, c1=2, c2=3, c3=1, c4=2, c5=3

test('perdedor básico: mais cartas; desempate por pontos; empate persistente → vários perdedores', () => {
  assert.deepEqual(P.losers(fakeEnd([[0, 1], [2], [3]])), [0]);
  assert.deepEqual(P.losers(fakeEnd([[0, 1], [2, 5], []])), [1]); // 3 x 6 pontos
  assert.deepEqual(P.losers(fakeEnd([[0, 2], [1, 4], [3]])), [0, 1]); // 2 cartas, 4 pontos cada
});

test('Pontos de Pato: pontos primeiro, cartas no desempate', () => {
  assert.deepEqual(P.losers(fakeEnd([[0, 3, 6], [2, 5], []], { pontos: true })), [1]); // 3 pts x 6 pts
  assert.deepEqual(P.losers(fakeEnd([[0, 1, 8], [2, 5], []], { pontos: true })), [0]); // 6 pts empate → 3 cartas
  assert.deepEqual(P.losers(fakeEnd([[2], [5], []], { pontos: true })), [0, 1]);
});

test('Dobrei! cancela pontos (mínimo 0) e combina com Pontos de Pato', () => {
  const s = fakeEnd([[2, 5], [1, 4, 0], []], { pontos: true, dobrei: true }, [3, 0, 0]);
  assert.equal(P.netPoints(s, 0), 3); assert.equal(P.netPoints(s, 1), 5);
  assert.deepEqual(P.losers(s), [1]);
  const z = fakeEnd([[0], [], []], { dobrei: true }, [5, 0, 0]);
  assert.equal(P.netPoints(z, 0), 0);
});

test('Dobrei!: palpite ≥ 2× o anterior ganha bônus provisório, confirmado se não for derrubado', () => {
  let s = P.choose(start({ modules: { dobrei: true } }), 0); const a = ans(s); // a = 10
  s = P.bid(s, 3); s = P.bid(s, 6); // 6 ≥ 2×3 → bônus provisório de J2
  assert.equal(s.bids[1].dobrei, true);
  s = P.bid(s, 7); // não é dobro
  assert.equal(s.bids[2].dobrei, false);
  s = P.challenge(s); // 7 ≤ 10, J1 (desafiante) leva
  assert.deepEqual(s.dobrei, [0, 1, 0]);
  assert.ok(a >= 7);
});

test('Dobrei!: bônus revogado quando o palpite dobrado é contestado e está errado', () => {
  let s = P.choose(start({ modules: { dobrei: true } }), 0); const a = ans(s);
  s = P.bid(s, a); s = P.bid(s, a * 2); s = P.challenge(s);
  assert.equal(s.result.outcome, 'palpite-alto');
  assert.deepEqual(s.dobrei, [0, 0, 0]);
  assert.equal(s.result.dobreiPerdido, 1);
});

test('Dobrei!: anterior zero não concede bônus (decisão D3) e módulo desligado não concede', () => {
  let s = P.choose(start({ modules: { dobrei: true } }), 0);
  s = P.bid(s, 0); s = P.bid(s, 5);
  assert.equal(s.bids[1].dobrei, false);
  let t = P.choose(start(), 0); t = P.bid(t, 2); t = P.bid(t, 9);
  assert.equal(t.bids[1].dobrei, false);
});

test('Na Mosca! certo: ninguém leva a carta; vai para o descarte', () => {
  let s = P.choose(start({ modules: { mosca: true } }), 0); const a = ans(s);
  s = P.bid(s, a); s = P.challenge(s, 'mosca');
  assert.equal(s.result.outcome, 'mosca-acerto');
  assert.equal(s.collections.flat().length, 0); assert.equal(s.discard.length, 1);
  assert.ok(P.checkPartition(s));
  s = P.next(s); assert.equal(s.phase, 'choose'); assert.equal(s.turn, 1);
});

test('Na Mosca! errado: quem gritou leva o monte inteiro e perde imediatamente', () => {
  let s = P.choose(start({ modules: { mosca: true } }), 0); const a = ans(s);
  s = P.bid(s, a - 1); s = P.challenge(s, 'mosca');
  assert.equal(s.result.outcome, 'mosca-erro');
  assert.equal(s.collections[1].length, 20); assert.equal(s.monte.length, 0);
  assert.ok(P.checkPartition(s));
  s = P.next(s);
  assert.equal(s.phase, 'end'); assert.deepEqual(s.end.losers, [1]);
});

test('Na Mosca! exige módulo ligado', () => {
  let s = P.bid(P.choose(start(), 0), 1);
  assert.throws(() => P.challenge(s, 'mosca'), /desligado/);
});

test('Quer Apostar?: aposta mantida → perdedor leva a carta atual e a próxima do monte', () => {
  let s = P.choose(start({ modules: { aposta: true } }), 0); const a = ans(s);
  const top = s.monte[0];
  s = P.bid(s, a + 3); s = P.challenge(s);
  assert.equal(s.phase, 'bet-offer');
  s = P.offerBet(s, true); s = P.answerBet(s, true);
  assert.equal(s.collections[0].length, 2); assert.equal(s.collections[0][1], top);
  assert.ok(P.checkPartition(s));
  s = P.next(s); assert.equal(s.round, 2, 'a carta extra não conta como rodada');
});

test('Quer Apostar?: recuar obriga palpite maior de quem contestou', () => {
  let s = P.choose(start({ modules: { aposta: true } }), 0);
  s = P.bid(s, 5); s = P.challenge(s); s = P.offerBet(s, true); s = P.answerBet(s, false);
  assert.equal(s.phase, 'bid'); assert.equal(s.turn, 1); assert.equal(s.mustBid, true);
  assert.throws(() => P.challenge(s), /precisa dar um palpite/);
  assert.throws(() => P.bid(s, 5), RegraError);
  s = P.bid(s, 6); assert.equal(s.turn, 2); assert.equal(s.collections.flat().length, 0);
});

test('Quer Apostar?: sem proposta, resolve normalmente; monte vazio leva só a carta atual', () => {
  let s = P.choose(start({ modules: { aposta: true } }), 0);
  s = P.bid(s, 1); s = P.challenge(s); s = P.offerBet(s, false);
  assert.equal(s.collections[1].length, 1);
  let t = P.choose(P.setup({ players: names(2), rounds: 10, deckSize: 10, modules: { aposta: true }, starter: 0 }, mk(10), 3), 0);
  t.monte = []; t = P.bid(t, 99999); t = P.challenge(t); t = P.offerBet(t, true); t = P.answerBet(t, true);
  assert.equal(t.collections[0].length, 1); assert.equal(t.result.betShort, true);
});

test('modo mesa: registra último palpite e permite informar quem contestou', () => {
  assert.throws(() => P.mesa(P.choose(start({ mode: 'mesa', modules: { dobrei: true } }), 0), { bidder: 2, value: 9 }), /Dobrei/);
  assert.throws(() => P.mesa(P.choose(start(), 0), { bidder: 2, value: 9 }), /modo mesa/);
  let s = P.choose(start({ mode: 'mesa' }), 0); const a = ans(s);
  assert.throws(() => P.mesa(s, { bidder: 2, value: 9, previous: 3, previousBidder: -1 }), /inválida/);
  s = P.mesa(s, { bidder: 2, value: a + 1, previous: Math.floor((a + 1) / 2) });
  assert.equal(s.bids.length, 2);
  assert.throws(() => P.challenge(s, 'nem', 7), /Escolha quem contestou/);
  assert.throws(() => P.challenge(s, 'nem', 2), /próprio palpite/);
  s = P.challenge(s, 'nem', 1);
  assert.deepEqual(s.collections[2].length, 1); assert.equal(s.starter, 1);
});

test('modo assistido não aceita desafiante fora da vez', () => {
  const s = P.bid(P.choose(start(), 0), 1);
  assert.throws(() => P.challenge(s, 'nem', 2), /pessoa da vez/);
});

test('estado é JSON puro e as ações não mutam o estado anterior (restauração)', () => {
  const s0 = P.bid(P.choose(start({ modules: { aposta: true } }), 0), 3);
  const snap = JSON.stringify(s0);
  const s1 = P.challenge(s0);
  assert.equal(JSON.stringify(s0), snap);
  const restored = JSON.parse(JSON.stringify(s1));
  assert.equal(restored.phase, 'bet-offer');
  assert.equal(P.offerBet(restored, false).phase, 'reveal');
});

test('propriedade: 300 partidas aleatórias com todos os módulos preservam a partição e terminam', () => {
  for (let seed = 0; seed < 300; seed++) {
    let r = seed * 7919 + 1; const rnd = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648);
    const n = 2 + (seed % 9);
    let s = P.setup({ players: names(n), modules: { pontos: seed % 2 === 0, aposta: true, dobrei: true, mosca: seed % 3 === 0 } }, mk(40), seed);
    let guard = 0;
    while (s.phase !== 'end' && guard++ < 500) {
      if (s.phase === 'choose') s = P.choose(s, Math.floor(rnd() * 6));
      else if (s.phase === 'bid') {
        const last = P.lastBid(s), a = ans(s);
        const x = rnd();
        if (last && !s.mustBid && x < 0.35) s = P.challenge(s, s.modules.mosca && x < 0.03 ? 'mosca' : 'nem');
        else s = P.bid(s, (last ? last.value : 0) + 1 + Math.floor(rnd() * (x < 0.2 ? last?.value + 3 || 5 : a / 4 + 1)));
      } else if (s.phase === 'bet-offer') s = P.offerBet(s, rnd() < 0.5);
      else if (s.phase === 'bet-choice') s = P.answerBet(s, rnd() < 0.6);
      else if (s.phase === 'reveal') s = P.next(s);
      assert.ok(P.checkPartition(s), `partição quebrada seed ${seed}`);
    }
    assert.equal(s.phase, 'end', `não terminou seed ${seed}`);
    assert.ok(s.end.losers.length >= 1 && s.end.losers.length <= n);
    assert.ok(s.round <= 10);
  }
});
