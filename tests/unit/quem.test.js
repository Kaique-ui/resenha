import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as Q from '../../app/src/games/quem/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const dir = new URL('../../app/content/quem/', import.meta.url);
const IDS = readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(readFileSync(new URL(f, dir))).identidades);
const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const T0 = 1_000_000;

test('conteúdo carregado (≥ 400 identidades)', () => assert.ok(IDS.length >= 400));

test('configuração inválida', () => {
  assert.throws(() => Q.setup({ players: ['A'] }, IDS, 1), RegraError);
  assert.throws(() => Q.setup({ players: names(21) }, IDS, 1), RegraError);
  assert.throws(() => Q.setup({ mode: 'tempo', players: names(3), seconds: 45 }, IDS, 1), /30, 60, 90 ou 120/);
  assert.throws(() => Q.setup({ mode: 'equipes', players: names(3) }, IDS, 1), /Equipes/);
});

test('clássico: sem cronômetro por padrão; "não" passa a vez; acerto registra ordem', () => {
  let s = Q.setup({ players: names(3) }, IDS, 5);
  assert.equal(s.config.seconds, null);
  assert.equal(new Set(s.assigned).size, 3, 'identidades distintas');
  s = Q.begin(s, T0); assert.equal(s.deadline, null);
  assert.equal(s.current, s.assigned[0]);
  s = Q.answer(s, 'sim', T0); s = Q.answer(s, 'naosei', T0); assert.equal(s.phase, 'play');
  s = Q.answer(s, 'nao', T0); assert.equal(s.phase, 'turn-end'); assert.equal(s.actor, 1);
  s = Q.begin(Q.ready(s), T0); assert.equal(s.current, s.assigned[1]);
  s = Q.guess(s, true, T0); assert.deepEqual(s.finishOrder, [1]); assert.equal(s.actor, 2);
  s = Q.begin(Q.ready(s), T0); s = Q.guess(s, false, T0); assert.equal(s.actor, 0, 'palpite errado passa a vez');
  s = Q.begin(Q.ready(s), T0); s = Q.giveUp(s); assert.equal(s.actor, 2, 'pula quem já terminou');
  s = Q.begin(Q.ready(s), T0); s = Q.guess(s, true, T0);
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.end.winners, [1]);
  assert.deepEqual(s.end.ranking, [[1], [2], [0]]);
});

test('clássico: limite de perguntas passa a vez; tempo opcional expira por prazo real', () => {
  let s = Q.begin(Q.setup({ players: names(2), maxQuestions: 2 }, IDS, 1), T0);
  s = Q.answer(s, 'sim', T0); s = Q.answer(s, 'sim', T0);
  assert.equal(s.phase, 'turn-end');
  let t = Q.begin(Q.setup({ players: names(2), seconds: 30 }, IDS, 1), T0);
  assert.equal(Q.remaining(t, T0 + 10_000), 20_000);
  t = Q.tick(t, T0 + 30_000); assert.equal(t.phase, 'turn-end'); assert.equal(t.actor, 1);
});

test('tempo: acertos pontuam 2 (1 com dica), pulos limitados, fim de tempo encerra turno', () => {
  let s = Q.setup({ mode: 'tempo', players: names(2), seconds: 60, rounds: 1, passes: 1 }, IDS, 3);
  s = Q.begin(s, T0);
  s = Q.guess(s, true, T0 + 1000); assert.equal(s.scores[0], 2);
  s = Q.hint(s); s = Q.guess(s, true, T0 + 2000); assert.equal(s.scores[0], 3);
  s = Q.skip(s, T0 + 3000); assert.throws(() => Q.skip(s, T0 + 3500), /Sem pulos/);
  s = Q.guess(s, false, T0 + 4000); assert.equal(s.phase, 'play', 'palpite errado segue tentando');
  s = Q.guess(s, true, T0 + 61_000); assert.equal(s.phase, 'turn-end', 'acerto após o prazo não conta');
  assert.equal(s.scores[0], 3);
  s = Q.begin(Q.ready(s), T0 + 70_000); assert.equal(s.actor, 1);
  s = Q.tick(s, T0 + 131_000); assert.equal(s.phase, 'end');
  assert.deepEqual(s.end.winners, [0]);
});

test('pausa congela o prazo (aba oculta / suspensão)', () => {
  let s = Q.begin(Q.setup({ mode: 'tempo', players: names(2), seconds: 30 }, IDS, 1), T0);
  s = Q.pause(s, T0 + 10_000);
  assert.equal(Q.tick(s, T0 + 999_000).phase, 'play');
  s = Q.resume(s, T0 + 500_000);
  assert.equal(Q.remaining(s, T0 + 500_000), 20_000);
});

test('empate em pontos → vitória compartilhada', () => {
  let s = Q.setup({ mode: 'tempo', players: names(2), seconds: 30, rounds: 1 }, IDS, 2);
  s = Q.begin(s, T0); s = Q.guess(s, true, T0); s = Q.tick(s, T0 + 30_000);
  s = Q.begin(Q.ready(s), T0 + 40_000); s = Q.guess(s, true, T0 + 40_000); s = Q.tick(s, T0 + 70_000);
  assert.deepEqual(s.end.winners, [0, 1]);
});

test('equipes: alterna equipes e revezamento dentro da equipe; pontua por equipe', () => {
  let s = Q.setup({ mode: 'equipes', players: names(5), seconds: 30, rounds: 1 }, IDS, 4);
  assert.deepEqual(s.teams, [[0, 2, 4], [1, 3]]);
  const actors = [];
  while (s.phase !== 'end') { s = Q.begin(s.phase === 'turn-end' ? Q.ready(s) : s, T0); actors.push(s.actor); s = Q.guess(s, true, T0); s = Q.tick(s, T0 + 30_000); }
  assert.deepEqual(actors, [0, 1, 2, 3, 4, 1]);
  assert.equal(s.scores[0], 6); assert.equal(s.scores[1], 6);
});

test('cooperativo: placar único e meta', () => {
  let s = Q.setup({ mode: 'coop', players: names(2), seconds: 30, rounds: 1, goal: 3 }, IDS, 4);
  s = Q.begin(s, T0); s = Q.guess(s, true, T0); s = Q.guess(s, true, T0); s = Q.tick(s, T0 + 30_000);
  s = Q.begin(Q.ready(s), T0); s = Q.tick(s, T0 + 30_000);
  assert.equal(s.phase, 'end'); assert.equal(s.end.total, 4); assert.equal(s.end.win, true);
});

test('livre: cada pessoa vê só as identidades dos outros; termina quando todos acabam', () => {
  let s = Q.setup({ mode: 'livre', players: names(3) }, IDS, 9);
  const v = Q.othersFor(s, 1);
  assert.deepEqual(v.map((x) => x.i), [0, 2]);
  assert.ok(!v.some((x) => x.nome === s.catalog[s.assigned[1]].nome));
  for (let i = 0; i < 3; i++) s = Q.distributed(s);
  assert.equal(s.phase, 'free');
  s = Q.markFree(s, 2, 'acerto'); s = Q.markFree(s, 0, 'desistiu');
  assert.throws(() => Q.markFree(s, 2, 'acerto'), /já terminou/);
  s = Q.markFree(s, 1, 'acerto');
  assert.equal(s.phase, 'end'); assert.deepEqual(s.end.ranking, [[2], [1], [0]]);
});

test('sem repetição de identidades na sessão (exclusão) e determinismo por semente', () => {
  const a = Q.setup({ players: names(4) }, IDS, 77), b = Q.setup({ players: names(4) }, IDS, 77);
  assert.deepEqual(a.assigned, b.assigned);
  const c = Q.setup({ players: names(4) }, IDS, 77, a.used);
  assert.ok(!c.assigned.some((id) => a.used.includes(id)));
  let s = Q.setup({ mode: 'tempo', players: names(2), seconds: 30, rounds: 5, passes: null }, IDS, 1);
  s = Q.begin(s, T0); for (let i = 0; i < 50; i++) s = Q.skip(s, T0);
  assert.equal(new Set(s.used).size, s.used.length);
});

test('estado serializável e ações não mutam o anterior', () => {
  const s0 = Q.begin(Q.setup({ players: names(3) }, IDS, 1), T0);
  const snap = JSON.stringify(s0); Q.answer(s0, 'nao', T0);
  assert.equal(JSON.stringify(s0), snap);
});
