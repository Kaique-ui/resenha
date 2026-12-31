// O Impostor — motor puro. Decisões [In] em docs/REGRAS_E_FONTES.md.
import { RegraError, shuffle, clone, int, pick } from '../../core/rng.js';

export const SCHEMA = 1;
export const MODOS = {
  classico: 'Clássico — impostor sem palavra',
  cegas: 'Às cegas — impostor recebe outra palavra e não sabe',
  infiltrado: 'Infiltrado — palavras parecidas',
};

/**
 * config: { mode, impostors, hint, knowEachOther, clueRounds, vote: 'secreto'|'aberto', tie: 'revotar'|'impostor',
 *           finalGuess, rounds }
 * content: { palavras: [{id,palavra,categoria}], pares: [{id,a,b,categoria}] }
 */
export function setup(players, config, content, seed, exclude = []) {
  const names = players.map((p) => String(p).trim()).filter(Boolean);
  if (names.length < 3 || names.length > 20) throw new RegraError('O Impostor é para 3 a 20 pessoas.');
  if (new Set(names.map((p) => p.toLowerCase())).size !== names.length) throw new RegraError('Os nomes precisam ser diferentes.');
  const mode = config.mode ?? 'classico';
  if (!MODOS[mode]) throw new RegraError('Modo desconhecido.');
  const k = config.impostors ?? 1;
  if (!Number.isInteger(k) || k < 1 || k > maxImpostors(names.length)) throw new RegraError(`Com ${names.length} pessoas, use de 1 a ${maxImpostors(names.length)} impostor(es).`);
  const pool = mode === 'infiltrado' ? content.pares ?? [] : content.palavras ?? [];
  if (pool.length < 2) throw new RegraError('Não há palavras suficientes nas categorias escolhidas.');
  const cfg = {
    mode, impostors: k, hint: !!config.hint, knowEachOther: k > 1 && config.knowEachOther !== false && mode === 'classico',
    clueRounds: config.clueRounds ?? 2, vote: config.vote === 'aberto' ? 'aberto' : 'secreto',
    tie: config.tie === 'impostor' ? 'impostor' : 'revotar', finalGuess: config.finalGuess !== false, rounds: config.rounds ?? 1,
  };
  if (![1, 2, 3].includes(cfg.clueRounds)) throw new RegraError('Voltas de pistas: 1, 2 ou 3.');
  if (![1, 3, 5].includes(cfg.rounds)) throw new RegraError('Partida de 1, 3 ou 5 rodadas.');
  const s = {
    schemaVersion: SCHEMA, game: 'impostor', rng: { seed: seed >>> 0 }, players: names, cfg,
    pool: pool.map((x) => ({ ...x })), used: [...exclude],
    round: 0, scores: names.map(() => 0), results: [],
    phase: 'pass', deal: null, revealIdx: 0, clueRound: 1, clueTurn: 0,
    voters: [], voteIdx: 0, votes: {}, candidates: [], runoff: false, tally: null, accused: null, outcome: null, end: null,
  };
  dealRound(s);
  return s;
}

export const maxImpostors = (n) => Math.max(1, Math.floor((n - 1) / 3)); // [I4] impostores sempre minoria clara

function dealRound(s) {
  s.round += 1;
  const fresh = s.pool.filter((x) => !s.used.includes(x.id));
  const pool = fresh.length ? fresh : s.pool; // [I6] recomeça se esgotar
  const item = pick(s.rng, pool); s.used.push(item.id);
  let word, otherWord = null, category = item.categoria;
  if (s.cfg.mode === 'infiltrado') {
    const swap = int(s.rng, 2) === 1;
    word = swap ? item.b : item.a; otherWord = swap ? item.a : item.b;
  } else {
    word = item.palavra;
    if (s.cfg.mode === 'cegas') {
      const same = s.pool.filter((x) => x.categoria === item.categoria && x.id !== item.id);
      otherWord = pick(s.rng, same.length ? same : s.pool.filter((x) => x.id !== item.id)).palavra;
    }
  }
  const impostors = shuffle(s.rng, s.players.map((_, i) => i)).slice(0, s.cfg.impostors).sort((a, b) => a - b);
  s.deal = { word, otherWord, category, impostors, starter: int(s.rng, s.players.length) }; // [I1] qualquer pessoa pode começar
  Object.assign(s, { phase: 'pass', revealIdx: 0, clueRound: 1, clueTurn: 0, voters: [], voteIdx: 0, votes: {}, candidates: [], runoff: false, tally: null, accused: null, outcome: null });
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
export const isImpostor = (s, i) => s.deal.impostors.includes(i);

/** O que a pessoa i vê na própria carta secreta. Nunca é falado em voz alta. */
export function secretFor(s, i) {
  if (!Number.isInteger(i) || i < 0 || i >= s.players.length) throw new RegraError('Pessoa inválida.');
  const imp = isImpostor(s, i), m = s.cfg.mode;
  if (m === 'classico' && imp) {
    return { impostor: true, category: s.cfg.hint ? s.deal.category : null, partners: s.cfg.knowEachOther ? s.deal.impostors.filter((j) => j !== i).map((j) => s.players[j]) : [] };
  }
  // Às cegas / infiltrado: o impostor só recebe uma palavra diferente, sem aviso [I2]
  return { impostor: false, word: imp ? s.deal.otherWord : s.deal.word };
}

export function revealed(state) {
  const s = clone(state); need(s, 'pass');
  s.revealIdx += 1;
  if (s.revealIdx >= s.players.length) { s.phase = 'clues'; s.clueTurn = 0; }
  return s;
}

export const clueSpeaker = (s) => (s.deal.starter + s.clueTurn) % s.players.length;

/** Pista falada pela pessoa da vez (o app só controla a ordem). */
export function nextClue(state) {
  const s = clone(state); need(s, 'clues');
  s.clueTurn += 1;
  if (s.clueTurn >= s.players.length) {
    if (s.clueRound < s.cfg.clueRounds) { s.clueRound += 1; s.clueTurn = 0; }
    else s.phase = 'debate';
  }
  return s;
}
/** Encerrar pistas antes (a mesa decidiu debater). */
export function toDebate(state) { const s = clone(state); need(s, 'clues'); s.phase = 'debate'; return s; }

export function startVote(state) {
  const s = clone(state); need(s, 'debate');
  s.candidates = s.players.map((_, i) => i);
  s.voters = s.players.map((_, i) => i);
  s.voteIdx = 0; s.votes = {};
  s.phase = s.cfg.vote === 'aberto' ? 'vote-open' : 'vote-pass';
  return s;
}

export function readyToVote(state) { const s = clone(state); need(s, 'vote-pass'); s.phase = 'vote'; return s; }

/** Voto secreto da pessoa da vez. */
export function castVote(state, target) {
  const s = clone(state); need(s, 'vote');
  const voter = s.voters[s.voteIdx];
  if (!s.candidates.includes(target)) throw new RegraError('Escolha alguém da lista.');
  if (target === voter) throw new RegraError('Ninguém vota em si mesmo.');
  s.votes[voter] = target; s.voteIdx += 1;
  if (s.voteIdx < s.voters.length) { s.phase = 'vote-pass'; return s; }
  const tally = {}; for (const t of Object.values(s.votes)) tally[t] = (tally[t] ?? 0) + 1;
  return applyTally(s, tally);
}

/** Voto aberto: contagem de dedos apontados. */
export function openTally(state, counts) {
  const s = clone(state); need(s, 'vote-open');
  const tally = {}; let total = 0;
  for (const [k, v] of Object.entries(counts)) {
    const t = Number(k), n = v;
    if (String(t) !== k || typeof n !== 'number' || !Number.isInteger(n) || n < 0) throw new RegraError('Contagem inválida.');
    if (!n) continue;
    if (!s.candidates.includes(t)) throw new RegraError('Só valem votos nos candidatos.');
    if (n > s.voters.filter((x) => x !== t).length) throw new RegraError('Votos demais para uma pessoa (ninguém vota em si).');
    tally[t] = n; total += n;
  }
  if (total > s.voters.length) throw new RegraError(`Há mais votos (${total}) do que votantes (${s.voters.length}).`);
  if (!total) throw new RegraError('Registre os votos antes de apurar.');
  return applyTally(s, tally);
}

function applyTally(s, tally) {
  const max = Math.max(...Object.values(tally));
  const top = Object.keys(tally).filter((k) => tally[k] === max).map(Number).sort((a, b) => a - b);
  s.tally = { counts: tally, top, runoff: s.runoff };
  if (top.length > 1) {
    if (s.cfg.tie === 'revotar' && !s.runoff) { // [I3] uma nova votação só entre empatados; todos votam (menos em si)
      s.runoff = true; s.candidates = top; s.voters = s.players.map((_, i) => i);
      s.voteIdx = 0; s.votes = {}; s.phase = s.cfg.vote === 'aberto' ? 'vote-open' : 'vote-pass';
      return s;
    }
    return finishRound(s, 'empate'); // empate persistente: impostor escapa
  }
  s.accused = top[0];
  if (!isImpostor(s, s.accused)) return finishRound(s, 'inocente');
  if (s.cfg.finalGuess) { s.phase = 'guess'; return s; }
  return finishRound(s, 'pego');
}

/** Última chance: o impostor acusado diz a palavra; a mesa confere. */
export function judgeGuess(state, correct) {
  const s = clone(state); need(s, 'guess');
  if (typeof correct !== 'boolean') throw new RegraError('Resposta inválida.');
  return finishRound(s, correct ? 'adivinhou' : 'pego');
}

function finishRound(s, outcome) {
  const impostorsWin = outcome !== 'pego';
  s.outcome = { result: outcome, impostorsWin, accused: s.accused, impostors: [...s.deal.impostors], word: s.deal.word, otherWord: s.deal.otherWord };
  // [I5] pontos: cidade vence → +1 a cada inocente; impostor vence → +2 a cada impostor
  s.players.forEach((_, i) => {
    const imp = isImpostor(s, i);
    if (impostorsWin && imp) s.scores[i] += 2;
    if (!impostorsWin && !imp) s.scores[i] += 1;
  });
  s.results.push({ round: s.round, ...s.outcome });
  s.phase = 'reveal';
  return s;
}

export function nextRound(state) {
  const s = clone(state); need(s, 'reveal');
  if (s.round >= s.cfg.rounds) {
    const max = Math.max(...s.scores);
    s.end = { winners: s.scores.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0), max };
    s.phase = 'end'; return s;
  }
  dealRound(s); return s;
}
