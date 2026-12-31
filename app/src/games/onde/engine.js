// Onde Estamos? — local secreto e um espião (mecânica de referência: Spyfall). Conteúdo original.
// Decisões [O] em docs/REGRAS_E_FONTES.md.
import { RegraError, shuffle, clone, int } from '../../core/rng.js';
import { derive, seed25 } from '../../core/mesa.js';

export const SCHEMA = 1;

/** Distribuição de uma rodada — calculável em qualquer aparelho (semente + rodada + nº de pessoas + lista de locais). */
export function dealFor(seed, round, n, locais, spies = 1) {
  const rng = { seed: derive(seed, 11, round) };
  const loc = locais[int(rng, locais.length)];
  const seats = shuffle(rng, [...Array(n).keys()]);
  const spySeats = seats.slice(0, spies).sort((a, b) => a - b);
  const funcs = shuffle(rng, loc.funcoes);
  const roles = Array.from({ length: n }, (_, i) => (spySeats.includes(i) ? null : funcs[i % funcs.length]));
  return { locId: loc.id, spies: spySeats, roles, first: int(rng, n) };
}

/** config: { minutes: 6|8|10, spies: 1|2, rounds: 1–10 } */
export function setup(players, config, locais, seed) {
  const names = players.map((p) => String(p).trim()).filter(Boolean);
  if (names.length < 3 || names.length > 12) throw new RegraError('Onde Estamos? é para 3 a 12 pessoas.');
  if (new Set(names.map((x) => x.toLowerCase())).size !== names.length) throw new RegraError('Os nomes precisam ser diferentes.');
  if (locais.length < 10) throw new RegraError('Poucos locais disponíveis.');
  const spies = config.spies ?? 1;
  if (![1, 2].includes(spies) || (spies === 2 && names.length < 7)) throw new RegraError('Dois espiões só a partir de 7 pessoas.');
  const minutes = config.minutes ?? 8;
  if (![6, 8, 10].includes(minutes)) throw new RegraError('Tempo: 6, 8 ou 10 minutos.');
  const rounds = config.rounds ?? 3;
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) throw new RegraError('Rodadas de 1 a 10.');
  const s = { schemaVersion: SCHEMA, game: 'onde', seed: seed25(seed), players: names, cfg: { minutes, spies, rounds }, locais: locais.map((l) => ({ id: l.id, nome: l.nome, funcoes: [...l.funcoes] })), round: 0, scores: names.map(() => 0), results: [], end: null };
  return startRound(s);
}

function startRound(s) {
  s.round += 1;
  s.deal = dealFor(s.seed, s.round, s.players.length, s.locais, s.cfg.spies);
  Object.assign(s, { phase: 'pass', revealIdx: 0, deadline: null, pausedLeft: null, accusation: null, finalVotes: false, accusedSoFar: [], outcome: null });
  return s;
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
export const loc = (s) => s.locais.find((l) => l.id === s.deal.locId);
export const isSpy = (s, i) => s.deal.spies.includes(i);
/** Carta secreta. Espião vê só "você é o espião" (e o outro espião, se houver? não — [O3] não se conhecem). */
const seatOk = (s, i) => { if (!Number.isInteger(i) || i < 0 || i >= s.players.length) throw new RegraError('Pessoa inválida.'); };
const okNow = (now) => { if (typeof now !== 'number' || !Number.isFinite(now)) throw new RegraError('Horário inválido.'); };
export const secretFor = (s, i) => (seatOk(s, i), isSpy(s, i) ? { spy: true } : { spy: false, local: loc(s).nome, funcao: s.deal.roles[i] });

export function revealed(state, now) {
  okNow(now); const s = clone(state); need(s, 'pass');
  s.revealIdx += 1;
  if (s.revealIdx >= s.players.length) { s.phase = 'ask'; s.deadline = now + s.cfg.minutes * 60_000; }
  return s;
}
export const remaining = (s, now) => (s.pausedLeft ?? Math.max(0, s.deadline - now));
export function pause(state, now) { okNow(now); const s = clone(state); need(s, 'ask'); if (s.pausedLeft === null) s.pausedLeft = Math.max(0, s.deadline - now); return s; }
export function resume(state, now) { okNow(now); const s = clone(state); need(s, 'ask'); if (s.pausedLeft !== null) { s.deadline = now + s.pausedLeft; s.pausedLeft = null; } return s; }

/** Fim do tempo: rodada final de acusações (cada pessoa, a partir de quem começou, pode acusar uma vez). */
export function timeUp(state, now) {
  okNow(now); const s = clone(state); need(s, 'ask');
  if (s.pausedLeft !== null || now < s.deadline) return s;
  s.phase = 'final'; s.finalVotes = true; s.finalTurn = 0;
  return s;
}

/** Acusar alguém: pausa o tempo; todos menos acusado e acusador precisam concordar (unanimidade). [O2] */
export function accuse(state, accuser, accused, now) {
  const s = clone(state); need(s, 'ask', 'final');
  for (const x of [accuser, accused]) if (!Number.isInteger(x) || x < 0 || x >= s.players.length) throw new RegraError('Pessoa inválida.');
  if (accuser === accused) throw new RegraError('Ninguém acusa a si mesmo.');
  if (s.phase === 'final' && accuser !== finalAccuser(s)) throw new RegraError('Na rodada final, cada pessoa acusa na sua vez.');
  if (s.phase === 'ask') okNow(now);
  if (s.phase === 'ask') { if (s.accusedSoFar.includes(accuser)) throw new RegraError('Cada pessoa só pode iniciar uma acusação por rodada.'); s.pausedLeft ??= Math.max(0, s.deadline - now); }
  s.accusedSoFar.push(accuser);
  s.accusation = { accuser, accused, from: s.phase };
  s.phase = 'vote';
  return s;
}
/** Resultado da votação: unânime (todos os demais concordam) ou não. */
export function voteResult(state, unanimous) {
  const s = clone(state); need(s, 'vote');
  if (typeof unanimous !== 'boolean') throw new RegraError('Resposta inválida.');
  const { accuser, accused, from } = s.accusation;
  if (unanimous) {
    if (isSpy(s, accused)) return finishRound(s, 'pego', { accuser });
    return finishRound(s, 'inocente', { accused });
  }
  s.accusation = null;
  if (from === 'final') { s.phase = 'final'; s.finalTurn += 1; if (s.finalTurn >= s.players.length) return finishRound(s, 'escapou'); return s; }
  s.phase = 'ask';
  return s;
}
/** Na rodada final, a pessoa da vez abre mão de acusar. */
export function skipFinal(state) {
  const s = clone(state); need(s, 'final');
  s.finalTurn += 1;
  if (s.finalTurn >= s.players.length) return finishRound(s, 'escapou');
  return s;
}
export const finalAccuser = (s) => (s.deal.first + s.finalTurn) % s.players.length;

/** Espião se revela e chuta o local (a qualquer momento fora de uma votação). */
export function spyGuess(state, spy, locId) {
  const s = clone(state); need(s, 'ask', 'final');
  if (!isSpy(s, spy)) throw new RegraError('Só o espião pode chutar o local.');
  if (!s.locais.some((l) => l.id === locId)) throw new RegraError('Local inválido.');
  return finishRound(s, locId === s.deal.locId ? 'adivinhou' : 'errou', { spy, guess: locId });
}

// [O4] pontos: espião escapa +2; espião adivinha +4; acusação de inocente: espião +4; cidade vence +1 cada (+1 a quem acusou certo)
function finishRound(s, result, extra = {}) {
  const spyWin = ['escapou', 'adivinhou', 'inocente'].includes(result);
  const pts = s.players.map(() => 0);
  s.players.forEach((_, i) => {
    if (isSpy(s, i)) pts[i] += spyWin ? (result === 'escapou' ? 2 : 4) : 0;
    else if (!spyWin) pts[i] += 1;
  });
  if (result === 'pego') pts[extra.accuser] += 1;
  pts.forEach((p, i) => { s.scores[i] += p; });
  s.outcome = { result, spyWin, spies: [...s.deal.spies], local: loc(s).nome, pts, ...extra };
  s.results.push({ round: s.round, ...s.outcome });
  s.phase = 'reveal'; s.accusation = null;
  return s;
}

export function nextRound(state) {
  const s = clone(state); need(s, 'reveal');
  if (s.round >= s.cfg.rounds) {
    const max = Math.max(...s.scores);
    s.end = { winners: s.scores.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0) };
    s.phase = 'end'; return s;
  }
  return startRound(s);
}
