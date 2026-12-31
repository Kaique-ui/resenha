// Cidade Dorme+ — motor do modo NARRADOR HUMANO assistido. Os poderes são resolvidos pelo narrador seguindo
// as fichas de docs/PAPEIS_CIDADE.md; o app cuida de composição, sorteio secreto, roteiro noturno por prioridade,
// cargas, mortes, votação, registro público/privado e sugestão de vitória. Decisões [P] em docs/REGRAS_E_FONTES.md.
import { RegraError, shuffle, clone } from '../../core/rng.js';

export const SCHEMA = 1;
export const FACCOES = { cidade: 'Cidade', hostil: 'Hostis', independente: 'Independentes' };
export const CLASSES = { 'família': 'Família', 'avançado': 'Avançado', experimental: 'Experimental', descartar: 'Descartado' };
const MULTI = new Set(['cidadao', 'assassino', 'lobisomem']); // podem repetir; gemeos é sempre par
export const DAY_LIMIT = 6;

export const suggestHostile = (n) => (n <= 7 ? 1 : n <= 11 ? 2 : n <= 15 ? 3 : 4);

/** Presets por tamanho. Retorna { roleId: cópias }. Nunca usa experimentais/descartados. */
export const PRESETS = {
  familia: 'Família — poucos poderes, fácil de narrar',
  estrategico: 'Estratégico — mais informação e blefe',
  sobrenatural: 'Sobrenatural — lobisomens, bruxa e anjo',
  caotico: 'Caótico — independentes com metas próprias',
};
export function preset(name, n) {
  const k = suggestHostile(n), c = {};
  const add = (id, q = 1) => { c[id] = (c[id] ?? 0) + q; };
  const fill = () => { const used = Object.values(c).reduce((a, b) => a + b, 0); if (n - used > 0) add('cidadao', n - used); };
  if (name === 'familia') {
    add('assassino', k); add('detetive'); add('medico');
    if (n >= 7) add('prefeito'); if (n >= 9) add('vigia'); if (n >= 11) add('gemeos', 2); if (n >= 13) add('escudeiro'); if (n >= 10) add('sobrevivente');
  } else if (name === 'estrategico') {
    add('assassino', Math.max(1, k - 1)); if (k >= 2) add('falsificador'); if (k >= 3) add('silenciador');
    add('detetive'); add('medico'); if (n >= 7) add('rastreador'); if (n >= 8) add('cacador'); if (n >= 9) add('bobo-da-corte'); if (n >= 10) add('bibliotecario'); if (n >= 12) add('guarda-costas'); if (n >= 14) add('espiao');
  } else if (name === 'sobrenatural') {
    if (k >= 2) { add('lobo-alfa'); add('lobisomem', k - 1); } else add('lobisomem');
    add('bruxa'); add('detetive'); if (n >= 7) add('anjo'); if (n >= 8) add('cacador'); if (n >= 10) add('vigia'); if (n >= 12) add('sobrevivente');
  } else if (name === 'caotico') {
    add('assassino', k); add('detetive'); add('medico'); add('bobo-da-corte'); if (n >= 8) add('sobrevivente'); if (n >= 10) add('vingador'); if (n >= 12) add('apostador'); if (n >= 14) add('viajante');
  } else throw new RegraError('Preset desconhecido.');
  fill();
  return c;
}

/** Validação da composição: errs bloqueiam; warns orientam. Nenhuma composição é declarada equilibrada. */
export function validate(n, comp, catalog) {
  const errs = [], warns = [];
  const total = Object.values(comp).reduce((a, b) => a + b, 0);
  if (n < 5 || n > 30) errs.push('Cidade Dorme+ é para 5 a 30 pessoas, além do narrador.');
  if (total !== n) errs.push(`A composição tem ${total} carta(s) para ${n} pessoa(s).`);
  let hostile = 0, attackers = 0, city = 0, indep = 0, exp = 0, hard = 0;
  for (const [id, q] of Object.entries(comp)) {
    if (!Number.isInteger(q) || q < 0) { errs.push(`Quantidade inválida para ${id}.`); continue; }
    if (!q) continue;
    const r = catalog[id];
    if (!r) { errs.push(`Papel desconhecido: ${id}.`); continue; }
    if (r.classe === 'descartar') errs.push(`${r.nome} foi descartado na formalização e não pode entrar.`);
    if (id === 'gemeos' && q !== 2) errs.push('Gêmeos entram sempre em par (2 cartas).');
    else if (!MULTI.has(id) && id !== 'gemeos' && q > 1) errs.push(`${r.nome} é carta única.`);
    if (r.faccao === 'hostil') hostile += q; else if (r.faccao === 'cidade') city += q; else indep += q;
    if (r.atacante) attackers += q;
    if (r.classe === 'experimental') exp += q;
    if (r.complexidade === 3) hard += q;
  }
  if (!attackers) errs.push('Inclua ao menos um atacante (Assassino, Lobisomem ou Lobo Alfa).');
  if (!city) errs.push('Inclua ao menos um papel da cidade.');
  if (hostile * 2 >= n) errs.push('Os hostis precisam ser minoria clara (menos da metade).');
  if (exp) warns.push(`${exp} papel(is) experimental(is): use só para testar e combine a regra antes.`);
  if (hard >= 3) warns.push('Muitos papéis de complexidade 3: a narração fica pesada.');
  if (indep * 4 > n) warns.push('Muitos independentes para o tamanho do grupo.');
  if (n >= 5 && hostile && Math.abs(hostile - suggestHostile(n)) >= 2) warns.push(`Para ${n} pessoas, a referência é ${suggestHostile(n)} hostil(is).`);
  warns.push('Nenhuma composição foi validada em partidas reais: anote o resultado para ajustar.');
  return { errs, warns };
}

export function setup(players, comp, catalogList, seed) {
  const names = players.map((p) => String(p).trim()).filter(Boolean);
  if (new Set(names.map((x) => x.toLowerCase())).size !== names.length) throw new RegraError('Os nomes precisam ser diferentes.');
  const catalog = Object.fromEntries(catalogList.map((r) => [r.id, r]));
  const v = validate(names.length, comp, catalog);
  if (v.errs.length) throw new RegraError(v.errs[0]);
  const s = { schemaVersion: SCHEMA, game: 'cidade-plus', rng: { seed: seed >>> 0 }, players: names, comp: { ...comp } };
  const deck = Object.entries(comp).flatMap(([id, q]) => Array(q).fill(id));
  s.roles = shuffle(s.rng, deck);
  s.catalog = Object.fromEntries([...new Set(deck)].map((id) => [id, { ...catalog[id] }]));
  Object.assign(s, { alive: names.map(() => true), phase: 'deal', revealIdx: 0, cycle: 1, stepIdx: 0, charges: {}, log: [], deaths: [], dayTie: null, end: null });
  return s;
}

const need = (s, ...p) => { if (!p.includes(s.phase)) throw new RegraError('Ação indisponível neste momento.'); };
const role = (s, i) => s.catalog[s.roles[i]];
const seatOk = (s, i) => { if (!Number.isInteger(i) || i < 0 || i >= s.players.length) throw new RegraError('Pessoa inválida.'); };

/** Carta secreta da pessoa i: papel + quem ela reconhece (atacantes/Cúmplice veem o grupo atacante; Gêmeos se veem). */
export function secretFor(s, i) {
  const r = role(s, i);
  let knows = [];
  if (r.atacante || r.id === 'cumplice' || r.id === 'lobo-adormecido') knows = s.roles.map((id, j) => (j !== i && s.catalog[id].atacante ? j : -1)).filter((j) => j >= 0);
  if (r.id === 'gemeos') knows = s.roles.map((id, j) => (j !== i && id === 'gemeos' ? j : -1)).filter((j) => j >= 0);
  return { role: r, knows: knows.map((j) => s.players[j]) };
}

export function revealed(state) {
  const s = clone(state); need(s, 'deal');
  s.revealIdx += 1;
  if (s.revealIdx >= s.players.length) { s.phase = 'night'; s.stepIdx = 0; logMut(s, 'Primeira noite.', false); }
  return s;
}

/**
 * Roteiro da noite: um passo por papel noturno em jogo, por prioridade. Atacantes acordam juntos.
 * Passos de papéis mortos continuam no roteiro (inativos) para a narração não revelar quem morreu [P2].
 */
export function nightScript(s) {
  const steps = new Map();
  s.roles.forEach((id, seat) => {
    const r = s.catalog[id];
    if (r.momento !== 'noite' || !r.prioridade) return;
    const key = r.atacante ? 'ataque' : id;
    const st = steps.get(key) ?? { key, roles: [], seats: [], prioridade: r.atacante ? 30 : Math.min(...r.prioridade) };
    if (!st.roles.includes(id)) st.roles.push(id);
    st.seats.push(seat); steps.set(key, st);
  });
  return [...steps.values()].sort((a, b) => a.prioridade - b.prioridade || a.key.localeCompare(b.key, 'pt'))
    .map((st) => ({ ...st, active: st.seats.some((i) => s.alive[i]), label: st.key === 'ataque' ? 'Hostis atacantes' : s.catalog[st.key].nome }));
}
export function step(state, d) {
  const s = clone(state); need(s, 'night');
  if (!Number.isInteger(d)) throw new RegraError('Passo inválido.');
  const n = nightScript(s).length;
  s.stepIdx = Math.max(0, Math.min(n, s.stepIdx + d));
  return s;
}

export const chargesUsed = (s, seat) => s.charges[seat] ?? 0;
export function useCharge(state, seat, d = 1) {
  const s = clone(state); need(s, 'night', 'day'); seatOk(s, seat);
  if (d !== 1 && d !== -1) throw new RegraError('Cargas mudam de uma em uma.');
  s.charges[seat] = Math.max(0, chargesUsed(s, seat) + d);
  logMut(s, `${s.players[seat]} (${role(s, seat).nome}) ${d > 0 ? 'usou' : 'recuperou'} uma carga.`, true);
  return s;
}

function logMut(s, text, priv) { s.log.push({ cycle: s.cycle, phase: s.phase, text: String(text).slice(0, 300), private: !!priv }); }
export function note(state, text, priv = true) {
  const s = clone(state); if (!String(text).trim()) throw new RegraError('Escreva a anotação.');
  logMut(s, text.trim(), priv); return s;
}

/** Narrador registra uma morte (noite: ataque/veneno/…; dia: votação/gatilho). */
export function kill(state, seat, cause = '') {
  const s = clone(state); need(s, 'night', 'day'); seatOk(s, seat);
  if (!s.alive[seat]) throw new RegraError(`${s.players[seat]} já está fora.`);
  s.alive[seat] = false;
  if (s.dayTie?.length) s.dayTie = s.dayTie.filter((x) => x !== seat);
  s.deaths.push({ seat, cycle: s.cycle, phase: s.phase, cause: String(cause).slice(0, 80) });
  logMut(s, `${s.players[seat]} (${role(s, seat).nome}) morreu${cause ? ` — ${cause}` : ''}.`, true);
  return s;
}
/** Corrige uma morte registrada por engano. */
export function revive(state, seat) {
  const s = clone(state); need(s, 'night', 'day'); seatOk(s, seat);
  if (s.alive[seat]) return s;
  s.alive[seat] = true;
  const k = s.deaths.findLastIndex((d) => d.seat === seat); if (k >= 0) s.deaths.splice(k, 1);
  logMut(s, `Correção: ${s.players[seat]} voltou ao jogo.`, true);
  return s;
}

/** Mortes da noite atual — anúncio público só com nomes, sem papéis. */
export const nightDeaths = (s, cycle = s.cycle) => s.deaths.filter((d) => d.cycle === cycle && d.phase === 'night').map((d) => d.seat);
/** Papéis com gatilho de morte entre os mortos do ciclo (lembrete para o narrador). */
export const deathTriggers = (s) => s.deaths.filter((d) => d.cycle === s.cycle && role(s, d.seat).momento === 'morte').map((d) => d.seat);

export function toDay(state) {
  const s = clone(state); need(s, 'night');
  const dead = nightDeaths(s);
  s.phase = 'day'; s.dayTie = null;
  logMut(s, dead.length ? `Amanhecer: ${dead.map((i) => s.players[i]).join(', ')} não acordou.` : 'Amanhecer: ninguém morreu.', false);
  return s;
}

/** Apuração do dia: contagem por pessoa (o narrador aplica pesos como o do Prefeito revelado). */
export function tally(state, counts) {
  const s = clone(state); need(s, 'day');
  const living = s.alive.filter(Boolean).length;
  const bonus = s.roles.filter((id, i) => id === 'prefeito' && s.alive[i]).length; // voto duplo do Prefeito revelado
  const raw = Object.entries(counts);
  for (const [k, v] of raw) {
    if (String(Number(k)) !== k || typeof v !== 'number' || !Number.isInteger(v) || v < 0) throw new RegraError('Contagem inválida.');
  }
  const entries = raw.map(([k, v]) => [Number(k), v]).filter(([, v]) => v > 0);
  for (const [t] of entries) { seatOk(s, t); if (!s.alive[t]) throw new RegraError('Só pessoas vivas recebem votos.'); }
  if (entries.reduce((a, [, v]) => a + v, 0) > living + bonus) throw new RegraError(`Há mais votos do que pessoas vivas (${living}).`);
  if (!entries.length) { s.dayTie = []; logMut(s, 'Dia sem votos: ninguém sai.', false); return s; }
  const max = Math.max(...entries.map(([, v]) => v));
  const top = entries.filter(([, v]) => v === max).map(([t]) => t).sort((a, b) => a - b);
  logMut(s, `Votos: ${entries.map(([t, v]) => `${s.players[t]} ${v}`).join(' · ')}.`, false);
  if (top.length > 1) { s.dayTie = top; logMut(s, `Empate entre ${top.map((i) => s.players[i]).join(' e ')}.`, false); return s; }
  return eliminate(s, top[0]);
}
/** Desempate decidido pela mesa (ex.: Juiz) ou "ninguém sai". */
export function resolveTie(state, seat) {
  const s = clone(state); need(s, 'day');
  if (!s.dayTie) throw new RegraError('Não há empate para resolver.');
  if (seat === null) { s.dayTie = []; logMut(s, 'Empate: ninguém sai hoje.', false); return s; }
  if (!s.dayTie.includes(seat) || !s.alive[seat]) throw new RegraError('Escolha uma das pessoas empatadas (e vivas).');
  return eliminate(s, seat);
}
function eliminate(s, seat) {
  s.alive[seat] = false; s.dayTie = [];
  s.deaths.push({ seat, cycle: s.cycle, phase: 'day', cause: 'votação' });
  logMut(s, `${s.players[seat]} foi eliminado(a) pela votação.`, false);
  logMut(s, `${s.players[seat]} era ${role(s, seat).nome}.`, true);
  return s;
}

export function toNight(state) {
  const s = clone(state); need(s, 'day');
  s.cycle += 1; s.phase = 'night'; s.stepIdx = 0; s.dayTie = null;
  logMut(s, `Noite ${s.cycle}.`, false);
  return s;
}

/** Sugestão de vitória pela regra proposta (fim de PAPEIS_CIDADE.md). O narrador confirma. */
export function winHint(s) {
  const alive = s.players.map((_, i) => i).filter((i) => s.alive[i]);
  if (!alive.length) return { winner: 'empate', text: 'Ninguém sobreviveu: empate.' };
  const isAtt = (i) => role(s, i).atacante || (role(s, i).id === 'lobo-adormecido' && s.roles.some((id, j) => s.catalog[id].atacante && !s.alive[j]));
  const att = alive.filter(isAtt).length, hostile = alive.filter((i) => role(s, i).faccao === 'hostil').length;
  if (!att) return alive.some((i) => role(s, i).faccao === 'cidade') ? { winner: 'cidade', text: 'Nenhum atacante vivo: a cidade vence.' } : { winner: 'empate', text: 'Sem atacantes e sem cidade viva: empate.' };
  if (hostile >= alive.length - hostile) return { winner: 'hostil', text: 'Os hostis igualaram ou superaram os demais vivos: os hostis vencem.' };
  if (s.cycle > DAY_LIMIT) return { winner: 'empate', text: `Passou do ${DAY_LIMIT}º dia: empate pela regra proposta.` };
  return null;
}

export function finish(state, winner, personal = []) {
  const s = clone(state); need(s, 'night', 'day');
  if (!['cidade', 'hostil', 'empate'].includes(winner)) throw new RegraError('Vencedor inválido.');
  personal.forEach((i) => seatOk(s, i));
  s.end = { winner, personal: [...new Set(personal)] };
  s.phase = 'end';
  logMut(s, `Fim: ${winner === 'empate' ? 'empate' : `vitória de ${FACCOES[winner === 'hostil' ? 'hostil' : 'cidade']}`}.`, false);
  return s;
}
