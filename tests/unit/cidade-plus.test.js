import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../../app/src/games/cidade-plus/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const LIST = JSON.parse(readFileSync(new URL('../../app/content/cidade-plus/papeis.json', import.meta.url))).papeis;
const CAT = Object.fromEntries(LIST.map((r) => [r.id, r]));
const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const dealt = (s) => { while (s.phase === 'deal') s = P.revealed(s); return s; };

test('catálogo: 60 papéis com ids únicos, facções e classes válidas', () => {
  assert.equal(LIST.length, 60);
  assert.equal(new Set(LIST.map((r) => r.id)).size, 60);
  for (const r of LIST) {
    assert.ok(P.FACCOES[r.faccao], r.id); assert.ok(P.CLASSES[r.classe], r.id);
    assert.ok([1, 2, 3].includes(r.complexidade), r.id);
    if (r.momento === 'noite') assert.ok(r.prioridade?.length, `${r.id} sem prioridade`);
  }
  assert.deepEqual(LIST.filter((r) => r.atacante).map((r) => r.id).sort(), ['assassino', 'lobisomem', 'lobo-alfa']);
});

test('todos os presets são válidos de 5 a 30 pessoas e não usam experimentais', () => {
  for (const name of Object.keys(P.PRESETS)) for (let n = 5; n <= 30; n++) {
    const c = P.preset(name, n);
    const v = P.validate(n, c, CAT);
    assert.deepEqual(v.errs, [], `${name} ${n}`);
    for (const id of Object.keys(c)) assert.ok(['família', 'avançado'].includes(CAT[id].classe), `${name} usa ${id}`);
  }
});

test('validação: total, minoria hostil, atacante, carta única, gêmeos em par, descartados', () => {
  const e = (n, c) => P.validate(n, c, CAT).errs.join(' | ');
  assert.match(e(6, { assassino: 1, cidadao: 4 }), /5 carta/);
  assert.match(e(6, { assassino: 3, cidadao: 3 }), /minoria/);
  assert.match(e(6, { falsificador: 1, cidadao: 5 }), /atacante/);
  assert.match(e(6, { assassino: 1, detetive: 2, cidadao: 3 }), /única/);
  assert.match(e(6, { assassino: 1, gemeos: 1, cidadao: 4 }), /par/);
  assert.match(e(6, { assassino: 1, vampiro: 1, cidadao: 4 }), /descartado/);
  assert.match(P.validate(6, { assassino: 1, cupido: 1, cidadao: 4 }, CAT).warns.join(), /experimental/);
});

test('sorteio: distribui exatamente a composição; atacantes e cúmplice se reconhecem; gêmeos se veem', () => {
  const comp = { assassino: 2, cumplice: 1, gemeos: 2, detetive: 1, cidadao: 4 };
  const s = P.setup(names(10), comp, LIST, 3);
  const count = s.roles.reduce((a, id) => ((a[id] = (a[id] ?? 0) + 1), a), {});
  assert.deepEqual(count, comp);
  const att = s.roles.map((id, i) => (id === 'assassino' ? i : -1)).filter((i) => i >= 0);
  const cum = s.roles.indexOf('cumplice'), g = s.roles.indexOf('gemeos'), det = s.roles.indexOf('detetive');
  assert.deepEqual(P.secretFor(s, att[0]).knows, [s.players[att[1]]]);
  assert.deepEqual(P.secretFor(s, cum).knows.sort(), att.map((i) => s.players[i]).sort());
  assert.equal(P.secretFor(s, g).knows.length, 1);
  assert.deepEqual(P.secretFor(s, det).knows, []);
  assert.ok(!P.secretFor(s, att[0]).knows.includes(s.players[cum]), 'atacante não sabe quem é o cúmplice');
});

test('roteiro noturno: por prioridade, atacantes juntos, papéis mortos seguem no roteiro (inativos)', () => {
  let s = dealt(P.setup(names(9), { lobisomem: 1, 'lobo-alfa': 1, silenciador: 1, medico: 1, detetive: 1, cacador: 1, cidadao: 3 }, LIST, 4));
  const sc = P.nightScript(s);
  assert.deepEqual(sc.map((x) => x.key), ['silenciador', 'medico', 'ataque', 'detetive']);
  assert.equal(sc[2].seats.length, 2);
  s = P.kill(s, s.roles.indexOf('detetive'), 'ataque');
  const after = P.nightScript(s);
  assert.equal(after.length, 4); assert.equal(after[3].active, false);
});

test('mortes, correção, anúncio público sem papel e gatilhos de morte', () => {
  let s = dealt(P.setup(names(7), { assassino: 1, cacador: 1, medico: 1, cidadao: 4 }, LIST, 5));
  const c = s.roles.indexOf('cacador');
  s = P.kill(s, c, 'ataque');
  assert.throws(() => P.kill(s, c), /fora/);
  assert.deepEqual(P.deathTriggers(s), [c]);
  s = P.revive(s, c); assert.equal(s.alive[c], true); assert.equal(s.deaths.length, 0);
  s = P.toDay(P.kill(s, c, 'ataque'));
  const pub = s.log.filter((l) => !l.private).map((l) => l.text).join(' ');
  assert.match(pub, new RegExp(s.players[c]));
  assert.doesNotMatch(pub, /Caçador/);
});

test('votação: maior total elimina; empate → mesa decide ou ninguém sai', () => {
  let s = P.toDay(dealt(P.setup(names(7), P.preset('familia', 7), LIST, 6)));
  assert.throws(() => P.resolveTie(s, 1), /empate/);
  const t = P.tally(s, { 0: 3, 1: 3, 2: 1 });
  assert.deepEqual(t.dayTie, [0, 1]);
  assert.throws(() => P.resolveTie(t, 2), /empatadas/);
  assert.equal(P.resolveTie(t, 1).alive[1], false);
  assert.equal(P.resolveTie(t, null).alive.every(Boolean), true);
  const u = P.tally(s, { 4: 4, 5: 2 });
  assert.equal(u.alive[4], false); assert.equal(u.deaths.at(-1).cause, 'votação');
  assert.throws(() => P.tally(u, { 4: 1 }), /vivas/);
});

test('sugestão de vitória: sem atacante → cidade; paridade → hostis; limite de dias → empate', () => {
  let s = dealt(P.setup(names(5), { assassino: 1, detetive: 1, cidadao: 3 }, LIST, 7));
  const a = s.roles.indexOf('assassino');
  assert.equal(P.winHint(s), null);
  assert.equal(P.winHint(P.kill(s, a)).winner, 'cidade');
  let h = s; for (let i = 0; i < 5 && h.alive.filter(Boolean).length > 2; i++) if (i !== a) h = P.kill(h, i);
  assert.equal(P.winHint(h).winner, 'hostil');
  let d = s; for (let k = 0; k < P.DAY_LIMIT; k++) d = P.toNight(P.toDay(d));
  assert.equal(P.winHint(d).winner, 'empate');
  const f = P.finish(s, 'cidade', [0]);
  assert.equal(f.phase, 'end'); assert.deepEqual(f.end.personal, [0]);
});

test('cargas, anotações e estado serializável', () => {
  let s = dealt(P.setup(names(6), { assassino: 1, bruxa: 1, cidadao: 4 }, LIST, 8));
  const b = s.roles.indexOf('bruxa');
  s = P.useCharge(s, b); s = P.useCharge(s, b);
  assert.equal(P.chargesUsed(s, b), 2);
  assert.throws(() => P.note(s, '  '), RegraError);
  s = P.note(s, 'Bruxa curou P2', true);
  assert.equal(s.log.at(-1).private, true);
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(s))), JSON.stringify(s));
});

test('simulação: 2000 partidas guiadas por narrador aleatório terminam e preservam invariantes', () => {
  let r = 7; const rnd = (k) => { r = (r * 1103515245 + 12345) % 2147483648; return r % k; };
  const presets = Object.keys(P.PRESETS);
  const tally = {};
  for (let g = 0; g < 2000; g++) {
    const n = 5 + (g % 26);
    let s = dealt(P.setup(names(n), P.preset(presets[g % 4], n), LIST, g));
    let guard = 0, hint = null;
    while (!(hint = P.winHint(s)) && guard++ < 100) {
      const att = s.roles.map((id, i) => (s.catalog[id].atacante && s.alive[i] ? i : -1)).filter((i) => i >= 0);
      const vict = s.alive.map((a, i) => (a && !att.includes(i) ? i : -1)).filter((i) => i >= 0);
      if (vict.length && rnd(5)) s = P.kill(s, vict[rnd(vict.length)], 'ataque');
      if (P.winHint(s)) break;
      s = P.toDay(s);
      const alive = s.alive.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
      const v = Math.max(1, alive.length - 1); // votos nunca passam do número de vivos
      s = P.tally(s, { [alive[rnd(alive.length)]]: Math.ceil(v / 2), [alive[rnd(alive.length)]]: Math.floor(v / 2) });
      if (s.dayTie?.length) s = P.resolveTie(s, rnd(2) ? s.dayTie[0] : null);
      if (P.winHint(s)) break;
      s = P.toNight(s);
    }
    hint = P.winHint(s);
    assert.ok(hint, `partida ${g} sem desfecho`);
    assert.equal(s.deaths.length, s.alive.filter((a) => !a).length);
    tally[hint.winner] = (tally[hint.winner] ?? 0) + 1;
  }
  assert.ok(tally.cidade > 0 && tally.hostil > 0); // bots aleatórios: não mede equilíbrio humano
});
