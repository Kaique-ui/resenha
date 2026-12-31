// Controlador de partida: estado atual, desfazer, persistência a cada ação e erros de regra amigáveis.
export function controller(gameId, ctx, { undoLimit = 12 } = {}) {
  const saved = ctx.store.getMatch(gameId);
  const m = {
    state: saved?.state ?? null,
    undo: saved?.undo ?? [],
    /** Aplica uma ação pura do motor. Retorna true se deu certo. */
    act(fn, ...args) {
      try {
        const next = fn(m.state, ...args);
        if (next === m.state) return true;
        m.undo.push(m.state); if (m.undo.length > undoLimit) m.undo.shift();
        m.state = next; m.persist(); ctx.rerender(); return true;
      } catch (e) {
        if (e?.name === 'RegraError') { ctx.toast(e.message, 'error'); return false; }
        throw e;
      }
    },
    /** Troca o estado sem registrar desfazer (ex.: tick de tempo). */
    set(next, { render = true } = {}) { m.state = next; m.persist(); if (render) ctx.rerender(); },
    start(state) { m.state = state; m.undo = []; m.persist(); ctx.rerender(); },
    canUndo: () => m.undo.length > 0,
    back() { if (!m.undo.length) return; m.state = m.undo.pop(); m.persist(); ctx.rerender(); },
    persist() { if (m.state) ctx.store.saveMatch(gameId, m.state, m.undo); },
    clear() { m.state = null; m.undo = []; ctx.store.clearMatch(gameId); },
  };
  return m;
}
