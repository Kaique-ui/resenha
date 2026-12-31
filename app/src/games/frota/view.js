import * as F from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

const NAVIOS = { 5: 'Porta-aviões', 4: 'Encouraçado', 3: 'Cruzador', 2: 'Lancha' };
const RES = { agua: 'Água!', acerto: 'Acertou!', afundou: 'Afundou um navio!' };
const COLS = 'ABCDEFGHIJ';

export function create(ctx, game) {
  const m = controller('frota', ctx);
  let open = false, ship = null, dir = 'h';
  const setup = { players: ctx.group.slice(0, 2), size: 10, fleet: 'classica', touching: false, mode: 'classico' };

  function setupScreen() {
    const problem = setup.players.length !== 2 ? 'Frota é para exatamente 2 pessoas.' : '';
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/frota">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Frota</h1>
      <p class="notice">Cada pessoa esconde seus navios num mar. Na sua vez, escolha uma casa do mar inimigo: água, acerto ou afundou. O celular passa de mão com uma tela neutra entre as vezes — ninguém vê o mar do outro.</p>
      ${playerPicker(ctx.group, setup.players, { min: 2, max: 2 })}
      ${segmented('size', [[8, '8×8', 'rápido; melhor em tela pequena'], [10, '10×10', 'clássico']], setup.size, 'Mar')}
      ${segmented('fleet', [['rapida', 'Rápida', '4 navios'], ['classica', 'Clássica', '5 navios']], setup.fleet, 'Frota')}
      ${segmented('mode', [['classico', 'Clássico', '1 tiro'], ['salva', 'Salva', 'tiros = navios'], ['rajada', 'Rajada', 'acertou, atira de novo']], setup.mode, 'Tiros')}
      ${toggle('touching', setup.touching, 'Navios podem encostar', 'Por padrão, nem na diagonal.')}
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem ? 'disabled' : ''}>Começar</button></div>`;
  }

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;

  /** Desenha um mar. cellFn(i) → { cls, label, act } */
  function sea(s, cellFn, label) {
    const n = s.config.size;
    return `<div class="sea s${n}" role="grid" aria-label="${label}"><span></span>${Array.from({ length: n }, (_, c) => `<span class="ax">${COLS[c]}</span>`).join('')}
      ${Array.from({ length: n }, (_, r) => `<span class="ax">${r + 1}</span>${Array.from({ length: n }, (_, c) => { const i = r * n + c, x = cellFn(i); return x.act ? `<button class="cell ${x.cls}" data-act="${x.act}" data-r="${r}" data-c="${c}" aria-label="${COLS[c]}${r + 1} ${x.label ?? ''}"></button>` : `<span class="cell ${x.cls}" aria-label="${COLS[c]}${r + 1} ${x.label ?? ''}"></span>`; }).join('')}`).join('')}</div>`;
  }
  const ownCls = (s, p, i) => { const v = F.view(s, p), isShip = v.own.some((sh) => sh?.includes(i)), shot = v.incoming[i]; return { cls: `${isShip ? 'ship' : ''} ${shot ? `hit-${shot}` : ''}`, label: shot ? RES[shot] : isShip ? 'navio' : 'água' }; };

  function place(s) {
    const p = s.placing, who = s.players[p];
    if (!open) return `${top(s, 'Posicionar')}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${esc(who)}</div><p>Só ${esc(who)} olha: hora de esconder a frota.</p>${hold('open', `Sou ${esc(who)} — posicionar`, 'big wide')}</section>`;
    const left = s.lengths.map((L, k) => ({ L, k })).filter((x) => !s.ships[p][x.k]);
    return `${top(s, `Frota de ${esc(who)}`)}<section class="stack">
      <div class="chips">${s.lengths.map((L, k) => `<button type="button" class="chip" data-act="ship" data-k="${k}" aria-pressed="${ship === k}" ${s.ships[p][k] ? 'disabled' : ''}>${NAVIOS[L]} (${L})</button>`).join('')}</div>
      <div class="row"><button class="btn secondary grow" data-act="dir">${dir === 'h' ? 'Na horizontal ↔' : 'Na vertical ↕'}</button><button class="btn secondary grow" data-act="auto">Sortear posições</button></div>
      <p class="small muted center">${ship !== null ? `Toque na casa inicial do ${NAVIOS[s.lengths[ship]].toLowerCase()}.` : left.length ? 'Escolha um navio acima.' : 'Tudo posicionado! Toque num navio no mar para tirá-lo.'}</p>
      ${sea(s, (i) => { const x = ownCls(s, p, i); const onShip = s.ships[p].findIndex((sh) => sh?.includes(i)); return { ...x, act: ship !== null ? 'put' : onShip >= 0 ? 'lift' : null }; }, 'Seu mar')}
      ${hold('ready', 'Frota pronta', 'big wide', left.length ? 'disabled' : '')}</section>`;
  }

  function handoff(s) {
    const who = s.players[s.turn];
    return `${top(s, 'Batalha')}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${esc(who)}</div><p>Vez de ${esc(who)} atirar.</p>${hold('aim', `Sou ${esc(who)} — atirar`, 'big wide')}</section>`;
  }

  function aim(s) {
    const p = s.turn, v = F.view(s, p), salva = s.config.mode === 'salva';
    return `${top(s, `Vez de ${esc(s.players[p])}`)}<section class="stack">
      <p class="center">${salva ? `Marque <b>${s.remaining}</b> tiro${s.remaining === 1 ? '' : 's'} e dispare a salva.` : 'Escolha uma casa do mar inimigo.'}</p>
      ${sea(s, (i) => { const shot = v.enemy[i], pend = s.pending.includes(i); return { cls: shot ? `hit-${shot}` : pend ? 'pend' : 'fog', label: shot ? RES[shot] : pend ? 'marcado' : 'desconhecido', act: shot || pend ? null : 'fire1' }; }, 'Mar inimigo')}
      ${salva ? `<button class="btn big wide orange" data-act="salvo" ${s.remaining ? 'disabled' : ''}>Disparar salva</button>` : ''}
      <details class="panel"><summary><h3>Meu mar</h3></summary>${sea(s, (i) => ownCls(s, p, i), 'Seu mar')}</details></section>`;
  }

  function result(s) {
    const p = s.turn, again = s.config.mode === 'rajada' && s.result !== 'agua';
    const msgs = s.results.length > 1 ? s.results.map((x) => `${COLS[x.cell % s.config.size]}${Math.floor(x.cell / s.config.size) + 1}: ${RES[x.result]}`).join(' · ') : RES[s.result];
    return `${top(s, `Vez de ${esc(s.players[p])}`)}<section class="stack"><div class="panel center"><h2>${esc(msgs)}</h2></div>
      ${sea(s, (i) => { const shot = F.view(s, p).enemy[i]; return { cls: shot ? `hit-${shot}` : 'fog' }; }, 'Mar inimigo')}
      <button class="btn big wide" data-act="endturn">${again ? 'Atirar de novo' : 'Passar a vez'}</button></section>`;
  }

  function end(s) {
    const w = s.winner;
    return `<div class="stack"><div class="endhero"><img src="assets/frota.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de batalha</div><h1>${esc(s.players[w])} venceu!</h1></div>
      ${[0, 1].map((p) => `<h3>Mar de ${esc(s.players[p])}</h3>${sea(s, (i) => ownCls(s, p, i), `Mar de ${s.players[p]}`)}`).join('')}
      <button class="btn wide big" data-act="rematch">Revanche</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button><a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function startMatch(players = setup.players, cfg = setup) {
    try { m.start(F.setup({ ...cfg, players }, freshSeed())); open = false; ship = null; ctx.store.addHistory({ game: 'frota', players }); }
    catch (e) { ctx.toast(e.message, 'error'); }
  }

  return {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      switch (s.phase) {
        case 'place': return place(s);
        case 'handoff': return handoff(s);
        case 'aim': return aim(s);
        case 'result': return result(s);
        default: return end(s);
      }
    },
    after() {
      if (m.state) return;
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => {
        setup[i.name] = i.name === 'size' ? +i.value : i.value;
        if (i.name === 'size') setup.fleet = +i.value === 8 ? 'rapida' : 'classica';
        ctx.rerender();
      });
      ctx.root.querySelector('input[name=touching]')?.addEventListener('change', (e) => { setup.touching = e.target.checked; });
    },
    on: {
      start: () => startMatch(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { open = false; ship = null; m.back(); },
      open: () => { open = true; ship = m.state.ships[m.state.placing].findIndex((x) => !x); if (ship < 0) ship = null; ctx.rerender(); },
      ship: (b) => { ship = +b.dataset.k; ctx.rerender(); },
      dir: () => { dir = dir === 'h' ? 'v' : 'h'; ctx.rerender(); },
      auto: () => { ship = null; m.act(F.autoPlace); },
      put: (b) => { const k = ship; if (m.act(F.place, k, +b.dataset.r, +b.dataset.c, dir)) { const nx = m.state.ships[m.state.placing].findIndex((x) => !x); ship = nx < 0 ? null : nx; ctx.rerender(); } },
      lift: (b) => { const s = m.state, i = +b.dataset.r * s.config.size + +b.dataset.c, k = s.ships[s.placing].findIndex((sh) => sh?.includes(i)); if (k >= 0 && m.act(F.unplace, k)) { ship = k; ctx.rerender(); } },
      ready: () => { open = false; ship = null; m.act(F.ready); },
      aim: () => m.act(F.ready),
      fire1: (b) => { if (m.act(F.shoot, +b.dataset.r, +b.dataset.c)) { const r = m.state.result; if (r) buzz(r === 'agua' ? 15 : [40, 40, 80]); } },
      salvo: () => { if (m.act(F.fire)) buzz([40, 40, 80]); },
      endturn: () => m.act(F.endTurn),
      rematch: () => { const s = m.state; startMatch(s.players, s.config); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
}
