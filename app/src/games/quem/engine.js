// Quem Sou Eu? — motor puro. Modos documentados em docs/REGRAS_E_FONTES.md (seção Quem Sou Eu?).
// Tempo é por prazo real (deadline em ms epoch), recebido como `now` — nunca por contagem.
import { RegraError, shuffle, clone } from '../../core/rng.js';

export const SCHEMA = 1;
export const MODOS = {
  classico: 'Clássico na testa',
  tempo: 'Rodadas com tempo',
  equipes: 'Equipes',
  coop: 'Cooperativo',
  livre: 'Livre simultâneo',
};

/**
 * config: { mode, players, teams?: number[][], seconds: number|null, maxQuestions: number|null,
 *           rounds, passes: number|null, hintCost: boolean, goal?: number }
 */
export function setup(config, identities, seed, exclude = []) {
  const mode = config.mode ?? 'classico';
  if (!MODOS[mode]) throw new RegraError('Modo desconhecido.');
  const players = (config.players || []).map((p) => String(p).trim()).filter(Boolean);
  const min = mode === 'coop' ? 2 : 2;
  if (players.length < min || players.length > 20) throw new RegraError('Quem Sou Eu? é para 2 a 20 pessoas.');
  if (new Set(players.map((p) => p.toLowerCase())).size !== players.length) throw new RegraError('Os nomes precisam ser diferentes.');
  let teams = null;
  if (mode === 'equipes') {
    teams = config.teams ?? splitTeams(players.length, 2);
    if (teams.length < 2 || teams.some((t) => t.length < 2)) throw new RegraError('Equipes precisam de pelo menos 2 pessoas cada (mínimo 4 pessoas).');
    const flat = teams.flat();
    if (!flat.every((i) => Number.isInteger(i) && i >= 0 && i < players.length)) throw new RegraError('Equipe com pessoa inválida.');
    if (flat.length !== players.length || new Set(flat).size !== flat.length) throw new RegraError('Cada pessoa deve estar em exatamente uma equipe.');
  }
  const seconds = config.seconds ?? (mode === 'classico' || mode === 'livre' ? null : 60);
  if (seconds !== null && ![30, 60, 90, 120].includes(seconds)) throw new RegraError('Tempo deve ser 30, 60, 90 ou 120 segundos.');
  if (mode !== 'classico' && mode !== 'livre' && seconds === null && !config.maxQuestions) throw new RegraError('Neste modo escolha um tempo ou um limite de perguntas.');
  const rng = { seed: seed >>> 0 };
  const ex = new Set(exclude);
  let pool = identities.filter((x) => !ex.has(x.id));
  if (pool.length < players.length * 2) pool = identities; // sessão esgotou o filtro: recomeça [Q5]
  const deck = shuffle(rng, pool).map((x) => x.id);
  const catalog = Object.fromEntries(pool.map((x) => [x.id, { id: x.id, nome: x.nome, aliases: x.aliases ?? [], categoria: x.categoria, descricao: x.descricao ?? '', pistas: x.pistas ?? [], ambiguidade: x.ambiguidade ?? null }]));
  const s = {
    schemaVersion: SCHEMA, game: 'quem', rng, mode, players, teams,
    config: { seconds, maxQuestions: config.maxQuestions ?? null, rounds: config.rounds ?? 3, passes: 'passes' in config ? config.passes : (mode === 'classico' ? null : 2), hintCost: config.hintCost ?? true, goal: config.goal ?? null },
    deck, catalog, used: [],
    phase: mode === 'livre' ? 'distribute' : 'handoff',
    turn: 0, round: 1, actor: null,
    current: null, hints: 0, questions: 0, passesLeft: null,
    deadline: null, paused: null,
    scores: (teams ?? players).map(() => 0),
    log: [],
    // clássico e livre: uma identidade fixa por pessoa
    assigned: null, done: players.map(() => null), finishOrder: [],
    end: null,
  };
  if (mode === 'classico' || mode === 'livre') s.assigned = players.map(() => draw(s));
  s.actor = actorFor(s);
  if (mode === 'livre') s.distributeIdx = 0;
  return s;
}

export function splitTeams(n, k) {
  const t = Array.from({ length: k }, () => []);
  for (let i = 0; i < n; i++) t[i % k].push(i);
  return t;
}

function draw(s) {
  if (!s.deck.length) throw new RegraError('Acabaram as identidades disponíveis.');
  const id = s.deck.shift(); s.used.push(id); return id;
}

/** Quem está adivinhando agora (índice de jogador). */
function actorFor(s) {
  if (s.mode === 'equipes') {
    const team = s.teams[s.turn % s.teams.length];
    return team[Math.floor(s.turn / s.teams.length) % team.length];
  }
  return s.turn % s.players.length;
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
export const identity = (s, id) => s.catalog[id];
export const currentIdentity = (s) => (s.current ? s.catalog[s.current] : null);
export const remaining = (s, now) => (s.paused !== null ? s.paused : s.deadline === null ? null : Math.max(0, s.deadline - now));

/** Tela neutra → jogo. A pessoa da vez já está com o aparelho na testa (ou o mediador mostra). */
export function begin(state, now) {
  const s = clone(state); need(s, 'handoff');
  s.phase = 'play'; s.hints = 0; s.questions = 0;
  if (s.mode === 'classico') { s.current = s.assigned[s.actor]; }
  else { s.current = draw(s); s.passesLeft = s.config.passes; }
  s.deadline = s.config.seconds ? now + s.config.seconds * 1000 : null; s.paused = null;
  return s;
}

export function pause(state, now) {
  const s = clone(state); need(s, 'play');
  if (s.deadline !== null && s.paused === null) s.paused = Math.max(0, s.deadline - now);
  return s;
}
export function resume(state, now) {
  const s = clone(state); need(s, 'play');
  if (s.paused !== null) { s.deadline = now + s.paused; s.paused = null; }
  return s;
}

/** Resposta da mesa a uma pergunta de sim/não. No clássico, "não" passa a vez [Q1]. */
export function answer(state, kind, now) {
  let s = clone(state); need(s, 'play');
  if (!['sim', 'nao', 'naosei'].includes(kind)) throw new RegraError('Resposta inválida.');
  if ((s = expireMut(s, now)).phase !== 'play') return s;
  s.questions += 1;
  if (s.mode === 'classico' && kind === 'nao') return passTurn(s, 'nao');
  if (s.config.maxQuestions && s.questions >= s.config.maxQuestions) {
    if (s.mode === 'classico') return passTurn(s, 'limite');
    return miss(s, 'limite');
  }
  return s;
}

export function hint(state) {
  const s = clone(state); need(s, 'play');
  if (s.hints >= 3) throw new RegraError('Não há mais dicas para esta identidade.');
  s.hints += 1; return s;
}

const pointsFor = (s) => (s.config.hintCost && s.hints > 0 ? 1 : 2); // [Q3]
const scoreIdx = (s, p) => (s.mode === 'equipes' ? s.teams.findIndex((t) => t.includes(p)) : s.mode === 'coop' ? 0 : p);

/** Palpite falado conferido pela mesa: correto ou não. */
export function guess(state, correct, now) {
  let s = clone(state); need(s, 'play');
  if ((s = expireMut(s, now)).phase !== 'play') return s;
  if (s.mode === 'classico') {
    if (!correct) return passTurn(s, 'palpite-errado'); // [Q2]
    s.done[s.actor] = { result: 'acerto', questions: s.questions, hints: s.hints };
    s.finishOrder.push(s.actor);
    s.log.push({ player: s.actor, id: s.current, result: 'acerto', hints: s.hints });
    return passTurn(s, 'acerto');
  }
  if (!correct) { s.log.push({ player: s.actor, id: s.current, result: 'palpite-errado' }); return s; } // segue tentando
  s.scores[scoreIdx(s, s.actor)] += pointsFor(s);
  s.log.push({ player: s.actor, id: s.current, result: 'acerto', hints: s.hints });
  return nextIdentity(s);
}

export function skip(state, now) {
  let s = clone(state); need(s, 'play');
  if (s.mode === 'classico') throw new RegraError('No clássico não há pulo: use "desistir".');
  if ((s = expireMut(s, now)).phase !== 'play') return s;
  if (s.passesLeft !== null && s.passesLeft <= 0) throw new RegraError('Sem pulos restantes neste turno.');
  if (s.passesLeft !== null) s.passesLeft -= 1;
  s.log.push({ player: s.actor, id: s.current, result: 'pulo' });
  return nextIdentity(s);
}

/** Clássico: desistir revela a identidade e coloca a pessoa no fim da classificação [Q4]. */
export function giveUp(state) {
  const s = clone(state); need(s, 'play');
  if (s.mode !== 'classico') throw new RegraError('Use pular nos modos com tempo.');
  s.done[s.actor] = { result: 'desistiu', questions: s.questions, hints: s.hints };
  s.log.push({ player: s.actor, id: s.current, result: 'desistiu' });
  return passTurn(s, 'desistiu');
}

function nextIdentity(s) {
  s.hints = 0; s.questions = 0;
  if (!s.deck.length) return endTurn(s, 'sem-cartas');
  s.current = draw(s); return s;
}

function miss(s, why) {
  s.log.push({ player: s.actor, id: s.current, result: why });
  return nextIdentity(s);
}

/** Verifica o prazo (pura): se acabou, encerra o turno (identidade em jogo não pontua). */
export function expire(state, now) { return expireMut(clone(state), now); }
function expireMut(s, now) {
  if (s.phase === 'play' && s.deadline !== null && s.paused === null && now >= s.deadline) {
    if (s.mode === 'classico') return passTurn(s, 'tempo');
    s.log.push({ player: s.actor, id: s.current, result: 'tempo' });
    return endTurn(s, 'tempo');
  }
  return s;
}
export function tick(state, now) { return expireMut(clone(state), now); }

function endTurn(s, reason) {
  s.lastTurn = { actor: s.actor, reason, last: s.current };
  s.current = null; s.deadline = null; s.paused = null;
  const perRound = s.mode === 'equipes' ? s.teams.length * Math.max(...s.teams.map((t) => t.length)) : s.players.length;
  s.turn += 1;
  if (s.turn % perRound === 0) s.round += 1;
  if (s.round > s.config.rounds || !s.deck.length) return finish(s);
  s.actor = actorFor(s); s.phase = 'turn-end';
  return s;
}

function passTurn(s, reason) {
  s.lastTurn = { actor: s.actor, reason };
  s.current = null; s.deadline = null; s.paused = null;
  const pending = s.players.map((_, i) => i).filter((i) => !s.done[i]);
  if (pending.length === 0) return finish(s);
  let n = s.actor;
  do { n = (n + 1) % s.players.length; } while (s.done[n]);
  s.actor = n; s.turn = n; s.phase = 'turn-end';
  return s;
}

/** Depois do resumo do turno, volta à tela neutra para a próxima pessoa. */
export function ready(state) {
  const s = clone(state); need(s, 'turn-end'); s.phase = 'handoff'; return s;
}

/* ---------- Livre simultâneo ---------- */
/** Cada pessoa vê, em privado, a lista das identidades dos OUTROS. Devolve o que mostrar para `viewer`. */
export function othersFor(s, viewer) {
  return s.players.map((name, i) => ({ i, name, nome: i === viewer ? null : s.catalog[s.assigned[i]].nome })).filter((x) => x.i !== viewer);
}
export function distributed(state) {
  const s = clone(state); need(s, 'distribute');
  s.distributeIdx += 1;
  if (s.distributeIdx >= s.players.length) { s.phase = 'free'; s.distributeIdx = null; }
  return s;
}
export function markFree(state, player, result) {
  const s = clone(state); need(s, 'free');
  if (!['acerto', 'desistiu'].includes(result)) throw new RegraError('Resultado inválido.');
  if (!Number.isInteger(player) || player < 0 || player >= s.players.length) throw new RegraError('Pessoa inválida.');
  if (s.done[player]) throw new RegraError('Essa pessoa já terminou.');
  s.done[player] = { result }; if (result === 'acerto') s.finishOrder.push(player);
  s.log.push({ player, id: s.assigned[player], result });
  if (s.done.every(Boolean)) return finish(s);
  return s;
}

/** Encerrar antecipadamente (qualquer modo). */
export function stop(state) { return finish(clone(state)); }

function finish(s) {
  s.phase = 'end'; s.current = null; s.deadline = null;
  if (s.mode === 'classico' || s.mode === 'livre') {
    const gaveUp = s.players.map((_, i) => i).filter((i) => s.done[i]?.result === 'desistiu');
    const pending = s.players.map((_, i) => i).filter((i) => !s.done[i]);
    s.end = { ranking: [...s.finishOrder.map((i) => [i]), ...(pending.length ? [pending] : []), ...(gaveUp.length ? [gaveUp] : [])] };
    s.end.winners = s.finishOrder.length ? [s.finishOrder[0]] : [];
  } else if (s.mode === 'coop') {
    s.end = { total: s.scores[0], goal: s.config.goal, win: s.config.goal ? s.scores[0] >= s.config.goal : null };
  } else {
    const max = Math.max(...s.scores);
    s.end = { winners: s.scores.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0), max }; // empate: vitória compartilhada [Q6]
  }
  return s;
}
