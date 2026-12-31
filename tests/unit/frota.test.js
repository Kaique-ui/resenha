import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../../app/src/games/frota/engine.js';
import { RegraError, shuffle } from '../../app/src/core/rng.js';

const start = (mode = 'classico', seed = 1, size = 8, touching = false) =>
  F.setup({ players: ['Ana', 'Bia'], size, touching, mode, fleet: size === 8 ? 'rapida' : 'classica' }, seed);
const shoot = (s, cell, size = 8) => F.shoot(s, Math.floor(cell / size), cell % size);
const pass = s => F.ready(F.endTurn(s));

function aim(mode, seed, size, touching) {
  let s = start(mode, seed, size, touching);
  for (const p of [0, 1]) {
    assert.equal(s.placing, p);
    s = F.ready(F.autoPlace(s));
  }
  assert.equal(s.phase, 'handoff');
  return F.ready(s);
}

test('Frota valida posição, limites, contato diagonal e remoção', () => {
  const initial = start();
  assert.throws(() => F.ready(initial), RegraError);
  const s = F.place(initial, 0, 0, 0, 'h');
  assert.deepEqual(F.unplace(s, 0).ships, initial.ships);
  assert.deepEqual(s.ships[0][0], [0, 1, 2, 3]);
  for (const args of [[0, 2, 'v'], [1, 4, 'h'], [1, 0, 'h'], [7, 0, 'v'], [4, 6, 'h'], [3, 0, 'x']])
    assert.throws(() => F.place(s, 1, ...args), RegraError);
  const t = F.place(start('classico', 1, 8, true), 0, 0, 0, 'h');
  assert.throws(() => F.place(t, 1, 0, 1, 'v'), RegraError);
  assert.doesNotThrow(() => F.place(t, 1, 1, 4, 'h'));
});

test('Frota automática válida e determinística em 1000 sementes', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const size = seed % 2 ? 8 : 10;
    const initial = start('classico', seed, size);
    const s = F.autoPlace(initial);
    assert.deepEqual(F.autoPlace(initial), s);
    const ships = s.ships[0];
    assert.deepEqual(ships.map(a => a.length), size === 8 ? [4, 3, 2, 2] : [5, 4, 3, 3, 2]);
    const used = [];
    for (const ship of ships) {
      const step = ship[1] - ship[0];
      assert.ok(step === size || (step === 1 && ship[0] % size + ship.length <= size));
      ship.forEach((x, i) => {
        assert.equal(x, ship[0] + step * i);
        assert.ok(x >= 0 && x < size ** 2);
        for (const y of used)
          assert.ok(Math.abs(x % size - y % size) > 1 || Math.abs(Math.floor(x / size) - Math.floor(y / size)) > 1);
      });
      used.push(...ship);
    }
  }
});

test('Frota rejeita tiros inválidos e restringe a visão aos dados de cada jogador', () => {
  const s = aim();
  for (const pos of [[-1, 0], [0, 8], [8, 0], [0.5, 1]])
    assert.throws(() => F.shoot(s, ...pos), RegraError);
  const cell = s.ships[1][0][0];
  const hit = shoot(s, cell);
  assert.equal(hit.result, 'acerto');
  assert.equal(hit.phase, 'result');
  assert.deepEqual(Object.keys(s.shots[0]), []);
  for (const p of [0, 1]) {
    assert.deepEqual(F.view(hit, p), { own: hit.ships[p], incoming: hit.shots[1-p], enemy: hit.shots[p] });
  }
  assert.deepEqual(Object.entries(hit.shots[0]), [[String(cell), 'acerto']]);
  const next = pass(hit);
  assert.equal(next.turn, 1);
  const again = pass(shoot(next, 0));
  assert.throws(() => shoot(again, cell), RegraError);
});

test('Rajada mantém a vez inclusive ao afundar e passa ao errar', () => {
  let s = aim('rajada');
  const ships = s.ships[1];
  for (const cell of ships.at(-1)) {
    s = shoot(s, cell);
    if (cell === ships.at(-1).at(-1)) assert.equal(s.result, 'afundou');
    s = pass(s);
    assert.equal(s.turn, 0);
  }
  let water = 0;
  while (ships.flat().includes(water)) water++;
  s = shoot(s, water);
  assert.equal(s.result, 'agua');
  assert.equal(pass(s).turn, 1);
});

test('Salva só resolve o lote completo e reduz a cota de quem perdeu navio', () => {
  let s = aim('salva');
  assert.equal(s.remaining, 4);
  const targets = [...s.ships[1].at(-1), ...s.ships[1][0].slice(0, 2)];
  for (const x of targets) {
    assert.throws(() => F.fire(s), RegraError);
    s = shoot(s, x);
    assert.throws(() => shoot(s, x), RegraError);
    assert.equal(Object.keys(s.shots[0]).length, 0);
  }
  s = F.fire(s);
  assert.equal(s.shots[0][targets[1]], 'afundou');
  assert.equal(pass(s).remaining, 3);
});

test('Frota termina com vitória em 500 partidas aleatórias serializáveis', () => {
  for (let seed = 0; seed < 500; seed++) {
    const mode = ['classico', 'rajada', 'salva'][seed % 3];
    const size = seed % 2 ? 8 : 10;
    let s = aim(mode, seed, size, seed % 4 < 2);
    const rng = { seed: seed + 1000 };
    const targets = [0, 1].map(() => shuffle(rng, Array.from({ length: size ** 2 }, (_, i) => i)));
    for (let i = 0; i < 2 * size ** 2 && s.phase !== 'end'; i++) {
      assert.equal(s.phase, 'aim');
      s = shoot(s, targets[s.turn].pop(), size);
      if (mode === 'salva' && !s.remaining) s = F.fire(s);
      if (s.phase === 'result') s = pass(s);
    }
    assert.equal(s.phase, 'end');
    assert.ok([0, 1].includes(s.winner));
    assert.ok(s.ships[1 - s.winner].flat().every(x => ['acerto', 'afundou'].includes(s.shots[s.winner][x])));
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});
