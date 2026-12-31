// Palpite de Pato — motor puro. Referência de mecânica: Nem a Pato! (manual da 1ª edição, Grok Games).
// Decisões de adaptação marcadas [Dn] estão documentadas em docs/REGRAS_E_FONTES.md.
import { RegraError, shuffle, clone, int } from '../../core/rng.js';

export const SCHEMA = 1;
export const MODULOS = ['pontos', 'aposta', 'dobrei', 'mosca'];
export const MAX_BID = 999_999_999_999; // limite prático: sempre existe um palpite maior possível
const nextIdx = (s, i) => (i + 1) % s.players.length;
const validIdx = (s, i) => Number.isInteger(i) && i >= 0 && i < s.players.length;
const checkBid = (v) => { if (!Number.isSafeInteger(v) || v < 0 || v > MAX_BID) throw new RegraError('O palpite precisa ser um número inteiro de 0 a 999.999.999.999.'); };

/**
 * @param {{players:string[], rounds?:number, deckSize?:number, modules?:Record<string,boolean>, mode?:'assistido'|'mesa', starter?:number|null}} config
 * @param {Array} cards cartas no formato do contrato (id, tema, pontos, perguntas[6])
 * @param {number} seed
 */
export function setup(config, cards, seed) {
  const players = (config.players || []).map((p) => String(p).trim()).filter(Boolean);
  if (players.length < 2 || players.length > 10) throw new RegraError('O Palpite de Pato é para 2 a 10 pessoas.');
  if (new Set(players.map((p) => p.toLowerCase())).size !== players.length) throw new RegraError('Os nomes precisam ser diferentes.');
  const rounds = config.rounds ?? 10;
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 30) throw new RegraError('Número de rodadas inválido.');
  const ids = new Set();
  for (const c of cards) {
    if (ids.has(c.id)) throw new RegraError(`Carta repetida no baralho: ${c.id}`);
    ids.add(c.id);
    if (c.perguntas?.length !== 6) throw new RegraError(`Carta ${c.id} sem seis perguntas.`);
  }
  const deckSize = Math.min(config.deckSize ?? 50, cards.length);
  if (deckSize < rounds) throw new RegraError(`O monte precisa de pelo menos ${rounds} cartas (há ${cards.length}).`);
  const modules = Object.fromEntries(MODULOS.map((m) => [m, !!config.modules?.[m]]));
  const rng = { seed: seed >>> 0 };
  const deckCards = shuffle(rng, cards).slice(0, deckSize);
  const starter = config.starter ?? int(rng, players.length); // [D1] sorteio do primeiro jogador
  if (!Number.isInteger(starter) || starter < 0 || starter >= players.length) throw new RegraError('Jogador inicial inválido.');
  const s = {
    schemaVersion: SCHEMA, game: 'pato', rng,
    players, rounds, modules, mode: config.mode === 'mesa' ? 'mesa' : 'assistido',
    cards: Object.fromEntries(deckCards.map((c) => [c.id, {
      id: c.id, tema: c.tema, pontos: c.pontos, area: c.area ?? null,
      perguntas: c.perguntas.map((q) => ({ texto: q.texto, resposta: q.resposta, unidade: q.unidade ?? '', explicacao: q.explicacao ?? '', fonte: q.fonte ?? '', url: q.url ?? null })),
    }])),
    monte: deckCards.map((c) => c.id), current: null, discard: [],
    collections: players.map(() => []), dobrei: players.map(() => 0),
    round: 0, starter, turn: starter, phase: 'choose', selected: null,
    bids: [], challenge: null, mustBid: false, result: null, history: [], end: null,
  };
  drawRound(s);
  return s;
}

function drawRound(s) {
  if (s.monte.length === 0) { finish(s, 'monte-vazio'); return; } // [D5]
  s.round += 1; s.current = s.monte.shift();
  s.phase = 'choose'; s.selected = null; s.bids = []; s.challenge = null; s.mustBid = false; s.result = null;
  s.turn = s.starter;
}

const need = (s, ...phases) => { if (!phases.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
export const currentCard = (s) => (s.current ? s.cards[s.current] : null);
export const currentQuestion = (s) => (s.selected === null ? null : currentCard(s).perguntas[s.selected]);
export const lastBid = (s) => s.bids.at(-1) ?? null;

export function choose(state, index) {
  const s = clone(state); need(s, 'choose');
  if (!Number.isInteger(index) || index < 0 || index > 5) throw new RegraError('Escolha um número de 1 a 6.');
  s.selected = index; s.phase = 'bid'; return s;
}

function isDouble(s, value) {
  const prev = lastBid(s);
  return !!(s.modules.dobrei && prev && prev.value >= 1 && value >= prev.value * 2); // [D3] anterior 0 não conta
}

/** Palpite da pessoa da vez (modo assistido). */
export function bid(state, value) {
  const s = clone(state); need(s, 'bid');
  checkBid(value);
  const prev = lastBid(s);
  if (prev && value <= prev.value) throw new RegraError(`O palpite precisa ser maior que ${prev.value.toLocaleString('pt-BR')}.`);
  s.bids.push({ player: s.turn, value, dobrei: isDouble(s, value) });
  s.mustBid = false; s.turn = nextIdx(s, s.turn); return s;
}

/** Modo mesa: registra direto o último palpite dito em voz alta (e, opcionalmente, o anterior, para o Dobrei!). */
export function mesa(state, { bidder, value, previous = null, previousBidder = null }) {
  const s = clone(state); need(s, 'bid');
  if (s.mode !== 'mesa') throw new RegraError('O registro direto só existe no modo mesa.');
  if (s.modules.dobrei) throw new RegraError('Com o Dobrei! ligado, registre cada palpite para não perder bônus.');
  if (s.bids.length) throw new RegraError('Já há palpites registrados nesta rodada.');
  if (!validIdx(s, bidder)) throw new RegraError('Escolha quem deu o último palpite.');
  checkBid(value);
  if (previous !== null) {
    checkBid(previous);
    if (previous >= value) throw new RegraError('O palpite anterior precisa ser menor que o último.');
    const pb = previousBidder ?? (bidder - 1 + s.players.length) % s.players.length;
    if (!validIdx(s, pb)) throw new RegraError('Pessoa do palpite anterior inválida.');
    if (pb === bidder) throw new RegraError('Os dois últimos palpites não podem ser da mesma pessoa.');
    s.bids.push({ player: pb, value: previous, dobrei: false, mesa: true });
  }
  s.bids.push({ player: bidder, value, dobrei: isDouble(s, value), mesa: true });
  s.turn = nextIdx(s, bidder); return s;
}

/**
 * Contestação. type 'nem' (Nem a Pato!) ou 'mosca' (Na Mosca!). Quem contesta é a pessoa da vez;
 * no modo mesa pode-se informar outra pessoa (registro do que aconteceu à mesa).
 */
export function challenge(state, type = 'nem', challenger = null) {
  const s = clone(state); need(s, 'bid');
  const last = lastBid(s);
  if (!last) throw new RegraError('Ainda não há palpite para contestar.');
  if (s.mustBid) throw new RegraError('Quem desistiu da aposta precisa dar um palpite maior.');
  if (type === 'mosca' && !s.modules.mosca) throw new RegraError('O módulo Na Mosca! está desligado.');
  if (!['nem', 'mosca'].includes(type)) throw new RegraError('Contestação inválida.');
  let who = s.turn;
  if (challenger !== null && challenger !== s.turn) {
    if (s.mode !== 'mesa') throw new RegraError('Só a pessoa da vez pode contestar.');
    if (!validIdx(s, challenger)) throw new RegraError('Escolha quem contestou.');
    who = challenger;
  }
  if (who === last.player) throw new RegraError('Ninguém contesta o próprio palpite.');
  s.challenge = { challenger: who, bidder: last.player, value: last.value, type, bet: false };
  if (type === 'nem' && s.modules.aposta) { s.phase = 'bet-offer'; return s; }
  return resolve(s);
}

/** Quer Apostar?: a pessoa contestada decide se propõe a aposta. */
export function offerBet(state, offer) {
  const s = clone(state); need(s, 'bet-offer');
  if (!offer) return resolve(s);
  s.phase = 'bet-choice'; return s;
}

/** Quem contestou aceita (mantém) ou recua — recuar obriga a dar um palpite maior. */
export function answerBet(state, keep) {
  const s = clone(state); need(s, 'bet-choice');
  if (keep) { s.challenge.bet = true; return resolve(s); }
  if (s.challenge.value >= MAX_BID) throw new RegraError('Não há palpite maior possível: a aposta precisa ser mantida.');
  s.turn = s.challenge.challenger; s.challenge = null; s.mustBid = true; s.phase = 'bid';
  s.history.push({ round: s.round, event: 'aposta-recusada' });
  return s;
}

function resolve(s) {
  const card = currentCard(s), q = card.perguntas[s.selected], answer = q.resposta, c = s.challenge;
  const r = { round: s.round, cardId: s.current, tema: card.tema, question: s.selected, answer, bids: s.bids.map((b) => ({ ...b })), ...c, receivers: [], taken: [], dobreiGanhos: [], exact: c.value === answer };
  const confirmDobrei = (lastWrong) => {
    s.bids.forEach((b, i) => {
      if (!b.dobrei) return;
      if (i === s.bids.length - 1 && lastWrong) { r.dobreiPerdido = b.player; return; }
      s.dobrei[b.player] += 1; r.dobreiGanhos.push(b.player);
    });
  };
  if (c.type === 'mosca') {
    if (r.exact) {
      r.outcome = 'mosca-acerto'; s.discard.push(s.current); confirmDobrei(false);
    } else {
      // [D4] Na Mosca errado: quem gritou leva a carta da rodada + todo o monte e perde imediatamente.
      r.outcome = 'mosca-erro'; r.receivers = [c.challenger];
      r.taken = [s.current, ...s.monte]; s.collections[c.challenger].push(...r.taken); s.monte = [];
      confirmDobrei(c.value > answer);
      s.current = null; s.starter = c.challenger; s.result = r; s.phase = 'reveal'; s.history.push(r);
      s.end = { reason: 'mosca', losers: [c.challenger] };
      return s;
    }
  } else {
    const wrong = c.value > answer;
    const loser = wrong ? c.bidder : c.challenger;
    r.outcome = wrong ? 'palpite-alto' : 'palpite-valido'; r.receivers = [loser];
    r.taken = [s.current];
    if (c.bet) { // [D6] aposta mantida: carta da rodada + a próxima do monte (se houver)
      if (s.monte.length) r.taken.push(s.monte.shift()); else r.betShort = true;
    }
    s.collections[loser].push(...r.taken);
    confirmDobrei(wrong);
  }
  s.current = null; s.starter = c.challenger; // quem contestou começa a próxima rodada
  s.result = r; s.phase = 'reveal'; s.history.push(r);
  return s;
}

export function next(state) {
  const s = clone(state); need(s, 'reveal');
  if (s.end) { finish(s, s.end.reason); return s; } // Na Mosca errado encerra a partida
  if (s.round >= s.rounds) { finish(s, 'rodadas'); return s; }
  drawRound(s); return s;
}

export function points(s, i) { return s.collections[i].reduce((t, id) => t + s.cards[id].pontos, 0); }
export function netPoints(s, i) { return Math.max(0, points(s, i) - (s.modules.dobrei ? s.dobrei[i] : 0)); } // [D2]

export function standings(s) {
  return s.players.map((name, i) => ({ i, name, cards: s.collections[i].length, points: points(s, i), dobrei: s.dobrei[i], net: netPoints(s, i) }));
}

/** Índices de quem perde. Básico: mais cartas → mais pontos. Pontos de Pato: mais pontos → mais cartas. */
export function losers(s) {
  if (s.end?.reason === 'mosca') return [...s.end.losers];
  const st = standings(s);
  const [a, b] = s.modules.pontos ? ['net', 'cards'] : ['cards', 'net'];
  const maxA = Math.max(...st.map((x) => x[a]));
  const tierA = st.filter((x) => x[a] === maxA);
  const maxB = Math.max(...tierA.map((x) => x[b]));
  return tierA.filter((x) => x[b] === maxB).map((x) => x.i);
}

function finish(s, reason) {
  const fixed = s.end?.reason === 'mosca' ? [...s.end.losers] : null;
  s.phase = 'end';
  if (s.current) { s.monte.unshift(s.current); s.current = null; }
  s.end = { reason, losers: [] };
  s.end.losers = fixed ?? losers(s);
}

/** Invariante: monte, carta atual, coleções e descarte particionam o baralho da partida. */
export function checkPartition(s) {
  const all = [...s.monte, ...(s.current ? [s.current] : []), ...s.collections.flat(), ...s.discard];
  const set = new Set(all);
  return set.size === all.length && set.size === Object.keys(s.cards).length && all.every((id) => id in s.cards);
}
