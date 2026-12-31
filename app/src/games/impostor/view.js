import * as I from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, list } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { loadFields } from '../../core/content.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

export const CATS = { comidas: 'Comidas', objetos: 'Objetos', animais: 'Animais', lugares: 'Lugares', profissoes: 'Profissões', cotidiano: 'Cotidiano', esportes: 'Esportes', festas: 'Festas', natureza: 'Natureza', transporte: 'Transporte', brasil: 'Brasil', fantasia: 'Fantasia' };
const MODE_INFO = {
  classico: 'Todos recebem a mesma palavra, menos o impostor, que só sabe que é o impostor. Cada pessoa diz uma pista curta; o impostor blefa. Depois, votação.',
  cegas: 'O impostor recebe uma palavra diferente da mesma categoria e <b>não sabe</b> que é o impostor. Ótimo para quem já domina o clássico.',
  infiltrado: 'Duas palavras parecidas (ex.: praia e piscina). A maioria tem uma, o infiltrado tem a outra e não sabe. Pistas precisam ser sutis!',
};
const RESULT = {
  inocente: 'A mesa acusou uma pessoa inocente. O impostor escapou!',
  empate: 'A votação terminou empatada. O impostor escapou!',
  pego: 'O impostor foi descoberto! A cidade vence.',
  adivinhou: 'Pego, mas acertou a palavra na última chance. O impostor vence!',
};

export function create(ctx, game) {
  const m = controller('impostor', ctx);
  let content = null, err = null, peek = false, pending = null, counts = {}, guessShown = false;
  const setup = { players: ctx.group.slice(0, 20), mode: 'classico', impostors: 1, cats: Object.keys(CATS), hint: false, knowEachOther: true, clueRounds: 2, vote: 'secreto', tie: 'revotar', finalGuess: true, rounds: 3 };
  loadFields('impostor', ['palavras', 'pares']).then((c) => { content = c; ctx.rerender(); }).catch((e) => { err = e.message; ctx.rerender(); });

  const nm = (i) => esc(m.state.players[i]);
  const filtered = () => ({ palavras: (content?.palavras ?? []).filter((x) => setup.cats.includes(x.categoria)), pares: content?.pares ?? [] });

  function setupScreen() {
    const n = setup.players.length, max = I.maxImpostors(Math.max(n, 3));
    if (setup.impostors > max) setup.impostors = max;
    const pool = setup.mode === 'infiltrado' ? filtered().pares : filtered().palavras;
    const problem = n < 3 ? 'Escolha pelo menos 3 pessoas.' : n > 20 ? 'Máximo de 20 pessoas.' : setup.mode !== 'infiltrado' && !setup.cats.length ? 'Escolha ao menos uma categoria.' : content && pool.length < 5 ? 'Poucas palavras nessa combinação.' : '';
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/impostor">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>O Impostor</h1>
      ${segmented('mode', Object.entries(I.MODOS).map(([k, v]) => [k, v.split(' — ')[0], v.split(' — ')[1]]), setup.mode, 'Modo')}
      <p class="notice">${MODE_INFO[setup.mode]}</p>
      ${playerPicker(ctx.group, setup.players, { min: 3, max: 20 })}
      <div class="panel stack"><div class="row"><span><b>Impostores</b><br><small class="muted">máximo ${max} para ${n} pessoas</small></span>
        <span class="row"><button class="icon" data-act="imp" data-d="-1" aria-label="Menos impostores">−</button><b class="bignum" style="font-size:28px;min-width:32px">${setup.impostors}</b><button class="icon" data-act="imp" data-d="1" aria-label="Mais impostores">+</button></span></div>
        ${setup.impostors > 1 ? `<p class="notice"><b>Variante experimental:</b> acusar qualquer um dos impostores já conta como descoberta. O equilíbrio ainda não foi testado à mesa.</p>${setup.mode === 'classico' ? toggle('knowEachOther', setup.knowEachOther, 'Impostores se conhecem', '') : ''}` : ''}
        ${setup.mode === 'classico' ? toggle('hint', setup.hint, 'Impostor recebe a categoria', 'Facilita o blefe; bom para crianças.') : ''}</div>
      ${setup.mode !== 'infiltrado' ? `<fieldset><legend>Temas</legend><div class="chips">${Object.entries(CATS).map(([k, v]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${setup.cats.includes(k)}">${v}</button>`).join('')}</div></fieldset>` : ''}
      ${segmented('clueRounds', [[1, '1 volta'], [2, '2 voltas'], [3, '3 voltas']], setup.clueRounds, 'Pistas por pessoa')}
      ${segmented('vote', [['secreto', 'Secreto', 'celular passa'], ['aberto', 'Aberto', 'todos apontam']], setup.vote, 'Votação')}
      ${segmented('tie', [['revotar', 'Nova votação', 'só entre empatados'], ['impostor', 'Impostor escapa', 'empate favorece']], setup.tie, 'Empate')}
      ${toggle('finalGuess', setup.finalGuess, 'Última chance', 'Impostor descoberto ainda vence se disser a palavra certa.')}
      ${segmented('rounds', [[1, '1 rodada'], [3, '3 rodadas'], [5, '5 rodadas']], setup.rounds, 'Partida')}
      <p class="muted small">${content ? `${pool.length} ${setup.mode === 'infiltrado' ? 'pares' : 'palavras'} disponíveis. Palavras usadas não se repetem nas próximas partidas.` : err ? `Erro ao carregar: ${esc(err)}` : 'Carregando palavras…'}</p>
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem || !content ? 'disabled' : ''}>Sortear papéis</button></div>`;
  }

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;
  const roundLabel = (s) => `Rodada ${s.round}/${s.cfg.rounds}`;

  function pass(s) {
    const i = s.revealIdx;
    if (peek) {
      const sec = I.secretFor(s, i);
      const body = sec.impostor
        ? `<div class="rolecard crime"><div class="eyebrow" style="color:#f3cb77">${nm(i)}, você é</div><h2>O IMPOSTOR</h2>
            <p>${sec.category ? `Categoria: <b>${esc(CATS[sec.category] ?? sec.category)}</b>. ` : ''}Ouça as pistas e blefe sem se entregar.</p>
            ${sec.partners.length ? `<p>Outro(s) impostor(es): <b>${esc(list(sec.partners))}</b></p>` : ''}</div>`
        : `<div class="rolecard cidade"><div class="eyebrow" style="color:#f3cb77">${nm(i)}, a palavra é</div><h2 class="secretword">${esc(sec.word)}</h2>
            <p>Dê pistas que só quem sabe a palavra entende.</p></div>`;
      return `<section class="stack">${body}${hold('hide', 'Esconder e passar adiante', 'wide big')}</section>`;
    }
    return `${top(s, `${roundLabel(s)} · ${i + 1}/${s.players.length}`)}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(i)}</div>
      <p>Só ${nm(i)} olha a próxima tela.</p>${hold('peek', 'Sou eu — ver minha carta', 'big wide')}</section>`;
  }

  function clues(s) {
    const sp = I.clueSpeaker(s);
    return `${top(s, `${roundLabel(s)} · pistas ${s.clueRound}/${s.cfg.clueRounds}`)}<section class="handoff">
      <div class="eyebrow">Vez de dar uma pista</div><div class="who">${nm(sp)}</div>
      <p>Uma palavra ou frase curta, em voz alta. Sem dizer a palavra secreta!</p>
      <button class="btn big wide" data-act="clue">Próxima pessoa</button>
      <button class="btn secondary" data-act="debate">Já deu: ir para o debate</button></section>`;
  }

  function debate(s) {
    return `${top(s, roundLabel(s))}<section class="stack center pad"><h1>Quem é o impostor?</h1>
      <p>Conversem, acusem, defendam-se. ${s.cfg.vote === 'secreto' ? 'Depois cada pessoa vota em segredo, passando o celular.' : 'Depois, todos apontam ao mesmo tempo e alguém conta.'}</p>
      <button class="btn big wide orange" data-act="vote">Começar votação</button></section>`;
  }

  function votePass(s) {
    const v = s.voters[s.voteIdx];
    return `${top(s, `${s.runoff ? 'Desempate' : 'Votação'} · ${s.voteIdx + 1}/${s.voters.length}`)}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(v)}</div>
      <p>Voto secreto${s.runoff ? ' — só entre os empatados' : ''}.</p>${hold('readyvote', 'Sou eu — votar', 'big wide')}</section>`;
  }
  function vote(s) {
    const v = s.voters[s.voteIdx];
    if (pending !== null) return `<section class="stack center pad"><p class="script">${nm(v)}, confirmar voto em <b>${nm(pending)}</b>?</p>${hold('confirmvote', `Votar em ${nm(pending)}`, 'big wide orange')}<button class="btn secondary wide" data-act="cancelvote">Trocar</button></section>`;
    return `<section class="stack"><div class="eyebrow">Voto de ${nm(v)}</div><h2>Quem é o impostor?</h2>
      <div class="targets">${s.candidates.filter((c) => c !== v).map((c) => `<button class="btn secondary" data-act="pick" data-i="${c}">${nm(c)}</button>`).join('')}</div></section>`;
  }
  function voteOpen(s) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return `${top(s, s.runoff ? 'Desempate' : 'Votação aberta')}<section class="stack"><h2>${s.runoff ? 'Nova votação só entre os empatados' : 'Contem os dedos apontados'}</h2>
      <p class="muted small">No três, todos apontam para alguém (não vale si mesmo). Votantes: ${s.voters.length} · votos: ${total}.</p>
      <ul class="tally">${s.candidates.map((i) => `<li><span class="grow">${nm(i)}</span><button class="icon" data-act="cnt" data-i="${i}" data-d="-1" aria-label="Menos um voto em ${nm(i)}">−</button><span class="n">${counts[i] ?? 0}</span><button class="icon" data-act="cnt" data-i="${i}" data-d="1" aria-label="Mais um voto em ${nm(i)}">+</button></li>`).join('')}</ul>
      ${hold('apurar', 'Apurar', 'big wide orange')}</section>`;
  }

  function guess(s) {
    return `${top(s, roundLabel(s))}<section class="stack center pad"><div class="rolecard crime"><h2>${nm(s.accused)} era impostor!</h2><p>Última chance: ${nm(s.accused)}, diga em voz alta qual é a palavra.</p></div>
      ${guessShown ? `<div class="secretcard"><span class="eyebrow">A palavra era</span><div class="who">${esc(s.deal.word)}</div></div>
        <button class="btn big wide" data-act="guessok">Acertou</button><button class="btn orange wide" data-act="guessno">Errou</button>`
      : hold('showword', 'Já falou — mostrar a palavra para conferir', 'big wide')}</section>`;
  }

  function reveal(s) {
    const o = s.outcome;
    return `${top(s, roundLabel(s))}<section class="stack">
      <div class="rolecard ${o.impostorsWin ? 'crime' : 'cidade'}"><h2>${o.impostorsWin ? 'Vitória do impostor' : 'Vitória da mesa'}</h2><p>${RESULT[o.result]}</p></div>
      <div class="panel stack"><p>${o.impostors.length > 1 ? 'Impostores' : 'Impostor'}: <b>${esc(list(o.impostors.map((i) => s.players[i])))}</b></p>
      <p>Palavra: <b>${esc(o.word)}</b>${o.otherWord ? ` · palavra do impostor: <b>${esc(o.otherWord)}</b>` : ''}</p>
      ${s.tally ? `<p class="muted small">Votos: ${Object.entries(s.tally.counts).map(([k, v]) => `${esc(s.players[k])} ${v}`).join(' · ')}</p>` : ''}</div>
      ${scores(s)}<button class="btn big wide" data-act="next">${s.round >= s.cfg.rounds ? 'Resultado final' : 'Próxima rodada'}</button></section>`;
  }
  const scores = (s) => `<div class="panel"><h3>Placar</h3><ul class="scores">${s.players.map((p, i) => ({ p, i, v: s.scores[i] })).sort((a, b) => b.v - a.v).map((x) => `<li><span class="grow">${esc(x.p)}</span><b>${x.v}</b></li>`).join('')}</ul><p class="muted small">Mesa vence: +1 para cada inocente. Impostor vence: +2 para cada impostor.</p></div>`;

  function end(s) {
    return `<div class="stack"><div class="endhero"><img src="assets/impostor.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div>
      <h1>${s.end.winners.length > 1 ? 'Empate: ' : ''}${esc(list(s.end.winners.map((i) => s.players[i])))}${s.end.winners.length > 1 ? '' : ' venceu!'}</h1></div>
      ${scores(s)}<details class="panel"><summary><h3>Rodadas</h3></summary><ol class="retro">${s.results.map((r) => `<li><b>${esc(r.word)}</b> — ${esc(list(r.impostors.map((i) => s.players[i])))}: ${r.impostorsWin ? 'escapou' : 'descoberto'}</li>`).join('')}</ol></details>
      <button class="btn wide big" data-act="rematch">Revanche</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button>
      <a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function startMatch(players = setup.players, cfg = setup) {
    try {
      const pool = cfg === setup ? filtered() : { palavras: content.palavras.filter((x) => setup.cats.includes(x.categoria)), pares: content.pares };
      const s = I.setup(players, cfg, pool, freshSeed(), ctx.store.usedIds('impostor'));
      m.start(s); peek = false; pending = null; counts = {}; guessShown = false;
      ctx.store.addHistory({ game: 'impostor', players });
    } catch (e) { ctx.toast(e.message, 'error'); }
  }

  return {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      switch (s.phase) {
        case 'pass': return pass(s);
        case 'clues': return clues(s);
        case 'debate': return debate(s);
        case 'vote-pass': return votePass(s);
        case 'vote': return vote(s);
        case 'vote-open': return voteOpen(s);
        case 'guess': return guess(s);
        case 'reveal': return reveal(s);
        default: return end(s);
      }
    },
    after() {
      if (m.state) { ctx.store.addUsed('impostor', m.state.used); return; }
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
      ctx.root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { const c = b.dataset.cat; setup.cats = setup.cats.includes(c) ? setup.cats.filter((x) => x !== c) : [...setup.cats, c]; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { setup[i.name] = ['clueRounds', 'rounds'].includes(i.name) ? +i.value : i.value; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=checkbox]').forEach((i) => i.onchange = () => { setup[i.name] = i.checked; ctx.rerender(); });
    },
    on: {
      imp: (b) => { setup.impostors = Math.max(1, Math.min(I.maxImpostors(Math.max(setup.players.length, 3)), setup.impostors + +b.dataset.d)); ctx.rerender(); },
      start: () => startMatch(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { peek = false; pending = null; m.back(); },
      peek: () => { peek = true; buzz(20); ctx.rerender(); },
      hide: () => { peek = false; m.act(I.revealed); },
      clue: () => m.act(I.nextClue),
      debate: () => m.act(I.toDebate),
      vote: () => { counts = {}; m.act(I.startVote); },
      readyvote: () => m.act(I.readyToVote),
      pick: (b) => { pending = +b.dataset.i; ctx.rerender(); },
      cancelvote: () => { pending = null; ctx.rerender(); },
      confirmvote: () => { const t = pending; pending = null; if (m.act(I.castVote, t)) buzz(20); },
      cnt: (b) => { const i = +b.dataset.i; counts[i] = Math.max(0, (counts[i] ?? 0) + +b.dataset.d); ctx.rerender(); },
      apurar: () => { if (m.act(I.openTally, counts)) counts = {}; },
      showword: () => { guessShown = true; ctx.rerender(); },
      guessok: () => { guessShown = false; m.act(I.judgeGuess, true); },
      guessno: () => { guessShown = false; m.act(I.judgeGuess, false); },
      next: () => { counts = {}; m.act(I.nextRound); },
      rematch: () => { const s = m.state; startMatch(s.players, s.cfg); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
}
