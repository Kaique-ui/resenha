import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, recommend } from '../../app/src/ui/catalog.js';

test('catálogo: todo jogo pronto tem metadados do seletor', () => {
  for (const g of GAMES.filter((x) => x.status === 'pronto')) {
    for (const k of ['min', 'max', 'idade', 'minutos', 'complexidade', 'caos', 'dupla']) assert.equal(typeof g[k], 'number', `${g.id}.${k}`);
    assert.ok(Array.isArray(g.estilos) && g.estilos.length, g.id);
    assert.equal(typeof g.load, 'function', g.id);
  }
  assert.equal(new Set(GAMES.map((g) => g.id)).size, GAMES.length);
});

test('seletor: respeita pessoas, idade, tempo, complexidade e equipes', () => {
  const ids = (f) => recommend(f).fit.map((x) => x.g.id);
  for (const id of ids({ players: 3 })) { const g = GAMES.find((x) => x.id === id); assert.ok(g.min <= 3 && g.max >= 3, id); }
  assert.ok(!ids({ players: 3 }).includes('cidade'));
  assert.ok(!ids({ players: 8, age: 6 }).includes('cidade-plus'));
  assert.ok(!ids({ players: 8, maxComplex: 1 }).includes('pato'));
  assert.ok(!ids({ players: 8, teams: 'nao' }).includes('mimica'));
  assert.ok(ids({ players: 2 }).every((id) => GAMES.find((g) => g.id === id).dupla > 0));
  const { fit, out } = recommend({ players: 6 });
  assert.equal(fit.length + out.length, GAMES.filter((g) => g.status === 'pronto').length);
  assert.ok(out.every((o) => typeof o.why === 'string' && o.why));
});

test('seletor: estilo pedido sobe no ranking', () => {
  const r = recommend({ players: 8, style: 'deducao' }).fit;
  assert.ok(r[0].g.estilos.includes('deducao'));
});
