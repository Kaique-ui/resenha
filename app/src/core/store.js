// Persistência local versionada (localStorage). Nada sai do aparelho.
const KEY = 'resenha:v1';
const CURRENT = 1;
const empty = () => ({ version: CURRENT, group: ['Ana', 'Beto', 'Caio', 'Duda'], settings: { voice: false, motion: true, vibrate: true }, matches: {}, used: {}, history: [] });

function migrate(data) {
  if (!data || typeof data !== 'object') return empty();
  // v0 (kit): só a turma em 'resenha-group'
  if (!data.version) data = { ...empty(), group: Array.isArray(data.group) ? data.group : empty().group };
  return { ...empty(), ...data, settings: { ...empty().settings, ...data.settings } };
}

let db;
export function load() {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = migrate(JSON.parse(raw));
    else {
      const legacy = JSON.parse(localStorage.getItem('resenha-group') || 'null');
      db = migrate(Array.isArray(legacy) && legacy.length >= 2 ? { group: legacy } : null);
    }
  } catch { db = empty(); }
  return db;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* cota cheia ou modo privado */ } }

export const getGroup = () => [...load().group];
export function setGroup(names) { load().group = names; save(); }
export const settings = () => load().settings;
export function setSetting(k, v) { load().settings[k] = v; save(); }

/** Partida em andamento: estado atual + pilha de desfazer (até 30). */
export const getMatch = (game) => load().matches[game] ?? null;
export function saveMatch(game, state, undo = []) { load().matches[game] = { state, undo: undo.slice(-30), savedAt: Date.now() }; save(); }
export function clearMatch(game) { delete load().matches[game]; save(); }

export const usedIds = (game) => load().used[game] ?? [];
export function addUsed(game, ids) { const u = new Set([...(load().used[game] ?? []), ...ids]); load().used[game] = [...u].slice(-2000); save(); }
export function resetUsed(game) { delete load().used[game]; save(); }

export function addHistory(entry) { load().history.unshift({ ...entry, at: Date.now() }); load().history = load().history.slice(0, 50); save(); }
export const getHistory = () => load().history;

export function wipe() { db = empty(); try { localStorage.removeItem(KEY); localStorage.removeItem('resenha-group'); } catch {} }
