// Shell do app: roteador por hash, catálogo, turma, guia e ajustes. Cada jogo é um módulo com create(ctx).
import * as store from '../core/store.js';
import { esc, $ } from '../core/dom.js';
import { keepAwake, stopSpeaking, voiceSupported, wakeLockSupported } from '../core/platform.js';

import { GAMES, recommend, ESTILOS } from './catalog.js';
export { GAMES };
const STATUS = { pronto: 'Pronto para jogar', planejado: 'Em breve', pesquisa: 'Em pesquisa' };

const root = $('#app');
let view = null, current = '';

const ctx = {
  root,
  get group() { return store.getGroup(); },
  store,
  go: (hash) => { if (location.hash === hash) route(); else location.hash = hash; },
  rerender: () => paint(),
  toast,
  confirm: confirmDialog,
  title: (t) => { document.title = t ? `${t} · Resenha!` : 'Resenha! · A mesa é de vocês'; },
};

function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 3200);
}

function confirmDialog(msg, { ok = 'Confirmar', cancel = 'Cancelar', danger = false } = {}) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'dialog';
    d.innerHTML = `<form method="dialog" class="stack"><p>${esc(msg)}</p><div class="row end"><button value="0" class="btn secondary">${esc(cancel)}</button><button value="1" class="btn ${danger ? 'orange' : ''}">${esc(ok)}</button></div></form>`;
    document.body.append(d);
    d.addEventListener('close', () => { resolve(d.returnValue === '1'); d.remove(); });
    d.showModal();
  });
}

function paint() {
  if (!view) return;
  const y = window.scrollY;
  root.innerHTML = view.render();
  view.after?.();
  if (view.keepScroll) window.scrollTo(0, y);
}

async function route() {
  const hash = location.hash || '#/';
  if (hash === current && view) return paint();
  view?.dispose?.(); stopSpeaking();
  current = hash;
  const [, page, id] = hash.split('/');
  document.body.dataset.game = '';
  document.body.classList.remove('night', 'testa');
  keepAwake(false);
  if (page === 'jogar' && GAMES.find((g) => g.id === id && g.load)) {
    const g = GAMES.find((x) => x.id === id);
    document.body.dataset.game = id;
    root.innerHTML = '<p class="muted center pad">Carregando…</p>';
    const mod = await g.load();
    view = mod.create(ctx, g);
    keepAwake(true);
  } else if (page === 'jogo') view = detailView(id);
  else if (page === 'turma') view = groupView();
  else if (page === 'guia') view = guideView();
  else if (page === 'escolher') view = pickerView();
  else if (page === 'ajustes') view = settingsView();
  else view = homeView();
  ctx.title(view.title);
  paint();
  window.scrollTo(0, 0);
  root.focus({ preventScroll: true });
  document.querySelectorAll('.tabbar [data-nav]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.nav === (page || 'home'))));
}

/* ---------- Telas do shell ---------- */
const pick = { players: null, age: null, minutes: null, style: null, maxComplex: null, chaos: null, teams: null };
function pickerView() {
  pick.players ??= Math.max(2, store.getGroup().length);
  const seg = (name, opts, label) => `<fieldset class="seg"><legend>${label}</legend><div class="segs">${opts.map(([v, t]) => `<label class="segopt"><input type="radio" name="${name}" value="${v}" ${String(pick[name]) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  return {
    title: 'Qual jogo agora?',
    keepScroll: true,
    render() {
      const { fit, out } = recommend(pick);
      return `<a class="back" href="#/">‹ Jogos</a><div class="stack"><h1>Qual jogo agora?</h1>
        <div class="panel stack"><div class="row"><span><b>Pessoas</b></span><span class="row"><button class="icon" data-act="pp" data-d="-1" aria-label="Menos pessoas">−</button><b class="bignum" style="font-size:28px;min-width:40px;text-align:center">${pick.players}</b><button class="icon" data-act="pp" data-d="1" aria-label="Mais pessoas">+</button></span></div></div>
        ${seg('age', [['null', 'Todas'], [6, '6+'], [8, '8+'], [10, '10+'], [12, '12+']], 'Pessoa mais nova tem')}
        ${seg('minutes', [['null', 'Tanto faz'], [10, '10 min'], [20, '20 min'], [40, '40 min']], 'Tempo disponível')}
        ${seg('style', [['null', 'Tanto faz'], ...Object.entries(ESTILOS)], 'Clima')}
        ${seg('chaos', [['null', 'Tanto faz'], ['calmo', 'Tranquilo'], ['medio', 'Médio'], ['caos', 'Caos']], 'Agitação')}
        ${seg('maxComplex', [['null', 'Qualquer'], [1, 'Simples'], [2, 'Médio']], 'Complexidade')}
        ${seg('teams', [['null', 'Tanto faz'], ['sim', 'Em equipes'], ['nao', 'Sem equipes']], 'Equipes')}
        <p class="muted small">Todos funcionam sem internet depois da primeira visita.</p>
        <h2>${fit.length ? `${fit.length} ${fit.length > 1 ? 'jogos combinam' : 'jogo combina'}` : 'Nenhum jogo combina'}</h2>
        <ol class="picks">${fit.map(({ g, why }, k) => `<li><a class="pickcard ${k === 0 ? 'best' : ''}" href="#/jogo/${g.id}"><img src="assets/${g.id}.svg" alt="" width="96" height="64"><span class="grow"><b>${esc(g.nome)}</b><small>${esc(g.pessoas)} pessoas · ${g.minutos} min${why.length ? ` · ${esc(why.join(', '))}` : ''}</small></span></a></li>`).join('')}</ol>
        ${out.length ? `<details class="panel"><summary>Fora desta vez (${out.length})</summary><ul class="small">${out.map(({ g, why }) => `<li><b>${esc(g.nome)}</b>: ${esc(why)}</li>`).join('')}</ul></details>` : ''}</div>`;
    },
    after() { root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { const v = i.value; pick[i.name] = v === 'null' ? null : Number.isNaN(+v) ? v : +v; paint(); }); },
    on: { pp: (b) => { pick.players = Math.max(2, Math.min(30, pick.players + +b.dataset.d)); paint(); } },
  };
}

function card(g) {
  const live = g.status === 'pronto';
  const saved = live && store.getMatch(g.id);
  return `<a class="game ${live ? '' : 'soon'}" href="#/jogo/${g.id}">
    <img src="assets/${g.id}.svg" alt="" width="300" height="200">
    <span class="info"><span class="tag ${g.status}">${saved ? 'Partida em andamento' : STATUS[g.status]}</span>
    <strong>${esc(g.nome)}</strong><span class="meta">${esc(g.pessoas)} pessoas${g.tempo ? ` · ${g.tempo}` : ''}</span></span></a>`;
}

function homeView() {
  const group = store.getGroup();
  const ready = GAMES.filter((g) => g.status === 'pronto'), soon = GAMES.filter((g) => g.status !== 'pronto');
  return {
    render: () => `
      <section class="hero"><div class="eyebrow">Sua caixa de jogos</div><h1>A mesa é de vocês.</h1>
      <p>Um celular conduz a partida. A conversa continua sendo de vocês.</p>
      <div class="row wrap"><a class="btn" href="#/escolher">Qual jogo agora?</a><a class="btn secondary" href="#/turma">Turma · ${group.length} pessoas</a></div></section>
      <div class="sectionhead"><h2>Para jogar agora</h2><span class="muted">${ready.length} jogos</span></div>
      <div class="grid">${ready.map(card).join('')}</div>
      <div class="sectionhead"><h2>Chegando na caixa</h2></div>
      <div class="grid">${soon.map(card).join('')}</div>
      <p class="muted center pad">Funciona sem internet depois de aberto uma vez. Nada sai deste aparelho.</p>`,
  };
}

const RULES = {
  'cidade-plus': `<ol class="rules"><li>Uma pessoa narra e fica com o celular. Escolha um ponto de partida (família, estratégico, sobrenatural ou caótico) e ajuste a composição.</li><li>O celular passa por todos: cada um vê o próprio papel em segredo. Atacantes se reconhecem; Gêmeos também.</li><li>À noite, o app mostra o roteiro por prioridade (bloqueios, proteções, ataque, investigações). Quem narra chama cada papel, resolve o poder pela ficha e registra mortes e cargas.</li><li>De dia: anúncio das mortes (sem papéis), debate e votação. O app sugere quando alguém venceu; quem narra confirma. Independentes podem cumprir metas próprias.</li></ol><p class="notice small">Os poderes não são automáticos: quem narra decide. Papéis experimentais ficam separados e marcados.</p>`,
  impostor: `<ol class="rules"><li>O celular passa de mão em mão: cada pessoa vê a palavra secreta em segredo. O impostor vê apenas “você é o impostor”.</li><li>Em ordem, cada um diz uma pista curta sobre a palavra — nem óbvia demais, nem vaga demais. O impostor improvisa.</li><li>Depois do debate, todos votam (em segredo ou apontando). Ninguém vota em si. Empate: nova votação só entre os empatados.</li><li>Se o mais votado for o impostor, ele ainda tem uma última chance: acertar a palavra. Variantes: às cegas, infiltrado e mais impostores.</li></ol>`,
  mimica: `<ol class="rules"><li>Monte 2 a 4 equipes. Na vez da equipe, uma pessoa vê a carta e encena sem falar.</li><li>Só a própria equipe tenta adivinhar antes do tempo acabar. Acerto vale os pontos da carta (1 a 3).</li><li>Dá para passar a carta (conforme os passes combinados). Depois do tempo, nada pontua.</li><li>Todas as equipes jogam o mesmo número de vezes. Vence quem somar mais pontos — ou quem chegar primeiro no tabuleiro.</li></ol>`,
  pato: `<ol class="rules"><li>Quem começa escolhe um número de 1 a 6 e lê a pergunta da carta.</li><li>Em ordem, cada pessoa dá um palpite <b>maior</b> que o anterior — ou diz <b>“Nem a Pato!”</b> para contestar o último.</li><li>Vira-se a carta. Se o palpite contestado passou da resposta, quem palpitou leva a carta. Se não passou (ou acertou em cheio), quem contestou leva.</li><li>Quem contestou começa a próxima rodada. Após 10 rodadas, quem tiver mais cartas é o Pato da Mesa.</li></ol>`,
  quem: `<ol class="rules"><li>Uma pessoa recebe uma identidade secreta — todos veem, menos ela (celular na testa).</li><li>Ela faz perguntas de sim ou não. A mesa responde “sim”, “não” ou “não sei”.</li><li>No clássico, ao ouvir “não” a vez passa. Quem descobrir primeiro vence.</li><li>Há também rodadas com tempo, equipes, cooperativo e modo livre.</li></ol>`,
  cidade: `<ol class="rules"><li>Cada pessoa vê o próprio papel em segredo: assassino, anjo, detetive ou cidadão.</li><li>À noite, todos fecham os olhos. Assassinos escolhem uma vítima, o anjo protege alguém e o detetive investiga.</li><li>De dia, a cidade conversa e vota em quem acha que é assassino.</li><li>A cidade vence ao eliminar todos os assassinos; o crime vence ao igualar a cidade em número.</li></ol>`,
};

function detailView(id) {
  const g = GAMES.find((x) => x.id === id) ?? GAMES[0];
  const live = g.status === 'pronto', saved = live && store.getMatch(g.id);
  return {
    title: g.nome,
    render: () => `<a class="back" href="#/">‹ Jogos</a>
      <div class="stack"><img class="cover" src="assets/${g.id}.svg" alt="" width="600" height="400">
      <div><div class="eyebrow">${STATUS[g.status]} · ${esc(g.pessoas)} pessoas</div><h1>${esc(g.nome)}</h1><p class="lead">${esc(g.sub)}</p>${g.ref ? `<p class="muted">${esc(g.ref)}. Conteúdo, arte e textos são originais; sem afiliação com a editora.</p>` : ''}</div>
      ${live ? `<div class="panel"><h2>Como se joga</h2>${RULES[g.id]}</div>
        ${saved ? `<a class="btn wide" href="#/jogar/${g.id}">Continuar partida</a>` : ''}
        <a class="btn wide ${saved ? 'secondary' : ''}" href="#/jogar/${g.id}" data-act="new" data-id="${g.id}">${saved ? 'Nova partida' : 'Preparar partida'}</a>`
      : g.status === 'pesquisa' ? `<div class="notice"><b>Por que ainda não está aqui?</b> Não encontramos uma regra confiável para “Cidade Não Dorme”. Para não inventar, deixamos uma pergunta: é a variante em que a cidade discute de olhos abertos o tempo todo e os assassinos agem por sinais durante o dia? Conte como vocês jogam e o modo entra na próxima versão.</div>`
      : `<div class="notice">Este jogo ainda está sendo desenvolvido. Nenhum botão aqui finge funcionar.</div>`}</div>`,
    after() {
      root.querySelector('[data-act="new"]')?.addEventListener('click', async (e) => {
        if (!saved) return;
        e.preventDefault();
        if (await confirmDialog('Começar uma nova partida descarta a que está em andamento. Continuar?', { ok: 'Nova partida', danger: true })) { store.clearMatch(g.id); ctx.go(`#/jogar/${g.id}`); }
      });
    },
  };
}

function groupView() {
  let names = store.getGroup(), err = '';
  const v = {
    title: 'Minha turma',
    keepScroll: true,
    render: () => `<a class="back" href="#/">‹ Jogos</a><div class="stack"><h1>Minha turma</h1>
      <p class="muted">Quem está na mesa hoje. Os nomes ficam só neste aparelho.</p>
      <ul class="people">${names.map((n, i) => `<li><span class="avatar" aria-hidden="true">${esc(n[0]?.toUpperCase() ?? '?')}</span><span class="grow">${esc(n)}</span>
        <button class="icon" data-up="${i}" aria-label="Subir ${esc(n)}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="icon" data-del="${i}" aria-label="Remover ${esc(n)}">✕</button></li>`).join('')}</ul>
      <form class="row" id="addform"><label class="grow field"><span class="sr">Nome</span><input id="newname" maxlength="18" autocomplete="off" placeholder="Adicionar pessoa" enterkeyhint="done"></label><button class="btn">Adicionar</button></form>
      <p class="error" role="alert">${esc(err)}</p>
      <p class="muted">${names.length} pessoas · a ordem da lista é a ordem da mesa (sentido horário).</p></div>`,
    after() {
      const form = $('#addform');
      form.onsubmit = (e) => {
        e.preventDefault();
        const n = $('#newname').value.trim().replace(/\s+/g, ' ');
        if (!n) return;
        if (names.some((x) => x.toLowerCase() === n.toLowerCase())) { err = 'Esse nome já está na turma.'; return paint(); }
        if (names.length >= 30) { err = 'Máximo de 30 pessoas.'; return paint(); }
        names = [...names, n]; err = ''; store.setGroup(names); paint(); $('#newname').focus();
      };
      root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
        if (names.length <= 2) { err = 'A turma precisa de pelo menos 2 pessoas.'; return paint(); }
        names = names.filter((_, i) => i !== +b.dataset.del); err = ''; store.setGroup(names); paint();
      });
      root.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => {
        const i = +b.dataset.up; const n = [...names]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; names = n; store.setGroup(names); paint();
      });
    },
  };
  return v;
}

function guideView() {
  return {
    title: 'Guia',
    render: () => `<a class="back" href="#/">‹ Jogos</a><div class="stack"><h1>Guia rápido</h1>
      <div class="panel stack"><h2>Um celular para a mesa toda</h2><p>Escolha a turma, o jogo e siga a tela. Quando aparecer <b>“Passe para …”</b>, entregue o aparelho para essa pessoa: só ela deve olhar.</p>
      <p>Botões que revelam segredos ou encerram algo pedem <b>segurar</b> por um instante, para evitar toques sem querer.</p></div>
      ${Object.entries(RULES).map(([id, r]) => `<details class="panel"><summary><h2>${esc(GAMES.find((g) => g.id === id).nome)}</h2></summary>${r}</details>`).join('')}
      <div class="panel stack"><h2>Privacidade</h2><p>Não há conta, anúncio nem envio de dados. Turma e partidas ficam salvas só neste navegador. A proteção de segredos é contra olhadas honestas à mesa, não contra quem mexe nas ferramentas do navegador.</p></div>
      <a class="btn secondary" href="#/ajustes">Ajustes</a></div>`,
  };
}

function settingsView() {
  const s = store.settings();
  return {
    title: 'Ajustes',
    keepScroll: true,
    render: () => `<a class="back" href="#/guia">‹ Guia</a><div class="stack"><h1>Ajustes</h1>
      <div class="panel stack">
      <label class="switch"><input type="checkbox" data-set="voice" ${s.voice ? 'checked' : ''} ${voiceSupported() ? '' : 'disabled'}><span>Narração por voz${voiceSupported() ? '' : ' (não disponível neste navegador)'}</span></label>
      <label class="switch"><input type="checkbox" data-set="vibrate" ${s.vibrate ? 'checked' : ''}><span>Vibração</span></label>
      <label class="switch"><input type="checkbox" data-set="motion" ${s.motion ? 'checked' : ''}><span>Animações</span></label>
      <p class="muted">Tela sempre ligada durante as partidas: ${wakeLockSupported() ? 'suportada neste aparelho.' : 'não suportada aqui — ajuste o bloqueio de tela do celular.'}</p></div>
      <div class="panel stack"><h2>Dados</h2><p class="muted">Identidades já sorteadas no Quem Sou Eu? não se repetem até você zerar.</p>
      <button class="btn secondary" data-act="resetquem">Zerar identidades vistas</button>
      <button class="btn orange" data-act="wipe">Apagar todos os dados deste aparelho</button></div>
      <p class="muted center">Resenha! v0.2 · conteúdo original</p></div>`,
    after() {
      root.querySelectorAll('[data-set]').forEach((i) => i.onchange = () => { store.setSetting(i.dataset.set, i.checked); document.documentElement.classList.toggle('nomotion', !store.settings().motion); });
      root.querySelector('[data-act="resetquem"]').onclick = () => { store.resetUsed('quem'); toast('Pronto: todas as identidades voltaram ao baralho.'); };
      root.querySelector('[data-act="wipe"]').onclick = async () => { if (await confirmDialog('Apagar turma, partidas e ajustes deste aparelho? Isso não pode ser desfeito.', { ok: 'Apagar tudo', danger: true })) { store.wipe(); toast('Dados apagados.'); ctx.go('#/'); } };
    },
  };
}

/* ---------- Segurar para confirmar (global) ---------- */
let holdTimer = null;
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-hold]');
  if (!b || b.disabled) return;
  b.classList.add('holding');
  const ms = +(b.dataset.ms || 650);
  b.style.setProperty('--hold', `${ms}ms`);
  holdTimer = setTimeout(() => { b.classList.remove('holding'); b.dispatchEvent(new CustomEvent('held', { bubbles: true })); }, ms);
});
const cancelHold = () => { clearTimeout(holdTimer); document.querySelectorAll('.holding').forEach((b) => b.classList.remove('holding')); };
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => document.addEventListener(t, cancelHold, true));
// Teclado/leitor de tela: Enter/Espaço confirmam direto (acessibilidade)
document.addEventListener('keydown', (e) => { const b = e.target.closest?.('[data-hold]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.dispatchEvent(new CustomEvent('held', { bubbles: true })); } });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

/* Delegação: views declaram on: { acao(el, ev) }. Cliques comuns e 'held' (segurar) chegam aqui. */
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.hasAttribute('data-hold') || b.disabled || !view?.on?.[b.dataset.act]) return;
  e.preventDefault(); view.on[b.dataset.act](b, e);
});
root.addEventListener('held', (e) => { const b = e.target.closest('[data-act]'); if (b && view?.on?.[b.dataset.act]) view.on[b.dataset.act](b, e); });
root.addEventListener('submit', (e) => { const f = e.target; if (f.dataset.act && view?.on?.[f.dataset.act]) { e.preventDefault(); view.on[f.dataset.act](f, e); } });

document.documentElement.classList.toggle('nomotion', !store.settings().motion);
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
