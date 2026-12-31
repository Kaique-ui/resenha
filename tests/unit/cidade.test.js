import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../app/src/games/cidade/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const idx = (s, role) => s.roles.map((r, i) => (r === role ? i : -1)).filter((i) => i >= 0);
const allRevealed = (s) => { while (s.phase === 'reveal') s = C.revealed(s); return s; };

test('validação e sugestões de equilíbrio', () => {
  assert.equal(C.suggestKillers(5), 1); assert.equal(C.suggestKillers(9), 2); assert.equal(C.suggestKillers(14), 3); assert.equal(C.suggestKillers(20), 4);
  assert.ok(C.validate(3, C.defaultConfig(3)).errs.length);
  assert.ok(C.validate(6, { ...C.defaultConfig(6), killers: 3 }).errs.length);
  assert.ok(C.validate(9, { ...C.defaultConfig(9), killers: 3 }).warns.length);
  assert.equal(C.validate(8, C.defaultConfig(8)).errs.length, 0);
  assert.throws(() => C.setup(['a', 'A', 'b', 'c', 'd'], C.defaultConfig(5), 1), RegraError);
});

test('distribuição: papéis corretos e assassinos se conhecem', () => {
  const s = C.setup(names(9), C.defaultConfig(9), 3);
  assert.equal(idx(s, 'assassino').length, 2); assert.equal(idx(s, 'detetive').length, 1); assert.equal(idx(s, 'anjo').length, 1);
  const [k1, k2] = idx(s, 'assassino');
  assert.deepEqual(C.roleCard(s, k1).partners, [s.players[k2]]);
  assert.deepEqual(C.roleCard(s, idx(s, 'cidadao')[0]).partners, []);
});

test('noite: ordem assassino → anjo → detetive; anjo salva; detetive recebe resposta privada', () => {
  let s = allRevealed(C.setup(names(6), C.defaultConfig(6), 11));
  const [k] = idx(s, 'assassino'), [a] = idx(s, 'anjo'), [d] = idx(s, 'detetive');
  const victim = idx(s, 'cidadao')[0];
  assert.deepEqual(s.steps.map((x) => x.role), ['assassino', 'anjo', 'detetive']);
  assert.throws(() => C.nightAction(s, k), /inválida/, 'assassino não mira assassino');
  s = C.nightAction(s, victim); s = C.nightAction(s, victim); s = C.nightAction(s, k);
  assert.deepEqual(s.lastSecret, { investigated: k, isKiller: true });
  assert.equal(s.phase, 'morning'); assert.deepEqual(s.morning.deaths, []); assert.equal(s.morning.saved, true);
  assert.ok(s.publicLog.every((e) => !('target' in e)), 'log público sem alvos');
  // anjo não repete a mesma pessoa na noite seguinte (padrão)
  s = C.vote(C.toDay(s), {}); s = C.toNight(s);
  s = C.nightAction(s, victim);
  assert.ok(!C.validTargets(s, 'anjo').includes(victim));
  assert.ok(C.validTargets(s, 'anjo').includes(a), 'anjo pode se proteger (padrão)');
  void d;
});

test('morte na noite e revelação do papel', () => {
  let s = allRevealed(C.setup(names(6), C.defaultConfig(6), 5));
  const victim = idx(s, 'cidadao')[0], other = idx(s, 'cidadao')[1];
  s = C.nightAction(s, victim); s = C.nightAction(s, other); s = C.nightAction(s, other);
  assert.deepEqual(s.morning.deaths, [victim]); assert.deepEqual(s.morning.roles, ['cidadao']);
  assert.equal(s.alive[victim], false);
});

function nightNoKill(s) {
  // assassino mira alguém, anjo protege a mesma pessoa
  const v = C.validTargets(s, 'assassino')[0];
  s = C.nightAction(s, v);
  if (C.currentStep(s)?.role === 'anjo') s = C.currentStep(s).active ? C.nightAction(s, C.validTargets(s, 'anjo').includes(v) ? v : C.validTargets(s, 'anjo')[0]) : C.skipStep(s);
  if (C.currentStep(s)?.role === 'detetive') s = C.currentStep(s).active ? C.nightAction(s, C.validTargets(s, 'detetive')[0]) : C.skipStep(s);
  return s;
}

test('votação: maioria, empate e revotação', () => {
  let s = C.toDay(nightNoKill(allRevealed(C.setup(names(7), C.defaultConfig(7), 2))));
  assert.throws(() => C.vote(s, { 0: 0 }), /si mesmo/);
  const t = C.vote(s, { 0: 1, 1: 2, 2: 1, 3: 2 });
  assert.equal(t.verdict.out, null); assert.deepEqual(t.verdict.tie.sort(), [1, 2]); assert.equal(t.phase, 'verdict');
  const u = C.vote(s, { 0: 1, 1: 2, 2: 1 });
  assert.equal(u.verdict.out, 1); assert.equal(u.alive[1], false);
  let r = C.toDay(nightNoKill(allRevealed(C.setup(names(7), { ...C.defaultConfig(7), tie: 'revotar' }, 2))));
  r = C.vote(r, { 0: 1, 1: 2, 2: 1, 3: 2 });
  assert.equal(r.phase, 'day'); assert.equal(r.verdict.revote, true);
  assert.throws(() => C.vote(r, { 0: 3, 1: 3, 2: 3 }), /empatados/);
  r = C.vote(r, { 0: 2, 1: 2, 3: 2 }); assert.equal(r.verdict.out, 2);
});

test('vitória da cidade ao eliminar todos os assassinos; do crime ao empatar em número', () => {
  let s = C.toDay(nightNoKill(allRevealed(C.setup(names(5), C.defaultConfig(5), 8))));
  const [k] = idx(s, 'assassino');
  const votes = {}; for (const i of C.living(s)) if (i !== k) votes[i] = k;
  s = C.vote(s, votes);
  assert.equal(s.phase, 'end'); assert.equal(s.winner, 'cidade');
  let t = allRevealed(C.setup(names(4), { ...C.defaultConfig(4), anjo: false, detetive: false }, 1));
  const [kk] = idx(t, 'assassino'); const v = C.validTargets(t, 'assassino')[0];
  t = C.nightAction(t, v); // 1 x 2
  t = C.toDay(t); const other = C.living(t).find((i) => i !== kk);
  t = C.vote(t, { [kk]: other, [C.living(t).find((i) => i !== kk && i !== other)]: other });
  assert.equal(t.winner, 'crime');
});

test('papel morto ainda tem passo noturno (não revela pela voz)', () => {
  let s = allRevealed(C.setup(names(6), C.defaultConfig(6), 21));
  const [d] = idx(s, 'detetive');
  s = C.nightAction(s, d); s = C.nightAction(s, C.validTargets(s, 'anjo').find((i) => i !== d)); s = C.nightAction(s, C.validTargets(s, 'detetive')[0]);
  s = C.toNight(C.vote(C.toDay(s), {}));
  assert.deepEqual(s.steps.map((x) => [x.role, x.active]), [['assassino', true], ['anjo', true], ['detetive', false]]);
  s = C.nightAction(s, C.validTargets(s, 'assassino')[0]); s = C.nightAction(s, C.validTargets(s, 'anjo')[0]);
  assert.throws(() => C.nightAction(s, 0), /aguarde/);
  s = C.skipStep(s); assert.equal(s.phase === 'morning' || s.phase === 'end', true);
  const { ms } = C.dummyWait(s); assert.ok(ms >= 6000 && ms < 11000);
});

test('simulação: 3000 partidas com bots aleatórios terminam e mantêm invariantes', () => {
  const wins = {};
  for (let seed = 0; seed < 3000; seed++) {
    const n = 5 + (seed % 16);
    let r = seed * 2654435761 >>> 0; const rnd = (k) => { r = (r * 1664525 + 1013904223) >>> 0; return r % k; };
    let s = allRevealed(C.setup(names(n), C.defaultConfig(n), seed));
    let guard = 0;
    while (s.phase !== 'end' && guard++ < 200) {
      if (s.phase === 'night') {
        const st = C.currentStep(s);
        if (!st.active) s = C.skipStep(s);
        else { const t = C.validTargets(s, st.role); s = t.length ? C.nightAction(s, t[rnd(t.length)]) : C.skipStep(s); }
      } else if (s.phase === 'morning') s = C.toDay(s);
      else if (s.phase === 'day') {
        const al = C.living(s), pool = s.revote ?? al, votes = {};
        for (const i of al) { const opts = pool.filter((j) => j !== i); if (opts.length && rnd(10) > 0) votes[i] = opts[rnd(opts.length)]; }
        s = C.vote(s, votes);
      } else if (s.phase === 'verdict') s = C.toNight(s);
      const k = s.roles.filter((x, i) => x === 'assassino' && s.alive[i]).length;
      assert.ok(k <= C.suggestKillers(n));
      assert.ok(C.living(s).length >= 1);
    }
    assert.equal(s.phase, 'end', `seed ${seed} não terminou`);
    wins[n] ??= { cidade: 0, crime: 0 }; wins[n][s.winner]++;
  }
  // Bots aleatórios não provam equilíbrio humano; só registramos que ambos os lados vencem.
  for (const n of Object.keys(wins)) assert.ok(wins[n].cidade > 0 && wins[n].crime > 0, `tamanho ${n}: ${JSON.stringify(wins[n])}`);
});

test('votação por contagem: limite de votos, maioria e empate', () => {
  let s = C.toDay(nightNoKill(allRevealed(C.setup(names(7), C.defaultConfig(7), 2))));
  assert.throws(() => C.voteCounts(s, { 1: 5, 2: 5 }), /mais votos/);
  assert.equal(C.voteCounts(s, { 1: 3, 2: 2 }).verdict.out, 1);
  assert.equal(C.voteCounts(s, { 1: 2, 2: 2 }).verdict.out, null);
  assert.equal(C.voteCounts(s, {}).verdict.out, null);
});
