import * as P from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, list } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

const SEAL = { cidade: 'assets/faccao-cidade.svg', hostil: 'assets/faccao-hostil.svg', independente: 'assets/faccao-independente.svg' };
const MOM = { noite: 'Noite', dia: 'Dia', morte: 'Ao morrer', passivo: 'Passivo' };
const initials = (n) => n.split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const dots = (k) => `<span class="cx" aria-label="complexidade ${k} de 3">${'●'.repeat(k)}${'○'.repeat(3 - k)}</span>`;

/** Carta de papel: selo da facção + monograma + ficha. */
export function roleCard(r, { full = true } = {}) {
  return `<article class="pcard f-${r.faccao}">
    <header><img src="${SEAL[r.faccao]}" alt="" width="44" height="44"><span class="mono" aria-hidden="true">${esc(initials(r.nome))}</span>
      <div class="grow"><h3>${esc(r.nome)}</h3><small>${P.FACCOES[r.faccao]} · ${MOM[r.momento]} ${dots(r.complexidade)}</small></div>
      <span class="tag t-${r.classe.normalize('NFD').replace(/[^a-z]/g, '')}">${P.CLASSES[r.classe]}</span></header>
    <p>${esc(r.regra)}</p>
    ${full ? `<p class="small muted">Alvo: ${esc(r.alvo || '—')} · Usos: ${esc(r.usos || '—')}${r.prioridade ? ` · Prioridade ${r.prioridade.join('/')}` : ''}</p>` : ''}
  </article>`;
}

export function create(ctx, game) {
  const m = controller('cidade-plus', ctx);
  let catalog = null, err = null, peek = false, tab = 'roteiro', counts = {}, filter = { f: 'todas', c: 'jogaveis' }, showCat = false, killFor = null;
  const setup = { players: ctx.group.slice(0, 30), preset: 'familia', comp: null, adv: false, exp: false };
  fetch('content/cidade-plus/papeis.json').then((r) => r.json()).then((d) => { catalog = d.papeis; ctx.rerender(); }).catch((e) => { err = e.message; ctx.rerender(); });
  const CAT = () => Object.fromEntries(catalog.map((r) => [r.id, r]));
  const nm = (i) => esc(m.state.players[i]);

  function compEditor() {
    const show = catalog.filter((r) => r.classe === 'família' || (setup.adv && r.classe === 'avançado') || (setup.exp && r.classe === 'experimental') || setup.comp[r.id]);
    return Object.entries(P.FACCOES).map(([f, label]) => `<details class="panel" ${f !== 'independente' ? 'open' : ''}><summary><h3><img src="${SEAL[f]}" alt="" width="26" height="26" class="seal"> ${label} <small class="muted">(${Object.entries(setup.comp).filter(([id]) => CAT()[id]?.faccao === f).reduce((a, [, q]) => a + q, 0)})</small></h3></summary>
      <ul class="comp">${show.filter((r) => r.faccao === f).map((r) => `<li><span class="grow"><b>${esc(r.nome)}</b> ${r.classe !== 'família' ? `<span class="tag t-${r.classe.normalize('NFD').replace(/[^a-z]/g, '')}">${P.CLASSES[r.classe]}</span>` : ''}<br><small class="muted">${esc(r.regra)}</small></span>
        <button class="icon" data-act="comp" data-id="${r.id}" data-d="-1" aria-label="Menos ${esc(r.nome)}">−</button><b class="n">${setup.comp[r.id] ?? 0}</b><button class="icon" data-act="comp" data-id="${r.id}" data-d="1" aria-label="Mais ${esc(r.nome)}">+</button></li>`).join('')}</ul></details>`).join('');
  }

  function catalogView() {
    const list_ = catalog.filter((r) => (filter.f === 'todas' || r.faccao === filter.f) && (filter.c === 'todas' || (filter.c === 'jogaveis' ? r.classe !== 'descartar' : r.classe === filter.c)));
    return `<div class="stack"><div class="row"><button class="back" data-act="closecat">‹ Preparar</button><span class="pill">Catálogo · ${list_.length} de 60</span></div>
      <h1>Papéis da Cidade Dorme+</h1>
      <p class="notice">Propostas próprias de adaptação, formalizadas para teste de mesa. Arquétipos tradicionais (detetive, médico…) convivem com ideias novas. Não é transcrição de regras oficiais e nada aqui foi validado como equilibrado.</p>
      ${segmented('ff', [['todas', 'Todas'], ['cidade', 'Cidade'], ['hostil', 'Hostis'], ['independente', 'Indep.']], filter.f, 'Facção')}
      ${segmented('fc', [['jogaveis', 'Jogáveis'], ['família', 'Família'], ['avançado', 'Avançado'], ['experimental', 'Experim.'], ['descartar', 'Descart.']], filter.c, 'Classe')}
      <div class="stack">${list_.map((r) => roleCard(r)).join('')}</div></div>`;
  }

  function setupScreen() {
    if (!catalog) return `<p class="pad">${err ? `Erro ao carregar papéis: ${esc(err)}` : 'Carregando papéis…'}</p>`;
    if (showCat) return catalogView();
    const n = setup.players.length;
    if (!setup.comp || setup.compN !== n) { setup.comp = n >= 5 ? P.preset(setup.preset, n) : {}; setup.compN = n; }
    const v = P.validate(n, setup.comp, CAT());
    const total = Object.values(setup.comp).reduce((a, b) => a + b, 0);
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/cidade-plus">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Cidade Dorme+</h1>
      <p class="notice"><b>Modo narrador humano.</b> Uma pessoa fica com o celular e não joga: o app sorteia os papéis em segredo, monta o roteiro da noite por prioridade e guarda mortes, cargas, votos e anotações. Os poderes são resolvidos por quem narra, seguindo a ficha de cada papel.</p>
      ${playerPicker(ctx.group, setup.players, { min: 5, max: 30 })}
      ${segmented('preset', Object.entries(P.PRESETS).map(([k, t]) => [k, t.split(' — ')[0], t.split(' — ')[1]]), setup.preset, 'Ponto de partida')}
      <div class="row"><span><b>${total}</b> cartas para <b>${n}</b> pessoas</span><button class="btn secondary" data-act="opencat">Ver catálogo</button></div>
      ${toggle('adv', setup.adv, 'Mostrar papéis avançados', 'Mais interações; narração exige atenção.')}
      ${toggle('exp', setup.exp, 'Mostrar papéis experimentais', 'Regras ainda em teste. Combine com a mesa antes.')}
      ${compEditor()}
      ${v.errs.length ? `<ul class="error" role="alert">${v.errs.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
      <ul class="notice small">${v.warns.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
      <button class="btn wide big" data-act="start" ${v.errs.length ? 'disabled' : ''}>Sortear papéis em segredo</button></div>`;
  }

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;

  function deal(s) {
    const i = s.revealIdx;
    if (peek) {
      const sec = P.secretFor(s, i);
      return `<section class="stack"><div class="eyebrow center">${nm(i)}, seu papel é</div>${roleCard(sec.role)}
        ${sec.knows.length ? `<p class="notice">Você reconhece: <b>${esc(list(sec.knows))}</b></p>` : ''}
        ${sec.role.vitoria ? '<p class="notice">Você tem uma meta própria (veja a ficha). Ela vale mesmo se sua facção perder.</p>' : ''}
        ${hold('hide', 'Esconder e devolver', 'wide big')}</section>`;
    }
    return `${top(s, `Papéis · ${i + 1}/${s.players.length}`)}<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(i)}</div>
      <p>Só ${nm(i)} olha. Depois devolva para quem narra.</p>${hold('peek', 'Sou eu — ver meu papel', 'big wide')}</section>`;
  }

  const tabs = (s) => `<nav class="tabs" role="tablist">${[['roteiro', s.phase === 'night' ? 'Roteiro' : 'Dia'], ['grimorio', 'Grimório'], ['registro', 'Registro']].map(([k, t]) => `<button role="tab" aria-selected="${tab === k}" data-act="tab" data-t="${k}">${t}</button>`).join('')}</nav>`;

  function night(s) {
    const sc = P.nightScript(s), st = sc[s.stepIdx];
    let body;
    if (!st) body = `<div class="panel stack center"><h2>Fim do roteiro</h2><p>Registre as mortes da noite no Grimório (ou aqui) e chame o amanhecer.</p>
      ${killPanel(s)}<button class="btn big wide" data-act="today">Amanhecer</button></div>`;
    else {
      const rs = st.roles.map((id) => s.catalog[id]);
      body = `<div class="panel stack"><div class="row"><span class="pill">Passo ${s.stepIdx + 1}/${sc.length} · prioridade ${st.prioridade}</span>${st.active ? '' : '<span class="tag t-descartar">Inativo</span>'}</div>
        <h2>${esc(st.label)}, acordem.</h2>
        <p class="small muted">Diga em voz alta mesmo se ${st.active ? 'houver só uma pessoa' : 'ninguém estiver vivo'} — assim a mesa não descobre quem morreu.</p>
        <p>Com o papel: <b>${esc(list(st.seats.map((i) => `${s.players[i]}${s.alive[i] ? '' : ' (morto)'}`)))}</b></p>
        ${rs.map((r) => roleCard(r, { full: true })).join('')}
        ${st.seats.filter((i) => s.alive[i]).map((i) => `<div class="row"><span class="grow">${nm(i)}: cargas usadas <b>${P.chargesUsed(s, i)}</b></span><button class="btn ghost small" data-act="charge" data-i="${i}" data-d="-1">−1</button><button class="btn secondary small" data-act="charge" data-i="${i}" data-d="1">Usou carga</button></div>`).join('')}
        <form class="row" data-form="note"><input name="note" class="grow input" placeholder="Anotação secreta (ex.: alvo escolhido)" maxlength="300" aria-label="Anotação secreta"><button class="btn small">Anotar</button></form>
        ${st.key === 'ataque' ? killPanel(s) : ''}
        <p class="script">${esc(st.label)}, voltem a dormir.</p></div>
        <div class="row"><button class="btn secondary grow" data-act="step" data-d="-1" ${s.stepIdx ? '' : 'disabled'}>Anterior</button><button class="btn grow" data-act="step" data-d="1">Próximo</button></div>`;
    }
    return `${top(s, `Noite ${s.cycle}`)}${tabs(s)}${tab === 'roteiro' ? body : tab === 'grimorio' ? grimoire(s) : logView(s)}`;
  }

  function killPanel(s) {
    if (killFor === null) return `<button class="btn orange wide" data-act="killopen">Registrar morte</button>`;
    return `<div class="stack"><h3>Quem morreu?</h3><div class="targets">${s.players.map((p, i) => (s.alive[i] ? `<button class="btn secondary" data-act="killpick" data-i="${i}">${esc(p)}</button>` : '')).join('')}</div>
      <input class="input" id="cause" placeholder="Causa (ex.: ataque, veneno, caçador)" maxlength="80" aria-label="Causa"><button class="btn ghost" data-act="killcancel">Cancelar</button></div>`;
  }

  function grimoire(s) {
    return `<div class="panel"><h3>Grimório — só quem narra vê</h3><ul class="scores">${s.players.map((p, i) => { const r = s.catalog[s.roles[i]]; return `<li class="${s.alive[i] ? '' : 'dead'}"><img src="${SEAL[r.faccao]}" alt="${P.FACCOES[r.faccao]}" width="24" height="24"><span class="grow"><b>${esc(p)}</b><br><small>${esc(r.nome)}${P.chargesUsed(s, i) ? ` · ${P.chargesUsed(s, i)} carga(s)` : ''}</small></span>
      ${s.alive[i] ? `<button class="btn ghost small" data-act="killpick" data-i="${i}">Matar</button>` : `<button class="btn ghost small" data-act="revive" data-i="${i}">Desfazer morte</button>`}</li>`; }).join('')}</ul></div>
      ${P.deathTriggers(s).length ? `<p class="notice">Gatilho de morte: ${esc(list(P.deathTriggers(s).map((i) => `${s.players[i]} (${s.catalog[s.roles[i]].nome})`)))}. Resolva antes de seguir.</p>` : ''}`;
  }
  const logView = (s) => `<div class="panel"><h3>Registro</h3><ol class="retro">${s.log.slice().reverse().map((l) => `<li class="${l.private ? 'priv' : ''}"><small class="muted">${l.phase === 'night' ? 'Noite' : l.phase === 'day' ? 'Dia' : '—'} ${l.cycle}${l.private ? ' · secreto' : ''}</small><br>${esc(l.text)}</li>`).join('')}</ol></div>`;

  function day(s) {
    const dead = P.nightDeaths(s), hint = P.winHint(s);
    const living = s.players.map((_, i) => i).filter((i) => s.alive[i]);
    let body = `<div class="panel center stack"><div class="eyebrow">Amanhecer do dia ${s.cycle}</div><h2>${dead.length ? `${esc(list(dead.map((i) => s.players[i])))} não acordou.` : 'Ninguém morreu esta noite.'}</h2><p class="small muted">Anuncie só os nomes — papéis ficam em segredo.</p></div>`;
    if (hint) body += `<div class="notice"><b>Sugestão:</b> ${esc(hint.text)}</div>`;
    if (s.dayTie?.length) body += `<div class="panel stack"><h3>Empate</h3><p>Pela regra proposta, empate sem Juiz = ninguém sai. Se houver Juiz ou desempate combinado, escolha:</p>
      <div class="targets">${s.dayTie.map((i) => `<button class="btn secondary" data-act="tie" data-i="${i}">${nm(i)}</button>`).join('')}</div><button class="btn wide" data-act="tie" data-i="none">Ninguém sai hoje</button></div>`;
    else if (s.dayTie === null) body += `<div class="panel stack"><h3>Votação</h3><p class="small muted">Votos públicos. Prefeito revelado vale 2: some à mão.</p>
      <ul class="tally">${living.map((i) => `<li><span class="grow">${nm(i)}</span><button class="icon" data-act="cnt" data-i="${i}" data-d="-1" aria-label="Menos um voto em ${nm(i)}">−</button><span class="n">${counts[i] ?? 0}</span><button class="icon" data-act="cnt" data-i="${i}" data-d="1" aria-label="Mais um voto em ${nm(i)}">+</button></li>`).join('')}</ul>
      ${hold('apurar', 'Apurar votos', 'big wide orange')}</div>`;
    else body += `<button class="btn big wide" data-act="tonight">Anoitecer</button>`;
    body += `<button class="btn ghost wide" data-act="endopen">Encerrar partida</button>`;
    return `${top(s, `Dia ${s.cycle}`)}${tabs(s)}${tab === 'roteiro' ? body : tab === 'grimorio' ? grimoire(s) : logView(s)}`;
  }

  function endPick(s) {
    const hint = P.winHint(s);
    const indep = s.players.map((_, i) => i).filter((i) => s.catalog[s.roles[i]].faccao === 'independente');
    return `<div class="panel stack"><h3>Quem venceu?</h3>${hint ? `<p class="notice">Sugestão: ${esc(hint.text)}</p>` : ''}
      <div class="targets"><button class="btn" data-act="win" data-w="cidade">Cidade</button><button class="btn orange" data-act="win" data-w="hostil">Hostis</button></div>
      <button class="btn secondary wide" data-act="win" data-w="empate">Empate</button>
      ${indep.length ? `<fieldset><legend>Metas pessoais cumpridas</legend>${indep.map((i) => `<label class="switch"><input type="checkbox" data-personal="${i}"><span><b>${nm(i)}</b><small>${esc(s.catalog[s.roles[i]].nome)}</small></span></label>`).join('')}</fieldset>` : ''}
      <button class="btn ghost" data-act="endclose">Voltar</button></div>`;
  }

  function end(s) {
    const w = s.end.winner;
    return `<div class="stack"><div class="endhero"><img src="assets/cidade-plus.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div>
      <h1>${w === 'empate' ? 'Empate!' : w === 'hostil' ? 'Os hostis venceram!' : 'A cidade venceu!'}</h1>
      ${s.end.personal.length ? `<p>Metas pessoais: <b>${esc(list(s.end.personal.map((i) => s.players[i])))}</b></p>` : ''}</div>
      <div class="panel"><h3>Papéis</h3><ul class="scores">${s.players.map((p, i) => { const r = s.catalog[s.roles[i]]; return `<li class="${s.alive[i] ? '' : 'dead'}"><img src="${SEAL[r.faccao]}" alt="${P.FACCOES[r.faccao]}" width="24" height="24"><span class="grow">${esc(p)}</span><small>${esc(r.nome)}</small></li>`; }).join('')}</ul></div>
      ${logView(s)}
      <button class="btn wide big" data-act="rematch">Revanche (mesma composição)</button><button class="btn secondary wide" data-act="newsetup">Mudar composição</button>
      <a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  let ending = false;
  function startMatch(players, comp) {
    try { m.start(P.setup(players, comp, catalog, freshSeed())); peek = false; tab = 'roteiro'; counts = {}; ending = false; killFor = null; ctx.store.addHistory({ game: 'cidade-plus', players }); }
    catch (e) { ctx.toast(e.message, 'error'); }
  }

  return {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      if (s.phase === 'deal') return deal(s);
      if (s.phase === 'end') return end(s);
      if (ending) return `${top(s, s.phase === 'night' ? `Noite ${s.cycle}` : `Dia ${s.cycle}`)}${endPick(s)}`;
      return s.phase === 'night' ? night(s) : day(s);
    },
    after() {
      if (m.state) {
        ctx.root.querySelector('[data-form=note]')?.addEventListener('submit', (e) => { e.preventDefault(); const t = e.target.note.value; if (m.act(P.note, t, true)) ctx.toast('Anotado.'); });
        return;
      }
      bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; setup.comp = null; ctx.rerender(); });
      ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => {
        if (i.name === 'preset') { setup.preset = i.value; setup.comp = null; }
        if (i.name === 'ff') filter.f = i.value;
        if (i.name === 'fc') filter.c = i.value;
        ctx.rerender();
      });
      ctx.root.querySelectorAll('input[type=checkbox][name]').forEach((i) => i.onchange = () => { setup[i.name] = i.checked; ctx.rerender(); });
    },
    on: {
      opencat: () => { showCat = true; ctx.rerender(); window.scrollTo(0, 0); },
      closecat: () => { showCat = false; ctx.rerender(); },
      comp: (b) => { const id = b.dataset.id, d = +b.dataset.d, q = Math.max(0, (setup.comp[id] ?? 0) + (id === 'gemeos' ? 2 * d : d)); if (q) setup.comp[id] = q; else delete setup.comp[id]; ctx.rerender(); },
      start: () => startMatch(setup.players, setup.comp),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { peek = false; killFor = null; m.back(); },
      peek: () => { peek = true; buzz(20); ctx.rerender(); },
      hide: () => { peek = false; m.act(P.revealed); },
      tab: (b) => { tab = b.dataset.t; ctx.rerender(); },
      step: (b) => { killFor = null; m.act(P.step, +b.dataset.d); },
      charge: (b) => m.act(P.useCharge, +b.dataset.i, +b.dataset.d),
      killopen: () => { killFor = true; ctx.rerender(); },
      killcancel: () => { killFor = null; ctx.rerender(); },
      killpick: async (b) => {
        const i = +b.dataset.i, cause = ctx.root.querySelector('#cause')?.value ?? '';
        if (!(await ctx.confirm(`Registrar a morte de ${m.state.players[i]}?`, { ok: 'Registrar', danger: true }))) return;
        killFor = null; m.act(P.kill, i, cause || (m.state.phase === 'night' ? 'noite' : 'dia'));
      },
      revive: (b) => m.act(P.revive, +b.dataset.i),
      today: () => { counts = {}; tab = 'roteiro'; m.act(P.toDay); },
      cnt: (b) => { const i = +b.dataset.i; counts[i] = Math.max(0, (counts[i] ?? 0) + +b.dataset.d); ctx.rerender(); },
      apurar: () => { if (m.act(P.tally, counts)) counts = {}; },
      tie: (b) => m.act(P.resolveTie, b.dataset.i === 'none' ? null : +b.dataset.i),
      tonight: () => { tab = 'roteiro'; m.act(P.toNight); },
      endopen: () => { ending = true; ctx.rerender(); },
      endclose: () => { ending = false; ctx.rerender(); },
      win: (b) => { const personal = [...ctx.root.querySelectorAll('[data-personal]:checked')].map((x) => +x.dataset.personal); ending = false; m.act(P.finish, b.dataset.w, personal); },
      rematch: () => { const s = m.state; startMatch(s.players, s.comp); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
}
