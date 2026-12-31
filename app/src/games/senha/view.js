import * as S from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { toCode, fromCode } from '../../core/mesa.js';
import { esc } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { loadPack } from '../../core/content.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

const TEAM = { verde: 'Equipe Verde', terra: 'Equipe Terracota' };
const WHY = { armadilha: 'revelou a armadilha', completou: 'encontrou todas as suas palavras', tempo: 'as rodadas acabaram' };

export function create(ctx, game) {
  const m = controller('senha', ctx);
  let words = null, err = null, peekKey = false, sel = null, keyView = null;
  const setup = { mode: 'equipes', players: ctx.group.slice(0, 20), turns: 9, codeIn: '', sideIn: 0, modeIn: 'equipes' };
  loadPack('senha').then((w) => { words = w.map((x) => x.palavra); ctx.rerender(); }).catch((e) => { err = e.message; ctx.rerender(); });

  const teamsOf = (ps) => [ps.filter((_, i) => i % 2 === 0), ps.filter((_, i) => i % 2 === 1)];

  function grid(s, { keyCells = null, tappable = false } = {}) {
    return `<div class="sgrid" role="grid" aria-label="Grade de palavras">${S.publicCells(s).map((c, i) => {
      const k = keyCells?.[i], cls = [c.revealed ? `r-${c.revealed}` : '', k ? `k-${k}` : '', sel === i ? 'sel' : '', c.neutral?.some(Boolean) ? 'half' : ''].join(' ');
      const mark = c.neutral ? `${c.neutral[0] ? '<i class="nm a" title="neutra nas pistas da pessoa 1"></i>' : ''}${c.neutral[1] ? '<i class="nm b" title="neutra nas pistas da pessoa 2"></i>' : ''}` : '';
      return tappable && !c.revealed ? `<button class="scell ${cls}" data-act="sel" data-i="${i}">${esc(c.w)}${mark}</button>` : `<span class="scell ${cls}">${esc(c.w)}${mark}</span>`;
    }).join('')}</div>`;
  }

  function setupScreen() {
    if (keyView) return keyOnly();
    const duo = setup.mode === 'dupla', n = setup.players.length;
    const problem = duo ? (n !== 2 ? 'O modo dupla é para exatamente 2 pessoas.' : '') : n < 4 ? 'Equipes: pelo menos 4 pessoas (2 por equipe).' : '';
    const [a, b] = teamsOf(setup.players);
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/senha">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Senha Cruzada</h1>
      ${segmented('mode', [['equipes', 'Equipes', '4+ pessoas'], ['dupla', 'Dupla', 'cooperativo a 2']], setup.mode, 'Modo')}
      <p class="notice">${duo ? 'Vocês dois contra a grade: cada um vê alvos diferentes. Dêem pistas de uma palavra para o outro achar os 15 alvos antes de acabarem as rodadas — sem tocar nas armadilhas.' : 'Duas equipes. Em cada uma, o mestre vê a chave secreta e dá pistas de UMA palavra + um número. A equipe toca nas palavras. Quem achar todas as suas primeiro vence; a armadilha derrota na hora.'}</p>
      ${playerPicker(ctx.group, setup.players, { min: duo ? 2 : 4, max: duo ? 2 : 20 })}
      ${!duo && n >= 4 ? `<div class="panel small"><p><b style="color:var(--green)">Verde</b>: ${esc(a.join(', '))} — mestre: <b>${esc(a[0])}</b></p><p><b style="color:#a8442f">Terracota</b>: ${esc(b.join(', '))} — mestre: <b>${esc(b[0])}</b></p><p class="muted">A ordem da turma define as equipes (alternadas). Troquem os mestres a cada partida.</p></div>` : ''}
      ${duo ? segmented('turns', [[9, '9 rodadas', 'padrão'], [11, '11 rodadas', 'mais fácil']], setup.turns, 'Rodadas') : ''}
      <p class="muted small">${words ? `${words.length} palavras no baralho.` : err ? `Erro: ${esc(err)}` : 'Carregando palavras…'}</p>
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem || !words ? 'disabled' : ''}>Montar a grade</button>
      <details class="panel"><summary><h3>Abrir a chave em outro celular</h3></summary>
        <p class="small">Na partida, toque em “Código da mesa” e digite aqui o código. Este celular passa a mostrar só a chave — ideal para o mestre (ou cada pessoa da dupla).</p>
        <form class="stack" data-act="openkey"><input class="input" name="code" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Código (5 letras)" aria-label="Código da mesa" value="${esc(setup.codeIn)}">
        ${segmented('modeIn', [['equipes', 'Equipes'], ['dupla-0', 'Dupla: pessoa 1'], ['dupla-1', 'Dupla: pessoa 2']], setup.modeIn, 'Chave de')}
        <button class="btn secondary">Abrir chave</button></form></details></div>`;
  }

  function keyOnly() {
    const s = S.setup({ mode: keyView.mode }, words, keyView.seed);
    const k = S.key(s), cells = keyView.mode === 'equipes' ? k.cells : k.sides[keyView.side];
    return `<div class="stack"><div class="row"><button class="back" data-act="closekey">‹ Sair</button><span class="pill">Chave · ${esc(toCode(keyView.seed))}</span></div>
      <p class="notice">Só ${keyView.mode === 'equipes' ? 'os mestres olham' : `a pessoa ${keyView.side + 1} olha`} esta tela. ${keyView.mode === 'equipes' ? `Começa a <b>${TEAM[S.TIMES[k.start]]}</b>.` : ''}</p>
      ${grid(s, { keyCells: cells })}${legend(keyView.mode)}</div>`;
  }
  const legend = (mode) => mode === 'equipes'
    ? '<p class="small legend"><i class="k-verde"></i> Verde <i class="k-terra"></i> Terracota <i class="k-neutro"></i> neutra <i class="k-armadilha"></i> armadilha</p>'
    : '<p class="small legend"><i class="k-alvo"></i> alvo <i class="k-neutro"></i> neutra <i class="k-armadilha"></i> armadilha</p>';

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;
  const status = (s) => s.mode === 'equipes'
    ? `<div class="row small"><span class="pill t-verde">Verde faltam ${s.left[0]}</span><span class="pill t-terra">Terracota faltam ${s.left[1]}</span></div>`
    : `<div class="row small"><span class="pill">Alvos ${s.found}/15</span><span class="pill">Rodadas restantes ${s.turnsLeft}</span></div>`;
  const clueForm = () => `<form class="row" data-act="clue"><input class="input grow" name="w" maxlength="24" autocomplete="off" placeholder="Pista (uma palavra)" aria-label="Pista"><input class="input num" name="n" type="number" inputmode="numeric" min="0" max="9" value="1" aria-label="Número"><button class="btn">Dar</button></form>`;
  const codeBtn = (s) => `<button class="btn ghost small" data-act="showcode">Código da mesa: ${esc(toCode(s.seed))}</button>`;

  function clue(s) {
    if (s.mode === 'equipes') {
      const team = S.TIMES[s.turn];
      return `${top(s, TEAM[team])}${status(s)}
        ${peekKey ? `<p class="notice"><b>Só os mestres olham.</b> Pensem na pista e escondam a chave.</p>${grid(s, { keyCells: S.key(s).cells })}${legend('equipes')}${hold('hidekey', 'Esconder chave', 'wide')}`
        : `${grid(s)}<p class="center">Mestre da <b class="t-${team}">${TEAM[team]}</b>: veja a chave e dê a pista em voz alta.</p>${hold('peekkey', 'Mestre — ver chave', 'wide big')}`}
        <p class="small muted">Digite a pista que o mestre falou (uma palavra + número) para liberar os palpites:</p>${clueForm()}${codeBtn(s)}`;
    }
    const g = s.players[s.giver];
    if (!peekKey) return `${top(s, `Rodada ${s.turns - s.turnsLeft + 1}/${s.turns}`)}${status(s)}<section class="handoff"><div class="eyebrow">Vez de dar a pista</div><div class="who">${esc(g)}</div><p>Só ${esc(g)} olha a chave.</p>${hold('peekkey', `Sou ${esc(g)} — ver minha chave`, 'big wide')}${codeBtn(s)}</section>`;
    return `${top(s, `Pista de ${esc(g)}`)}${status(s)}${grid(s, { keyCells: S.key(s).sides[s.giver] })}${legend('dupla')}<p class="small">Faltam <b>${S.targetsLeft(s, s.giver)}</b> alvos seus. Diga a pista em voz alta e registre:</p>${clueForm()}`;
  }

  function guessScreen(s) {
    const who = s.mode === 'equipes' ? TEAM[S.TIMES[s.turn]] : s.players[1 - s.giver];
    return `${top(s, who)}${status(s)}<div class="cluebar"><span>Pista</span><b>${esc(s.clue.word)}</b><span class="n">${s.clue.n}</span>${s.mode === 'equipes' && s.clue.n ? `<small>até ${s.guessesLeft} palpite(s)</small>` : ''}</div>
      ${grid(s, { tappable: true })}
      ${sel !== null ? `<button class="btn big wide orange" data-act="confirm">Tocar em “${esc(s.grid[sel])}”</button>` : `<p class="center small muted">${esc(who)}: toque numa palavra. Depois confirme.</p>`}
      <button class="btn secondary wide" data-act="stop">Parar por aqui</button>`;
  }

  function end(s) {
    const win = s.mode === 'equipes' ? `${TEAM[s.end.winner]} venceu!` : s.end.winner === 'vitoria' ? 'Vocês acharam os 15!' : 'Não foi dessa vez';
    const why = s.mode === 'equipes' ? (s.end.why === 'armadilha' ? 'A outra equipe revelou a armadilha.' : `A equipe ${WHY[s.end.why]}.`) : `Vocês ${s.end.why === 'completou' ? 'encontraram todos os alvos' : WHY[s.end.why]}.`;
    const k = S.key(s);
    return `<div class="stack"><div class="endhero"><img src="assets/senha.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div><h1>${win}</h1><p>${why}</p></div>
      <h3>Chave${s.mode === 'dupla' ? ' — pessoa 1' : ''}</h3>${grid(s, { keyCells: s.mode === 'equipes' ? k.cells : k.sides[0] })}
      ${s.mode === 'dupla' ? `<h3>Chave — pessoa 2</h3>${grid(s, { keyCells: k.sides[1] })}` : ''}
      <details class="panel"><summary><h3>Pistas (${s.log.filter((l) => l.type === 'pista').length})</h3></summary><ol class="retro">${s.log.map((l) => l.type === 'pista' ? `<li><b>${esc(l.word)} ${l.n}</b> <small class="muted">${esc(TEAM[l.who] ?? l.who)}</small></li>` : '').join('')}</ol></details>
      <button class="btn wide big" data-act="rematch">Nova grade</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button><a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function startMatch() {
    try {
      const duo = setup.mode === 'dupla';
      const s = S.setup(duo ? { mode: 'dupla', players: setup.players, turns: setup.turns } : { mode: 'equipes', teams: teamsOf(setup.players) }, words, freshSeed());
      m.start(s); peekKey = false; sel = null;
      ctx.store.addHistory({ game: 'senha', players: setup.players });
    } catch (e) { ctx.toast(e.message, 'error'); }
  }

  return {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      if (s.phase === 'clue') return clue(s);
      if (s.phase === 'guess') return guessScreen(s);
      return end(s);
    },
    after() {
      if (m.state) return;
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { setup[i.name] = i.name === 'turns' ? +i.value : i.value; if (i.name === 'mode') setup.players = i.value === 'dupla' ? setup.players.slice(0, 2) : ctx.group.slice(0, 20); ctx.rerender(); });
      ctx.root.querySelector('input[name=code]')?.addEventListener('input', (e) => { setup.codeIn = e.target.value; });
    },
    on: {
      start: startMatch,
      openkey: (f) => {
        try { const seed = fromCode(f.code.value); const v = setup.modeIn; keyView = { seed, mode: v === 'equipes' ? 'equipes' : 'dupla', side: v === 'dupla-1' ? 1 : 0 }; ctx.rerender(); }
        catch (e) { ctx.toast(e.message, 'error'); }
      },
      closekey: () => { keyView = null; ctx.rerender(); },
      showcode: () => ctx.toast(`Código da mesa: ${toCode(m.state.seed)} — no outro celular, abra Senha Cruzada › “Abrir a chave em outro celular”.`),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { peekKey = false; sel = null; m.back(); },
      peekkey: () => { peekKey = true; buzz(20); ctx.rerender(); },
      hidekey: () => { peekKey = false; ctx.rerender(); },
      clue: (f) => { if (m.act(S.giveClue, f.w.value, Number(f.n.value))) { peekKey = false; sel = null; } },
      sel: (b) => { sel = +b.dataset.i; ctx.rerender(); },
      confirm: () => { const i = sel; sel = null; if (m.act(S.guess, i)) buzz(20); },
      stop: () => { sel = null; m.act(S.stopGuessing); },
      rematch: () => startMatch(),
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
}
