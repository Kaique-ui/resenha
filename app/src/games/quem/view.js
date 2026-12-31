import * as Q from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, list, plural } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { loadPack } from '../../core/content.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

const CATS = { animais: 'Animais', objetos: 'Objetos', comidas: 'Comidas', profissoes: 'Profissões', lugares: 'Lugares', personagens: 'Personagens', esportes: 'Esportes', pessoas: 'Pessoas históricas', acoes: 'Ações' };
const MODE_INFO = {
  classico: 'Todos têm uma identidade. Na sua vez, o celular vai na sua testa e você pergunta até ouvir “não”. Quem descobrir primeiro vence. Sem cronômetro.',
  tempo: 'Cada pessoa tem um tempo para acertar o máximo de identidades seguidas. Acerto vale 2 (1 se usar dica).',
  equipes: 'Como “rodadas com tempo”, mas os pontos são da equipe e quem adivinha reveza dentro dela.',
  coop: 'A mesa inteira contra o relógio: somem acertos para bater a meta.',
  livre: 'Todos ao mesmo tempo: cada pessoa vê, em segredo, as identidades dos outros. Depois é pergunta livre até todo mundo descobrir.',
};
const REASON = { nao: 'ouviu um “não”', limite: 'atingiu o limite de perguntas', tempo: 'o tempo acabou', 'palpite-errado': 'errou o palpite', acerto: 'acertou!', desistiu: 'desistiu' };

export function create(ctx, game) {
  const m = controller('quem', ctx);
  let pool = null, err = null, timer = null, showHints = false;
  const setup = { mode: 'classico', players: ctx.group.slice(0, 20), cats: Object.keys(CATS).filter((c) => c !== 'acoes'), diff: 2, seconds: 0, maxQuestions: 0, rounds: 2, passes: 2, hintCost: true };
  loadPack('quem').then((x) => { pool = x; ctx.rerender(); }).catch((e) => { err = e.message; ctx.rerender(); });

  const nm = (i) => esc(m.state.players[i]);
  const filtered = () => (pool ?? []).filter((x) => setup.cats.includes(x.categoria) && x.dificuldade <= setup.diff);
  const teamName = (t) => `Equipe ${'ABCD'[t]}`;

  function setupScreen() {
    const n = setup.players.length, timed = !['classico', 'livre'].includes(setup.mode);
    const avail = filtered().length;
    let problem = n < 2 ? 'Escolha pelo menos 2 pessoas.' : n > 20 ? 'Máximo de 20 pessoas.' : setup.mode === 'equipes' && n < 4 ? 'Equipes precisam de pelo menos 4 pessoas.' : !setup.cats.length ? 'Escolha ao menos uma categoria.' : avail < n * 3 ? 'Poucas identidades nessa combinação: inclua mais categorias ou dificuldades.' : '';
    if (timed && !setup.seconds && !setup.maxQuestions) problem = problem || 'Neste modo escolha um tempo.';
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/quem">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Quem Sou Eu?</h1>
      ${segmented('mode', Object.entries(Q.MODOS).map(([k, v]) => [k, v]), setup.mode, 'Modo')}
      <p class="notice">${MODE_INFO[setup.mode]}</p>
      ${playerPicker(ctx.group, setup.players, { min: setup.mode === 'equipes' ? 4 : 2, max: 20 })}
      ${setup.mode === 'equipes' && n >= 4 ? `<p class="muted small">${Q.splitTeams(n, 2).map((t, i) => `<b>${teamName(i)}:</b> ${esc(list(t.map((j) => setup.players[j])))}`).join(' · ')} <br>(alternando pela ordem da turma)</p>` : ''}
      <fieldset><legend>Categorias</legend><div class="chips">${Object.entries(CATS).map(([k, v]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${setup.cats.includes(k)}">${v}</button>`).join('')}</div></fieldset>
      ${segmented('diff', [[1, 'Fácil', 'crianças'], [2, 'Médio', 'família'], [3, 'Tudo', 'inclui difíceis']], setup.diff, 'Dificuldade')}
      ${segmented('seconds', [...(timed ? [] : [[0, 'Sem tempo']]), [30, '30 s'], [60, '60 s'], [90, '90 s'], [120, '2 min']], setup.seconds, timed ? 'Tempo por turno' : 'Tempo por vez (opcional)')}
      ${setup.mode === 'classico' ? segmented('maxQuestions', [[0, 'Sem limite'], [10, '10 perguntas'], [20, '20 perguntas']], setup.maxQuestions, 'Limite de perguntas por vez') : ''}
      ${timed ? segmented('rounds', [[1, '1 volta'], [2, '2 voltas'], [3, '3 voltas']], setup.rounds, 'Duração') + segmented('passes', [[0, 'Sem pulo'], [1, '1 pulo'], [2, '2 pulos'], [-1, 'À vontade']], setup.passes, 'Pulos por turno') + toggle('hintCost', setup.hintCost, 'Dica custa ponto', 'Acerto com dica vale 1 em vez de 2.') : ''}
      <p class="muted small">${pool ? `${plural(avail, 'identidade disponível', 'identidades disponíveis')} nesta combinação. Identidades já sorteadas não se repetem até você zerar nos ajustes.` : err ? `Erro ao carregar: ${esc(err)}` : 'Carregando identidades…'}</p>
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem || !pool ? 'disabled' : ''}>Começar</button></div>`;
  }

  function startMatch(from = setup) {
    const timed = !['classico', 'livre'].includes(from.mode);
    const cfg = { mode: from.mode, players: from.players, seconds: from.seconds || null, maxQuestions: from.maxQuestions || null, rounds: from.rounds, passes: from.passes < 0 ? null : from.passes, hintCost: from.hintCost };
    if (!timed) cfg.passes = null;
    if (from.mode === 'coop') cfg.goal = Math.max(4, Math.round(from.players.length * from.rounds * (from.seconds || 60) / 30));
    const ids = filtered();
    try {
      const s = Q.setup(cfg, ids, freshSeed(), ctx.store.usedIds('quem'));
      ctx.store.addUsed('quem', s.mode === 'classico' || s.mode === 'livre' ? s.assigned : []);
      m.start(s);
      ctx.store.addHistory({ game: 'quem', players: from.players, mode: from.mode });
    } catch (e) { ctx.toast(e.message, 'error'); }
  }

  function handoff(s) {
    const a = s.actor;
    const extra = s.mode === 'equipes' ? `<div class="pill">${teamName(s.teams.findIndex((t) => t.includes(a)))}</div>` : '';
    const scoreLine = ['tempo', 'equipes', 'coop'].includes(s.mode) ? `<p class="muted">Volta ${Math.min(s.round, s.config.rounds)} de ${s.config.rounds}</p>` : '';
    return `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${esc(Q.MODOS[s.mode])}</span></div>
      <section class="handoff">${extra}<div class="eyebrow">Passe o celular para</div><div class="who">${nm(a)}</div>${scoreLine}
      <p>${s.mode === 'classico' ? 'Sem olhar a tela, coloque o celular na testa virado para a mesa.' : 'Sem olhar a tela, segure o celular na testa virado para a mesa. A mesa marca acertos e pulos.'}</p>
      ${hold('begin', 'Estou com o celular na testa', 'big wide', 'data-ms="500"')}
      <p class="muted small">Quem está de fora: confiram que a pessoa não está olhando.</p></section>${scores(s)}`;
  }

  function scores(s) {
    if (s.mode === 'classico') {
      return `<details class="panel"><summary><h3>Situação</h3></summary><ul class="scores">${s.players.map((p, i) => `<li><span class="grow">${esc(p)}</span><span>${s.done[i] ? (s.done[i].result === 'acerto' ? `descobriu (${s.finishOrder.indexOf(i) + 1}º)` : 'desistiu') : 'ainda tentando'}</span></li>`).join('')}</ul></details>`;
    }
    if (s.mode === 'livre') return '';
    const labels = s.mode === 'equipes' ? s.teams.map((_, i) => teamName(i)) : s.mode === 'coop' ? ['Mesa toda'] : s.players;
    return `<details class="panel"><summary><h3>Placar</h3></summary><ul class="scores">${labels.map((l, i) => `<li><span class="grow">${esc(l)}</span><b>${s.scores[i]}</b></li>`).join('')}${s.mode === 'coop' ? `<li><span class="grow">Meta</span><b>${s.config.goal}</b></li>` : ''}</ul></details>`;
  }

  function play(s) {
    const id = Q.currentIdentity(s);
    const rem = Q.remaining(s, Date.now());
    const classic = s.mode === 'classico';
    const hints = showHints && s.hints ? `<ul class="hints">${id.pistas.slice(0, s.hints).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : '';
    return `<div class="testa-wrap">
      <div class="row">${hold('leave', 'Sair', 'small secondary', 'data-ms="700"')}<span class="pill">${nm(s.actor)} · ${s.questions} ${s.questions === 1 ? 'pergunta' : 'perguntas'}${s.config.maxQuestions ? `/${s.config.maxQuestions}` : ''}</span>
        ${rem !== null ? `<span class="timer" role="timer" aria-live="off">${fmtTime(rem)}</span><button class="icon" data-act="${s.paused !== null ? 'resume' : 'pause'}" aria-label="${s.paused !== null ? 'Continuar tempo' : 'Pausar tempo'}">${s.paused !== null ? '▶' : '❚❚'}</button>` : ''}</div>
      <div class="testa-name"><span class="cat">${esc(CATS[id.categoria] ?? id.categoria)}</span><div class="nm" lang="pt-BR">${esc(id.nome)}</div>
        ${id.ambiguidade ? `<p class="flipnote">Atenção mesa: ${esc(id.ambiguidade)}</p>` : ''}${hints}</div>
      <div class="ctrls">
        ${classic || s.config.maxQuestions ? `<button class="btn" data-act="ans" data-k="sim">Sim</button><button class="btn orange" data-act="ans" data-k="nao">Não${classic ? '<small>passa a vez</small>' : ''}</button><button class="btn secondary" data-act="ans" data-k="naosei">Não sei</button>` : ''}
        ${hold('right', 'Acertou!', 'full big', 'data-ms="450"')}
        <button class="btn secondary" data-act="wrong">Errou palpite</button>
        <button class="btn secondary" data-act="hint" ${s.hints >= 3 ? 'disabled' : ''}>Dica ${s.hints}/3</button>
        ${classic ? hold('giveup', 'Desistir', 'secondary') : hold('skip', `Pular${s.passesLeft !== null ? ` (${s.passesLeft})` : ''}`, 'secondary', s.passesLeft === 0 ? 'disabled' : '')}
      </div></div>`;
  }

  function turnEnd(s) {
    const lt = s.lastTurn ?? {};
    let body;
    if (s.mode === 'classico') {
      const was = lt.reason === 'acerto' || lt.reason === 'desistiu' ? s.catalog[s.assigned[lt.actor]] : null;
      body = `<h2>${nm(lt.actor)} ${REASON[lt.reason] ?? ''}</h2>${was ? `<div class="secretcard"><span class="eyebrow">Era</span><div class="who">${esc(was.nome)}</div></div>` : '<p class="muted">A identidade continua em segredo até a próxima vez.</p>'}`;
    } else {
      const mine = s.log.filter((e) => e.player === lt.actor && e.turn === undefined).slice(-40);
      const items = s.log.slice(s.turnLogStart ?? 0);
      void mine;
      body = `<h2>Fim do turno de ${nm(lt.actor)}</h2><p>${REASON[lt.reason] ?? ''}</p><ul class="scores">${items.map((e) => `<li><span class="grow">${esc(s.catalog[e.id].nome)}</span><span>${e.result === 'acerto' ? '✓ acertou' : e.result === 'pulo' ? 'pulou' : e.result === 'palpite-errado' ? 'palpite errado' : 'não deu tempo'}</span></li>`).join('')}</ul>`;
    }
    return `<div class="row"><button class="back" data-act="leave">‹ Sair</button><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>
      <section class="stack center pad">${body}<button class="btn big wide" data-act="ready">Próxima pessoa: ${nm(s.actor)}</button></section>${scores(s)}`;
  }

  /* ----- livre ----- */
  let peek = null;
  function distribute(s) {
    const i = s.distributeIdx;
    if (peek === i) {
      return `<section class="stack"><div class="eyebrow">Só ${nm(i)} pode ver</div><h2>Identidades dos outros</h2>
        <ul class="scores">${Q.othersFor(s, i).map((x) => `<li><span class="grow">${esc(x.name)}</span><b>${esc(x.nome)}</b></li>`).join('')}</ul>
        <p class="muted small">Memorize (ou anote). A sua não aparece aqui.</p>${hold('hidepeek', 'Esconder e passar adiante', 'wide big')}</section>`;
    }
    return `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${i + 1} de ${s.players.length}</span></div>
      <section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(i)}</div><p>Só ${nm(i)} olha a próxima tela.</p>${hold('peek', 'Sou eu — mostrar', 'big wide')}</section>`;
  }
  function free(s) {
    if (peek !== null) return distributeAgain(s);
    return `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">Livre simultâneo</span></div>
      <h2>Perguntem à vontade!</h2><p class="muted">Respondam com sim, não ou não sei. Quando alguém disser o palpite certo, marque aqui.</p>
      <ul class="tally">${s.players.map((p, i) => `<li><span class="grow ${s.done[i] ? 'dead' : ''}">${esc(p)}</span>${s.done[i] ? `<span class="pill">${s.done[i].result === 'acerto' ? `${s.finishOrder.indexOf(i) + 1}º` : 'desistiu'}</span>` : `${hold('freeok', 'Acertou', 'small', `data-i="${i}"`)}${hold('freegive', 'Desistiu', 'small secondary', `data-i="${i}"`)}<button class="icon" data-act="freepeek" data-i="${i}" aria-label="Rever lista de ${esc(p)}">👁</button>`}</li>`).join('')}</ul>
      <button class="btn secondary wide" data-act="stop">Encerrar e revelar</button>`;
  }
  function distributeAgain(s) {
    return `<section class="stack"><div class="eyebrow">Só ${nm(peek)} pode ver</div><ul class="scores">${Q.othersFor(s, peek).map((x) => `<li><span class="grow">${esc(x.name)}</span><b>${esc(x.nome)}</b></li>`).join('')}</ul>${hold('hidepeek2', 'Esconder', 'wide big')}</section>`;
  }

  function end(s) {
    const e = s.end;
    let head, table;
    if (s.mode === 'classico' || s.mode === 'livre') {
      head = e.winners.length ? `${nm(e.winners[0])} descobriu primeiro!` : 'Ninguém descobriu desta vez.';
      table = `<ol class="retro">${e.ranking.map((grp) => `<li>${esc(list(grp.map((i) => s.players[i])))} — ${grp.map((i) => esc(s.catalog[s.assigned[i]].nome)).join(', ')}${s.done[grp[0]]?.result === 'desistiu' ? ' (desistiu)' : !s.done[grp[0]] ? ' (não terminou)' : ''}</li>`).join('')}</ol>`;
    } else if (s.mode === 'coop') {
      head = e.win ? `Meta batida: ${e.total} de ${e.goal}!` : `Faltou pouco: ${e.total} de ${e.goal}.`;
      table = '';
    } else {
      const labels = s.mode === 'equipes' ? s.teams.map((_, i) => teamName(i)) : s.players;
      head = e.winners.length > 1 ? `Empate: ${esc(list(e.winners.map((i) => labels[i])))}!` : `${esc(labels[e.winners[0]])} venceu!`;
      table = `<table class="table"><tbody>${labels.map((l, i) => `<tr class="${e.winners.includes(i) ? 'loser' : ''}"><td>${esc(l)}</td><td>${s.scores[i]} pts</td></tr>`).join('')}</tbody></table>`;
    }
    const seen = s.log.filter((x) => x.result === 'acerto' || x.result === 'pulo');
    return `<div class="stack"><div class="endhero"><img src="assets/quem.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div><h1>${head}</h1></div>
      <div class="panel">${table}${seen.length && !['classico', 'livre'].includes(s.mode) ? `<details><summary>Identidades da partida (${seen.length})</summary><p class="small">${seen.map((x) => esc(s.catalog[x.id].nome)).join(', ')}</p></details>` : ''}</div>
      <button class="btn wide big" data-act="rematch">Revanche</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button>
      <a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  const fmtTime = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  function startTicker() {
    clearInterval(timer);
    timer = setInterval(() => {
      const s = m.state;
      if (!s || s.phase !== 'play' || s.deadline === null) return;
      const now = Date.now(), rem = Q.remaining(s, now);
      const el = ctx.root.querySelector('.timer');
      if (el) { el.textContent = fmtTime(rem); el.classList.toggle('low', rem <= 10_000); }
      if (rem <= 0 && s.paused === null) { buzz([200, 80, 200]); m.set(Q.tick(s, now)); }
    }, 250);
  }

  const view = {
    title: game.nome,
    render() {
      const s = m.state;
      document.body.classList.toggle('testa', s?.phase === 'play');
      if (!s) return setupScreen();
      if (s.phase === 'play') { const exp = Q.tick(s, Date.now()); if (exp.phase !== 'play') { m.set(exp, { render: false }); return view.render(); } return play(s); }
      if (s.phase === 'handoff') return handoff(s);
      if (s.phase === 'turn-end') return turnEnd(s);
      if (s.phase === 'distribute') return distribute(s);
      if (s.phase === 'free') return free(s);
      return end(s);
    },
    after() {
      const s = m.state;
      if (!s) {
        bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
        ctx.root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { const c = b.dataset.cat; setup.cats = setup.cats.includes(c) ? setup.cats.filter((x) => x !== c) : [...setup.cats, c]; ctx.rerender(); });
        ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => {
          setup[i.name] = i.name === 'mode' ? i.value : +i.value;
          if (i.name === 'mode') { const timed = !['classico', 'livre'].includes(i.value); setup.seconds = timed ? (setup.seconds || 60) : 0; }
          ctx.rerender();
        });
        ctx.root.querySelector('input[name=hintCost]')?.addEventListener('change', (e) => { setup.hintCost = e.target.checked; });
      }
      if (s?.phase === 'play' && s.deadline !== null) startTicker(); else clearInterval(timer);
    },
    on: {
      start: () => startMatch(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => m.back(),
      begin: () => { showHints = false; const s = m.state; m.state = { ...s, turnLogStart: s.log.length }; m.act(Q.begin, Date.now()); buzz(30); },
      ans: (b) => { m.act(Q.answer, b.dataset.k, Date.now()); buzz(10); },
      hint: () => { showHints = true; m.act(Q.hint); },
      right: () => { showHints = false; m.act(Q.guess, true, Date.now()); buzz([30, 30, 90]); },
      wrong: () => m.act(Q.guess, false, Date.now()),
      skip: () => { showHints = false; m.act(Q.skip, Date.now()); },
      giveup: () => m.act(Q.giveUp),
      pause: () => m.act(Q.pause, Date.now()),
      resume: () => m.act(Q.resume, Date.now()),
      ready: () => m.act(Q.ready),
      peek: () => { peek = m.state.distributeIdx; ctx.rerender(); },
      hidepeek: () => { peek = null; m.act(Q.distributed); },
      freepeek: (b) => { peek = +b.dataset.i; ctx.rerender(); },
      hidepeek2: () => { peek = null; ctx.rerender(); },
      freeok: (b) => m.act(Q.markFree, +b.dataset.i, 'acerto'),
      freegive: (b) => m.act(Q.markFree, +b.dataset.i, 'desistiu'),
      stop: async () => { if (await ctx.confirm('Encerrar agora e revelar todas as identidades?', { ok: 'Encerrar' })) m.act(Q.stop); },
      rematch: () => { const s = m.state; startMatch({ ...setup, mode: s.mode, players: s.players, seconds: s.config.seconds ?? 0, maxQuestions: s.config.maxQuestions ?? 0, rounds: s.config.rounds, passes: s.config.passes ?? -1, hintCost: s.config.hintCost }); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
    dispose() { clearInterval(timer); document.body.classList.remove('testa'); },
  };
  return view;
}
