// Cidade Dorme — motor puro do modo clássico (assassinos, detetive, anjo, cidadãos).
// Fontes e decisões [Cn] em docs/REGRAS_E_FONTES.md. Papéis de expansão entram por ROLES + NIGHT_ORDER.
import { RegraError, shuffle, clone, int } from '../../core/rng.js';

export const SCHEMA = 1;
export const ROLES = {
  assassino: { nome: 'Assassino', faccao: 'crime', plural: 'Assassinos', noite: 'Escolham juntos quem vai sair de cena.' },
  anjo: { nome: 'Anjo', faccao: 'cidade', noite: 'Escolha alguém para proteger esta noite.' },
  detetive: { nome: 'Detetive', faccao: 'cidade', noite: 'Aponte alguém para investigar.' },
  cidadao: { nome: 'Cidadão', faccao: 'cidade' },
};
export const NIGHT_ORDER = ['assassino', 'anjo', 'detetive']; // [C1]

/** Sugestão de assassinos por tamanho da mesa [C2]. */
export function suggestKillers(n) { return n <= 7 ? 1 : n <= 11 ? 2 : n <= 15 ? 3 : 4; }

export function defaultConfig(n) {
  return {
    killers: suggestKillers(n), detetive: n >= 5, anjo: n >= 5,
    anjoSelf: true, anjoRepeat: false, revealOnDeath: true, tie: 'ninguem', narrator: 'humano',
  };
}

export function validate(n, cfg) {
  const errs = [], warns = [];
  if (n < 4 || n > 30) errs.push('Cidade Dorme é para 4 a 30 pessoas (fora o narrador).');
  if (!Number.isInteger(cfg.killers) || cfg.killers < 1) errs.push('É preciso pelo menos 1 assassino.');
  const special = cfg.killers + (cfg.detetive ? 1 : 0) + (cfg.anjo ? 1 : 0);
  if (special > n) errs.push('Há mais papéis especiais do que pessoas.');
  if (cfg.killers * 2 >= n) errs.push('Com tantos assassinos o crime já começa vencendo.');
  else if (cfg.killers > suggestKillers(n)) warns.push(`Para ${n} pessoas sugerimos ${suggestKillers(n)} assassino(s); a cidade fica em desvantagem.`);
  else if (cfg.killers < suggestKillers(n)) warns.push(`Para ${n} pessoas sugerimos ${suggestKillers(n)} assassino(s); o crime fica em desvantagem.`);
  if (!cfg.detetive && !cfg.anjo && n >= 6) warns.push('Sem detetive nem anjo, a cidade depende só da conversa — bom para iniciantes, mas difícil.');
  return { errs, warns };
}

export function setup(players, cfg, seed) {
  const names = players.map((p) => String(p).trim()).filter(Boolean);
  if (new Set(names.map((p) => p.toLowerCase())).size !== names.length) throw new RegraError('Os nomes precisam ser diferentes.');
  const { errs } = validate(names.length, cfg);
  if (errs.length) throw new RegraError(errs[0]);
  const rng = { seed: seed >>> 0 };
  const bag = [...Array(cfg.killers).fill('assassino'), ...(cfg.detetive ? ['detetive'] : []), ...(cfg.anjo ? ['anjo'] : [])];
  while (bag.length < names.length) bag.push('cidadao');
  const roles = shuffle(rng, bag);
  return {
    schemaVersion: SCHEMA, game: 'cidade', rng, cfg: { ...cfg }, players: names, roles,
    alive: names.map(() => true), phase: 'reveal', revealIdx: 0,
    night: 0, steps: [], stepIdx: 0, actions: {}, lastProtected: null,
    morning: null, votes: null, verdict: null,
    publicLog: [], privateLog: [], winner: null,
  };
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
export const living = (s) => s.players.map((_, i) => i).filter((i) => s.alive[i]);
const has = (s, role) => s.roles.includes(role);
const aliveWith = (s, role) => living(s).filter((i) => s.roles[i] === role);

/** Distribuição secreta: cada pessoa vê o próprio papel (aparelho passa de mão em mão). */
export function roleCard(s, i) {
  const r = s.roles[i];
  const partners = r === 'assassino' ? s.players.filter((_, j) => j !== i && s.roles[j] === 'assassino') : [];
  return { role: r, ...ROLES[r], partners };
}
export function revealed(state) {
  const s = clone(state); need(s, 'reveal');
  s.revealIdx += 1;
  if (s.revealIdx >= s.players.length) startNight(s);
  return s;
}

function startNight(s) {
  s.night += 1; s.phase = 'night'; s.actions = {}; s.stepIdx = 0; s.morning = null; s.votes = null; s.verdict = null;
  // Passos para todo papel presente na partida — inclusive mortos — para não revelar quem saiu [C6].
  s.steps = NIGHT_ORDER.filter((r) => has(s, r)).map((role) => ({ role, active: aliveWith(s, role).length > 0 }));
}

export const currentStep = (s) => (s.phase === 'night' ? s.steps[s.stepIdx] : null);

export function validTargets(s, role) {
  const al = living(s);
  if (role === 'assassino') return al.filter((i) => s.roles[i] !== 'assassino'); // [C3]
  if (role === 'anjo') return al.filter((i) => (s.cfg.anjoSelf || s.roles[i] !== 'anjo') && (s.cfg.anjoRepeat || i !== s.lastProtected));
  if (role === 'detetive') return al.filter((i) => s.roles[i] !== 'detetive');
  return [];
}

/** Ação noturna do papel da vez. target = índice; o detetive recebe resposta privada. */
export function nightAction(state, target) {
  const s = clone(state); need(s, 'night');
  const step = currentStep(s);
  if (!step.active) throw new RegraError('Ninguém com este papel está vivo; aguarde o tempo do narrador.');
  if (!validTargets(s, step.role).includes(target)) throw new RegraError('Escolha inválida para este papel.');
  s.actions[step.role] = target;
  let secret = null;
  if (step.role === 'detetive') {
    secret = { investigated: target, isKiller: s.roles[target] === 'assassino' }; // [C4]
    s.privateLog.push({ night: s.night, role: 'detetive', target, isKiller: secret.isKiller });
  } else s.privateLog.push({ night: s.night, role: step.role, target });
  s.lastSecret = secret;
  return advance(s);
}

/** Passo de papel sem ninguém vivo: a UI espera um tempo plausível e chama isto. */
export function skipStep(state) {
  const s = clone(state); need(s, 'night');
  if (currentStep(s).active) throw new RegraError('Este papel ainda precisa agir.');
  s.lastSecret = null; return advance(s);
}

function advance(s) {
  s.stepIdx += 1;
  if (s.stepIdx < s.steps.length) return s;
  // Amanhecer
  const victim = s.actions.assassino ?? null;
  const saved = victim !== null && s.actions.anjo === victim;
  s.lastProtected = s.actions.anjo ?? null;
  const deaths = [];
  if (victim !== null && !saved) { s.alive[victim] = false; deaths.push(victim); }
  s.morning = { night: s.night, deaths, saved, roles: s.cfg.revealOnDeath ? deaths.map((i) => s.roles[i]) : null };
  s.publicLog.push({ type: 'manha', night: s.night, deaths, saved });
  s.phase = 'morning';
  checkWin(s);
  return s;
}

export function toDay(state) {
  const s = clone(state); need(s, 'morning'); s.phase = 'day'; return s;
}

/** Votação: votes[i] = alvo ou null (abstenção). Só vivos votam e recebem voto. */
export function vote(state, votes) {
  const s = clone(state); need(s, 'day');
  const al = living(s), tally = {};
  for (const i of al) {
    const t = votes[i];
    if (t === null || t === undefined) continue;
    if (!s.alive[t]) throw new RegraError('Só é possível votar em quem está vivo.');
    if (t === i) throw new RegraError('Ninguém vota em si mesmo.');
    tally[t] = (tally[t] ?? 0) + 1;
  }
  for (const [i, v] of Object.entries(votes)) if (!s.alive[i] && v !== null && v !== undefined) throw new RegraError('Quem saiu do jogo não vota.');
  return applyTally(s, tally);
}

/** Votação por contagem de mãos levantadas: counts[alvo] = número de votos. */
export function voteCounts(state, counts) {
  const s = clone(state); need(s, 'day');
  const tally = {}; let total = 0;
  for (const [k, v] of Object.entries(counts)) {
    const t = Number(k), n = Number(v);
    if (!Number.isInteger(n) || n < 0) throw new RegraError('Contagem inválida.');
    if (!n) continue;
    if (!s.alive[t]) throw new RegraError('Só é possível votar em quem está vivo.');
    if (n > living(s).length - 1) throw new RegraError('Ninguém vota em si mesmo: votos demais para uma pessoa.');
    tally[t] = n; total += n;
  }
  if (total > living(s).length) throw new RegraError(`Há mais votos (${total}) do que pessoas vivas (${living(s).length}).`);
  return applyTally(s, tally);
}

function applyTally(s, tally) {
  if (s.revote && Object.keys(tally).some((k) => tally[k] > 0 && !s.revote.includes(Number(k)))) throw new RegraError('Na nova votação só valem os empatados.');
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter((k) => tally[k] === max).map(Number);
  let out = null;
  if (max > 0 && top.length === 1) out = top[0];
  s.votes = { tally, top, max };
  if (out === null && top.length > 1 && s.cfg.tie === 'revotar' && !s.revote) {
    s.revote = top; s.verdict = { tie: top, revote: true };
    s.publicLog.push({ type: 'empate', night: s.night, top });
    return s; // continua em 'day' restrito aos empatados
  }
  if (s.revote && out !== null && !s.revote.includes(out)) throw new RegraError('Na nova votação só valem os empatados.');
  s.revote = null;
  if (out !== null) s.alive[out] = false;
  s.verdict = { out, role: out !== null && s.cfg.revealOnDeath ? s.roles[out] : null, tie: out === null ? top : [] };
  s.publicLog.push({ type: 'votacao', night: s.night, out, tally });
  s.phase = 'verdict';
  checkWin(s);
  return s;
}

export function toNight(state) {
  const s = clone(state); need(s, 'verdict'); startNight(s); return s;
}

function checkWin(s) {
  const k = aliveWith(s, 'assassino').length, others = living(s).length - k;
  if (k === 0) s.winner = 'cidade';
  else if (k >= others) s.winner = 'crime'; // [C5]
  if (s.winner) { s.phase = 'end'; s.publicLog.push({ type: 'fim', winner: s.winner }); }
}

/** Tempo de espera simulado para papéis sem ninguém vivo (ms), para a voz não denunciar. */
export function dummyWait(state) { const s = clone(state); return { s, ms: 6000 + int(s.rng, 5000) }; }
