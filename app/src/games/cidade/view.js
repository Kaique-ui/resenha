import * as C from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, list } from '../../core/dom.js';
import { speak, stopSpeaking, buzz } from '../../core/platform.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

// Ilustrações originais simples por papel (formas geométricas, paleta do kit).
const GLYPH = {
  assassino: '<svg class="glyph" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#4a1d24"/><path d="M18 52c8-14 56-14 64 0-6 14-20 20-32 20S24 66 18 52Z" fill="#1b1416" stroke="#f3cb77" stroke-width="3"/><ellipse cx="38" cy="54" rx="7" ry="4" fill="#f3cb77"/><ellipse cx="62" cy="54" rx="7" ry="4" fill="#f3cb77"/><path d="M26 36h48l-6-14H32Z" fill="#1b1416"/><rect x="20" y="34" width="60" height="6" rx="3" fill="#1b1416"/></svg>',
  anjo: '<svg class="glyph" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#2c4f63"/><ellipse cx="50" cy="24" rx="16" ry="5" fill="none" stroke="#f3cb77" stroke-width="4"/><path d="M50 44c-14-10-30-8-34 4 10 0 18 6 22 14M50 44c14-10 30-8 34 4-10 0-18 6-22 14" fill="#fff4d7" stroke="#fff4d7" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="44" r="9" fill="#f8dfa6"/><path d="M40 84c0-16 4-26 10-26s10 10 10 26Z" fill="#fff4d7"/></svg>',
  detetive: '<svg class="glyph" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#315b4c"/><circle cx="44" cy="44" r="18" fill="#d6e2cb" stroke="#f3cb77" stroke-width="6"/><path d="M57 57l18 18" stroke="#f3cb77" stroke-width="9" stroke-linecap="round"/><path d="M36 40a9 9 0 0 1 9-7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  cidadao: '<svg class="glyph" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#5e7a5a"/><path d="M24 50 50 28l26 22v26H24Z" fill="#f8e9cf" stroke="#263333" stroke-width="3"/><rect x="44" y="58" width="12" height="18" fill="#b75434"/><rect x="31" y="52" width="9" height="9" fill="#f3cb77"/><rect x="60" y="52" width="9" height="9" fill="#f3cb77"/></svg>',
};
const DESC = {
  assassino: 'À noite, você e seus parceiros escolhem quem sai da cidade. De dia, disfarce. Vocês vencem quando forem tantos quanto o resto da cidade.',
  anjo: 'Toda noite, escolha alguém para proteger. Se os assassinos escolherem essa pessoa, ninguém morre.',
  detetive: 'Toda noite, aponte alguém. O narrador indica se essa pessoa é assassina. Use a informação com cuidado durante o dia.',
  cidadao: 'Você não tem poder especial, mas tem voto e argumento. Descubra os assassinos antes que seja tarde.',
};
const CALL = {
  assassino: ['Assassinos, acordem.', 'Escolham, em silêncio, quem vai sair da cidade.', 'Assassinos, durmam.'],
  anjo: ['Anjo, acorde.', 'Escolha alguém para proteger esta noite.', 'Anjo, durma.'],
  detetive: ['Detetive, acorde.', 'Aponte alguém para investigar.', 'Detetive, durma.'],
};
const roleName = (r, n = 1) => (n > 1 && C.ROLES[r].plural) || C.ROLES[r].nome;

export function create(ctx, game) {
  const m = controller('cidade', ctx);
  const group = ctx.group;
  const setup = { players: group.slice(0, 30), ...C.defaultConfig(Math.min(group.length, 30)) };
  // Estado só da interface (não persiste segredos fora do estado do motor).
  let ui = { peek: false, nightIntro: true, pending: null, secretAck: true, handback: false, master: false, counts: {}, discussEnd: null };
  let waitTimer = null, discussTimer = null, spoken = null;

  const nm = (i) => esc(m.state.players[i]);
  const auto = () => m.state?.cfg.narrator === 'auto';

  function setupScreen() {
    const n = setup.players.length;
    const { errs, warns } = C.validate(n, setup);
    return `<div class="stack"><div class="row"><a class="back" href="#/jogo/cidade">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Cidade Dorme</h1>
      ${segmented('narrator', [['humano', 'Narrador da mesa', 'uma pessoa conduz e não joga'], ['auto', 'Narrador automático', 'celular no centro, voz guia']], setup.narrator, 'Quem narra')}
      ${setup.narrator === 'auto' ? '<p class="notice">No automático o celular fica no centro. A voz chama cada papel; quem for chamado pega o celular de olhos abertos, escolhe e devolve. Papéis que já saíram também são chamados, com uma espera, para ninguém descobrir pela voz. Ligue o som do aparelho.</p>' : '<p class="notice">O narrador segura o celular, lê o roteiro e registra as escolhas. Ele vê todos os papéis, então não joga.</p>'}
      ${playerPicker(group, setup.players, { min: 4, max: 30 })}
      <fieldset class="panel stack"><legend>Papéis</legend>
        <div class="row"><span><b>Assassinos</b><br><small class="muted">sugestão para ${n}: ${C.suggestKillers(Math.max(n, 4))}</small></span>
          <span class="row"><button class="icon" data-act="killers" data-d="-1" aria-label="Menos assassinos">−</button><b class="bignum" style="font-size:28px;min-width:32px">${setup.killers}</b><button class="icon" data-act="killers" data-d="1" aria-label="Mais assassinos">+</button></span></div>
        ${toggle('anjo', setup.anjo, 'Anjo', 'Protege alguém por noite.')}
        ${setup.anjo ? toggle('anjoSelf', setup.anjoSelf, 'Anjo pode se proteger', '') + toggle('anjoRepeat', setup.anjoRepeat, 'Anjo pode repetir a mesma pessoa em noites seguidas', '') : ''}
        ${toggle('detetive', setup.detetive, 'Detetive', 'Investiga alguém por noite; o narrador responde com um sinal.')}
      </fieldset>
      <fieldset class="panel stack"><legend>Regras da mesa</legend>
        ${toggle('revealOnDeath', setup.revealOnDeath, 'Revelar o papel de quem sai', 'Desligado deixa o jogo mais misterioso.')}
        ${segmented('tie', [['ninguem', 'Ninguém sai', 'no empate'], ['revotar', 'Nova votação', 'só entre empatados']], setup.tie, 'Empate na votação')}
      </fieldset>
      ${warns.map((w) => `<p class="notice">${esc(w)}</p>`).join('')}
      <p class="error" role="alert">${esc(errs[0] ?? '')}</p>
      <button class="btn wide big" data-act="start" ${errs.length ? 'disabled' : ''}>Distribuir papéis</button></div>`;
  }

  function startMatch(players = setup.players, cfg = setup) {
    try {
      const { players: _, ...c } = cfg;
      m.start(C.setup(players, c, freshSeed()));
      ui = { peek: false, nightIntro: true, pending: null, secretAck: true, handback: false, master: false, counts: {}, discussEnd: null };
      ctx.store.addHistory({ game: 'cidade', players });
    } catch (e) { ctx.toast(e.message, 'error'); }
  }

  const top = (s, label) => `<div class="row"><button class="back" data-act="leave">‹ Sair</button><span class="pill">${label}</span>
    ${s.cfg.narrator === 'humano' && s.phase !== 'reveal' ? hold('master', 'Papéis', 'small secondary', 'data-ms="500"') : '<span></span>'}</div>`;

  function reveal(s) {
    const i = s.revealIdx;
    if (ui.peek) {
      const r = C.roleCard(s, i);
      return `<section class="stack"><div class="rolecard ${r.faccao}">${GLYPH[r.role]}<div class="eyebrow" style="color:#f3cb77">Seu papel, ${nm(i)}</div><h2>${esc(r.nome)}</h2><p>${esc(DESC[r.role])}</p>
        ${r.partners.length ? `<p><b>Seus parceiros:</b> ${esc(list(r.partners))}</p>` : ''}</div>
        ${hold('hiderole', 'Esconder e passar adiante', 'wide big')}</section>`;
    }
    return `${top(s, `Papéis · ${i + 1} de ${s.players.length}`)}
      <section class="handoff"><div class="eyebrow">Passe o celular para</div><div class="who">${nm(i)}</div><p>Só ${nm(i)} olha a próxima tela.</p>
      ${hold('peekrole', 'Sou eu — ver meu papel', 'big wide')}</section>`;
  }

  function masterOverlay(s) {
    return `<section class="panel stack"><h2>Visão do narrador</h2><ul class="scores">${s.players.map((p, i) => `<li><span class="grow ${s.alive[i] ? '' : 'dead'}">${esc(p)}</span><b>${esc(C.ROLES[s.roles[i]].nome)}</b></li>`).join('')}</ul>
      <button class="btn wide" data-act="closemaster">Fechar</button></section>`;
  }

  function night(s) {
    const step = C.currentStep(s);
    const narr = !auto();
    if (ui.nightIntro) {
      return `${top(s, `Noite ${s.night}`)}<section class="stack center pad"><div class="verdictbig" aria-hidden="true">☾</div><h1>A cidade dorme</h1>
        <p class="script">${narr ? '<em>Leia:</em> “Cidade, durma. Todos de olhos fechados.”' : 'Todos fecham os olhos. Deixem o celular no centro da mesa.'}</p>
        <button class="btn big wide" data-act="nightgo">${narr ? 'Todos dormiram' : 'Começar a noite'}</button></section>`;
    }
    if (!ui.secretAck && s.lastSecret) {
      const r = s.lastSecret;
      return `${top(s, `Noite ${s.night}`)}<section class="stack center pad">
        <p class="script">${narr ? `<em>Faça o sinal para o detetive:</em>` : 'Detetive, veja e guarde:'}</p>
        <div class="rolecard ${r.isKiller ? 'crime' : 'cidade'}"><div class="verdictbig">${r.isKiller ? '👍' : '👎'}</div><h2>${nm(r.investigated)} ${r.isKiller ? 'É assassino' : 'não é assassino'}</h2></div>
        ${hold('secretok', narr ? 'Sinal feito' : 'Entendi — esconder', 'big wide')}</section>`;
    }
    if (ui.handback && auto()) {
      return `${top(s, `Noite ${s.night}`)}<section class="handoff"><div class="verdictbig" aria-hidden="true">☾</div><p class="script">Devolva o celular ao centro e feche os olhos.</p>
        <button class="btn big wide" data-act="handbackok">Devolvi</button></section>`;
    }
    const [wake, task] = CALL[step.role];
    if (!step.active) {
      return `${top(s, `Noite ${s.night}`)}<section class="stack center pad">
        <p class="script">${narr ? `<em>Leia normalmente:</em> “${wake} ${task}”` : `${esc(wake)}`}</p>
        <p class="muted">${narr ? `Ninguém com este papel está vivo. Espere alguns segundos como se houvesse escolha, para não entregar.` : 'Aguardando…'}</p>
        ${narr ? '<button class="btn wide big" data-act="dummy">Já esperei — continuar</button>' : '<p class="muted small">A voz continua sozinha.</p>'}</section>`;
    }
    const targets = C.validTargets(s, step.role);
    const alive = C.living(s).filter((i) => s.roles[i] === step.role).length;
    if (ui.pending !== null) {
      return `${top(s, `Noite ${s.night}`)}<section class="stack center pad"><p class="script">${esc(roleName(step.role, alive))}: confirmar <em>${nm(ui.pending)}</em>?</p>
        ${hold('confirmtarget', `Confirmar ${nm(ui.pending)}`, 'big wide')}<button class="btn secondary wide" data-act="canceltarget">Trocar</button></section>`;
    }
    return `${top(s, `Noite ${s.night}`)}<section class="stack">
      <p class="script">${narr ? `<em>Leia:</em> “${wake} ${task}”` : `${esc(roleName(step.role, alive))}: ${esc(task)}`}</p>
      <p class="muted small">${narr ? 'Toque em quem foi apontado.' : 'Toque em um nome e confirme.'}</p>
      <div class="targets">${targets.map((i) => `<button class="btn secondary" data-act="target" data-i="${i}">${nm(i)}</button>`).join('')}</div></section>`;
  }

  function morning(s) {
    const mo = s.morning;
    const text = mo.deaths.length ? `${esc(list(mo.deaths.map((i) => s.players[i])))} saiu da cidade esta noite${mo.roles ? ` — era ${esc(mo.roles.map((r) => C.ROLES[r].nome).join(', '))}` : ''}.` : 'Ninguém saiu da cidade esta noite.';
    return `${top(s, `Manhã ${s.night}`)}<section class="stack center pad"><div class="verdictbig" aria-hidden="true">☀</div><h1>A cidade acorda</h1>
      <p class="script">${!auto() ? '<em>Leia:</em> ' : ''}“Cidade, acorde! ${text}”</p>
      <button class="btn big wide" data-act="today">Começar a discussão</button></section>`;
  }

  function day(s) {
    const pool = s.revote ?? C.living(s);
    const total = Object.values(ui.counts).reduce((a, b) => a + b, 0);
    const disc = ui.discussEnd ? Math.max(0, ui.discussEnd - Date.now()) : null;
    return `${top(s, `Dia ${s.night}`)}<section class="stack">
      <h2>${s.revote ? 'Nova votação entre os empatados' : 'Discussão e votação'}</h2>
      ${s.revote ? '' : `<div class="row"><span class="muted">Tempo de conversa (opcional)</span><span class="row">${disc !== null ? `<b class="timer" id="disc">${fmt(disc)}</b><button class="icon" data-act="discstop" aria-label="Parar tempo">■</button>` : `<button class="btn small secondary" data-act="disc" data-m="2">2 min</button><button class="btn small secondary" data-act="disc" data-m="4">4 min</button>`}</span></div>`}
      <p class="muted small">Contem as mãos levantadas para cada nome. Vivos: ${C.living(s).length} · votos: ${total}.</p>
      <ul class="tally">${pool.map((i) => `<li><span class="grow">${nm(i)}</span><button class="icon" data-act="cnt" data-i="${i}" data-d="-1" aria-label="Menos um voto em ${nm(i)}">−</button><span class="n" aria-live="polite">${ui.counts[i] ?? 0}</span><button class="icon" data-act="cnt" data-i="${i}" data-d="1" aria-label="Mais um voto em ${nm(i)}">+</button></li>`).join('')}</ul>
      ${hold('apurar', 'Apurar votos', 'big wide orange')}
      <details class="panel"><summary><h3>Quem ainda está na cidade</h3></summary><p>${s.players.map((p, i) => `<span class="${s.alive[i] ? '' : 'dead'}">${esc(p)}</span>`).join(' · ')}</p></details></section>`;
  }

  function verdict(s) {
    const v = s.verdict;
    const text = v.out !== null ? `${nm(v.out)} foi eliminado${v.role ? ` — era <b>${esc(C.ROLES[v.role].nome)}</b>` : ''}.` : `Empate entre ${esc(list(v.tie.map((i) => s.players[i])))} — ninguém sai hoje.`;
    return `${top(s, `Dia ${s.night}`)}<section class="stack center pad"><div class="verdictbig" aria-hidden="true">⚖</div><h2>${text}</h2>
      <button class="btn big wide" data-act="tonight">Cair a noite</button></section>`;
  }

  function end(s) {
    const city = s.winner === 'cidade';
    const pl = s.privateLog;
    return `<div class="stack"><div class="rolecard ${city ? 'cidade' : 'crime'}">${GLYPH[city ? 'cidadao' : 'assassino']}<div class="eyebrow" style="color:#f3cb77">Fim de jogo</div>
      <h2>${city ? 'A cidade venceu!' : 'O crime venceu!'}</h2><p>${city ? 'Todos os assassinos foram descobertos.' : 'Os assassinos igualaram a cidade em número.'}</p></div>
      <div class="panel"><h3>Papéis</h3><ul class="scores">${s.players.map((p, i) => `<li><span class="grow ${s.alive[i] ? '' : 'dead'}">${esc(p)}</span><b>${esc(C.ROLES[s.roles[i]].nome)}</b></li>`).join('')}</ul></div>
      <details class="panel"><summary><h3>O que aconteceu à noite</h3></summary><ol class="retro">${pl.map((e) => `<li>Noite ${e.night}: ${esc(C.ROLES[e.role].nome)} → ${nm(e.target)}${e.role === 'detetive' ? (e.isKiller ? ' (assassino!)' : ' (inocente)') : ''}</li>`).join('')}</ol></details>
      <button class="btn wide big" data-act="rematch">Revanche (novos papéis)</button><button class="btn secondary wide" data-act="newsetup">Mudar configurações</button>
      <a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  const fmt = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

  // Narrador automático: fala a chamada do passo atual; papéis ausentes esperam um tempo aleatório.
  async function autoNarrate() {
    const s = m.state;
    if (!s || !auto() || s.phase !== 'night' || ui.nightIntro || !ui.secretAck || ui.handback || ui.pending !== null) return;
    const step = C.currentStep(s); const [wake, task] = CALL[step.role];
    const key = `${s.night}-${s.stepIdx}`; if (spoken === key) return; spoken = key;
    await speak(`${wake} ${task}`, { force: true });
    if (!step.active && m.state === s) {
      const { ms } = C.dummyWait(s);
      clearTimeout(waitTimer);
      waitTimer = setTimeout(async () => { if (m.state !== s) return; await speak(CALL[step.role][2], { force: true }); m.act(C.skipStep); }, ms);
    }
  }

  const view = {
    title: game.nome,
    render() {
      const s = m.state;
      document.body.classList.toggle('night', !!s && (s.phase === 'night'));
      if (!s) return setupScreen();
      if (ui.master) return masterOverlay(s);
      switch (s.phase) {
        case 'reveal': return reveal(s);
        case 'night': return night(s);
        case 'morning': return morning(s);
        case 'day': return day(s);
        case 'verdict': return verdict(s);
        default: return end(s);
      }
    },
    after() {
      const s = m.state;
      if (!s) {
        bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v; Object.assign(setup, { killers: C.suggestKillers(Math.max(v.length, 4)) }); ctx.rerender(); });
        ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { setup[i.name] = i.value; ctx.rerender(); });
        ctx.root.querySelectorAll('input[type=checkbox]').forEach((i) => i.onchange = () => { setup[i.name] = i.checked; ctx.rerender(); });
        return;
      }
      clearInterval(discussTimer);
      if (s.phase === 'day' && ui.discussEnd) discussTimer = setInterval(() => { const el = ctx.root.querySelector('#disc'); const left = ui.discussEnd - Date.now(); if (el) el.textContent = fmt(Math.max(0, left)); if (left <= 0) { clearInterval(discussTimer); buzz([300, 100, 300]); ctx.toast('Tempo de conversa encerrado: hora de votar.'); } }, 500);
      autoNarrate();
    },
    on: {
      killers: (b) => { setup.killers = Math.max(1, setup.killers + +b.dataset.d); ctx.rerender(); },
      start: () => startMatch(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      master: () => { ui.master = true; ctx.rerender(); },
      closemaster: () => { ui.master = false; ctx.rerender(); },
      peekrole: () => { ui.peek = true; ctx.rerender(); },
      hiderole: () => { ui.peek = false; m.act(C.revealed); },
      nightgo: () => { ui.nightIntro = false; ctx.rerender(); },
      target: (b) => { ui.pending = +b.dataset.i; ctx.rerender(); },
      canceltarget: () => { ui.pending = null; ctx.rerender(); },
      confirmtarget: () => {
        const role = C.currentStep(m.state).role, t = ui.pending; ui.pending = null;
        if (m.act(C.nightAction, t)) {
          if (role === 'detetive') ui.secretAck = false; else if (auto()) ui.handback = true;
          if (auto()) speak(CALL[role][2], { force: true });
          ctx.rerender();
        }
      },
      secretok: () => { ui.secretAck = true; if (auto()) ui.handback = true; ctx.rerender(); },
      handbackok: () => { ui.handback = false; ctx.rerender(); },
      dummy: () => m.act(C.skipStep),
      today: () => { ui.counts = {}; m.act(C.toDay); },
      disc: (b) => { ui.discussEnd = Date.now() + +b.dataset.m * 60_000; ctx.rerender(); },
      discstop: () => { ui.discussEnd = null; ctx.rerender(); },
      cnt: (b) => { const i = +b.dataset.i; ui.counts[i] = Math.max(0, (ui.counts[i] ?? 0) + +b.dataset.d); ctx.rerender(); },
      apurar: () => { if (m.act(C.voteCounts, ui.counts)) { ui.counts = {}; ui.discussEnd = null; } },
      tonight: () => { ui.nightIntro = true; m.act(C.toNight); },
      rematch: () => { const s = m.state; startMatch(s.players, s.cfg); },
      newsetup: () => { m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
    dispose() { clearTimeout(waitTimer); clearInterval(discussTimer); stopSpeaking(); document.body.classList.remove('night'); },
  };
  return view;
}
