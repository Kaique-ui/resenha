// Gera app/content/cidade-plus/papeis.json a partir das fichas de docs/PAPEIS_CIDADE.md (fonte única).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const md = readFileSync(join(root, 'docs/PAPEIS_CIDADE.md'), 'utf8');
const kit = Object.fromEntries([...md.matchAll(/^\|(role-\d+)\|\[[^\]]+\]\(#([^)]+)\)/gm)].map((m) => [m[2], m[1]]));
const clean = (s) => (s ?? '').trim().replace(/\.$/, '').replace(/^—$/, '');
const papeis = md.split(/^### /m).slice(1).map((block) => {
  const id = block.split('\n')[0].trim();
  const h = block.match(/^\*\*(.+?)\*\* · (\w+) · complexidade (\d) · (\w+) · prioridade (\S+)/m);
  if (!h) throw new Error(`cabeçalho inválido: ${id}`);
  const alvo = block.match(/^- \*\*Alvo\*\* (.+?) · \*\*Usos\*\* (.+)$/m);
  const regra = block.match(/^- \*\*(?:Regra|Vitória) e conflitos\*\* — (.+)$/m);
  const narr = block.match(/^- \*\*Narração pública\*\* — (.*?)\. \*\*Privada\*\* — (.*)$/m);
  const cls = block.match(/^- \*\*(família|avançado|experimental|descartar)\*\* — (.+)$/m);
  if (!alvo || !regra || !narr || !cls) throw new Error(`ficha incompleta: ${id}`);
  const prio = h[5] === '-' ? null : h[5].split('/').map(Number);
  return {
    id, kit: kit[id] ?? null, nome: h[1], faccao: h[2], complexidade: +h[3], momento: h[4], prioridade: prio,
    alvo: clean(alvo[1]), usos: clean(alvo[2]), regra: regra[1].trim(), vitoria: /^- \*\*Vitória/m.test(block),
    narracaoPublica: clean(narr[1]), narracaoPrivada: clean(narr[2]), classe: cls[1], motivo: cls[2].trim(),
    atacante: h[2] === 'hostil' && (prio ?? []).includes(30) && h[4] !== 'passivo',
  };
});
if (papeis.length !== 60) throw new Error(`esperava 60 fichas, achei ${papeis.length}`);
mkdirSync(join(root, 'app/content/cidade-plus'), { recursive: true });
writeFileSync(join(root, 'app/content/cidade-plus/papeis.json'), JSON.stringify({ pacote: 'papeis-cidade-plus', versao: 1, fonte: 'docs/PAPEIS_CIDADE.md', papeis }, null, 1) + '\n');
const by = (k) => papeis.reduce((a, p) => ((a[p[k]] = (a[p[k]] ?? 0) + 1), a), {});
console.log(papeis.length, 'papéis', by('classe'), by('faccao'), 'atacantes:', papeis.filter((p) => p.atacante).map((p) => p.id).join(','));
