import * as U from './engine.js';
import { freshSeed, clone } from '../../core/rng.js';
import { toCode, fromCode } from '../../core/mesa.js';
import { esc } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { controller } from '../../ui/match.js';
import { segmented, hold } from '../../ui/components.js';

// Ações puras da mão local (estado deste celular).
const play = (s, c) => ({ ...clone(s), gone: [...s.gone, c] });
const drop = (s, cs) => ({ ...clone(s), gone: [...new Set([...s.gone, ...cs])] });
const setLevel = (s, lv) => ({ ...clone(s), level: lv, gone: [] });

export function create(ctx, game) {
  const mt = controller('unissono', ctx), mh = controller('unissono-mao', ctx);
  let tab = mt.state ? 'mesa' : 'mao';
  const ctl = () => (tab === 'mesa' ? mt : mh);
  const m = { get state() { return ctl().state; }, act: (...a) => ctl().act(...a), start: (x) => ctl().start(x), back: () => ctl().back(), canUndo: () => ctl().canUndo(), clear: () => ctl().clear() };
  const setup = { n: 3, codeIn: '', seatIn: 1, nIn: 3 };
  let showHand = false, below = '';

  function landing() {
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/unissono">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Uníssono</h1>
      <p class="notice"><b>Um celular por pessoa.</b> Cada um tem cartas secretas de 1 a 100 e, sem falar nada, a mesa precisa baixá-las em ordem crescente. Como todos precisam ver a própria mão ao mesmo tempo, não existe versão honesta com um só celular. Os aparelhos não precisam de internet: só do mesmo código.</p>
      <div class="panel stack"><h2>1. Um celular abre a mesa</h2>
        ${segmented('n', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], setup.n, 'Pessoas')}
        <button class="btn wide big" data-act="table">Abrir a mesa</button></div>
      <div class="panel stack"><h2>2. Cada pessoa abre a sua mão</h2>
        <form class="stack" data-act="joinhand"><input class="input" name="code" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Código da mesa" aria-label="Código da mesa" value="${esc(setup.codeIn)}">
        <div class="row"><label class="field grow">Pessoas<input class="input" name="n" type="number" inputmode="numeric" min="2" max="6" value="${setup.nIn}"></label>
        <label class="field grow">Meu número<input class="input" name="seat" type="number" inputmode="numeric" min="1" max="6" value="${setup.seatIn}"></label></div>
        <button class="btn secondary wide">Abrir minha mão</button></form>
        <p class="small muted">O celular da mesa também pode ter a sua mão: depois de abrir a mesa, use a aba “Minha mão”.</p></div></div>`;
  }

  const joinForm = (t) => `<div class="panel stack"><h2>Minha mão neste celular</h2><form class="stack" data-act="joinhand"><input type="hidden" name="code" value="${toCode(t.seed)}"><input type="hidden" name="n" value="${t.n}">
    <label class="field">Meu número (1 a ${t.n})<input class="input" name="seat" type="number" inputmode="numeric" min="1" max="${t.n}" value="1"></label><button class="btn wide">Abrir minha mão</button></form></div>`;
  const lifeRow = (s) => `<div class="row center"><span class="pill" aria-label="${s.lives} vidas">${'♥'.repeat(s.lives)}<span class="muted">${'♡'.repeat(Math.max(0, U.MAX_LIVES - s.lives))}</span></span><span class="pill" aria-label="${s.stars} estrelas">${'★'.repeat(s.stars)}<span class="muted">${'☆'.repeat(Math.max(0, U.MAX_STARS - s.stars))}</span></span></div>`;

  function table(s) {
    if (s.phase !== 'play') return `<div class="stack"><div class="endhero"><img src="assets/unissono.svg" alt="" width="300" height="200"><div class="eyebrow">Fim</div>
      <h1>${s.phase === 'won' ? 'Vocês estão em uníssono!' : 'As vidas acabaram'}</h1><p>${s.phase === 'won' ? `Todos os ${s.maxLevel} níveis concluídos.` : `Chegaram ao nível ${s.level} de ${s.maxLevel}.`}</p></div>
      <button class="btn wide big" data-act="again">Jogar de novo (novo código)</button><a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
    const r = U.rewardAfter(s.level);
    return `<div class="stack"><div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">Mesa · ${s.n} pessoas</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>
      <div class="panel center"><div class="eyebrow">Código da mesa</div><div class="codebig">${esc(toCode(s.seed))}</div><p class="small">Cada pessoa: “Abrir minha mão” com este código, ${s.n} pessoas e o próprio número (1 a ${s.n}).</p></div>
      <div class="panel center"><div class="eyebrow">Nível</div><div class="bignum">${s.level}<small class="muted">/${s.maxLevel}</small></div><p>Cada pessoa tem <b>${s.level}</b> carta${s.level > 1 ? 's' : ''}.${r ? ` Concluir dá ${r === 'vida' ? 'uma vida' : 'uma estrela'}.` : ''}</p>${lifeRow(s)}</div>
      <p class="small center">Sem falar, sem sinais: quem acha que tem a menor carta joga dizendo o número e toca nela no próprio celular.</p>
      ${hold('done', 'Nível concluído', 'big wide')}
      <div class="row">${hold('mistake', 'Errou a ordem (−1 vida)', 'orange grow')}${hold('star', 'Usar estrela', 'secondary grow', s.stars ? '' : 'disabled')}</div>
      <p class="small muted">Erro: quem tinha cartas menores que a jogada descarta-as (botão na própria mão). Estrela: todos concordam e cada um descarta a sua menor.</p></div>`;
  }

  function handView(h) {
    const cards = U.hand(h.seed, h.level, h.n, h.seat), left = U.inHand(cards, h.gone);
    return `<div class="stack"><div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">Pessoa ${h.seat + 1} · ${esc(toCode(h.seed))}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>
      <div class="row center"><button class="icon" data-act="lv" data-d="-1" aria-label="Nível anterior">−</button><span class="pill">Nível ${h.level}</span><button class="icon" data-act="lv" data-d="1" aria-label="Próximo nível">+</button></div>
      <p class="small center muted">Acompanhe o nível do celular da mesa. Mudar de nível distribui a nova mão.</p>
      ${showHand ? `<div class="hand">${left.length ? left.map((c) => `<button class="ucard" data-act="play" data-c="${c}" aria-label="Jogar ${c}">${c}</button>`).join('') : '<p class="center">Sem cartas neste nível.</p>'}</div>
        <p class="small center">Toque na carta quando jogá-la (diga o número em voz alta).</p>
        <form class="row" data-act="below"><input class="input grow" name="v" type="number" inputmode="numeric" min="1" max="100" placeholder="Carta jogada no erro" aria-label="Número da carta jogada no erro" value="${esc(below)}"><button class="btn secondary">Descartar menores</button></form>
        <button class="btn secondary wide" data-act="starme" ${left.length ? '' : 'disabled'}>Estrela: descartar minha menor${left.length ? ` (${left[0]})` : ''}</button>
        ${hold('hidehand', 'Esconder mão', 'wide')}`
      : `<section class="handoff"><p>${left.length} carta${left.length === 1 ? '' : 's'} na mão.</p>${hold('showhand', 'Ver minha mão', 'big wide')}</section>`}
      ${h.gone.length ? `<p class="small muted center">Jogadas/descartadas: ${h.gone.slice().sort((a, b) => a - b).join(', ')}</p>` : ''}</div>`;
  }

  return {
    title: game.nome,
    render() {
      const both = mt.state && mh.state;
      const tabs = mt.state ? `<nav class="tabs" role="tablist"><button role="tab" aria-selected="${tab === 'mesa'}" data-act="tab" data-t="mesa">Mesa</button><button role="tab" aria-selected="${tab === 'mao'}" data-act="tab" data-t="mao">Minha mão</button></nav>` : '';
      if (tab === 'mao' && !mh.state && mt.state) return tabs + joinForm(mt.state);
      const s = m.state;
      if (!s) return landing();
      return (both || mt.state ? tabs : '') + (s.role === 'mao' ? handView(s) : table(s));
    },
    after() {
      if (m.state) return;
      ctx.root.querySelectorAll('input[name=n][type=radio]').forEach((i) => i.onchange = () => { setup.n = +i.value; });
    },
    on: {
      table: () => { const t = U.setupTable(setup.n, freshSeed()); t.role = 'mesa'; tab = 'mesa'; mh.clear(); mt.start(t); },
      tab: (b) => { tab = b.dataset.t; showHand = false; ctx.rerender(); },
      joinhand: (f) => {
        try {
          const seed = fromCode(f.code.value), n = +f.n.value, seat = +f.seat.value - 1;
          if (!(n >= 2 && n <= 6) || !(seat >= 0 && seat < n)) throw new Error('Confira o número de pessoas e o seu número.');
          Object.assign(setup, { codeIn: f.code.value, nIn: n, seatIn: seat + 1 });
          showHand = false; tab = 'mao'; mh.start({ role: 'mao', game: 'unissono', seed, n, seat, level: 1, gone: [] });
        } catch (e) { ctx.toast(e.message, 'error'); }
      },
      leave: async () => { if (await ctx.confirm('Encerrar e sair? Dá para voltar à mão com o mesmo código.', { ok: 'Sair' })) { mt.clear(); mh.clear(); ctx.go('#/'); } },
      undo: () => m.back(),
      done: () => { if (m.act(U.levelDone)) buzz(40); },
      mistake: () => { if (m.act(U.mistake)) buzz([200, 80, 200]); },
      star: () => m.act(U.useStar),
      again: () => { const t = U.setupTable(mt.state.n, freshSeed()); t.role = 'mesa'; mh.clear(); mt.start(t); },
      home: () => { mt.clear(); mh.clear(); ctx.go('#/'); },
      showhand: () => { showHand = true; ctx.rerender(); },
      hidehand: () => { showHand = false; ctx.rerender(); },
      play: (b) => { m.act(play, +b.dataset.c); buzz(15); },
      below: (f) => {
        const v = +f.v.value, h = m.state;
        if (!(v >= 1 && v <= 100)) { ctx.toast('Digite o número da carta jogada (1 a 100).', 'error'); return; }
        const d = U.discardBelow(U.hand(h.seed, h.level, h.n, h.seat), h.gone, v);
        below = ''; if (!d.length) { ctx.toast('Você não tinha cartas menores.'); return; }
        m.act(drop, d); ctx.toast(`Descartadas: ${d.join(', ')}`);
      },
      starme: () => { const h = m.state, c = U.lowest(U.hand(h.seed, h.level, h.n, h.seat), h.gone); if (c !== null) { m.act(drop, [c]); ctx.toast(`Descartada: ${c}`); } },
      lv: (b) => { const h = m.state, lv = h.level + +b.dataset.d; if (lv < 1 || lv * h.n > 100 || lv > U.levelsFor(h.n)) return; showHand = false; m.act(setLevel, lv); },
    },
  };
}
