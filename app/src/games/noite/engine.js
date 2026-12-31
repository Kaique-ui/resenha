import { clone, RegraError, shuffle } from '../../core/rng.js';

export const SCHEMA = 1;
const center = ['A', 'B', 'C'];
const wolf = 'lobisomem';
const fool = 'bobo-da-corte';
const role = (ordem, alvo = 'nenhum', faccao = 'cidade') => Object.freeze({ ordem, alvo, faccao });

export const ROLES = Object.freeze({
  cidadao: role(0),
  [fool]: role(0, 'nenhum', 'independente'),
  lobisomem: role(1, 'nenhum', 'lobos'),
  gemeos: role(1),
  detetive: role(2, 'outro'),
  oraculo: role(2, 'dois-centros'),
  bibliotecario: role(2, 'papel'),
  cartografo: role(2, 'dois-outros'),
  ilusionista: role(3, 'dois-outros'),
  amnesico: role(4, 'centro'),
  vigia: role(5, 'outro'),
  fotografo: role(5, 'assento'),
});

function check(ok, message) {
  if (!ok) throw new RegraError(message);
}

function composition(n, requested) {
  const comp = { lobisomem: 2, cidadao: 1, detetive: 1, amnesico: 1, vigia: 1 };
  const extras = ['ilusionista', 'oraculo', 'cartografo', 'fotografo'];
  for (const id of extras.slice(0, n - 3)) comp[id] = 1;
  if (requested === undefined) return comp;

  if (n >= 5 && requested?.gemeos) {
    delete comp.cidadao;
    delete comp.vigia;
    comp.gemeos = 2;
  } else if (n >= 6 && requested?.[fool]) {
    delete comp.cidadao;
    comp[fool] = 1;
  }
  if (n >= 5 && requested?.bibliotecario) {
    delete comp.oraculo;
    comp.bibliotecario = 1;
  }
  check(requested && typeof requested === 'object' && !Array.isArray(requested)
    && Object.keys(requested).every(id => Object.hasOwn(ROLES, id))
    && Object.keys(ROLES).every(id => (requested[id] === undefined ? 0 : requested[id]) === (comp[id] ?? 0)),
  'Composição inválida para esta mesa.');
  return comp;
}

const seats = s => [...s.players.keys()];

export function setup(players, comp, seed) {
  check(Array.isArray(players) && players.length >= 3 && players.length <= 7, 'Use de 3 a 7 pessoas.');
  check(Number.isInteger(seed), 'Semente inválida.');
  const rng = { seed };
  const counts = composition(players.length, comp);
  const deck = shuffle(rng, Object.entries(counts).flatMap(([id, q]) => Array(q).fill(id)));
  const positions = [...players.keys(), ...center];
  const initial = Object.fromEntries(positions.map((p, i) => [p, deck[i]]));
  return {
    schemaVersion: SCHEMA, players: clone(players), comp: counts, rng, initial, cards: { ...initial },
    phase: 'act', seat: 0, choices: [], receipts: [], swaps: [],
  };
}

function turn(s, phase, seat) {
  check(s.phase === phase && seat === s.seat, 'Fora de vez ou de fase.');
}

export function actPrompt(s, seat) {
  turn(s, 'act', seat);
  const id = s.initial[seat];
  const { alvo } = ROLES[id];
  const options = {
    nenhum: [], papel: Object.keys(s.comp), centro: center, 'dois-centros': center,
    assento: seats(s),
  }[alvo] ?? seats(s).filter(i => i !== seat);
  const count = alvo === 'nenhum' ? 0 : alvo.startsWith('dois-') ? 2 : 1;
  return { role: id, alvo, count, options: [...options] };
}

export function act(s, seat, choice) {
  const { count, options } = actPrompt(s, seat);
  const valid = count === 0 ? choice === null : count === 1 ? options.includes(choice)
    : Array.isArray(choice) && choice.length === 2 && choice[0] !== choice[1]
      && options.includes(choice[0]) && options.includes(choice[1]);
  check(valid, 'Alvo inválido.');
  const next = clone(s);
  next.choices.push(clone(choice));
  if (++next.seat === s.players.length) {
    resolveNight(next);
    next.phase = 'receipt';
    next.seat = 0;
  }
  return next;
}

// Só modifica a cópia privada criada na última confirmação da primeira passagem.
function resolveNight(s) {
  const { initial, cards, swaps } = s;
  const table = seats(s);
  const faction = i => ROLES[initial[i]].faccao;
  const times = i => swaps.filter(pair => pair.includes(i)).length;
  function swap(a, b) {
    swaps.push([a, b]);
    [cards[a], cards[b]] = [cards[b], cards[a]];
  }
  function result(i) {
    const target = s.choices[i];
    switch (initial[i]) {
      case 'lobisomem': return table.filter(j => j !== i && initial[j] === wolf);
      case 'gemeos': return table.find(j => j !== i && initial[j] === 'gemeos') ?? 'centro';
      case 'detetive': return initial[target] === wolf;
      case 'oraculo': return target.filter(p => initial[p] === wolf).length;
      case 'bibliotecario': return table.some(j => initial[j] === target);
      case 'cartografo': return faction(target[0]) === faction(target[1]);
      case 'ilusionista': swap(...target); return null;
      case 'amnesico':
        swap(i, target);
        return ROLES[cards[i]].faccao === 'cidade';
      case 'vigia': return times(target) > 0;
      case 'fotografo': return times(target);
      default: return null;
    }
  }
  const order = i => ROLES[initial[i]].ordem;
  for (const i of [...table].sort((a, b) => order(a) - order(b))) {
    s.receipts[i] = { role: initial[i], choice: s.choices[i], result: result(i) };
  }
}

export function receiptFor(s, seat) {
  turn(s, 'receipt', seat);
  return clone(s.receipts[seat]);
}

export function confirmReceipt(s, seat) {
  turn(s, 'receipt', seat);
  const next = clone(s);
  if (++next.seat === s.players.length) {
    next.phase = 'day';
    next.seat = null;
  }
  return next;
}

export function vote(s, votes) {
  const table = seats(s);
  check(s.phase === 'day' && votes && typeof votes === 'object'
    && Object.keys(votes).length === table.length, 'Votação inválida.');
  const counts = table.map(() => 0);
  let nobody = 0;
  for (const i of table) {
    const v = votes[i];
    check(Object.hasOwn(votes, i) && (v === null || (table.includes(v) && v !== i)), 'Voto inválido.');
    if (v === null) nobody++;
    else counts[v]++;
  }
  const max = Math.max(...counts);
  const leaders = table.filter(i => counts[i] === max);
  const eliminated = max >= 2 && max > nobody && leaders.length === 1 ? leaders[0] : null;
  const victim = s.cards[eliminated];
  const hasWolf = table.some(i => s.cards[i] === wolf);
  const winners = hasWolf ? (victim === wolf ? 'cidade' : 'lobos') : (eliminated === null ? 'cidade' : null);
  return { ...clone(s), phase: 'end', votes: clone(votes), eliminated, winners,
    boboWins: victim === fool, finalCards: { ...s.cards } };
}
