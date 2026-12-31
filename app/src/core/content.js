// Carrega pacotes de conteúdo listados em content/index.json (gerado por scripts/validate-content.mjs --write).
const cache = {};
let indexP = null;
export async function loadPacks(game) {
  if (cache[game]) return cache[game];
  indexP ??= fetch('content/index.json').then((r) => r.json());
  const files = (await indexP)[game] ?? [];
  const packs = await Promise.all(files.map(async (f) => (await fetch(`content/${game}/${f}`)).json()));
  if (!packs.length) throw new Error('pacote vazio');
  return (cache[game] = packs);
}
/** Lista única de itens (cartas, identidades…) de todos os pacotes do jogo. */
export async function loadPack(game) {
  const items = (await loadPacks(game)).flatMap((p) => p.cartas ?? p.identidades ?? p.palavras ?? []);
  if (!items.length) throw new Error('pacote vazio');
  return items;
}
/** Campos agregados por nome (ex.: palavras + pares; cartas + desafios). */
export async function loadFields(game, fields) {
  const packs = await loadPacks(game);
  return Object.fromEntries(fields.map((f) => [f, packs.flatMap((p) => p[f] ?? [])]));
}
