import * as P from './engine.js';
import { freshSeed } from '../../core/rng.js';
import { esc, fmt, list, plural } from '../../core/dom.js';
import { speak, buzz, reducedMotion } from '../../core/platform.js';
import { loadPack } from '../../core/content.js';
import { controller } from '../../ui/match.js';
import { playerPicker, bindPicker, segmented, toggle, hold } from '../../ui/components.js';

const MOD_INFO = {
  pontos: ['Pontos de Pato', 'No fim, perde quem soma mais <b>pontos</b> nas cartas (não a quantidade). Empate: mais cartas perde.'],
  aposta: ['Quer Apostar?', 'Ao ser contestado, você pode propor aposta. Quem contestou mantém (o perdedor leva esta carta <b>e a próxima do monte</b>) ou recua e dá um palpite maior.'],
  dobrei: ['Dobrei!', 'Palpite de pelo menos o <b>dobro</b> do anterior ganha um bônus que cancela 1 ponto no fim — perdido se esse palpite for contestado e passar da resposta.'],
  mosca: ['Na Mosca!', 'Em vez de contestar, aposte que o último palpite é <b>exatamente</b> a resposta. Acertou: ninguém leva a carta. Errou: você leva o monte inteiro e perde na hora.'],
};

export function create(ctx, game) {
  const m = controller('pato', ctx);
  let deck = null, deckErr = null;
  const setup = { players: ctx.group.slice(0, 10), rounds: 10, mode: 'assistido', starter: 'sortear', modules: { pontos: false, aposta: false, dobrei: false, mosca: false } };
  let flipped = false, showCollections = false;

  loadPack('pato').then((cards) => { deck = cards; ctx.rerender(); }).catch((e) => { deckErr = e.message; ctx.rerender(); });

  const name = (i) => esc(m.state.players[i]);
  const usable = () => (deck ?? []).filter((c) => c.status !== 'descartado');
  const reviewed = () => (deck ?? []).filter((c) => c.status === 'revisado');

  function setupScreen() {
    const n = setup.players.length, ok = n >= 2 && n <= 10;
    const cards = usable();
    return `<div class="stack">
      <div class="row"><a class="back" href="#/jogo/pato">‹ Regras</a><span class="pill">Preparar partida</span></div>
      <h1>Palpite de Pato</h1>
      ${playerPicker(ctx.group, setup.players, game)}
      ${segmented('rounds', [[10, '10 rodadas', 'padrão'], [5, '5 rodadas', 'rápida'], [15, '15 rodadas', 'longa']], setup.rounds, 'Duração')}
      ${segmented('starter', [['sortear', 'Sortear quem começa'], ...setup.players.map((p) => [p, p])], setup.starter, 'Quem começa')}
      ${segmented('mode', [['assistido', 'Assistido', 'registra cada palpite'], ['mesa', 'Mesa', 'só o último palpite e quem contestou']], setup.mode, 'Registro dos palpites')}
      <fieldset class="panel stack"><legend>Módulos avançados <span class="muted">(opcionais, combináveis)</span></legend>
        ${Object.entries(MOD_INFO).map(([k, [t, d]]) => toggle(`mod-${k}`, setup.modules[k], t, d)).join('')}
        ${setup.mode === 'mesa' && setup.modules.dobrei ? '<p class="notice">Com o Dobrei! ligado, cada palpite precisa ser registrado: a partida usará o modo Assistido.</p>' : ''}
      </fieldset>
      <div class="notice">${deck ? `Baralho: ${plural(cards.length, 'carta', 'cartas')} de seis perguntas${reviewed().length < cards.length ? ` — <b>${cards.length - reviewed().length} ainda em revisão de fontes</b>; a fonte aparece no verso de cada pergunta` : ''}.` : deckErr ? `Não consegui carregar o baralho: ${esc(deckErr)}` : 'Carregando baralho…'}</div>
      <p class="error" role="alert">${ok ? '' : 'Escolha de 2 a 10 pessoas.'}</p>
      <button class="btn wide big" data-act="start" ${ok && deck ? '' : 'disabled'}>Embaralhar e começar</button></div>`;
  }

  function scoreboard(s) {
    const st = P.standings(s);
    return `<details class="panel" ${showCollections ? 'open' : ''} data-toggle-coll><summary><h3>Cartas de cada um</h3></summary>
      <ul class="scores">${st.map((x) => `<li${s.turn === x.i && s.phase === 'bid' ? ' class="now"' : ''}><span class="grow">${esc(x.name)}</span>
        <span class="minis" aria-label="${plural(x.cards, 'carta', 'cartas')}">${s.collections[x.i].map((id) => `<i class="mini p${s.cards[id].pontos}" title="${esc(s.cards[id].tema)}"></i>`).join('')}</span>
        <b>${x.cards}</b><small class="muted">${s.modules.pontos || x.cards ? `${x.points} pts` : ''}${s.modules.dobrei && x.dobrei ? ` · −${x.dobrei}` : ''}</small></li>`).join('')}</ul>
      ${st.some((x) => x.cards) ? `<p class="muted small">Temas: ${st.filter((x) => x.cards).map((x) => `${esc(x.name)} — ${s.collections[x.i].map((id) => esc(s.cards[id].tema)).join(', ')}`).join(' · ')}</p>` : ''}</details>`;
  }

  function header(s) {
    return `<div class="row"><button class="back" data-act="leave">‹ Sair</button>
      <span class="pill">Rodada ${s.round}/${s.rounds} · monte ${s.monte.length}</span>
      <button class="icon" data-act="undo" ${m.canUndo() ? '' : 'disabled'} aria-label="Desfazer última ação">↶</button></div>`;
  }

  function chooseScreen(s) {
    const c = P.currentCard(s);
    return `${header(s)}
      <div class="pile" aria-hidden="true"><i></i><i></i></div>
      <article class="patocard front">
        <div class="cardtop"><span class="eyebrow">Carta de tema</span><span class="pts">${c.pontos} ${c.pontos === 1 ? 'ponto' : 'pontos'}</span></div>
        <h2>${esc(c.tema)}</h2>
        <p class="center small">${name(s.starter)}, escolha um número de 1 a 6.</p>
        <div class="questions">${c.perguntas.map((q, i) => `<button class="question" data-act="choose" data-i="${i}"><strong>${i + 1}</strong><span>${esc(q.texto)}</span></button>`).join('')}</div>
      </article>${scoreboard(s)}`;
  }

  function questionBlock(s) {
    const c = P.currentCard(s), q = P.currentQuestion(s);
    return `<article class="patocard front compact"><div class="cardtop"><span class="eyebrow">${esc(c.tema)} · pergunta ${s.selected + 1}</span><span class="pts">${c.pontos} pts</span></div>
      <h2 class="q">${esc(q.texto)}</h2><button class="btn ghost small" data-act="read">🔊 Ler em voz alta</button></article>`;
  }

  function bidScreen(s) {
    const last = P.lastBid(s);
    const history = s.bids.length ? `<ol class="bids">${s.bids.map((b) => `<li><span>${esc(s.players[b.player])}</span><b>${fmt(b.value)}</b>${b.dobrei ? '<em class="dob">Dobrei!</em>' : ''}</li>`).join('')}</ol>` : '';
    if (s.mode === 'mesa' && !s.bids.length) return mesaEntry(s);
    return `${header(s)}${questionBlock(s)}
      <section class="panel stack bidpanel">
        <div class="lastbid"><span class="muted">${last ? `Último palpite · ${name(last.player)}` : 'Ninguém palpitou ainda'}</span><div class="bignum">${last ? fmt(last.value) : '?'}</div></div>
        ${history}
        <div class="turn">Vez de <b>${name(s.turn)}</b>${s.mustBid ? ' — recuou da aposta, precisa aumentar' : ''}</div>
        <form class="bidform" data-act="bid"><label class="field"><span class="sr">Palpite de ${name(s.turn)}</span>
          <input id="bidv" inputmode="numeric" pattern="[0-9]*" autocomplete="off" enterkeyhint="go" placeholder="${last ? `mais que ${fmt(last.value)}` : 'primeiro palpite'}" aria-describedby="bidhelp"></label>
          <button class="btn">Palpitar</button></form>
        <p id="bidhelp" class="muted small">Só números inteiros. Igual ao anterior não vale.</p>
        <div class="contest">
          <button class="btn orange big" data-act="nem" ${last && !s.mustBid ? '' : 'disabled'}>NEM A PATO!<small>${name(s.turn)} contesta</small></button>
          ${s.modules.mosca ? `<button class="btn plum" data-act="mosca" ${last && !s.mustBid ? '' : 'disabled'}>NA MOSCA!<small>exatamente ${last ? fmt(last.value) : '…'}</small></button>` : ''}
        </div></section>${scoreboard(s)}`;
  }

  function mesaEntry(s) {
    const opts = s.players.map((p, i) => `<option value="${i}">${esc(p)}</option>`).join('');
    return `${header(s)}${questionBlock(s)}
      <form class="panel stack" data-act="mesa">
        <p>Joguem falando, em ordem a partir de <b>${name(s.starter)}</b>. Quando alguém disser <b>“Nem a Pato!”</b>, registre:</p>
        <label class="field">Último palpite<input name="value" inputmode="numeric" pattern="[0-9]*" required autocomplete="off"></label>
        <label class="field">Quem disse esse palpite<select name="bidder">${opts}</select></label>
        <label class="field">Quem contestou<select name="challenger"><option value="">Próxima pessoa na ordem</option>${opts}</select></label>
        ${s.modules.mosca ? '<label class="switch"><input type="checkbox" name="mosca"><span><b>Foi um “Na Mosca!”</b></span></label>' : ''}
        <button class="btn orange big">Virar a carta</button></form>${scoreboard(s)}`;
  }

  function betOffer(s) {
    const c = s.challenge;
    return `${header(s)}${questionBlock(s)}<section class="panel stack center">
      <div class="eyebrow">Quer apostar?</div><h2>${name(c.challenger)} contestou o palpite ${fmt(c.value)} de ${name(c.bidder)}.</h2>
      <p>${name(c.bidder)}, quer propor a aposta? Se ${name(c.challenger)} mantiver, quem perder leva <b>esta carta e a próxima do monte</b>.</p>
      <button class="btn big" data-act="offer">Propor “Quer apostar?”</button>
      <button class="btn secondary" data-act="nooffer">Não, virar a carta</button></section>`;
  }
  function betChoice(s) {
    const c = s.challenge;
    return `${header(s)}${questionBlock(s)}<section class="panel stack center">
      <div class="eyebrow">Aposta proposta</div><h2>${name(c.challenger)}, mantém a contestação?</h2>
      <p>Mantendo, quem perder leva 2 cartas. Recuando, você precisa dar um palpite maior que ${fmt(c.value)}.</p>
      <button class="btn orange big" data-act="keep">Mantenho!</button>
      <button class="btn secondary" data-act="withdraw">Recuo e aumento o palpite</button></section>`;
  }

  function revealScreen(s) {
    const r = s.result, c = s.cards[r.cardId], q = c.perguntas[r.question];
    const who = r.receivers.map((i) => s.players[i]);
    let headline, detail;
    if (r.outcome === 'mosca-acerto') { headline = 'Na mosca! Ninguém leva a carta.'; detail = `${name(r.challenger)} cravou: o palpite de ${name(r.bidder)} era exato.`; }
    else if (r.outcome === 'mosca-erro') { headline = `${esc(who[0])} errou o Na Mosca!`; detail = `Leva o monte inteiro (${plural(r.taken.length, 'carta', 'cartas')}) e a partida acaba.`; }
    else {
      headline = `${esc(who[0])} leva ${r.taken.length > 1 ? 'as cartas' : 'a carta'}!`;
      detail = r.outcome === 'palpite-alto' ? `O palpite ${fmt(r.value)} passou da resposta.` : r.exact ? `O palpite ${fmt(r.value)} era exatamente a resposta — contestar não compensou.` : `O palpite ${fmt(r.value)} não passou da resposta.`;
      if (r.bet) detail += r.betShort ? ' Aposta mantida, mas o monte acabou: só esta carta.' : ' Aposta mantida: leva também a próxima do monte.';
    }
    const dob = r.dobreiGanhos.length ? `<p class="dobline">Dobrei! confirmado para ${esc(list(r.dobreiGanhos.map((i) => s.players[i])))}.</p>` : '';
    const lost = r.dobreiPerdido !== undefined ? `<p class="muted">${name(r.dobreiPerdido)} perdeu o bônus Dobrei! desse palpite.</p>` : '';
    return `${header(s)}
      <div class="flipwrap"><div class="flip ${flipped || reducedMotion() ? 'on' : ''}">
        <article class="patocard front face">${'<h2 class="q">' + esc(q.texto) + '</h2>'}</article>
        <article class="patocard back face"><span class="eyebrow">Verso · ${esc(c.tema)}</span><h3 class="q small">${esc(q.texto)}</h3>
          <div class="answer">${fmt(q.resposta)}</div><div class="unit">${esc(q.unidade)}</div>
          ${q.explicacao ? `<p class="small">${esc(q.explicacao)}</p>` : ''}
          ${q.fonte ? `<p class="source">Fonte: ${q.url ? `<a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.fonte)}</a>` : esc(q.fonte)}</p>` : ''}</article>
      </div></div>
      <section class="result ${r.outcome}"><h2>${headline}</h2><p>${detail}</p>${dob}${lost}
        ${s.end ? '' : `<p class="muted">${name(s.starter)} começa a próxima rodada.</p>`}</section>
      <button class="btn wide big" data-act="next">${s.end || s.round >= s.rounds ? 'Ver o Pato da Mesa' : 'Próxima carta'}</button>${scoreboard(s)}`;
  }

  function endScreen(s) {
    const losers = s.end.losers.map((i) => s.players[i]);
    const st = P.standings(s).sort((a, b) => s.modules.pontos ? b.net - a.net || b.cards - a.cards : b.cards - a.cards || b.net - a.net);
    const reason = s.end.reason === 'mosca' ? 'Um Na Mosca! errado encerrou a partida.' : s.end.reason === 'monte-vazio' ? 'O monte acabou antes das rodadas previstas.' : '';
    const rounds = s.history.filter((h) => h.cardId);
    return `<div class="stack">
      <div class="endhero"><img src="assets/pato.svg" alt="" width="300" height="200"><div class="eyebrow">Fim de partida</div>
      <h1>${losers.length > 1 ? 'Patos da Mesa' : 'Pato da Mesa'}: ${esc(list(losers))}</h1>
      <p>${reason} ${losers.length > 1 ? 'Empate persistente: todos os empatados perdem.' : ''} Todo o resto da mesa vence!</p></div>
      <div class="panel"><h3>Placar final</h3><table class="table"><thead><tr><th>Pessoa</th><th>Cartas</th><th>Pontos</th>${s.modules.dobrei ? '<th>Dobrei!</th>' : ''}</tr></thead>
      <tbody>${st.map((x) => `<tr class="${s.end.losers.includes(x.i) ? 'loser' : ''}"><td>${esc(x.name)}</td><td>${x.cards}</td><td>${x.points}</td>${s.modules.dobrei ? `<td>−${x.dobrei} → ${x.net}</td>` : ''}</tr>`).join('')}</tbody></table>
      <p class="muted small">Critério: ${s.modules.pontos ? 'mais pontos (após Dobrei!), depois mais cartas' : 'mais cartas, depois mais pontos'}.</p></div>
      <details class="panel"><summary><h3>Retrospectiva</h3></summary><ol class="retro">${rounds.map((h) => `<li><b>${esc(h.tema)}</b> — resposta ${fmt(h.answer)}, palpite ${fmt(h.value)}. ${h.receivers.length ? `${esc(list(h.receivers.map((i) => s.players[i])))} levou.` : 'Ninguém levou.'}</li>`).join('')}</ol></details>
      <button class="btn wide big" data-act="rematch">Revanche com a mesma turma</button>
      <button class="btn secondary wide" data-act="newsetup">Mudar configurações</button>
      <a class="btn ghost wide" href="#/" data-act="home">Voltar aos jogos</a></div>`;
  }

  function start(from = setup) {
    const modules = { ...from.modules };
    const mode = from.mode === 'mesa' && modules.dobrei ? 'assistido' : from.mode;
    const players = from.players;
    const starter = from.starter === 'sortear' || !players.includes(from.starter) ? null : players.indexOf(from.starter);
    const seed = freshSeed();
    m.start(P.setup({ players, rounds: from.rounds, mode, modules, starter }, usable(), seed));
    ctx.store.addHistory({ game: 'pato', players });
    flipped = false;
    speakTurn();
  }
  function speakTurn() {
    const s = m.state; if (s?.phase === 'choose') speak(`${s.players[s.starter]} escolhe a pergunta.`);
  }

  const view = {
    title: game.nome,
    keepScroll: false,
    render() {
      const s = m.state;
      if (!s) return setupScreen();
      document.body.classList.toggle('pato-end', s.phase === 'end');
      switch (s.phase) {
        case 'choose': return chooseScreen(s);
        case 'bid': return bidScreen(s);
        case 'bet-offer': return betOffer(s);
        case 'bet-choice': return betChoice(s);
        case 'reveal': return revealScreen(s);
        default: return endScreen(s);
      }
    },
    after() {
      const s = m.state;
      if (!s) {
        bindPicker(ctx.root, () => setup.players, (v) => { setup.players = v.filter((n) => ctx.group.includes(n)); ctx.rerender(); });
        ctx.root.querySelectorAll('input[type=radio]').forEach((i) => i.onchange = () => { setup[i.name] = i.name === 'rounds' ? +i.value : i.value; ctx.rerender(); });
        ctx.root.querySelectorAll('input[name^=mod-]').forEach((i) => i.onchange = () => { setup.modules[i.name.slice(4)] = i.checked; ctx.rerender(); });
        return;
      }
      ctx.root.querySelector('[data-toggle-coll]')?.addEventListener('toggle', (e) => { showCollections = e.target.open; });
      if (s.phase === 'bid') ctx.root.querySelector('#bidv')?.focus({ preventScroll: true });
      if (s.phase === 'reveal' && !flipped && !reducedMotion()) setTimeout(() => { flipped = true; ctx.root.querySelector('.flip')?.classList.add('on'); buzz([20, 40, 60]); }, 450);
    },
    on: {
      start: () => start(),
      leave: async () => { if (await ctx.confirm('Sair da partida? Ela fica salva para continuar depois.', { ok: 'Sair' })) ctx.go('#/'); },
      undo: () => { m.back(); flipped = true; },
      choose: (b) => { if (m.act(P.choose, +b.dataset.i)) speak(P.currentQuestion(m.state).texto); },
      read: () => speak(P.currentQuestion(m.state).texto, { force: true }),
      bid: (f) => {
        const raw = f.querySelector('#bidv').value.replace(/\D/g, '');
        if (!raw) return ctx.toast('Digite o palpite dito à mesa.', 'error');
        if (m.act(P.bid, Number(raw))) buzz(15);
      },
      mesa: (f) => {
        const fd = new FormData(f), value = Number(String(fd.get('value')).replace(/\D/g, ''));
        const bidder = +fd.get('bidder'), ch = fd.get('challenger');
        const prevState = m.state;
        if (!m.act(P.mesa, { bidder, value })) return;
        const ok = m.act(P.challenge, fd.get('mosca') ? 'mosca' : 'nem', ch === '' ? null : +ch);
        if (!ok) { m.state = prevState; m.undo.pop(); m.persist(); ctx.rerender(); } else { m.undo.splice(-1, 1); flipped = false; }
      },
      nem: () => { flipped = false; if (m.act(P.challenge, 'nem')) buzz(60); },
      mosca: () => { flipped = false; if (m.act(P.challenge, 'mosca')) buzz(60); },
      offer: () => m.act(P.offerBet, true),
      nooffer: () => { flipped = false; m.act(P.offerBet, false); },
      keep: () => { flipped = false; m.act(P.answerBet, true); },
      withdraw: () => m.act(P.answerBet, false),
      next: () => { flipped = false; if (m.act(P.next)) speakTurn(); },
      rematch: () => { const s = m.state; start({ players: s.players, rounds: s.rounds, mode: s.mode, modules: s.modules, starter: 'sortear' }); },
      newsetup: () => { const s = m.state; Object.assign(setup, { players: s.players, rounds: s.rounds, mode: s.mode, modules: { ...s.modules } }); m.clear(); ctx.rerender(); },
      home: () => { m.clear(); ctx.go('#/'); },
    },
    dispose() { document.body.classList.remove('pato-end'); },
  };
  return view;
}
