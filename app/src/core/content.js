// Carrega pacotes de conteúdo listados em content/index.json (gerado por scripts/validate-content.mjs --write).
const cache = {};
export async function loadPack(game) {
  if (cache[game]) return cache[game];
  const idx = await (await fetch('content/index.json')).json();
  const files = idx[game] ?? [];
  const packs = await Promise.all(files.map(async (f) => (await fetch(`content/${game}/${f}`)).json()));
  const items = packs.flatMap((p) => p.cartas ?? p.identidades ?? []);
  if (!items.length) throw new Error('pacote vazio');
  return (cache[game] = items);
}
