import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../../app/src/games/impostor/engine.js';
import { RegraError } from '../../app/src/core/rng.js';

const CONTENT = {
  palavras: Array.from({ length: 30 }, (_, i) => ({ id: `w${i}`, palavra: `Palavra ${i}`, categoria: i % 2 ? 'animais' : 'comidas' })),
  pares: Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, a: `A${i}`, b: `B${i}`, categoria: 'lugares' })),
};
const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const dealt = (s) => { while (s.phase === 'pass') s = I.revealed(s); return s; };
const toVote = (s) => { s = dealt(s); while (s.phase === 'clues') s = I.nextClue(s); return I.startVote(s); };
function voteOnce(s, pickFor) { // uma votação completa, sem seguir para a revotação
  const n = s.voters.length;
  for (let k = 0; k < n; k++) { if (s.phase === 'vote-pass') s = I.readyToVote(s); s = I.castVote(s, pickFor(s.voters[s.voteIdx], s)); }
  return s;
}
function voteAll(s, pickFor) {
  while (s.phase === 'vote-pass' || s.phase === 'vote') {
    if (s.phase === 'vote-pass') s = I.readyToVote(s);
    const voter = s.voters[s.voteIdx]; s = I.castVote(s, pickFor(voter, s));
  }
  return s;
}

test('configuração: 3–20 pessoas e impostores sempre minoria', () => {
  assert.throws(() => I.setup(names(2), {}, CONTENT, 1), RegraError);
  assert.throws(() => I.setup(names(21), {}, CONTENT, 1), RegraError);
  assert.equal(I.maxImpostors(3), 1); assert.equal(I.maxImpostors(7), 2); assert.equal(I.maxImpostors(10), 3);
  assert.throws(() => I.setup(names(6), { impostors: 2 }, CONTENT, 1), /1 a 1/);
  assert.equal(I.setup(names(7), { impostors: 2 }, CONTENT, 1).deal.impostors.length, 2);
});

test('clássico: impostor não recebe palavra; demais recebem a mesma; dica de categoria opcional', () => {
  const s = I.setup(names(5), { hint: true }, CONTENT, 4);
  const [imp] = s.deal.impostors;
  const sec = s.players.map((_, i) => I.secretFor(s, i));
  assert.deepEqual(sec[imp], { impostor: true, category: s.deal.category, partners: [] });
  const words = sec.filter((_, i) => i !== imp).map((x) => x.word);
  assert.equal(new Set(words).size, 1); assert.ok(!('word' in sec[imp]));
  const noHint = I.setup(names(5), {}, CONTENT, 4);
  assert.equal(I.secretFor(noHint, noHint.deal.impostors[0]).category, null);
});

test('vários impostores se conhecem (opção) ', () => {
  const s = I.setup(names(7), { impostors: 2 }, CONTENT, 9);
  const [a, b] = s.deal.impostors;
  assert.deepEqual(I.secretFor(s, a).partners, [s.players[b]]);
  const t = I.setup(names(7), { impostors: 2, knowEachOther: false }, CONTENT, 9);
  assert.deepEqual(I.secretFor(t, t.deal.impostors[0]).partners, []);
});

test('às cegas e infiltrado: impostor recebe palavra diferente, sem aviso', () => {
  const s = I.setup(names(5), { mode: 'cegas' }, CONTENT, 2);
  const imp = s.deal.impostors[0], other = (imp + 1) % 5;
  assert.equal(I.secretFor(s, imp).impostor, false);
  assert.notEqual(I.secretFor(s, imp).word, I.secretFor(s, other).word);
  const t = I.setup(names(5), { mode: 'infiltrado' }, CONTENT, 2);
  const w = [I.secretFor(t, t.deal.impostors[0]).word, I.secretFor(t, (t.deal.impostors[0] + 1) % 5).word].sort();
  assert.match(w.join(), /^A\d+,B\d+$/);
});

test('pistas: ordem circular a partir de quem começa, N voltas', () => {
  let s = dealt(I.setup(names(4), { clueRounds: 2 }, CONTENT, 3));
  const order = [];
  while (s.phase === 'clues') { order.push(I.clueSpeaker(s)); s = I.nextClue(s); }
  assert.equal(order.length, 8);
  assert.deepEqual(order.slice(0, 4), [0, 1, 2, 3].map((k) => (s.deal.starter + k) % 4));
  assert.equal(s.phase, 'debate');
});

test('voto secreto: sem autovoto; acusar inocente → impostor vence (+2)', () => {
  let s = toVote(I.setup(names(4), { finalGuess: false }, CONTENT, 5));
  const imp = s.deal.impostors[0], innocent = (imp + 1) % 4;
  s = I.readyToVote(s);
  assert.throws(() => I.castVote(s, s.voters[0]), /si mesmo/);
  s = voteAll(I.startVote(I.toDebate(dealt(I.setup(names(4), { finalGuess: false }, CONTENT, 5)))), (v) => (v === innocent ? (innocent + 1) % 4 : innocent));
  assert.equal(s.outcome.result, 'inocente'); assert.equal(s.outcome.impostorsWin, true);
  assert.equal(s.scores[imp], 2); assert.equal(s.scores.reduce((a, b) => a + b), 2);
});

test('impostor pego sem última chance → cidade vence (+1 cada inocente)', () => {
  let s = toVote(I.setup(names(5), { finalGuess: false }, CONTENT, 6));
  const imp = s.deal.impostors[0];
  s = voteAll(s, (v) => (v === imp ? (imp + 1) % 5 : imp));
  assert.equal(s.outcome.result, 'pego');
  assert.equal(s.scores[imp], 0); assert.equal(s.scores.filter((x) => x === 1).length, 4);
});

test('última chance: impostor acusado que acerta a palavra vence', () => {
  let s = toVote(I.setup(names(5), {}, CONTENT, 6));
  const imp = s.deal.impostors[0];
  s = voteAll(s, (v) => (v === imp ? (imp + 1) % 5 : imp));
  assert.equal(s.phase, 'guess');
  const won = I.judgeGuess(s, true), lost = I.judgeGuess(s, false);
  assert.equal(won.outcome.result, 'adivinhou'); assert.equal(won.scores[imp], 2);
  assert.equal(lost.outcome.result, 'pego');
});

test('empate: revotação única entre empatados; empate persistente → impostor escapa', () => {
  let s = toVote(I.setup(names(4), {}, CONTENT, 7));
  // P1,P2 votam em P3; P3,P4 votam em P1 → empate 0 x 2
  s = voteOnce(s, (v) => (v <= 1 ? 2 : 0));
  assert.equal(s.runoff, true); assert.deepEqual(s.candidates, [0, 2]);
  assert.throws(() => I.castVote(I.readyToVote(s), 1), /lista/);
  const again = voteAll(s, (v) => (v === 0 ? 2 : v === 2 ? 0 : v === 1 ? 0 : 2));
  assert.equal(again.outcome.result, 'empate'); assert.equal(again.outcome.impostorsWin, true);
  let t = toVote(I.setup(names(4), { tie: 'impostor' }, CONTENT, 7));
  t = voteOnce(t, (v) => (v <= 1 ? 2 : 0));
  assert.equal(t.outcome.result, 'empate');
});

test('voto aberto por contagem com limites', () => {
  let s = toVote(I.setup(names(5), { vote: 'aberto', finalGuess: false }, CONTENT, 8));
  const imp = s.deal.impostors[0];
  assert.throws(() => I.openTally(s, { [imp]: 5 }), /demais/);
  assert.throws(() => I.openTally(s, {}), /Registre/);
  assert.throws(() => I.openTally(s, { 0: 3, 1: 3 }), /mais votos/);
  assert.equal(I.openTally(s, { [imp]: 4 }).outcome.result, 'pego');
});

test('partida de 3 rodadas: palavras não se repetem, vencedores por pontos', () => {
  let s = I.setup(names(4), { rounds: 3, finalGuess: false }, CONTENT, 10);
  const seen = [];
  for (let r = 0; r < 3; r++) {
    seen.push(s.deal.word);
    s = toVote(s); const imp = s.deal.impostors[0];
    s = voteAll(s, (v) => (v === imp ? (imp + 1) % 4 : imp));
    s = I.nextRound(s);
  }
  assert.equal(s.phase, 'end'); assert.equal(new Set(seen).size, 3);
  assert.ok(s.end.winners.length >= 1); assert.equal(s.results.length, 3);
});

test('exclusão entre partidas e determinismo', () => {
  const a = I.setup(names(4), {}, CONTENT, 11), b = I.setup(names(4), {}, CONTENT, 11);
  assert.deepEqual(a.deal, b.deal);
  const c = I.setup(names(4), {}, CONTENT, 11, a.used);
  assert.notEqual(c.deal.word, a.deal.word);
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(c))), JSON.stringify(c));
});

test('simulação: 1000 rodadas com votos aleatórios terminam e respeitam invariantes', () => {
  for (let seed = 0; seed < 1000; seed++) {
    let r = seed + 1; const rnd = (k) => { r = (r * 1103515245 + 12345) % 2147483648; return r % k; };
    const n = 3 + (seed % 18);
    let s = I.setup(names(n), { impostors: 1 + (seed % I.maxImpostors(n)), vote: seed % 2 ? 'aberto' : 'secreto', tie: seed % 3 ? 'revotar' : 'impostor' }, CONTENT, seed);
    s = toVote(s);
    let guard = 0;
    while (!['reveal'].includes(s.phase) && guard++ < 200) {
      if (s.phase === 'vote-pass') s = I.readyToVote(s);
      else if (s.phase === 'vote') { const v = s.voters[s.voteIdx]; const opts = s.candidates.filter((c) => c !== v); s = I.castVote(s, opts[rnd(opts.length)]); }
      else if (s.phase === 'vote-open') { const c = {}; for (const v of s.voters) { const opts = s.candidates.filter((x) => x !== v); const t = opts[rnd(opts.length)]; c[t] = (c[t] ?? 0) + 1; } s = I.openTally(s, c); }
      else if (s.phase === 'guess') s = I.judgeGuess(s, rnd(4) === 0);
    }
    assert.equal(s.phase, 'reveal', `seed ${seed}`);
    assert.equal(s.scores.reduce((a, b) => a + b), s.outcome.impostorsWin ? 2 * s.deal.impostors.length : n - s.deal.impostors.length);
  }
});
