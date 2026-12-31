// Uníssono — cooperativo de sintonia silenciosa (mecânica de referência: The Mind). Exige mãos privadas
// simultâneas: roda com UM celular por pessoa, ligados só pelo código da mesa (sem internet).
// Decisões [U] em docs/REGRAS_E_FONTES.md.
import { RegraError, shuffle, clone } from '../../core/rng.js';
import { derive, seed25 } from '../../core/mesa.js';

export const SCHEMA = 1;
export const MAX_LIVES = 5, MAX_STARS = 3;
/** Níveis por número de pessoas [U1]. */
export const levelsFor = (n) => ({ 2: 12, 3: 10, 4: 8 })[n] ?? 7;
/** Recompensa ao concluir um nível [U2] (calendário próprio). */
export const rewardAfter = (level) => (level % 3 === 0 ? 'vida' : level % 3 === 2 ? 'estrela' : null);

/** Mãos do nível: cada pessoa recebe `level` cartas de 1 a 100, sem repetição. Mesmo resultado em todo aparelho. */
export function dealLevel(seed, level, n) {
  if (!Number.isInteger(n) || n < 2 || n > 6) throw new RegraError('Uníssono é para 2 a 6 pessoas.');
  if (!Number.isInteger(level) || level < 1 || level * n > 100) throw new RegraError('Nível inválido.');
  const deck = shuffle({ seed: derive(seed25(seed), 23, level) }, Array.from({ length: 100 }, (_, i) => i + 1));
  return Array.from({ length: n }, (_, p) => deck.slice(p * level, (p + 1) * level).sort((a, b) => a - b));
}

/* ---------- Celular da mesa (estado público) ---------- */
export function setupTable(n, seed) {
  dealLevel(seed, 1, n);
  return { schemaVersion: SCHEMA, game: 'unissono', seed: seed25(seed), n, level: 1, maxLevel: levelsFor(n), lives: n, maxLives: Math.max(MAX_LIVES, n), stars: 1, phase: 'play', log: [] };
}
const need = (s) => { if (s.phase !== 'play') throw new RegraError('A partida já terminou.'); };

export function levelDone(state) {
  const s = clone(state); need(s);
  const r = rewardAfter(s.level);
  s.log.push({ level: s.level, event: 'concluiu', reward: r });
  if (r === 'vida') s.lives = Math.min(s.maxLives ?? Math.max(MAX_LIVES, s.n), s.lives + 1); // [U2] recompensa nunca reduz
  if (r === 'estrela') s.stars = Math.min(MAX_STARS, s.stars + 1);
  if (s.level >= s.maxLevel) { s.phase = 'won'; return s; }
  s.level += 1;
  return s;
}
/** Carta jogada fora de ordem: perde 1 vida; todos descartam as cartas menores que a jogada (feito em cada celular). */
export function mistake(state) {
  const s = clone(state); need(s);
  s.lives -= 1; s.log.push({ level: s.level, event: 'erro' });
  if (s.lives <= 0) s.phase = 'lost';
  return s;
}
/** Estrela: todos concordam e cada pessoa descarta a sua menor carta. */
export function useStar(state) {
  const s = clone(state); need(s);
  if (s.stars <= 0) throw new RegraError('Sem estrelas.');
  s.stars -= 1; s.log.push({ level: s.level, event: 'estrela' });
  return s;
}

/* ---------- Celular de cada pessoa (mão privada) ---------- */
export function hand(seed, level, n, seat) {
  if (!Number.isInteger(seat) || seat < 0 || seat >= n) throw new RegraError('Assento inválido.');
  return dealLevel(seed, level, n)[seat];
}
/** Cartas ainda na mão, dado o que foi jogado/descartado neste nível. */
export const inHand = (cards, gone) => cards.filter((c) => !gone.includes(c));
/** Após um erro com a carta `played` na mesa: o que esta mão deve descartar (todas as menores). */
export const discardBelow = (cards, gone, played) => inHand(cards, gone).filter((c) => c < played);
/** Após uma estrela: a menor carta desta mão. */
export const lowest = (cards, gone) => inHand(cards, gone)[0] ?? null;
