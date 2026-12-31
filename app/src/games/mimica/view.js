import * as M from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, list, plural } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { loadFields } from '../../core/content.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

export const CATS = { acoes: 'Ações', animais: 'Animais', objetos: 'Objetos', situacoes: 'Situações', profissoes: 'Profissões', lugares: 'Lugares', esportes: 'Esportes', filmes: 'Filmes', musicas: 'Músicas', ditados: 'Ditados' };
const RES = { acertou: 'acertou', passou: 'passou', tempo: 'tempo esgotado', desistiu: 'desistiu', corrigido: 'anulada' };
const MODE_INFO = {
  classico: 'Uma carta por turno. Só a própria equipe adivinha. Acertou dentro do tempo, ganha os pontos da carta (1 a 3).',
  relampago: 'O intérprete encena quantas cartas conseguir no tempo. Cada acerto soma pontos e já vem a próxima carta.',
  malucando: 'Cada carta vem com um desafio maluco (câmera lenta, estátua…). Acertando com o desafio, +1 ponto. Dá para passar o desafio junto com a carta.',
  duplas: 'Duas pessoas da equipe encenam juntas a mesma carta. Cada equipe precisa de ao menos 3 pessoas.',
  coop: 'Todo mundo numa equipe só. O intérprete gira e a mesa tenta bater a meta de acertos.',
};

function beep() {
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const a = beep.ctx ??= new A(); a.resume?.();
    [0, 0.18, 0.36].forEach((t, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = i === 2 ? 520 : 760; g.gain.setValueAtTime(0.18, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + 0.16); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.17); });
  } catch { /* som é opcional */ }
}

export function create(ctx, game) {
  const m = controller('mimica', ctx);
  let content = null, err = null, timer = null;
  const setup = { players: ctx.group.slice(0, 30), nTeams: 2, teams: null, mode: 'classico', seconds: 90, goal: 'rodadas', rounds: 3, boardSize: 24, passes: 1, cats: Object.keys(CATS), diff: 3, seated: false, sound: true };
  loadFields('mimica', ['cartas', 'desafios']).then((c) => { content = c; ctx.rerender(); }).catch((e) => { err = e.message; ctx.rerender(); });

  const coop = () => setup.mode === 'coop';
  function deckFor() {
    return (content?.cartas ?? []).filter((c) => setup.cats.includes(c.categoria) && c.dificuldade <= setup.diff && (!setup.seated || (c.acessibilidade ?? []).includes('sentado')));
  }
  function reshuffle() {
    setup.teams = coop() ? [{ name: 'A mesa', color: M.CORES[0], members: [...setup.players] }] : M.splitTeams(setup.players, setup.nTeams, { seed: freshSeed() });
  }
  function teamsValid() {
    if (!setup.teams) return false;
    const inTeams = setup.teams.flatMap((t) => t.members);
    return inTeams.length === setup.players.length && setup.players.every((p) => inTeams.includes(p)) && (coop() ? setup.teams.length === 1 : setup.teams.length === setup.nTeams);
  }

  function setupScreen() {
    if (!teamsValid()) reshuffle();
    const deck = deckFor();
    const minPer = setup.mode === 'duplas' ? 3 : 2;
    const problem = setup.players.length < (coop() ? 2 : setup.nTeams * minPer) ? `Escolha pelo menos ${coop() ? 2 : setup.nTeams * minPer} pessoas.`
      : !coop() && setup.teams.some((t) => t.members.length < minPer) ? `Cada equipe precisa de ${minPer} pessoas ou mais.`
      : content && deck.length < 10 ? 'Poucas cartas com esses filtros.' : '';
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/mimica">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Mimicando</h1>
      ${segmented('mode', Object.entries(M.MODOS).map(([k, v]) => [k, v.split(' — ')[0]]), setup.mode, 'Modo')}
      <p class="notice">${MODE_INFO[setup.mode]}</p>
      ${playerPicker(ctx.group, setup.players, { min: coop() ? 2 : 4, max: 30 })}
      ${coop() ? '' : `${segmented('nTeams', [[2, '2 equipes'], [3, '3 equipes'], [4, '4 equipes']], setup.nTeams, 'Equipes')}
      <div class="panel stack"><div class="row"><h3>Equipes</h3><button class="btn secondary" data-act="shuffle">Sortear de novo</button></div>
        <p class="muted small">Toque em um nome para trocá-lo de equipe.</p>
        ${setup.teams.map((t, i) => `<div class="teambox" style="--team:${t.color}"><input class="teamname" data-team="${i}" value="${esc(t.name)}" aria-label="Nome da equipe ${i + 1}" maxlength="20">
          <div class="chips">${t.members.map((p) => `<button type="button" class="chip on" data-move="${esc(p)}" aria-label="${esc(p)}: mover para a próxima equipe">${esc(p)}</button>`).join('') || '<span class="muted small">vazia</span>'}</div></div>`).join('')}</div>`}
      ${segmented('seconds', [[30, '30 s'], [45, '45 s'], [60, '60 s'], [90, '90 s'], [120, '2 min']], setup.seconds, 'Tempo por turno')}
      ${coop() ? '' : segmented('goal', [['rodadas', 'Rodadas', 'mais pontos vence'], ['tabuleiro', 'Tabuleiro', 'corrida até a chegada']], setup.goal, 'Como vence')}
      ${setup.goal === 'tabuleiro' && !coop() ? segmented('boardSize', [[16, '16 casas'], [24, '24 casas'], [32, '32 casas']], setup.boardSize, 'Tamanho do tabuleiro') : segmented('rounds', [[2, '2'], [3, '3'], [5, '5'], [8, '8']], setup.rounds, 'Rodadas (cada equipe joga uma vez por rodada)')}
      ${segmented('passes', [[0, 'Nenhum'], [1, '1'], [2, '2'], ['livre', 'Livre']], setup.passes ?? 'livre', 'Passes por turno')}
      <fieldset><legend>Categorias</legend><div class="chips">${Object.entries(CATS).map(([k, v]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${setup.cats.includes(k)}">${v}</button>`).join('')}</div></fieldset>
      ${segmented('diff', [[1, 'Fáceis', '1 ponto'], [2, 'Até médias', '1–2'], [3, 'Todas', '1–3']], setup.diff, 'Dificuldade')}
      ${toggle('seated', setup.seated, 'Só cartas que dá para fazer sentado', 'Para quem prefere ou precisa encenar sem levantar.')}
      ${toggle('sound', setup.sound, 'Apito no fim do tempo', 'Além da vibração e do aviso na tela.')}
      <p class="muted small">${content ? `${deck.length} cartas disponíveis. Cartas usadas não se repetem nas próximas partidas.` : err ? `Erro ao carregar: ${esc(err)}` : 'Carregando cartas…'}</p>
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem || !content ? 'disabled' : ''}>Começar</button></div>`;
  }

  const top = (s) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${s.cfg.mode === 'coop' ? `Rodada ${Math.floor(s.turn / 1) + 1}` : `Rodada ${Math.floor(s.turn / s.teams.length) + 1}${s.cfg.goal === 'rodadas' ? `/${s.cfg.rounds}` : ''}`}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;

  function board(s) {
    if (s.cfg.goal !== 'tabuleiro') return '';
    const cells = Array.from({ length: s.cfg.boardSize + 1 }, (_, k) => {
      const here = s.teams.map((t, i) => (s.pos[i] === k ? `<i class="token" style="background:${t.color}" title="${esc(t.name)}"></i>` : '')).join('');
      return `<li class="${k === 0 ? 'start' : k === s.cfg.boardSize ? 'finish' : ''}"><span>${k === 0 ? 'Início' : k === s.cfg.boardSize ? 'Chegada' : k}</span>${here}</li>`;
    }).join('');
    return `<ol class="board" aria-label="Tabuleiro: ${s.teams.map((t, i) => `${t.name} na casa ${s.pos[i]}`).join(', ')}">${cells}</ol>`;
  }
  const scoreboard = (s) => `<ul class="scores">${s.teams.map((t, i) => `<li class="${i === M.teamOf(s) && s.phase !== 'end' ? 'now' : ''}"><i class="dot" style="background:${t.color}"></i><span class="grow">${esc(t.name)}</span>${s.cfg.goal === 'tabuleiro' ? `<small class="muted">casa ${s.pos[i]}</small>` : ''}<b>${s.scores[i]} pts</b></li>`).join('')}</ul>`;

  function ready(s) {
    const t = M.teamOf(s), team = s.teams[t], who = M.actors(s);
    return `${top(s)}<section class="stack">${board(s)}<div class="panel">${scoreboard(s)}</div>
      <div class="handoff" style="--team:${team.color}"><div class="eyebrow">Vez da</div><div class="who" style="color:${team.color}">${esc(team.name)}</div>
      <p>${who.length > 1 ? 'Encenam' : 'Encena'}: <b>${esc(list(who))}</b>. Só ${who.length > 1 ? 'eles olham' : 'essa pessoa olha'} a tela.${s.cfg.mode === 'coop' ? ` Meta: ${s.cfg.coopGoal} acertos.` : ''}</p>
      ${hold('go', 'Ver carta e começar o tempo', 'big wide')}
      ${s.turn % s.teams.length === 0 && s.turn > 0 ? '<button class="btn ghost" data-act="stop">Encerrar a partida aqui</button>' : ''}</div></section>`;
  }

  const fmtTime = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  function play(s) {
    const c = s.cards[s.card], rem = M.remaining(s, Date.now()), paused = s.pausedLeft !== null;
    return `<section class="mimica-play stack" style="--team:${s.teams[M.teamOf(s)].color}">
      <div class="row"><span class="pill">${esc(s.teams[M.teamOf(s)].name)}</span><span class="timer ${rem <= 10_000 ? 'low' : ''}" role="timer" aria-live="off">${fmtTime(rem)}</span>
        <button class="icon" data-act="${paused ? 'resume' : 'pause'}" aria-label="${paused ? 'Retomar tempo' : 'Pausar tempo'}">${paused ? '▶' : '❚❚'}</button></div>
      ${paused ? `<div class="secretcard"><h2>Tempo pausado</h2><p class="muted">A carta fica escondida durante a pausa.</p></div>`
      : `<div class="mimcard"><span class="eyebrow">${esc(CATS[c.categoria] ?? c.categoria)} · ${plural(c.pontos, 'ponto', 'pontos')}</span><div class="mimword">${esc(c.texto)}</div>
        ${s.challenge ? `<p class="challenge">Desafio: <b>${esc(s.challenge.texto)}</b> (+1)</p>` : ''}</div>`}
      <p class="muted small center">Sem falar, sem apontar letras, sem sons de palavras. ${s.cfg.mode === 'relampago' ? `Acertos neste turno: ${s.turnLog.filter((x) => x.result === 'acertou').length}.` : ''}</p>
      <button class="btn big wide" data-act="hit" ${paused ? 'disabled' : ''}>Acertou!</button>
      <div class="row"><button class="btn secondary grow" data-act="pass" ${paused || s.passesLeft === 0 ? 'disabled' : ''}>Passar${s.passesLeft === null ? '' : ` (${s.passesLeft})`}</button>
      ${hold('giveup', 'Encerrar turno', 'ghost grow')}</div></section>`;
  }

  function turnEnd(s) {
    const e = s.log.at(-1), team = s.teams[e.team], pts = e.cards.reduce((a, x) => a + x.pts, 0);
    return `${top(s)}<section class="stack"><div class="handoff" style="--team:${team.color}"><div class="eyebrow">Fim do turno</div><div class="who" style="color:${team.color}">${esc(team.name)} +${pts}</div></div>
      <div class="panel"><h3>Cartas do turno</h3><ul class="scores">${e.cards.map((c, i) => `<li><span class="grow">${esc(c.texto)}<br><small class="muted">${RES[c.result]}${c.pts ? ` · +${c.pts}` : ''}</small></span>
        ${c.result !== 'passou' ? `<button class="btn ghost small" data-act="fix" data-i="${i}">${c.result === 'acertou' ? 'Anular' : 'Valeu'}</button>` : ''}</li>`).join('')}</ul>
        <p class="muted small">Errou a marcação? Corrija aqui antes de passar a vez.</p></div>
      ${board(s)}<div class="panel">${scoreboard(s)}</div>
      <button class="btn big wide" data-act="next">Próxima vez</button></section>`;
  }

  function end(s) {
    let head;
    if (s.end.coop) head = s.end.won ? `Meta batida! ${s.end.hits}/${s.end.goal}` : `Faltou pouco: ${s.end.hits}/${s.end.goal}`;
    else head = s.end.winners.length > 1 ? `Empate: ${esc(list(s.end.winners.map((i) => s.teams[i].name)))}` : `${esc(s.teams[s.end.winners[0]].name)} venceu!`;
    const why = { baralho: 'As cartas acabaram.', parada: 'A mesa encerrou a partida.', chegada: 'Uma equipe chegou ao fim do tabuleiro.', rodadas: '' }[s.end.why];
    return `<div class="stack"><div class="endhero"><img src="assets/mimica.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div><h1>${head}</h1>${why ? `<p>${why}</p>` : ''}</div>
      ${board(s)}<div class="panel">${scoreboard(s)}<p class="muted small">Desempate: mais pontos${s.cfg.goal === 'tabuleiro' ? ' (depois da casa)' : ''}, depois mais acertos; persistindo, vitória dividida.</p></div>
      <details class="panel"><summary><h3>Turnos (${s.log.length})</h3></summary><ol class="retro">${s.log.map((l) => `<li><b>${esc(s.teams[l.team].name)}</b> — ${esc(list(l.actors))}: ${l.cards.filter((c) => c.result === 'acertou').map((c) => esc(c.texto)).join(', ') || 'nenhum acerto'}</li>`).join('')}</ol></details>
      <button class="btn wide big" data-act="rematch">Revanche</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button>
      <a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function startTicker() {
    clearInterval(timer);
    timer = setInterval(() => {
      const s = m.state;
      if (!s || s.phase !== 'play' || !ctx.root.querySelector('.mimica-play')) { clearInterval(timer); return; }
      if (s.pausedLeft !== null) return;
      const now = Date.now(), rem = M.remaining(s, now);
      const el = ctx.root.querySelector('.timer');
      if (el) { el.textContent = fmtTime(rem); el.classList.toggle('low', rem <= 10_000); }
      if (rem <= 0) { buzz([300, 100, 300]); if (s.cfg.sound) beep(); ctx.toast('Tempo esgotado!'); m.set(M.expire(s, now)); }
    }, 250);
  }

  function startMatch(teams, cfg) {
    try {
      const passes = cfg.passes === 'livre' ? null : +cfg.passes;
      const s = M.setup(teams, { ...cfg, passes }, deckFor(), content.desafios, freshSeed(), ctx.store.usedIds('mimica'));
      s.cfg.sound = !!cfg.sound;
      m.start(s); ctx.store.addHistory({ game: 'mimica', players: teams.flatMap((t) => t.members) });
    } catch (e) { ctx.toast(e.message, 'error'); }
  }

  const view = {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      if (s.phase === 'play') { const exp = M.expire(s, Date.now()); if (exp.phase !== 'play') { m.set(exp, { render: false }); return view.render(); } return play(s); }
      if (s.phase === 'ready') return ready(s);
      if (s.phase === 'turn-end') return turnEnd(s);
      return end(s);
    },
    after() {
      const s = m.state;
      if (s?.phase === 'play') startTicker(); else clearInterval(timer);
      if (s) { if (s.phase === 'end') ctx.store.addUsed('mimica', s.discard.map((d) => d.id)); return; }
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
      ctx.root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { const c = b.dataset.cat; setup.cats = setup.cats.includes(c) ? setup.cats.filter((x) => x !== c) : [...setup.cats, c]; ctx.rerender(); });
      ctx.root.querySelectorAll('[data-move]').forEach((b) => b.onclick = () => {
        const p = b.dataset.move, from = setup.teams.findIndex((t) => t.members.includes(p)), to = (from + 1) % setup.teams.length;
        setup.teams[from].members = setup.teams[from].members.filter((x) => x !== p); setup.teams[to].members.push(p); ctx.rerender();
      });
      ctx.root.querySelectorAll('.teamname').forEach((i) => i.onchange = () => { setup.teams[+i.dataset.team].name = i.value.trim() || M.NOMES[+i.dataset.team]; });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => {
        const v = i.value; setup[i.name] = ['mode', 'goal'].includes(i.name) || v === 'livre' ? v : +v;
        if (i.name === 'mode') { setup.teams = null; setup.seconds = v === 'relampago' ? 60 : 90; }
        if (i.name === 'nTeams') setup.teams = null;
        ctx.rerender();
      });
      ctx.root.querySelectorAll('input[type=checkbox]').forEach((i) => i.onchange = () => { setup[i.name] = i.checked; ctx.rerender(); });
    },
    on: {
      shuffle: () => { reshuffle(); ctx.rerender(); },
      start: () => startMatch(setup.teams, setup),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) { const s = m.state; if (s?.phase === 'play' && s.pausedLeft === null) m.set(M.pause(s, Date.now()), { render: false }); ctx.go('#/'); } },
      undo: () => m.back(),
      go: () => { if (m.state.cfg.sound) beep.ctx?.resume?.(); m.act(M.startTurn, Date.now()); buzz(30); },
      hit: () => { if (m.act(M.hit, Date.now())) buzz(25); },
      pass: () => m.act(M.pass, Date.now()),
      giveup: () => m.act(M.giveUp),
      pause: () => m.act(M.pause, Date.now()),
      resume: () => m.act(M.resume, Date.now()),
      fix: (b) => m.act(M.toggleLast, +b.dataset.i),
      next: () => m.act(M.nextTurn),
      stop: async () => { if (await ctx.confirm('Encerrar a partida agora? Todas as equipes jogaram o mesmo número de vezes.', { ok: 'Encerrar' })) m.act(M.stop); },
      rematch: () => { const s = m.state; startMatch(s.teams.map((t) => ({ ...t, members: [...t.members] })), { ...s.cfg, passes: s.cfg.passes ?? 'livre' }); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
  return view;
}
