import * as C from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, list } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

// Cores com símbolo (acessível para daltonismo) — paleta do kit.
export const PEGS = [['#2f5a4c', '●'], ['#c8553d', '▲'], ['#e7b24a', '■'], ['#3d5a80', '◆'], ['#8a5a9e', '★'], ['#6aa38a', '✚'], ['#f2efe6', '◯'], ['#2b2b2b', '⬟']];
const peg = (v, extra = '') => (v === undefined || v === null ? `<span class="peg empty" ${extra}></span>` : `<span class="peg" style="--pc:${PEGS[v][0]}" ${extra} aria-label="cor ${v + 1}">${PEGS[v][1]}</span>`);

export function create(ctx, game) {
  const m = controller('cofre', ctx);
  let cur = [], making = false;
  const setup = { mode: 'duelo', players: ctx.group.slice(0, 2), length: 4, colors: 6, repeats: true, attempts: 10, rounds: 2 };

  function setupScreen() {
    const duo = setup.mode === 'duelo', n = setup.players.length;
    const problem = duo && n !== 2 ? 'O duelo é para exatamente 2 pessoas.' : !n ? 'Escolha quem joga.' : !setup.repeats && setup.length > setup.colors ? 'Sem repetição, o código não pode ser maior que o número de cores.' : '';
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/cofre">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Cofre</h1>
      ${segmented('mode', [['duelo', 'Duelo', '2 pessoas'], ['solo', 'Solo', 'contra o cofre'], ['coop', 'Juntos', 'a mesa decifra']], setup.mode, 'Modo')}
      <p class="notice">${duo ? 'Cada um cria um código secreto para o outro decifrar. A cada tentativa, o cofre diz quantas cores estão no lugar certo (●) e quantas existem mas em outro lugar (○). Quem cria ganha 1 ponto por tentativa usada pelo outro.' : 'O cofre sorteia um código. Decifre em poucas tentativas: ● cor certa no lugar certo, ○ cor certa em outro lugar.'}</p>
      ${playerPicker(ctx.group, setup.players, { min: duo ? 2 : 1, max: duo ? 2 : 20 })}
      ${segmented('length', [[3, '3'], [4, '4'], [5, '5'], [6, '6']], setup.length, 'Tamanho do código')}
      ${segmented('colors', [[4, '4'], [6, '6'], [8, '8']], setup.colors, 'Cores')}
      ${toggle('repeats', setup.repeats, 'Cores podem repetir', 'Mais difícil de deduzir.')}
      ${segmented('attempts', [[8, '8'], [10, '10'], [12, '12']], setup.attempts, 'Tentativas')}
      ${duo ? segmented('rounds', [[2, '2'], [4, '4'], [6, '6']], setup.rounds, 'Rodadas (cada um cria metade)') : ''}
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem ? 'disabled' : ''}>Começar</button></div>`;
  }

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;
  const rl = (s) => (s.config.mode === 'duelo' ? `Rodada ${s.round}/${s.config.rounds}` : 'Cofre');
  const composer = (s, label, act) => `<div class="composer">${Array.from({ length: s.config.length }, (_, i) => peg(cur[i])).join('')}</div>
    <div class="palette">${Array.from({ length: s.config.colors }, (_, v) => `<button class="pegbtn" data-act="pick" data-v="${v}" aria-label="Cor ${v + 1} ${PEGS[v][1]}" ${cur.length >= s.config.length || (!s.config.repeats && cur.includes(v)) ? 'disabled' : ''}>${peg(v)}</button>`).join('')}</div>
    <div class="row"><button class="btn secondary grow" data-act="back" ${cur.length ? '' : 'disabled'}>Apagar</button>${act === 'setcode' ? hold(act, label, 'grow', cur.length === s.config.length ? '' : 'disabled') : `<button class="btn grow" data-act="${act}" ${cur.length === s.config.length ? '' : 'disabled'}>${label}</button>`}</div>`;

  function set(s) {
    const mk = s.players[s.maker];
    if (!making) return `${top(s, rl(s))}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${esc(mk)}</div><p>${esc(mk)} cria o código secreto para ${esc(s.players[s.breaker])}.</p>${hold('making', `Sou ${esc(mk)} — criar código`, 'big wide')}</section>`;
    return `${top(s, rl(s))}<section class="stack"><h2>${esc(mk)}, monte o código</h2><p class="small muted">${s.config.repeats ? 'Pode repetir cores.' : 'Sem repetir cores.'}</p>${composer(s, 'Trancar o cofre', 'setcode')}</section>`;
  }

  const rows = (s) => `<ol class="rows">${s.rows.map((r, k) => `<li><span class="rn">${k + 1}</span>${r.code.map((v) => peg(v)).join('')}<span class="fb" aria-label="${r.exact} certas no lugar, ${r.partial} em outro lugar">${'<i class="x"></i>'.repeat(r.exact)}${'<i class="p"></i>'.repeat(r.partial)}</span></li>`).join('')}</ol>`;

  function playScreen(s) {
    const br = s.config.mode === 'duelo' ? s.players[s.breaker] : s.config.mode === 'coop' ? 'a mesa' : s.players[0];
    return `${top(s, `${rl(s)} · tentativa ${s.rows.length + 1}/${s.config.attempts}`)}<section class="stack"><p class="center">Vez de <b>${esc(br)}</b> decifrar.</p>${rows(s)}${composer(s, 'Tentar', 'guess')}
      <p class="small muted center">● certa no lugar · ○ certa em outro lugar</p></section>`;
  }

  function roundEnd(s) {
    const r = s.result, br = s.config.mode === 'duelo' ? s.players[s.breaker] : 'Vocês';
    return `${top(s, rl(s))}<section class="stack"><div class="rolecard ${r.solved ? 'cidade' : 'crime'}"><h2>${r.solved ? `${esc(br)} abriu o cofre!` : 'O cofre resistiu'}</h2><p>${r.solved ? `Em ${r.used} tentativa${r.used > 1 ? 's' : ''}.` : 'As tentativas acabaram.'}</p></div>
      <div class="panel center"><span class="eyebrow">O código era</span><div class="composer">${s.secret.map((v) => peg(v)).join('')}</div></div>${rows(s)}
      ${s.config.mode === 'duelo' ? `<div class="panel"><ul class="scores">${s.players.map((p, i) => `<li><span class="grow">${esc(p)}</span><b>${s.scores[i]}</b></li>`).join('')}</ul><p class="muted small">Quem cria: +1 por tentativa usada, +1 se ninguém abrir.</p></div>` : ''}
      <button class="btn big wide" data-act="next">${s.round >= s.config.rounds ? 'Resultado' : 'Próxima rodada (trocam os papéis)'}</button></section>`;
  }

  function end(s) {
    const head = s.config.mode === 'duelo' ? (s.winners.length > 1 ? 'Empate!' : `${esc(s.players[s.winners[0]])} venceu!`) : s.result.solved ? `Aberto em ${s.result.used}!` : 'O cofre venceu';
    return `<div class="stack"><div class="endhero"><img src="assets/cofre.svg" alt="" width="300" height="200"><div class="eyebrow">Fim</div><h1>${head}</h1></div>
      ${s.config.mode === 'duelo' ? `<div class="panel"><ul class="scores">${s.players.map((p, i) => `<li><span class="grow">${esc(p)}</span><b>${s.scores[i]}</b></li>`).join('')}</ul></div>` : ''}
      <button class="btn wide big" data-act="rematch">Jogar de novo</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button><a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function startMatch(cfg = setup) {
    try { m.start(C.setup({ ...cfg, players: cfg.players }, freshSeed())); cur = []; making = false; ctx.store.addHistory({ game: 'cofre', players: cfg.players }); }
    catch (e) { ctx.toast(e.message, 'error'); }
  }

  return {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      if (s.phase === 'set') return set(s);
      if (s.phase === 'play') return playScreen(s);
      if (s.phase === 'round-end') return roundEnd(s);
      return end(s);
    },
    after() {
      if (m.state) return;
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { setup[i.name] = i.name === 'mode' ? i.value : +i.value; if (i.name === 'mode' && i.value === 'duelo') setup.players = setup.players.slice(0, 2); ctx.rerender(); });
      ctx.root.querySelector('input[name=repeats]')?.addEventListener('change', (e) => { setup.repeats = e.target.checked; ctx.rerender(); });
    },
    on: {
      start: () => startMatch(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { cur = []; making = false; m.back(); },
      making: () => { making = true; cur = []; ctx.rerender(); },
      pick: (b) => { cur.push(+b.dataset.v); buzz(8); ctx.rerender(); },
      back: () => { cur.pop(); ctx.rerender(); },
      setcode: () => { const code = cur; cur = []; making = false; m.act(C.setCode, code); },
      guess: () => { const code = cur; cur = []; if (m.act(C.guess, code)) buzz(m.state.result?.solved ? [40, 60, 40] : 15); },
      next: () => { cur = []; making = false; m.act(C.nextRound); },
      rematch: () => { const s = m.state; startMatch({ ...s.config, players: s.players }); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
}
