// Senha Cruzada — associação de palavras em grade 5×5 (mecânica de referência: Codenames / Codenames Duet).
// Nomes, textos, palavras e arte originais. Decisões [S] em docs/REGRAS_E_FONTES.md.
import { RegraError, shuffle, clone, int } from '../../core/rng.js';
import { derive, seed25 } from '../../core/mesa.js';

export const SCHEMA = 1;
export const TIMES = ['verde', 'terra']; // equipes: Verde e Terracota
export const SIZE = 25;

/**
 * Chave da partida, calculável em qualquer aparelho só com a semente (modo multi-celular).
 * equipes: { start, cells: ['verde'|'terra'|'neutro'|'armadilha'] } — 9 para quem começa, 8 para a outra, 7 neutras, 1 armadilha.
 * dupla: { sides: [cellsA, cellsB] } com 'alvo'|'neutro'|'armadilha' — 15 alvos distintos no total, 3 armadilhas por lado.
 */
export function keyFor(mode, seed) {
  const rng = { seed: derive(seed, 7) };
  const pos = shuffle(rng, [...Array(SIZE).keys()]);
  if (mode === 'equipes') {
    const start = int(rng, 2), first = TIMES[start], second = TIMES[1 - start];
    const cells = Array(SIZE).fill('neutro');
    pos.forEach((p, k) => { cells[p] = k < 9 ? first : k < 17 ? second : k < 18 ? 'armadilha' : 'neutro'; });
    return { start, cells };
  }
  // dupla — distribuição [lado A, lado B] → quantidade (soma 25; 9 alvos e 3 armadilhas por lado; 15 alvos distintos)
  const plan = [['alvo', 'alvo', 3], ['alvo', 'neutro', 5], ['neutro', 'alvo', 5], ['alvo', 'armadilha', 1], ['armadilha', 'alvo', 1],
    ['armadilha', 'armadilha', 1], ['armadilha', 'neutro', 1], ['neutro', 'armadilha', 1], ['neutro', 'neutro', 7]];
  const A = Array(SIZE), B = Array(SIZE); let k = 0;
  for (const [a, b, q] of plan) for (let j = 0; j < q; j++) { A[pos[k]] = a; B[pos[k]] = b; k++; }
  return { sides: [A, B] };
}

/** config: { mode: 'equipes'|'dupla', players?: [a,b] (dupla), turns: 9|11 (dupla), teams?: [[nomes],[nomes]] } */
export function setup(config, words, seed) {
  const mode = config.mode === 'dupla' ? 'dupla' : 'equipes';
  const uniq = [...new Set(words.map((w) => String(w).trim()).filter(Boolean))];
  if (uniq.length < SIZE) throw new RegraError('Palavras insuficientes para a grade.');
  const sd = seed25(seed);
  const grid = shuffle({ seed: derive(sd, 3) }, uniq).slice(0, SIZE);
  const s = { schemaVersion: SCHEMA, game: 'senha', seed: sd, mode, grid, revealed: Array(SIZE).fill(null), log: [], phase: 'clue', end: null };
  if (mode === 'equipes') {
    const key = keyFor('equipes', sd);
    s.turn = key.start; s.teams = config.teams ?? [[], []];
    s.left = TIMES.map((t) => key.cells.filter((c) => c === t).length);
  } else {
    const players = config.players ?? ['Pessoa 1', 'Pessoa 2'];
    if (!Array.isArray(players) || players.length !== 2 || players.some((p) => typeof p !== 'string' || !p.trim())) throw new RegraError('O modo dupla é para 2 pessoas.');
    const turns = config.turns ?? 9;
    if (![9, 11].includes(turns)) throw new RegraError('Rodadas: 9 (padrão) ou 11 (fácil).');
    Object.assign(s, { players, turns, turnsLeft: turns, giver: 0, neutralFor: Array(SIZE).fill(null).map(() => [false, false]), found: 0 });
  }
  s.clue = null; s.guessesLeft = 0;
  return s;
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
export const key = (s) => keyFor(s.mode, s.seed);

/** Mestre (ou quem dá a pista na dupla) registra a pista: palavra + número (0 = sem limite fixo? não: 0–9; ∞ não usado). */
export function giveClue(state, word, n) {
  const s = clone(state); need(s, 'clue');
  const w = String(word ?? '').trim();
  if (!w || /\s/.test(w)) throw new RegraError('A pista é UMA palavra.');
  if (s.grid.some((g, i) => !s.revealed[i] && norm(g) === norm(w))) throw new RegraError('A pista não pode ser uma palavra da grade.');
  if (!Number.isInteger(n) || n < 0 || n > 9) throw new RegraError('Número de 0 a 9.');
  s.clue = { word: w, n };
  s.guessesLeft = s.mode === 'equipes' ? (n === 0 ? SIZE : n + 1) : SIZE; // [S2] até n+1 palpites; 0 = livre
  s.log.push({ type: 'pista', who: s.mode === 'equipes' ? TIMES[s.turn] : s.players[s.giver], word: w, n });
  s.phase = 'guess';
  return s;
}
const norm = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function guess(state, i) {
  const s = clone(state); need(s, 'guess');
  if (!Number.isInteger(i) || i < 0 || i >= SIZE) throw new RegraError('Escolha uma palavra da grade.');
  return s.mode === 'equipes' ? guessTeams(s, i) : guessDuo(s, i);
}

function guessTeams(s, i) {
  if (s.revealed[i]) throw new RegraError('Essa palavra já foi revelada.');
  const c = key(s).cells[i], mine = TIMES[s.turn];
  s.revealed[i] = c; s.log.push({ type: 'palpite', team: mine, word: s.grid[i], result: c });
  if (c === 'armadilha') return finish(s, TIMES[1 - s.turn], 'armadilha');
  if (c !== 'neutro') s.left[TIMES.indexOf(c)] -= 1;
  if (s.left[TIMES.indexOf(c)] === 0 && c !== 'neutro') return finish(s, c, 'completou');
  if (c === mine) { s.guessesLeft -= 1; if (s.guessesLeft > 0) return s; }
  return passTurn(s);
}

function guessDuo(s, i) {
  const giverSide = key(s).sides[s.giver];
  if (s.revealed[i] === 'alvo') throw new RegraError('Esse alvo já foi encontrado.');
  const guesser = 1 - s.giver;
  if (s.neutralFor[i][s.giver]) throw new RegraError('Essa palavra já foi descartada com as pistas desta pessoa.');
  const c = giverSide[i];
  s.log.push({ type: 'palpite', who: s.players[guesser], word: s.grid[i], result: c });
  if (c === 'armadilha') return finish(s, 'derrota', 'armadilha');
  if (c === 'alvo') {
    s.revealed[i] = 'alvo'; s.found += 1;
    if (s.found === 15) return finish(s, 'vitoria', 'completou');
    return s;
  }
  s.neutralFor[i][s.giver] = true; // [S4] neutro só do ponto de vista de quem deu a pista
  return passTurn(s);
}

/** Equipe/pessoa encerra os palpites voluntariamente (após ao menos 1 palpite na dupla? livre). */
export function stopGuessing(state) {
  const s = clone(state); need(s, 'guess');
  return passTurn(s);
}

function passTurn(s) {
  s.clue = null; s.guessesLeft = 0;
  if (s.mode === 'equipes') { s.turn = 1 - s.turn; s.phase = 'clue'; return s; }
  s.turnsLeft -= 1;
  if (s.turnsLeft <= 0) return finish(s, 'derrota', 'tempo');
  // [S3] alterna quem dá a pista, mas quem já achou todos os seus 9 alvos não precisa mais dar pistas
  const next = 1 - s.giver;
  s.giver = targetsLeft(s, next) ? next : s.giver;
  s.phase = 'clue';
  return s;
}
/** Alvos ainda não encontrados na chave de uma pessoa (ela precisa dar pistas para eles). */
export const targetsLeft = (s, side) => key(s).sides[side].filter((c, i) => c === 'alvo' && s.revealed[i] !== 'alvo').length;

function finish(s, winner, why) { s.phase = 'end'; s.end = { winner, why }; s.clue = null; return s; }

/** O que a mesa pode ver: palavras + revelações. A chave só via key(s), em tela protegida. */
export function publicCells(s) {
  return s.grid.map((w, i) => ({ w, revealed: s.revealed[i], neutral: s.mode === 'dupla' ? s.neutralFor[i] : null }));
}
