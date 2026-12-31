import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../../app/src/games/cidade/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const setup = (n, seed = 6, cfg = {}) => c.setup(
  Array.from({ length: n }, (_, i) => 'P' + i), { ...c.defaultConfig(n), ...cfg }, seed);

function night(n, cfg) {
  let s = setup(n, 6, cfg);
  while (s.phase === 'reveal') s = c.revealed(s);
  return s;
}

function simulate(n, seed) {
  let s = setup(n, seed);
  const roles = [...s.roles];
  assert.equal(roles.filter(r => r === 'assassino').length, n === 4 ? 1 : 4);
  for (let step = 0; s.phase !== 'end'; step++) {
    assert.ok(step < 12 * n);
    const before = structuredClone(s);
    const alive = c.living(s);
    let next;
    switch (s.phase) {
      case 'reveal': next = c.revealed(s); break;
      case 'night': {
        const { role, active } = c.currentStep(s);
        const targets = c.validTargets(s, role);
        assert.ok(targets.every(i => alive.includes(i)));
        next = active ? c.nightAction(s, targets[role === 'anjo' ? targets.length - 1 : 0]) : c.skipStep(s);
        break;
      }
      case 'morning': next = c.toDay(s); break;
      case 'day': next = c.voteCounts(s, { [alive.at(-1)]: 1 }); break;
      case 'verdict': next = c.toNight(s); break;
      default: assert.fail(s.phase);
    }
    assert.deepEqual(s, before);
    s = JSON.parse(JSON.stringify(next));
    assert.deepEqual(s, next);
    assert.deepEqual(s.roles, roles);
    const live = c.living(s);
    assert.ok(live.every(i => alive.includes(i)));
    assert.ok(alive.length - live.length <= 1);
    const k = live.filter(i => roles[i] === 'assassino').length;
    assert.equal(s.winner, !k ? 'cidade' : 2 * k >= live.length ? 'crime' : null);
    assert.equal(s.phase === 'end', !!s.winner);
  }
  assert.equal(s.publicLog.filter(x => x.type === 'fim').length, 1);
  return s;
}

for (const n of [4, 30]) test('Cidade: invariantes e reprodução com ' + n, () => {
  for (const seed of [0, 6, 4294967295]) assert.deepEqual(simulate(n, seed), simulate(n, seed));
});

test('Cidade: anjo se salva e não pode repetir na noite seguinte', () => {
  let s = night(5);
  const a = s.roles.indexOf('anjo');
  const k = s.roles.indexOf('assassino');
  s = c.nightAction(c.nightAction(c.nightAction(s, a), a), k);
  assert.equal(s.morning.saved, true);
  assert.deepEqual(s.morning.deaths, []);
  assert.deepEqual(s.lastSecret, { investigated: k, isKiller: true });
  s = c.nightAction(c.toNight(c.vote(c.toDay(s), [])), a);
  assert.throws(() => c.nightAction(s, a), RegraError);
});

test('Cidade: morto não vota, não recebe voto nem investigação', () => {
  let s = night(6, { anjo: false });
  const dead = s.roles.indexOf('cidadao');
  const k = s.roles.indexOf('assassino');
  s = c.toDay(c.nightAction(c.nightAction(s, dead), k));
  assert.throws(() => c.vote(s, { [dead]: k }), RegraError);
  assert.throws(() => c.vote(s, { [k]: dead }), RegraError);
  s = c.nightAction(c.toNight(c.vote(s, [])), s.roles.lastIndexOf('cidadao'));
  assert.throws(() => c.nightAction(s, dead), RegraError);
});

function tied() {
  const s = night(4, { tie: 'revotar' });
  const day = c.toDay(c.nightAction(s, s.roles.indexOf('cidadao')));
  const [a, b, other] = c.living(day);
  const votes = { [a]: b, [b]: a };
  return { s: c.vote(day, votes), votes, a, b, other };
}

test('Cidade: segundo empate encerra a votação sem eliminar', () => {
  const { s, votes } = tied();
  const r = c.vote(s, votes);
  assert.equal(r.phase, 'verdict');
  assert.equal(r.verdict.out, null);
  assert.deepEqual(r.alive, s.alive);
  assert.equal(r.revote, null);
});

test('Cidade: revotação rejeita terceiro mesmo em novo empate', () => {
  const { s, a, b, other } = tied();
  assert.throws(() => c.vote(s, { [a]: other, [b]: a }), RegraError);
});

test('Cidade: contagem não admite unanimidade com autovoto proibido', () => {
  const { s, a } = tied();
  assert.throws(() => c.voteCounts(s, { [a]: c.living(s).length }), RegraError);
});

test('Cidade: na fronteira de paridade só um lado vence', () => {
  const s = night(4);
  const day = c.toDay(c.nightAction(s, s.roles.indexOf('cidadao')));
  for (const i of c.living(day)) {
    const end = c.voteCounts(day, { [i]: 1 });
    assert.equal(end.winner, s.roles[i] === 'assassino' ? 'cidade' : 'crime');
    assert.throws(() => c.toNight(end), RegraError);
  }
});
