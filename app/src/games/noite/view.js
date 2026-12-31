import * as N from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc } from '../../core/dom.js';
import { buzz } from '../../core/platform.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

// Textos originais da Noite Única (mecânica de referência: One Night Ultimate Werewolf).
export const INFO = {
  cidadao: { nome: 'Cidadão', faz: 'Você dorme tranquilo. De dia, descubra os lobos.' },
  'bobo-da-corte': { nome: 'Bobo da Corte', faz: 'Você quer ser eliminado. Se a votação tirar você, você também vence.' },
  lobisomem: { nome: 'Lobisomem', faz: 'Você descobre quem é o outro lobo. De dia, não deixe a cidade eliminar um de vocês.' },
  gemeos: { nome: 'Gêmeo', faz: 'Você descobre quem é o seu gêmeo (ou se ele está no centro). Vocês confiam um no outro.' },
  detetive: { nome: 'Detetive', faz: 'Escolha uma pessoa: você saberá se a carta inicial dela é de lobo.' },
  oraculo: { nome: 'Oráculo', faz: 'Escolha duas cartas do centro: você saberá quantos lobos há entre elas.' },
  bibliotecario: { nome: 'Bibliotecário', faz: 'Escolha um papel: você saberá se alguém da mesa começou com ele.' },
  cartografo: { nome: 'Cartógrafo', faz: 'Escolha duas pessoas: você saberá se começaram do mesmo lado.' },
  ilusionista: { nome: 'Ilusionista', faz: 'Troque as cartas de duas outras pessoas, sem olhar.' },
  amnesico: { nome: 'Amnésico', faz: 'Troque a sua carta por uma do centro. Você saberá só se a nova é do lado da cidade.' },
  vigia: { nome: 'Vigia', faz: 'Escolha uma pessoa: você saberá se a carta dela foi trocada esta noite.' },
  fotografo: { nome: 'Fotógrafo', faz: 'Escolha um lugar da mesa: você saberá quantas vezes a carta dali foi trocada.' },
};
const FAC = { cidade: 'Cidade', lobos: 'Lobos', independente: 'Independente' };
const DEBATE = 3 * 60_000;
const fmt = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

export function create(ctx, game) {
  const m = controller('noite', ctx);
  let open = false, pick = [], votes = {}, timer = null;
  const setup = { players: ctx.group.slice(0, 5), gemeos: false, bobo: false, bibliotecario: false };
  const nm = (i) => esc(m.state.players[i]);
  const pos = (p) => (typeof p === 'number' ? nm(p) : `Centro ${p}`);

  function compFor() {
    const n = setup.players.length;
    if (!setup.gemeos && !setup.bobo && !setup.bibliotecario) return undefined;
    // Mesma regra do motor: parte do padrão e aplica as trocas pedidas.
    const comp = { lobisomem: 2, cidadao: 1, detetive: 1, amnesico: 1, vigia: 1 };
    for (const id of ['ilusionista', 'oraculo', 'cartografo', 'fotografo'].slice(0, n - 3)) comp[id] = 1;
    if (n >= 5 && setup.gemeos) { delete comp.cidadao; delete comp.vigia; comp.gemeos = 2; }
    else if (n >= 6 && setup.bobo) { delete comp.cidadao; comp['bobo-da-corte'] = 1; }
    if (n >= 5 && setup.bibliotecario) { delete comp.oraculo; comp.bibliotecario = 1; }
    return comp;
  }

  function setupScreen() {
    const n = setup.players.length, problem = n < 3 || n > 7 ? 'Noite Única é para 3 a 7 pessoas. Com mais gente, use Cidade Dorme ou Cidade Dorme+.' : '';
    let preview = '';
    if (!problem) { const c = compFor() ?? N.setup(setup.players, undefined, 1).comp; preview = Object.entries(c).map(([id, q]) => `${q > 1 ? `${q}× ` : ''}${INFO[id].nome}`).join(' · '); }
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/noite">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Noite Única</h1>
      <p class="notice">Uma noite só, sem narrador e sem eliminação durante a noite. O celular passa duas vezes: na primeira, cada um vê a sua carta e faz a sua ação em segredo; na segunda, cada um vê o que descobriu. Depois, 3 minutos de conversa e uma votação.</p>
      ${playerPicker(ctx.group, setup.players, { min: 3, max: 7 })}
      <div class="panel stack"><h3>Variações</h3>
        ${toggle('gemeos', setup.gemeos, 'Gêmeos (5+)', 'Troca Cidadão e Vigia por dois Gêmeos.')}
        ${toggle('bobo', setup.bobo, 'Bobo da Corte (6+)', 'Troca o Cidadão pelo Bobo. Não vale junto com Gêmeos.')}
        ${toggle('bibliotecario', setup.bibliotecario, 'Bibliotecário (5+)', 'Troca o Oráculo pelo Bibliotecário.')}</div>
      ${preview ? `<p class="small"><b>Cartas (${n + 3}, 3 ficam no centro):</b> ${preview}</p>` : ''}
      <p class="error" role="alert">${problem}</p>
      <button class="btn wide big" data-act="start" ${problem ? 'disabled' : ''}>Começar</button></div>`;
  }

  const top = (label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span><button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer">↶</button></div>`;
  const handoff = (s, label, act) => `<section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(s.seat)}</div><p>${label}</p>${hold(act, `Sou ${nm(s.seat)}`, 'big wide')}</section>`;

  function actScreen(s) {
    if (!open) return top(`Noite · ${s.seat + 1}/${s.players.length}`) + handoff(s, 'Só esta pessoa olha.', 'open');
    const p = N.actPrompt(s, s.seat), info = INFO[p.role], fac = N.ROLES[p.role].faccao;
    const opt = (o) => `<button type="button" class="chip" data-act="pick" data-v="${o}" aria-pressed="${pick.includes(o)}">${p.alvo === 'papel' ? INFO[o].nome : pos(o)}</button>`;
    return `${top(`Noite · ${s.seat + 1}/${s.players.length}`)}<section class="stack">
      <div class="rolecard ${fac === 'lobos' ? 'crime' : 'cidade'}"><div class="eyebrow">Sua carta · ${FAC[fac]}</div><h2>${info.nome}</h2><p>${info.faz}</p></div>
      ${p.count ? `<p><b>Escolha ${p.count === 2 ? 'duas opções' : 'uma opção'}:</b></p><div class="chips">${p.options.map(opt).join('')}</div>` : '<p class="small muted">Você não escolhe nada agora. Toque em “Pronto” do mesmo jeito, para ninguém perceber pela demora.</p>'}
      ${hold('doact', 'Pronto', 'big wide', pick.length === p.count ? '' : 'disabled')}</section>`;
  }

  function receiptText(s, r) {
    const v = r.result, c = r.choice;
    switch (r.role) {
      case 'lobisomem': return v.length ? `O outro lobo é: <b>${v.map(nm).join(', ')}</b>.` : 'Você é o único lobo na mesa.';
      case 'gemeos': return v === 'centro' ? 'Seu gêmeo está no centro: você está sozinho.' : `Seu gêmeo é <b>${nm(v)}</b>.`;
      case 'detetive': return `A carta inicial de ${nm(c)} <b>${v ? 'é de lobo' : 'não é de lobo'}</b>.`;
      case 'oraculo': return `Entre ${c.map(pos).join(' e ')} há <b>${v} lobo${v === 1 ? '' : 's'}</b>.`;
      case 'bibliotecario': return `${v ? '<b>Sim</b>, alguém' : '<b>Ninguém</b>'} da mesa começou como ${INFO[c].nome}.`;
      case 'cartografo': return `${nm(c[0])} e ${nm(c[1])} <b>${v ? 'começaram do mesmo lado' : 'começaram de lados diferentes'}</b>.`;
      case 'ilusionista': return `Você trocou as cartas de ${nm(c[0])} e ${nm(c[1])}.`;
      case 'amnesico': return `Você pegou a carta do Centro ${c}. Ela <b>${v ? 'é do lado da cidade' : 'não é do lado da cidade'}</b>.`;
      case 'vigia': return `A carta de ${nm(c)} <b>${v ? 'foi trocada' : 'não foi trocada'}</b> esta noite.`;
      case 'fotografo': return `A carta de ${pos(c)} foi trocada <b>${v} vez${v === 1 ? '' : 'es'}</b>.`;
      default: return 'Nada a descobrir. Preste atenção na conversa.';
    }
  }

  function receiptScreen(s) {
    if (!open) return top(`Amanhecer · ${s.seat + 1}/${s.players.length}`) + handoff(s, 'Veja o que você descobriu à noite.', 'open');
    const r = N.receiptFor(s, s.seat);
    return `${top(`Amanhecer · ${s.seat + 1}/${s.players.length}`)}<section class="stack"><div class="rolecard"><div class="eyebrow">Você começou como</div><h2>${INFO[r.role].nome}</h2><p>${receiptText(s, r)}</p></div>
      <p class="small muted">Atenção: sua carta pode ter sido trocada durante a noite. Você joga pelo lado da carta que está com você no fim.</p>
      ${hold('doreceipt', 'Memorizei', 'big wide')}</section>`;
  }

  function dayScreen(s) {
    const end = s.debateEnd, rem = end ? end - Date.now() : DEBATE;
    if (!end || rem > 0) return `${top('Dia')}<section class="stack"><div class="panel center"><div class="timer big" role="timer">${fmt(rem)}</div><p>Conversem: cada um pode dizer o que quiser (inclusive mentir). Ninguém mostra a carta.</p></div>
      ${end ? '<button class="btn secondary wide" data-act="tovote">Votar agora</button>' : '<button class="btn wide big" data-act="debate">Começar os 3 minutos</button><button class="btn ghost wide" data-act="tovote">Pular para a votação</button>'}</section>`;
    const allIn = s.players.every((_, i) => votes[i] !== undefined);
    return `${top('Votação')}<section class="stack"><p>Contem até três e todos apontem ao mesmo tempo. Registre para quem cada um apontou (ou “ninguém”).</p>
      <ul class="votes">${s.players.map((_, i) => `<li><span class="grow">${nm(i)} →</span><select class="input" data-vote="${i}" aria-label="Voto de ${nm(i)}"><option value="" ${votes[i] === undefined ? 'selected' : ''}>—</option><option value="none" ${votes[i] === null ? 'selected' : ''}>ninguém</option>${s.players.map((_, j) => (j === i ? '' : `<option value="${j}" ${votes[i] === j ? 'selected' : ''}>${nm(j)}</option>`)).join('')}</select></li>`).join('')}</ul>
      <p class="small muted">Sai quem tiver mais votos, com pelo menos 2, sem empate e com mais votos que “ninguém”.</p>
      ${hold('vote', 'Revelar resultado', 'big wide orange', allIn ? '' : 'disabled')}</section>`;
  }

  function endScreen(s) {
    const head = s.winners === 'cidade' ? 'A cidade venceu!' : s.winners === 'lobos' ? 'Os lobos venceram!' : 'Ninguém venceu';
    const elim = s.eliminated === null ? 'Ninguém foi eliminado.' : `${nm(s.eliminated)} foi eliminado (carta final: ${INFO[s.finalCards[s.eliminated]].nome}).`;
    const team = (id) => N.ROLES[id].faccao;
    return `<div class="stack"><div class="endhero"><img src="assets/noite.svg" alt="" width="300" height="200"><div class="eyebrow">Fim da noite</div><h1>${head}</h1><p>${elim}${s.boboWins ? ' <b>O Bobo da Corte também venceu!</b>' : ''}</p></div>
      <div class="panel"><h3>Quem era quem</h3><ul class="scores">${s.players.map((_, i) => { const a = s.initial[i], b = s.finalCards[i], win = (s.winners && team(b) === s.winners) || (b === 'bobo-da-corte' && s.boboWins); return `<li><span class="grow">${nm(i)}</span><span class="small">${INFO[a].nome}${a !== b ? ` → <b>${INFO[b].nome}</b>` : ''}</span>${win ? ' 🏆' : ''}</li>`; }).join('')}</ul>
      <p class="small muted">Centro: ${['A', 'B', 'C'].map((c) => INFO[s.finalCards[c]].nome).join(' · ')}</p></div>
      <div class="panel"><h3>A noite, em ordem</h3><ol class="small">${s.receipts.map((r, i) => ({ r, i })).sort((x, y) => N.ROLES[x.r.role].ordem - N.ROLES[y.r.role].ordem).map(({ r, i }) => `<li>${nm(i)} (${INFO[r.role].nome}): ${receiptText(s, r)}</li>`).join('')}</ol></div>
      <button class="btn wide big" data-act="rematch">Jogar de novo</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button><a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function ticker() {
    clearInterval(timer);
    timer = setInterval(() => {
      const s = m.state, el = ctx.root.querySelector('.timer');
      if (!s || s.phase !== 'day' || !s.debateEnd || !el) { clearInterval(timer); return; }
      const rem = s.debateEnd - Date.now(); el.textContent = fmt(rem); el.classList.toggle('low', rem <= 30_000);
      if (rem <= 0) { clearInterval(timer); buzz([300, 100, 300]); ctx.toast('Tempo! Hora de votar.'); ctx.rerender(); }
    }, 500);
  }

  function startMatch(players = setup.players, comp = compFor()) {
    try { m.start({ ...N.setup(players, comp, freshSeed()), game: 'noite', compReq: comp ?? null }); open = false; pick = []; votes = {}; ctx.store.addHistory({ game: 'noite', players }); }
    catch (e) { ctx.toast(e.message, 'error'); }
  }

  return {
    title: game.nome,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      if (s.phase === 'act') return actScreen(s);
      if (s.phase === 'receipt') return receiptScreen(s);
      if (s.phase === 'day') return dayScreen(s);
      return endScreen(s);
    },
    after() {
      const s = m.state;
      if (!s) {
        bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; ctx.rerender(); });
        for (const k of ['gemeos', 'bobo', 'bibliotecario']) ctx.root.querySelector(`input[name=${k}]`)?.addEventListener('change', (e) => { setup[k] = e.target.checked; if (k === 'gemeos' && e.target.checked) setup.bobo = false; if (k === 'bobo' && e.target.checked) setup.gemeos = false; ctx.rerender(); });
        return;
      }
      ctx.root.querySelectorAll('select[data-vote]').forEach((sel) => sel.onchange = () => { const i = +sel.dataset.vote; if (sel.value === '') delete votes[i]; else votes[i] = sel.value === 'none' ? null : +sel.value; ctx.rerender(); });
      if (s.phase === 'day' && s.debateEnd && s.debateEnd > Date.now()) ticker(); else clearInterval(timer);
    },
    on: {
      start: () => startMatch(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { open = false; pick = []; m.back(); },
      open: () => { open = true; pick = []; ctx.rerender(); },
      pick: (b) => {
        const p = N.actPrompt(m.state, m.state.seat), raw = b.dataset.v, v = /^\d+$/.test(raw) ? +raw : raw;
        if (pick.includes(v)) pick = pick.filter((x) => x !== v);
        else pick = p.count === 1 ? [v] : [...pick, v].slice(-2);
        ctx.rerender();
      },
      doact: () => { const s = m.state, p = N.actPrompt(s, s.seat), ch = p.count === 0 ? null : p.count === 1 ? pick[0] : pick; open = false; pick = []; m.act(N.act, s.seat, ch); },
      doreceipt: () => { open = false; m.act(N.confirmReceipt, m.state.seat); },
      debate: () => { m.set({ ...m.state, debateEnd: Date.now() + DEBATE }); },
      tovote: () => { m.set({ ...m.state, debateEnd: Date.now() - 1 }); },
      vote: () => { const v = Object.fromEntries(Object.entries(votes)); if (m.act(N.vote, v)) { votes = {}; buzz([60, 60, 120]); } },
      rematch: () => { const s = m.state; startMatch(s.players, s.compReq ?? undefined); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
  };
}
