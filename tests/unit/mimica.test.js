import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../app/src/games/mimica/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const CARDS = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, texto: `Carta ${i}`, categoria: 'acoes', pontos: 1 + (i % 3) }));
const DES = [{ id: 'd1', texto: 'Câmera lenta', requer: [] }, { id: 'd2', texto: 'Em dupla', requer: ['dupla'] }];
const T2 = [{ name: 'A', members: ['a1', 'a2'] }, { name: 'B', members: ['b1', 'b2', 'b3'] }];
const go = (s, t = 0) => M.startTurn(s, t);

test('configuração: 2–4 equipes, membros mínimos, sem pessoa repetida', () => {
  assert.throws(() => M.setup([T2[0]], {}, CARDS, DES, 1), RegraError);
  assert.throws(() => M.setup([...T2, ...T2.map((t, i) => ({ ...t, members: [`x${i}`, `y${i}`] })), { members: ['z', 'w'] }], {}, CARDS, DES, 1), /2 a 4/);
  assert.throws(() => M.setup([{ members: ['a'] }, { members: ['b', 'c'] }], {}, CARDS, DES, 1), /pelo menos 2/);
  assert.throws(() => M.setup([{ members: ['a', 'b'] }, { members: ['A', 'c'] }], {}, CARDS, DES, 1), /uma equipe/);
  assert.throws(() => M.setup(T2, { mode: 'duplas' }, CARDS, DES, 1), /pelo menos 3/);
  assert.throws(() => M.setup(T2, { seconds: 50 }, CARDS, DES, 1), /Tempo/);
});

test('clássico: acerto pontua os pontos da carta e encerra o turno', () => {
  let s = go(M.setup(T2, {}, CARDS, DES, 2));
  const pts = s.cards[s.card].pontos;
  s = M.hit(s, 1000);
  assert.equal(s.phase, 'turn-end'); assert.equal(s.scores[0], pts); assert.equal(s.hits[0], 1);
});

test('nenhum ponto depois do prazo', () => {
  let s = go(M.setup(T2, { seconds: 30 }, CARDS, DES, 3));
  s = M.hit(s, 30_000);
  assert.equal(s.scores[0], 0); assert.equal(s.log[0].cards[0].result, 'tempo');
  let t = go(M.setup(T2, { seconds: 30 }, CARDS, DES, 3));
  assert.equal(M.expire(t, 29_999).phase, 'play');
  assert.equal(M.expire(t, 30_000).phase, 'turn-end');
});

test('pausa congela o tempo e impede marcar', () => {
  let s = go(M.setup(T2, { seconds: 30 }, CARDS, DES, 4));
  s = M.pause(s, 10_000);
  assert.throws(() => M.hit(s, 11_000), /Retome/);
  assert.equal(M.remaining(s, 999_999), 20_000);
  s = M.resume(s, 100_000);
  assert.equal(s.deadline, 120_000);
  assert.equal(M.hit(s, 119_000).hits[0], 1);
});

test('passes limitados por turno; passe troca a carta', () => {
  let s = go(M.setup(T2, { passes: 1 }, CARDS, DES, 5));
  const first = s.card; s = M.pass(s, 1);
  assert.notEqual(s.card, first); assert.equal(s.passesLeft, 0);
  assert.throws(() => M.pass(s, 2), /Sem passes/);
  let z = go(M.setup(T2, { passes: null }, CARDS, DES, 5));
  for (let k = 0; k < 10; k++) z = M.pass(z, k);
  assert.equal(z.phase, 'play');
});

test('relâmpago: várias cartas no mesmo prazo', () => {
  let s = go(M.setup(T2, { mode: 'relampago' }, CARDS, DES, 6));
  let total = 0;
  for (let k = 0; k < 4; k++) { total += s.cards[s.card].pontos; s = M.hit(s, k * 1000); }
  assert.equal(s.phase, 'play'); assert.equal(s.scores[0], total); assert.equal(s.hits[0], 4);
  s = M.expire(s, 60_000);
  assert.equal(s.log[0].cards.length, 5);
});

test('malucando: desafio sorteado vale +1', () => {
  let s = go(M.setup(T2, { mode: 'malucando' }, CARDS, DES, 7));
  assert.ok(s.challenge);
  const pts = s.cards[s.card].pontos; s = M.hit(s, 1);
  assert.equal(s.scores[0], pts + 1);
});

test('duplas: dois intérpretes que giram dentro da equipe', () => {
  const T = [{ members: ['a', 'b', 'c'] }, { members: ['d', 'e', 'f'] }];
  let s = M.setup(T, { mode: 'duplas' }, CARDS, DES, 8);
  assert.deepEqual(M.actors(s), ['a', 'b']);
  s = M.nextTurn(M.giveUp(go(s))); s = M.nextTurn(M.giveUp(go(s)));
  assert.deepEqual(M.actors(s), ['c', 'a']);
});

test('rodadas: todas as equipes jogam o mesmo número de turnos; intérprete gira', () => {
  const T3 = [...T2, { name: 'C', members: ['c1', 'c2'] }];
  let s = M.setup(T3, { rounds: 2 }, CARDS, DES, 9);
  const seen = [];
  while (s.phase !== 'end') { seen.push([M.teamOf(s), M.actors(s)[0]]); s = M.nextTurn(M.hit(go(s), 1)); }
  assert.equal(seen.length, 6); assert.deepEqual(s.played, [2, 2, 2]);
  assert.deepEqual(seen.filter(([t]) => t === 1).map(([, a]) => a), ['b1', 'b2']);
});

test('empate: maior pontuação, depois acertos, persistindo → vitória dividida', () => {
  let s = M.setup(T2, { rounds: 1 }, CARDS.map((c) => ({ ...c, pontos: 2 })), DES, 10);
  s = M.nextTurn(M.hit(go(s), 1)); s = M.nextTurn(M.hit(go(s), 1));
  assert.equal(s.phase, 'end'); assert.deepEqual(s.end.winners, [0, 1]);
});

test('tabuleiro: chegada termina só ao fim da rodada (justiça)', () => {
  let s = M.setup(T2, { goal: 'tabuleiro', boardSize: 16, mode: 'relampago' }, CARDS.map((c) => ({ ...c, pontos: 3 })), DES, 11);
  s = go(s); for (let k = 0; k < 6; k++) s = M.hit(s, k); s = M.expire(s, 99_999);
  assert.equal(s.pos[0], 16);
  s = M.nextTurn(s); assert.equal(s.phase, 'ready');
  s = M.nextTurn(M.expire(go(s), 99_999));
  assert.equal(s.phase, 'end'); assert.deepEqual(s.end.winners, [0]);
});

test('correção do último turno ajusta placar e tabuleiro', () => {
  let s = M.hit(go(M.setup(T2, { goal: 'tabuleiro' }, CARDS, DES, 12)), 1);
  const pts = s.scores[0];
  s = M.toggleLast(s, 0);
  assert.equal(s.scores[0], 0); assert.equal(s.pos[0], 0);
  s = M.toggleLast(s, 0);
  assert.equal(s.scores[0], pts); assert.equal(s.pos[0], pts);
});

test('baralho esgotado: recicla não acertadas; sem nada, encerra', () => {
  const few = CARDS.slice(0, 5);
  let s = go(M.setup(T2, { passes: null, rounds: 20 }, few, DES, 13));
  for (let k = 0; k < 7; k++) s = M.pass(s, k);
  assert.equal(s.phase, 'play'); assert.ok(s.recycled >= 1);
  let t = M.setup(T2, { rounds: 20 }, few, DES, 13);
  for (let k = 0; k < 10 && t.phase !== 'end'; k++) { t = go(t); if (t.phase === 'play') t = M.nextTurn(M.hit(t, 1)); }
  assert.equal(t.phase, 'end'); assert.equal(t.end.why, 'baralho');
});

test('conservação: cada carta está no monte, em jogo ou no descarte, uma vez só', () => {
  let s = M.setup(T2, { mode: 'relampago', passes: 2 }, CARDS, DES, 14);
  for (let turn = 0; turn < 6; turn++) {
    s = go(s, turn * 1e6);
    for (let k = 0; k < 8 && s.phase === 'play'; k++) s = k % 3 ? M.hit(s, turn * 1e6 + k) : (s.passesLeft ? M.pass(s, turn * 1e6 + k) : M.hit(s, turn * 1e6 + k));
    if (s.phase === 'play') s = M.expire(s, turn * 1e6 + 1e5);
    const ids = [...s.deck, ...s.discard.map((d) => d.id), ...(s.card ? [s.card] : [])];
    assert.equal(ids.length, new Set(ids).size); assert.equal(ids.length, CARDS.length);
    s = M.nextTurn(s);
    if (s.phase === 'end') break;
  }
});

test('cooperativo: meta de acertos', () => {
  let s = M.setup([{ name: 'Mesa', members: ['a', 'b', 'c'] }], { mode: 'coop', rounds: 1, seconds: 60 }, CARDS, DES, 15);
  assert.equal(s.cfg.coopGoal, 3);
  s = M.nextTurn(M.hit(go(s), 1));
  assert.equal(s.phase, 'end'); assert.equal(s.end.won, false);
  assert.throws(() => M.setup(T2, { mode: 'coop' }, CARDS, DES, 1), /única/);
});

test('encerrar só no fim de rodada; sorteio equilibrado', () => {
  let s = M.nextTurn(M.giveUp(go(M.setup(T2, {}, CARDS, DES, 16))));
  assert.throws(() => M.stop(s), /rodada/);
  const teams = M.splitTeams(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 3, { seed: 3 });
  assert.deepEqual(teams.map((t) => t.members.length).sort(), [2, 2, 3]);
  assert.equal(new Set(teams.flatMap((t) => t.members)).size, 7);
});
