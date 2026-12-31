import { clone, shuffle, RegraError } from '../../core/rng.js';

export const SCHEMA = 1;
const inside = (x, size) => Number.isInteger(x) && x >= 0 && x < size;

export function setup(config, seed = 0) {
  const { players, size = 10, fleet = size === 8 ? 'rapida' : 'classica',
    touching = false, mode = 'classico' } = config ?? {};
  if (!Array.isArray(players) || players.length !== 2 ||
      [...players].some(p => typeof p !== 'string' || !p.trim()))
    throw new RegraError('Informe os nomes de dois jogadores.');
  if (![8, 10].includes(size) || !['rapida', 'classica'].includes(fleet) ||
      typeof touching !== 'boolean' || !['classico', 'salva', 'rajada'].includes(mode) ||
      !Number.isInteger(seed)) throw new RegraError('Configuração inválida para a Frota.');
  const lengths = fleet === 'rapida' ? [4, 3, 2, 2] : [5, 4, 3, 3, 2];
  return {
    schemaVersion: SCHEMA, rng: { seed: seed >>> 0 }, players: [...players],
    config: { size, fleet, touching, mode }, lengths,
    phase: 'place', placing: 0, turn: 0, winner: null,
    ships: [0, 1].map(() => lengths.map(() => null)), shots: [{}, {}],
    pending: [], remaining: 0, result: null, results: [],
  };
}

function need(s, phase) {
  if (s.phase !== phase) throw new RegraError('Ação fora de hora.');
}

function blocked(s) {
  const { size, touching } = s.config;
  const radius = touching ? 0 : 1;
  const cells = new Set();
  for (const ship of s.ships[s.placing]) {
    for (const cell of ship ?? []) {
      const r = Math.floor(cell / size), c = cell % size;
      for (let i = r - radius; i <= r + radius; i++)
        for (let j = c - radius; j <= c + radius; j++)
          if (inside(i, size) && inside(j, size)) cells.add(i * size + j);
    }
  }
  return cells;
}

function position(size, length, r, c, dir, occupied) {
  if (!inside(r, size) || !inside(c, size) || !['h', 'v'].includes(dir) ||
      (dir === 'h' ? c : r) + length > size) return null;
  const cells = Array.from({ length }, (_, i) => r * size + c + i * (dir === 'h' ? 1 : size));
  return cells.some(x => occupied.has(x)) ? null : cells;
}

export function place(state, ship, r, c, dir) {
  need(state, 'place');
  const s = clone(state);
  if (!inside(ship, s.lengths.length) || s.ships[s.placing][ship])
    throw new RegraError('Escolha um navio disponível.');
  const cells = position(s.config.size, s.lengths[ship], r, c, dir, blocked(s));
  if (!cells) throw new RegraError('Posição inválida para o navio.');
  s.ships[s.placing][ship] = cells;
  return s;
}

export function unplace(state, ship) {
  need(state, 'place');
  const s = clone(state);
  if (!inside(ship, s.lengths.length) || !s.ships[s.placing][ship])
    throw new RegraError('Escolha um navio já posicionado.');
  s.ships[s.placing][ship] = null;
  return s;
}

export function autoPlace(state) {
  need(state, 'place');
  const s = clone(state);
  const ships = s.ships[s.placing].fill(null);
  const { size } = s.config;
  // Busca finita com retrocesso caso um navio fique sem espaço.
  const options = Array.from({ length: size * size * 2 }, (_, i) => i);
  function fit(i) {
    if (i === ships.length) return true;
    const occupied = blocked(s);
    for (const k of shuffle(s.rng, options)) {
      const cells = position(size, s.lengths[i], Math.floor(k / (2 * size)),
        Math.floor(k / 2) % size, k % 2 ? 'v' : 'h', occupied);
      if (!cells) continue;
      ships[i] = cells;
      if (fit(i + 1)) return true;
      ships[i] = null;
    }
    return false;
  }
  if (!fit(0)) throw new RegraError('Não foi possível posicionar a frota.');
  return s;
}

function afloat(s, p) {
  return s.ships[p].filter(ship => ship.some(x => !s.shots[1 - p][x])).length;
}

export function ready(state) {
  const s = clone(state);
  if (s.phase === 'handoff') {
    s.phase = 'aim';
    const targets = s.config.size ** 2 - Object.keys(s.shots[s.turn]).length;
    s.remaining = s.config.mode === 'salva' ? Math.min(targets, afloat(s, s.turn)) : 1;
    return s;
  }
  need(s, 'place');
  if (s.ships[s.placing].includes(null)) throw new RegraError('Posicione todos os navios.');
  if (s.placing === 0) s.placing = 1;
  else {
    s.placing = null;
    s.phase = 'handoff';
  }
  return s;
}

function resolve(s) {
  const shots = s.shots[s.turn];
  const enemy = 1 - s.turn;
  s.results = s.pending.map(cell => {
    const ship = s.ships[enemy].find(cells => cells.includes(cell));
    const sunk = ship && ship.every(x => x === cell || shots[x]);
    s.result = shots[cell] = !ship ? 'agua' : sunk ? 'afundou' : 'acerto';
    return { cell, result: s.result };
  });
  s.pending = [];
  if (!afloat(s, enemy)) {
    s.winner = s.turn;
    s.phase = 'end';
  } else s.phase = 'result';
  return s;
}

export function shoot(state, r, c) {
  need(state, 'aim');
  const { size } = state.config;
  if (!inside(r, size) || !inside(c, size)) throw new RegraError('Tiro fora do tabuleiro.');
  const cell = r * size + c;
  if (!state.remaining || state.shots[state.turn][cell] || state.pending.includes(cell))
    throw new RegraError('Tiro repetido ou salva completa.');
  const s = clone(state);
  s.pending.push(cell);
  s.remaining--;
  return s.config.mode === 'salva' ? s : resolve(s);
}

export function fire(state) {
  need(state, 'aim');
  if (state.config.mode !== 'salva' || state.remaining) throw new RegraError('Salva indisponível ou incompleta.');
  return resolve(clone(state));
}

export function endTurn(state) {
  need(state, 'result');
  const s = clone(state);
  if (s.config.mode !== 'rajada' || s.result === 'agua') s.turn = 1 - s.turn;
  s.phase = 'handoff';
  s.result = null;
  s.results = [];
  return s;
}

export function view(s, p) {
  if (!inside(p, 2)) throw new RegraError('Jogador inválido.');
  return clone({ own: s.ships[p], incoming: s.shots[1 - p], enemy: s.shots[p] });
}
