// Mimicando — motor puro de mímica em equipes. Decisões [M] em docs/REGRAS_E_FONTES.md.
// Manual da referência comercial não foi localizado: regras abaixo são adaptação própria documentada.
import { RegraError, shuffle, clone } from '../../core/rng.js';

export const SCHEMA = 1;
export const MODOS = {
  classico: 'Clássico — uma carta por vez',
  relampago: 'Relâmpago — o máximo de cartas no tempo',
  malucando: 'Malucando — carta + desafio maluco',
  duplas: 'Duplas — duas pessoas encenam juntas',
  coop: 'Cooperativo — a mesa contra a meta',
};
export const CORES = ['#2c6e49', '#c8553d', '#3d5a80', '#b08b1e'];
export const NOMES = ['Equipe Sol', 'Equipe Lua', 'Equipe Mar', 'Equipe Mata'];

/**
 * teams: [{ name, color, members: [string] }]  (coop: uma equipe só)
 * cfg: { mode, seconds, goal: 'rodadas'|'tabuleiro', rounds, boardSize, passes (null = livre), coopGoal }
 */
export function setup(teams, config, cards, challenges, seed, exclude = []) {
  const mode = config.mode ?? 'classico';
  if (!MODOS[mode]) throw new RegraError('Modo desconhecido.');
  const ts = teams.map((t, i) => ({ name: String(t.name || NOMES[i]).trim(), color: t.color ?? CORES[i], members: t.members.map(String) }));
  if (mode === 'coop') { if (ts.length !== 1) throw new RegraError('O cooperativo usa uma única equipe.'); }
  else if (ts.length < 2 || ts.length > 4) throw new RegraError('Use de 2 a 4 equipes.');
  const minMembers = mode === 'duplas' ? 3 : 2;
  for (const t of ts) if (t.members.length < minMembers) throw new RegraError(`Cada equipe precisa de pelo menos ${minMembers} pessoas${mode === 'duplas' ? ' (duas encenam, uma adivinha)' : ''}.`);
  const all = ts.flatMap((t) => t.members);
  if (new Set(all.map((x) => x.toLowerCase())).size !== all.length) throw new RegraError('Cada pessoa só pode estar em uma equipe.');
  const cfg = {
    mode, seconds: config.seconds ?? (mode === 'relampago' ? 60 : 90),
    goal: mode === 'coop' ? 'rodadas' : config.goal === 'tabuleiro' ? 'tabuleiro' : 'rodadas',
    rounds: config.rounds ?? 3, boardSize: config.boardSize ?? 24,
    passes: 'passes' in config ? config.passes : 1, coopGoal: config.coopGoal ?? null,
  };
  if (![30, 45, 60, 90, 120].includes(cfg.seconds)) throw new RegraError('Tempo: 30, 45, 60, 90 ou 120 segundos.');
  if (!Number.isInteger(cfg.rounds) || cfg.rounds < 1 || cfg.rounds > 20) throw new RegraError('Rodadas de 1 a 20.');
  if (![16, 24, 32].includes(cfg.boardSize)) throw new RegraError('Tabuleiro de 16, 24 ou 32 casas.');
  if (cfg.passes !== null && ![0, 1, 2, 3].includes(cfg.passes)) throw new RegraError('Passes por turno: 0 a 3 ou livre.');
  if (cfg.coopGoal !== null && (!Number.isInteger(cfg.coopGoal) || cfg.coopGoal < 1)) throw new RegraError('Meta do cooperativo: inteiro positivo.');
  if (mode === 'coop') cfg.coopGoal ??= Math.max(3, Math.round(cfg.rounds * ts[0].members.length * (cfg.seconds >= 60 ? 1 : 0.7)));
  const fresh = cards.filter((c) => !exclude.includes(c.id));
  const pool = fresh.length >= 10 ? fresh : cards;
  if (pool.length < 5) throw new RegraError('Poucas cartas nesta combinação de filtros.');
  const s = {
    schemaVersion: SCHEMA, game: 'mimica', rng: { seed: seed >>> 0 }, cfg, teams: ts,
    deck: [], cards: Object.fromEntries(pool.map((c) => [c.id, { ...c }])), discard: [], recycled: 0,
    challenges: (challenges ?? []).map((d) => ({ ...d })),
    turn: 0, played: ts.map(() => 0), scores: ts.map(() => 0), hits: ts.map(() => 0), pos: ts.map(() => 0),
    phase: 'ready', card: null, challenge: null, deadline: null, pausedLeft: null, passesLeft: 0, log: [], turnLog: [], end: null,
  };
  s.deck = shuffle(s.rng, pool.map((c) => c.id));
  return s;
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
const okNow = (now) => { if (typeof now !== 'number' || !Number.isFinite(now)) throw new RegraError('Horário inválido.'); };
export const teamOf = (s) => s.turn % s.teams.length;
export function actors(s, t = teamOf(s)) {
  const m = s.teams[t].members, k = s.played[t];
  if (s.cfg.mode === 'duplas') return [m[(2 * k) % m.length], m[(2 * k + 1) % m.length]];
  return [m[k % m.length]];
}
export const remaining = (s, now) => (s.pausedLeft ?? Math.max(0, s.deadline - now));

function draw(s) {
  if (!s.deck.length) {
    // [M5] baralho esgotado: recicla cartas não acertadas (passadas/erradas), embaralhadas
    const again = s.discard.filter((d) => d.result !== 'acertou').map((d) => d.id);
    if (!again.length) return false;
    s.discard = s.discard.filter((d) => d.result === 'acertou');
    s.deck = shuffle(s.rng, again); s.recycled += 1;
  }
  s.card = s.deck.shift();
  return true;
}
function pickChallenge(s) {
  const ok = s.challenges.filter((d) => !(d.requer ?? []).includes('dupla') || s.teams[teamOf(s)].members.length >= 3);
  s.challenge = ok.length ? shuffle(s.rng, ok)[0] : null;
}

export function startTurn(state, now) {
  okNow(now); const s = clone(state); need(s, 'ready');
  if (!draw(s)) return finish(s, 'baralho');
  if (s.cfg.mode === 'malucando') pickChallenge(s);
  s.phase = 'play'; s.deadline = now + s.cfg.seconds * 1000; s.pausedLeft = null;
  s.passesLeft = s.cfg.passes; s.turnLog = [];
  return s;
}

const card = (s) => s.cards[s.card];
function settle(s, result, pts = 0) {
  s.discard.push({ id: s.card, result });
  s.turnLog.push({ id: s.card, texto: card(s).texto, result, pts });
  s.card = null;
}
function closeTurn(s) {
  const t = teamOf(s);
  s.phase = 'turn-end'; s.deadline = null; s.pausedLeft = null; s.challenge = s.cfg.mode === 'malucando' ? s.challenge : null;
  const pts = s.turnLog.reduce((a, x) => a + x.pts, 0);
  s.log.push({ turn: s.turn, team: t, actors: actors(s, t), cards: s.turnLog.map((x) => ({ ...x })) });
  if (s.cfg.goal === 'tabuleiro') s.pos[t] = Math.min(s.cfg.boardSize, s.scores[t]); // [M4] casa = pontos, limitada à chegada
  void pts;
}

/** Equipe acertou a carta atual (só vale antes do prazo). */
export function hit(state, now) {
  okNow(now); const s = clone(state); need(s, 'play');
  if (s.pausedLeft !== null) throw new RegraError('Retome o tempo antes de marcar.');
  if (now >= s.deadline) return expireMut(s); // [M3] nada pontua após o prazo
  const t = teamOf(s), pts = card(s).pontos + (s.cfg.mode === 'malucando' && s.challenge ? 1 : 0);
  s.scores[t] += pts; s.hits[t] += 1; settle(s, 'acertou', pts);
  if (s.cfg.mode === 'relampago' && draw(s)) return s;
  closeTurn(s); return s;
}

/** Passar a carta (troca por outra; consome passe). */
export function pass(state, now) {
  okNow(now); const s = clone(state); need(s, 'play');
  if (s.pausedLeft !== null) throw new RegraError('Retome o tempo antes de passar.');
  if (now >= s.deadline) return expireMut(s);
  if (s.passesLeft !== null && s.passesLeft <= 0) throw new RegraError('Sem passes neste turno.');
  if (s.passesLeft !== null) s.passesLeft -= 1;
  settle(s, 'passou');
  if (!draw(s)) { closeTurn(s); return s; }
  if (s.cfg.mode === 'malucando') pickChallenge(s);
  return s;
}

/** Desistir do turno (a mesa encerra sem pontos para a carta atual). */
export function giveUp(state) { const s = clone(state); need(s, 'play'); settle(s, 'desistiu'); closeTurn(s); return s; }

export function expire(state, now) { okNow(now); const s = clone(state); need(s, 'play'); if (s.pausedLeft !== null || now < s.deadline) return s; return expireMut(s); }
function expireMut(s) { settle(s, 'tempo'); closeTurn(s); return s; }

export function pause(state, now) { okNow(now); const s = clone(state); need(s, 'play'); if (s.pausedLeft === null) s.pausedLeft = Math.max(0, s.deadline - now); return s; }
export function resume(state, now) { okNow(now); const s = clone(state); need(s, 'play'); if (s.pausedLeft !== null) { s.deadline = now + s.pausedLeft; s.pausedLeft = null; } return s; }

/** Corrige o último turno (ex.: a mesa marcou errado): alterna acerto ↔ erro de uma carta. */
export function toggleLast(state, idx) {
  const s = clone(state); need(s, 'turn-end');
  if (typeof idx !== 'number' || !Number.isInteger(idx)) throw new RegraError('Carta inválida.');
  const entry = s.log.at(-1), c = entry.cards[idx];
  if (!c || c.result === 'passou') throw new RegraError('Só cartas acertadas ou não acertadas podem ser corrigidas.');
  const t = entry.team, base = s.cards[c.id].pontos + (s.cfg.mode === 'malucando' && s.challenge ? 1 : 0);
  const d = s.discard.findLast((x) => x.id === c.id);
  if (c.result === 'acertou') { c.result = 'corrigido'; s.scores[t] -= c.pts; s.hits[t] -= 1; c.pts = 0; d.result = 'corrigido'; }
  else { c.pts = base; c.result = 'acertou'; s.scores[t] += base; s.hits[t] += 1; d.result = 'acertou'; }
  if (s.cfg.goal === 'tabuleiro') s.pos[t] = Math.min(s.cfg.boardSize, s.scores[t]);
  return s;
}

export function nextTurn(state) {
  const s = clone(state); need(s, 'turn-end');
  const t = teamOf(s); s.played[t] += 1; s.turn += 1; s.challenge = null;
  const roundDone = s.turn % s.teams.length === 0; // [M2] todas as equipes jogam o mesmo número de turnos
  if (roundDone) {
    if (s.cfg.goal === 'tabuleiro' && s.pos.some((p) => p >= s.cfg.boardSize)) return finish(s, 'chegada');
    if (s.cfg.goal === 'rodadas' && s.turn / s.teams.length >= s.cfg.rounds) return finish(s, 'rodadas');
  }
  s.phase = 'ready'; return s;
}

/** Encerrar antes (a mesa decidiu parar): só ao fim de uma rodada completa, para ser justo. */
export function stop(state) {
  const s = clone(state); need(s, 'ready');
  if (s.turn % s.teams.length !== 0) throw new RegraError('Termine a rodada para todas as equipes jogarem o mesmo número de vezes.');
  return finish(s, 'parada');
}

function finish(s, why) {
  s.phase = 'end'; s.card = null; s.deadline = null;
  if (s.cfg.mode === 'coop') { s.end = { why, coop: true, won: s.hits[0] >= s.cfg.coopGoal, hits: s.hits[0], goal: s.cfg.coopGoal }; return s; }
  // [M4] vence quem tem mais pontos (tabuleiro: mais avançado; desempate por acertos; persiste → vitória dividida)
  const key = (i) => (s.cfg.goal === 'tabuleiro' ? [s.pos[i], s.scores[i], s.hits[i]] : [s.scores[i], s.hits[i]]);
  const cmp = (a, b) => { const ka = key(a), kb = key(b); for (let k = 0; k < ka.length; k++) if (ka[k] !== kb[k]) return kb[k] - ka[k]; return 0; };
  const order = s.teams.map((_, i) => i).sort(cmp);
  s.end = { why, order, winners: order.filter((i) => cmp(i, order[0]) === 0) };
  return s;
}

/** Sorteio equilibrado de equipes (tamanhos diferem em no máximo 1). */
export function splitTeams(names, n, rngState) {
  const mixed = shuffle(rngState, names);
  return Array.from({ length: n }, (_, k) => ({ name: NOMES[k], color: CORES[k], members: mixed.filter((_, i) => i % n === k) }));
}
