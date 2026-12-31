import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../../app/src/games/onde/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const LOC = Array.from({ length: 20 }, (_, i) => ({ id: `loc-${i}`, nome: `Local ${i}`, funcoes: Array.from({ length: 8 }, (_, k) => `F${i}-${k}`) }));
const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const dealt = (s, now = 0) => { while (s.phase === 'pass') s = O.revealed(s, now); return s; };

test('configuração: 3–12 pessoas, 2 espiões só com 7+, tempos válidos', () => {
  assert.throws(() => O.setup(names(2), {}, LOC, 1), RegraError);
  assert.throws(() => O.setup(names(13), {}, LOC, 1), RegraError);
  assert.throws(() => O.setup(names(6), { spies: 2 }, LOC, 1), /7 pessoas/);
  assert.throws(() => O.setup(names(5), { minutes: 7 }, LOC, 1), /Tempo/);
  assert.equal(O.setup(names(8), { spies: 2 }, LOC, 1).deal.spies.length, 2);
});

test('cartas: espião não vê o local; demais veem o mesmo local com funções', () => {
  const s = O.setup(names(6), {}, LOC, 3);
  const spy = s.deal.spies[0];
  assert.deepEqual(O.secretFor(s, spy), { spy: true });
  const others = s.players.map((_, i) => i).filter((i) => i !== spy).map((i) => O.secretFor(s, i));
  assert.equal(new Set(others.map((o) => o.local)).size, 1);
  assert.ok(others.every((o) => o.funcao && !o.spy));
});

test('multi-celular: dealFor depende só de semente, rodada, nº de pessoas e locais', () => {
  const a = O.dealFor(99, 2, 7, LOC), b = O.dealFor(99, 2, 7, LOC);
  assert.deepEqual(a, b);
  assert.notDeepEqual(O.dealFor(99, 3, 7, LOC), a);
});

test('tempo real: fim do prazo abre a rodada final; pausa congela', () => {
  let s = dealt(O.setup(names(4), { minutes: 6 }, LOC, 4), 0);
  assert.equal(s.deadline, 360_000);
  assert.equal(O.timeUp(s, 100).phase, 'ask');
  s = O.pause(s, 60_000); assert.equal(O.remaining(s, 999_999), 300_000);
  s = O.resume(s, 100_000); assert.equal(s.deadline, 400_000);
  assert.equal(O.timeUp(s, 400_000).phase, 'final');
});

test('acusação unânime do espião: cidade vence (+1 cada, +1 extra para quem acusou)', () => {
  let s = dealt(O.setup(names(5), { rounds: 1 }, LOC, 5));
  const spy = s.deal.spies[0], accuser = (spy + 1) % 5;
  s = O.voteResult(O.accuse(s, accuser, spy, 1000), true);
  assert.equal(s.outcome.result, 'pego');
  assert.equal(s.scores[accuser], 2); assert.equal(s.scores[spy], 0);
  assert.equal(s.scores.reduce((a, b) => a + b), 5);
});

test('acusar inocente: espião +4; votação não unânime retoma o tempo; cada um acusa uma vez', () => {
  let s = dealt(O.setup(names(5), {}, LOC, 6));
  const spy = s.deal.spies[0], inn = (spy + 1) % 5, acc = (spy + 2) % 5;
  const t = O.voteResult(O.accuse(s, acc, inn, 1000), true);
  assert.equal(t.outcome.result, 'inocente'); assert.equal(t.scores[spy], 4);
  let u = O.voteResult(O.accuse(s, acc, inn, 1000), false);
  assert.equal(u.phase, 'ask'); assert.notEqual(u.pausedLeft, null);
  assert.throws(() => O.accuse(u, acc, spy, 2000), /uma acusação/);
  assert.throws(() => O.accuse(u, inn, inn, 2000), /si mesmo/);
});

test('espião chuta o local: certo +4, errado cidade vence; só o espião pode chutar', () => {
  let s = dealt(O.setup(names(4), {}, LOC, 7));
  const spy = s.deal.spies[0];
  assert.throws(() => O.spyGuess(s, (spy + 1) % 4, s.deal.locId), /Só o espião/);
  assert.equal(O.spyGuess(s, spy, s.deal.locId).scores[spy], 4);
  const wrong = LOC.find((l) => l.id !== s.deal.locId).id;
  const w = O.spyGuess(s, spy, wrong);
  assert.equal(w.outcome.result, 'errou'); assert.equal(w.scores[spy], 0);
});

test('rodada final: ninguém consegue acusar → espião escapa (+2); várias rodadas e vencedor', () => {
  let s = dealt(O.setup(names(3), { rounds: 2 }, LOC, 8), 0);
  s = O.timeUp(s, 10 ** 9);
  for (let k = 0; k < 3; k++) s = O.skipFinal(s);
  assert.equal(s.outcome.result, 'escapou'); assert.equal(s.scores[s.deal.spies[0]], 2);
  s = O.nextRound(s); assert.equal(s.round, 2); assert.equal(s.phase, 'pass');
  s = dealt(s, 0); s = O.timeUp(s, 10 ** 9);
  const spy = s.deal.spies[0];
  if (O.finalAccuser(s) === spy) s = O.skipFinal(s); // o espião passa a vez; a próxima pessoa acusa
  s = O.voteResult(O.accuse(s, O.finalAccuser(s), spy), true);
  s = O.nextRound(s);
  assert.equal(s.phase, 'end'); assert.ok(s.end.winners.length >= 1);
});
