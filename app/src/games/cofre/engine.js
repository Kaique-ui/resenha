import { clone, int, shuffle, RegraError } from '../../core/rng.js';

export const SCHEMA = 1;
const valid = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function setup(config, seed = 0) {
  const { players, mode, length = 4, colors = 6, repeats = true, attempts = 10, rounds = 2 } = config ?? {};
  const duel = mode === 'duelo';
  if (!Array.isArray(players) || !players.length || (duel && players.length !== 2) ||
      [...players].some(p => typeof p !== 'string' || !p.trim()))
    throw new RegraError('Informe os nomes dos participantes. O duelo exige duas pessoas.');
  if (!['solo', 'coop', 'duelo'].includes(mode) || !valid(length, 3, 6) || !valid(colors, 4, 8) ||
      typeof repeats !== 'boolean' || (!repeats && length > colors) ||
      ![8, 10, 12].includes(attempts) || (duel && ![2, 4, 6].includes(rounds)) || !Number.isInteger(seed))
    throw new RegraError('Configuração inválida para o Cofre.');

  const rng = { seed: seed >>> 0 };
  const palette = Array.from({ length: colors }, (_, i) => i);
  const secret = duel ? null : repeats ? Array.from({ length }, () => int(rng, colors))
    : shuffle(rng, palette).slice(0, length);
  return {
    schemaVersion: SCHEMA, rng, players: [...players],
    config: { mode, length, colors, repeats, attempts, rounds: duel ? rounds : 1 },
    round: 1, phase: duel ? 'set' : 'play', maker: duel ? 0 : null, breaker: duel ? 1 : 0,
    secret, rows: [], scores: duel ? [0, 0] : [], winners: [], result: null,
  };
}

export function feedback(secret, code) {
  if (!Array.isArray(secret) || !Array.isArray(code) || secret.length !== code.length ||
      [...secret, ...code].some(x => !valid(x, 0, 7))) throw new RegraError('Códigos inválidos.');
  const balance = Array(8).fill(0);
  let exact = 0;
  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === code[i]) exact++;
    balance[secret[i]]++;
    balance[code[i]]--;
  }
  const missing = balance.reduce((sum, n) => sum + Math.max(n, 0), 0);
  return { exact, partial: secret.length - missing - exact };
}

function check(s, phase, code) {
  if (s.phase !== phase) throw new RegraError('Ação fora de hora.');
  const { length, colors, repeats } = s.config;
  if (!Array.isArray(code) || code.length !== length || [...code].some(x => !valid(x, 0, colors - 1)) ||
      (!repeats && new Set(code).size !== length)) throw new RegraError('Código inválido para esta partida.');
}

export function setCode(state, code) {
  check(state, 'set', code);
  return { ...clone(state), secret: [...code], phase: 'play' };
}

export function guess(state, code) {
  check(state, 'play', code);
  const s = clone(state);
  const hits = feedback(s.secret, code);
  s.rows.push({ code: [...code], ...hits });
  const solved = hits.exact === code.length;
  const used = s.rows.length;
  if (solved || used === s.config.attempts) {
    s.result = { solved, used };
    s.phase = 'round-end';
    if (s.config.mode === 'duelo') s.scores[s.maker] += used + Number(!solved);
  }
  return s;
}

export function nextRound(state) {
  if (state.phase !== 'round-end') throw new RegraError('A rodada ainda não terminou ou a partida acabou.');
  const s = clone(state);
  if (s.round === s.config.rounds) {
    s.phase = 'end';
    if (s.config.mode === 'duelo')
      s.winners = [0, 1].filter(i => s.scores[i] >= s.scores[1 - i]);
    return s;
  }
  return { ...s, round: s.round + 1, phase: 'set', maker: s.breaker, breaker: s.maker,
    secret: null, rows: [], result: null };
}
