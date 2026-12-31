import * as O from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { toCode, fromCode } from '../../core/mesa.js';
import { esc, list } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { loadFields } from '../../core/content.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

const RESULT = { pego: 'O espião foi descoberto!', inocente: 'A mesa acusou uma pessoa inocente. O espião vence!', adivinhou: 'O espião descobriu o local!', errou: 'O espião chutou o local errado. A mesa vence!', escapou: 'O tempo acabou e ninguém pegou o espião.' };

export function create(ctx, game) {
  const m = controller('onde', ctx);
  let locais = null, err = null, peek = false, timer = null, accuser = null, spyMode = null, card = null;
  const setup = { players: ctx.group.slice(0, 12), minutes: 8, spies: 1, rounds: 3, multi: false, codeIn: '', seatIn: 1, nIn: 4, roundIn: 1 };
  loadFields('onde', ['locais']).then((c) => { locais = c.locais; ctx.rerender(); }).catch((e) => { err = e.message; ctx.rerender(); });
  const nm = (i) => esc(m.state.players[i]);
  const fmt = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

  function setupScreen() {
    if (card) return myCard();
    const n = setup.players.length;
    const problem = n < 3 ? 'Escolha pelo menos 3 pessoas.' : n > 12 ? 'Máximo de 12 pessoas.' : setup.spies === 2 && n < 7 ? 'Dois espiões só com 7 ou mais.' : '';
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/onde">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Onde Estamos?</h1>
      <p class="notice">Todos sabem onde estão — menos o espião. Perguntem uns aos outros sem entregar o local; o espião tenta descobrir antes de ser pego.</p>
      ${playerPicker(ctx.group, setup.players, { min: 3, max: 12 })}
      ${segmented('minutes', [[6, '6 min'], [8, '8 min'], [10, '10 min']], setup.minutes, 'Tempo de perguntas')}
      ${segmented('spies', [[1, '1 espião'], [2, '2 espiões', '7+ pessoas']], setup.spies, 'Espiões')}
      ${segmented('rounds', [[1, '1'], [3, '3'], [5, '5']], setup.rounds, 'Rodadas')}
      ${toggle('multi', setup.multi, 'Cada pessoa vê a carta no próprio celular', 'Sem passar o aparelho: todos abrem “Minha carta” com o código da mesa.')}
      <p class="muted small">${locais ? `${locais.length} locais.` : err ? `Erro: ${esc(err)}` : 'Carregando locais…'}</p>
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem || !locais ? 'disabled' : ''}>Sortear local</button>
      <details class="panel"><summary><h3>Minha carta (outro celular)</h3></summary>
        <form class="stack" data-act="mycard"><input class="input" name="code" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Código da mesa" aria-label="Código da mesa">
        <div class="row"><label class="field grow">Pessoas<input class="input" name="n" type="number" inputmode="numeric" min="3" max="12" value="${setup.nIn}"></label>
        <label class="field grow">Meu número<input class="input" name="seat" type="number" inputmode="numeric" min="1" max="12" value="${setup.seatIn}"></label>
        <label class="field grow">Rodada<input class="input" name="round" type="number" inputmode="numeric" min="1" max="10" value="${setup.roundIn}"></label></div>
        <label class="switch"><input type="checkbox" name="two"><span><b>Partida com 2 espiões</b></span></label>
        <button class="btn secondary">Ver minha carta</button></form></details></div>`;
  }

  function myCard() {
    if (!card.open) return `<div class="stack"><div class="row"><button class="back" data-act="closecard">‹ Sair</button><span class="pill">Pessoa ${card.seat + 1} · rodada ${card.round}</span></div>
      <section class="handoff"><p>Carta da pessoa ${card.seat + 1}. Só você olha.</p>${hold('opencard', 'Ver minha carta', 'big wide')}
      <div class="row"><button class="btn secondary grow" data-act="cardround" data-d="-1">Rodada anterior</button><button class="btn secondary grow" data-act="cardround" data-d="1">Próxima rodada</button></div></section></div>`;
    const d = O.dealFor(card.seed, card.round, card.n, locais, card.spies);
    const spy = d.spies.includes(card.seat), loc = locais.find((l) => l.id === d.locId);
    return `<div class="stack">${secretCard(spy, loc.nome, d.roles[card.seat])}${hold('closecardview', 'Esconder', 'wide big')}</div>`;
  }
  const secretCard = (spy, local, funcao) => spy
    ? '<div class="rolecard crime"><div class="eyebrow" style="color:#f3cb77">Você é</div><h2>O ESPIÃO</h2><p>Descubra o local pelas perguntas. Quando souber, revele-se e chute.</p></div>'
    : `<div class="rolecard cidade"><div class="eyebrow" style="color:#f3cb77">Vocês estão em</div><h2 class="secretword">${esc(local)}</h2><p>Sua função: <b>${esc(funcao)}</b></p></div>`;

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;
  const rl = (s) => `Rodada ${s.round}/${s.cfg.rounds}`;
  const locList = (s, act = null) => `<div class="loclist">${s.locais.map((l) => act ? `<button class="btn secondary small" data-act="${act}" data-id="${l.id}">${esc(l.nome)}</button>` : `<span>${esc(l.nome)}</span>`).join('')}</div>`;

  function pass(s) {
    if (s.multi) return `${top(s, rl(s))}<section class="handoff"><div class="eyebrow">Código da mesa</div><div class="who codebig">${esc(toCode(s.seed))}</div>
      <p>Cada pessoa abre Onde Estamos? › “Minha carta”, digita o código, <b>${s.players.length}</b> pessoas, o próprio número e a rodada <b>${s.round}</b>.</p>
      <ol class="small">${s.players.map((p, i) => `<li>${esc(p)} — número ${i + 1}</li>`).join('')}</ol>
      <button class="btn big wide" data-act="allseen">Todos viram a carta</button></section>`;
    const i = s.revealIdx;
    if (peek) { const sec = O.secretFor(s, i); return `<section class="stack">${secretCard(sec.spy, sec.local, sec.funcao)}${hold('hide', 'Esconder e passar adiante', 'wide big')}</section>`; }
    return `${top(s, `${rl(s)} · ${i + 1}/${s.players.length}`)}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(i)}</div><p>Só ${nm(i)} olha.</p>${hold('peek', 'Sou eu — ver minha carta', 'big wide')}</section>`;
  }

  function ask(s) {
    const rem = O.remaining(s, Date.now()), paused = s.pausedLeft !== null;
    if (accuser !== null) return `${top(s, rl(s))}<section class="stack"><h2>${nm(accuser)} acusa quem?</h2><div class="targets">${s.players.map((p, i) => (i !== accuser ? `<button class="btn secondary" data-act="accused" data-i="${i}">${esc(p)}</button>` : '')).join('')}</div><button class="btn ghost wide" data-act="cancel">Cancelar</button></section>`;
    if (spyMode === 'who') return `${top(s, rl(s))}<section class="stack"><h2>Quem é o espião?</h2><p class="small muted">O espião se revela tocando no próprio nome.</p><div class="targets">${s.players.map((p, i) => `<button class="btn secondary" data-act="spywho" data-i="${i}">${esc(p)}</button>`).join('')}</div><button class="btn ghost wide" data-act="cancel">Cancelar</button></section>`;
    if (spyMode !== null) return `${top(s, rl(s))}<section class="stack"><h2>${nm(spyMode)}, onde estamos?</h2>${locList(s, 'spyguess')}<button class="btn ghost wide" data-act="cancel">Cancelar</button></section>`;
    const final = s.phase === 'final';
    return `${top(s, rl(s))}<section class="stack">
      ${final ? `<div class="panel center"><div class="eyebrow">Tempo esgotado — rodada final</div><h2>${nm(O.finalAccuser(s))} pode acusar alguém</h2></div>`
      : `<div class="panel center"><div class="timer big ${rem <= 60_000 ? 'low' : ''}" role="timer">${fmt(rem)}</div><p>Começa perguntando: <b>${nm(s.deal.first)}</b>. Quem responde faz a próxima pergunta (não vale devolver para quem perguntou).</p>
        <button class="btn secondary" data-act="${paused ? 'resume' : 'pause'}">${paused ? 'Retomar' : 'Pausar'}</button></div>`}
      ${final ? `<button class="btn big wide orange" data-act="accuse" data-i="${O.finalAccuser(s)}">Acusar alguém</button><button class="btn secondary wide" data-act="skip">Não acusar</button>`
      : `<details class="panel"><summary><h3>Acusar alguém</h3></summary><p class="small">Quem acusa? Cada pessoa só inicia uma acusação por rodada.</p><div class="targets">${s.players.map((p, i) => `<button class="btn secondary" data-act="accuse" data-i="${i}" ${s.accusedSoFar.includes(i) ? 'disabled' : ''}>${esc(p)}</button>`).join('')}</div></details>`}
      <button class="btn ghost wide" data-act="spy">Sou o espião: vou chutar o local</button>
      <details class="panel"><summary><h3>Locais possíveis (${s.locais.length})</h3></summary>${locList(s)}</details></section>`;
  }

  function vote(s) {
    const { accuser: a, accused: b } = s.accusation;
    const others = s.players.map((_, i) => i).filter((i) => i !== a && i !== b);
    return `${top(s, rl(s))}<section class="stack center pad"><h2>${nm(a)} acusa ${nm(b)}</h2>
      <p>Todos os outros (${esc(list(others.map((i) => s.players[i])))}) concordam? Só vale se for unânime.</p>
      ${hold('unanimous', 'Sim, todos concordam', 'big wide orange')}<button class="btn secondary wide" data-act="notunanimous">Não foi unânime</button></section>`;
  }

  function reveal(s) {
    const o = s.outcome;
    return `${top(s, rl(s))}<section class="stack"><div class="rolecard ${o.spyWin ? 'crime' : 'cidade'}"><h2>${o.spyWin ? 'Vitória do espião' : 'Vitória da mesa'}</h2><p>${RESULT[o.result]}</p></div>
      <div class="panel"><p>Local: <b>${esc(o.local)}</b> · Espião: <b>${esc(list(o.spies.map((i) => s.players[i])))}</b></p>
      <ul class="scores">${s.players.map((p, i) => ({ p, i, v: s.scores[i] })).sort((a, b) => b.v - a.v).map((x) => `<li><span class="grow">${esc(x.p)}</span>${o.pts[x.i] ? `<small class="muted">+${o.pts[x.i]}</small>` : ''}<b>${x.v}</b></li>`).join('')}</ul>
      <p class="muted small">Mesa vence: +1 cada (+1 para quem acusou certo). Espião: +2 se escapar, +4 se acertar o local ou se a mesa acusar um inocente.</p></div>
      <button class="btn big wide" data-act="next">${s.round >= s.cfg.rounds ? 'Resultado final' : 'Próxima rodada'}</button></section>`;
  }
  function end(s) {
    return `<div class="stack"><div class="endhero"><img src="assets/onde.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div><h1>${s.end.winners.length > 1 ? 'Empate: ' : ''}${esc(list(s.end.winners.map((i) => s.players[i])))}${s.end.winners.length > 1 ? '' : ' venceu!'}</h1></div>
      <div class="panel"><ul class="scores">${s.players.map((p, i) => ({ p, v: s.scores[i] })).sort((a, b) => b.v - a.v).map((x) => `<li><span class="grow">${esc(x.p)}</span><b>${x.v}</b></li>`).join('')}</ul></div>
      <button class="btn wide big" data-act="rematch">Revanche</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button><a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function startTicker() {
    clearInterval(timer);
    timer = setInterval(() => {
      const s = m.state;
      if (!s || s.phase !== 'ask' || !ctx.root.querySelector('.timer')) { clearInterval(timer); return; }
      if (s.pausedLeft !== null) return;
      const rem = O.remaining(s, Date.now()), el = ctx.root.querySelector('.timer');
      el.textContent = fmt(rem); el.classList.toggle('low', rem <= 60_000);
      if (rem <= 0) { buzz([300, 100, 300]); ctx.toast('Tempo esgotado: rodada final de acusações.'); m.set(O.timeUp(s, Date.now())); }
    }, 500);
  }

  function startMatch(players = setup.players, cfg = setup) {
    try { const s = O.setup(players, cfg, locais, freshSeed()); s.multi = !!cfg.multi; m.start(s); peek = false; accuser = null; spyMode = null; ctx.store.addHistory({ game: 'onde', players }); }
    catch (e) { ctx.toast(e.message, 'error'); }
  }

  const view = {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      if (s.phase === 'ask') { const t = O.timeUp(s, Date.now()); if (t.phase !== 'ask') { m.set(t, { render: false }); return view.render(); } }
      switch (s.phase) {
        case 'pass': return pass(s);
        case 'ask': case 'final': return ask(s);
        case 'vote': return vote(s);
        case 'reveal': return reveal(s);
        default: return end(s);
      }
    },
    after() {
      const s = m.state;
      if (s?.phase === 'ask' && accuser === null && spyMode === null) startTicker(); else clearInterval(timer);
      if (s) return;
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { setup[i.name] = +i.value; ctx.rerender(); });
      ctx.root.querySelector('input[name=multi]')?.addEventListener('change', (e) => { setup.multi = e.target.checked; });
    },
    on: {
      start: () => startMatch(),
      mycard: (f) => {
        try {
          const seed = fromCode(f.code.value), n = +f.n.value, seat = +f.seat.value - 1, round = +f.round.value;
          if (!(n >= 3 && n <= 12) || !(seat >= 0 && seat < n) || !(round >= 1 && round <= 10)) throw new Error('Confira pessoas, número e rodada.');
          Object.assign(setup, { nIn: n, seatIn: seat + 1, roundIn: round });
          card = { seed, n, seat, round, spies: f.two.checked ? 2 : 1, open: false }; ctx.rerender();
        } catch (e) { ctx.toast(e.message, 'error'); }
      },
      opencard: () => { card.open = true; ctx.rerender(); },
      closecardview: () => { card.open = false; ctx.rerender(); },
      cardround: (b) => { card.round = Math.max(1, Math.min(10, card.round + +b.dataset.d)); ctx.toast(`Rodada ${card.round}`); ctx.rerender(); },
      closecard: () => { card = null; ctx.rerender(); },
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { peek = false; accuser = null; spyMode = null; m.back(); },
      peek: () => { peek = true; buzz(20); ctx.rerender(); },
      hide: () => { peek = false; m.act(O.revealed, Date.now()); },
      allseen: () => { let s = m.state; while (s.phase === 'pass') s = O.revealed(s, Date.now()); m.start(s); },
      pause: () => m.act(O.pause, Date.now()),
      resume: () => m.act(O.resume, Date.now()),
      accuse: (b) => { accuser = +b.dataset.i; ctx.rerender(); },
      accused: (b) => { const a = accuser; accuser = null; m.act(O.accuse, a, +b.dataset.i, Date.now()); },
      cancel: () => { accuser = null; spyMode = null; ctx.rerender(); },
      unanimous: () => m.act(O.voteResult, true),
      notunanimous: () => m.act(O.voteResult, false),
      skip: () => m.act(O.skipFinal),
      spy: () => { spyMode = 'who'; ctx.rerender(); },
      spywho: async (b) => { const i = +b.dataset.i; if (!O.isSpy(m.state, i)) { spyMode = null; ctx.toast('Só o espião pode chutar o local.', 'error'); ctx.rerender(); return; } spyMode = i; ctx.rerender(); },
      spyguess: (b) => { const sp = spyMode; spyMode = null; m.act(O.spyGuess, sp, b.dataset.id); },
      next: () => m.act(O.nextRound),
      rematch: () => { const s = m.state; startMatch(s.players, { ...s.cfg, multi: s.multi }); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
  return view;
}
