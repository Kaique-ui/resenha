#!/usr/bin/env node
// Valida os pacotes de conteúdo contra docs/CONTRATOS.md. Sai com código 1 se houver erro.
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'content');
export const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const AREAS = new Set('animais cinema musica brasil gastronomia ciencia esportes mundo espaco tecnologia historia arquitetura cotidiano geografia curiosidades matematica'.split(' '));
const FAIXAS = new Set(['livre', '10+', '14+']);
const CATS = new Set('animais objetos comidas personagens profissoes lugares pessoas cultura-pop esportes acoes'.split(' '));

function packs(dir) {
  try { return readdirSync(join(root, dir)).filter((f) => f.endsWith('.json')).sort().map((f) => ({ file: `${dir}/${f}`, data: JSON.parse(readFileSync(join(root, dir, f), 'utf8')) })); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
}

export function validatePato(list = packs('pato')) {
  const errs = [], ids = new Set(), texts = new Set(); let cards = 0, revisadas = 0;
  for (const { file, data } of list) {
    if (!Array.isArray(data.cartas)) { errs.push(`${file}: sem "cartas"`); continue; }
    for (const c of data.cartas) {
      const at = `${file}#${c.id}`; cards++; if (c.status === 'revisado') revisadas++;
      if (!/^pato-\d{4}$/.test(c.id ?? '')) errs.push(`${at}: id inválido`);
      if (ids.has(c.id)) errs.push(`${at}: id duplicado`); ids.add(c.id);
      if (!c.tema?.trim()) errs.push(`${at}: sem tema`);
      if (!AREAS.has(c.area)) errs.push(`${at}: área inválida ${c.area}`);
      if (![1, 2, 3].includes(c.pontos)) errs.push(`${at}: pontos inválidos`);
      if (!['rascunho', 'revisado', 'descartado'].includes(c.status)) errs.push(`${at}: status inválido`);
      if (!Array.isArray(c.perguntas) || c.perguntas.length !== 6) { errs.push(`${at}: precisa de 6 perguntas`); continue; }
      c.perguntas.forEach((q, i) => {
        const qa = `${at}/${i + 1}`;
        if (q.id !== `${c.id}-${i + 1}`) errs.push(`${qa}: id deve ser ${c.id}-${i + 1}`);
        if (!q.texto?.trim().endsWith('?')) errs.push(`${qa}: texto deve terminar com "?"`);
        const t = norm(q.texto); if (texts.has(t)) errs.push(`${qa}: pergunta duplicada`); texts.add(t);
        if (!Number.isSafeInteger(q.resposta) || q.resposta < 0) errs.push(`${qa}: resposta deve ser inteiro >= 0`);
        if (!q.unidade?.trim()) errs.push(`${qa}: sem unidade`);
        if (!q.explicacao?.trim()) errs.push(`${qa}: sem explicação`);
        if (!q.fonte?.trim()) errs.push(`${qa}: sem fonte`);
        if (/^c[aá]lculo/i.test(q.fonte ?? '')) { if (q.url !== null) errs.push(`${qa}: cálculo usa url null`); }
        else if (!/^https:\/\/\S+$/.test(q.url ?? '')) errs.push(`${qa}: url https obrigatória`);
        if (!/^\d{4}(-\d{2})?$/.test(q.dataReferencia ?? '')) errs.push(`${qa}: dataReferencia AAAA ou AAAA-MM`);
        if (!FAIXAS.has(q.faixaEtaria)) errs.push(`${qa}: faixaEtaria inválida`);
        if (![1, 2, 3].includes(q.dificuldade)) errs.push(`${qa}: dificuldade 1-3`);
      });
    }
  }
  return { errs, cards, revisadas };
}

export function validateQuem(list = packs('quem')) {
  const errs = [], ids = new Set(), names = new Set(); let total = 0;
  for (const { file, data } of list) {
    if (!Array.isArray(data.identidades)) { errs.push(`${file}: sem "identidades"`); continue; }
    for (const x of data.identidades) {
      const at = `${file}#${x.id}`; total++;
      if (!/^quem-\d{4}$/.test(x.id ?? '')) errs.push(`${at}: id inválido`);
      if (ids.has(x.id)) errs.push(`${at}: id duplicado`); ids.add(x.id);
      const n = norm(x.nome ?? ''); if (!n) errs.push(`${at}: sem nome`);
      if (names.has(n)) errs.push(`${at}: nome duplicado "${x.nome}"`); names.add(n);
      if (!CATS.has(x.categoria)) errs.push(`${at}: categoria inválida ${x.categoria}`);
      if (!Array.isArray(x.aliases)) errs.push(`${at}: aliases deve ser lista`);
      if (!x.descricao?.trim()) errs.push(`${at}: sem descrição`);
      if (!Array.isArray(x.pistas) || x.pistas.length !== 3) errs.push(`${at}: 3 pistas`);
      else {
        const forbidden = [x.nome, ...(x.aliases || [])].map(norm).filter((w) => w.length > 2);
        x.pistas.forEach((p, i) => { const np = ` ${norm(p)} `; if (forbidden.some((w) => np.includes(` ${w} `))) errs.push(`${at}: pista ${i + 1} revela o nome`); });
      }
      if (!FAIXAS.has(x.faixaEtaria)) errs.push(`${at}: faixaEtaria inválida`);
      if (![1, 2, 3].includes(x.dificuldade)) errs.push(`${at}: dificuldade 1-3`);
    }
  }
  return { errs, total };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const p = validatePato(), q = validateQuem();
  for (const e of [...p.errs, ...q.errs]) console.error('✗', e);
  console.log(`Pato: ${p.cards} cartas (${p.revisadas} revisadas) · Quem Sou Eu: ${q.total} identidades · erros: ${p.errs.length + q.errs.length}`);
  if (process.argv.includes('--write')) {
    const { writeFileSync } = await import('node:fs');
    const ls = (d) => { try { return readdirSync(join(root, d)).filter((f) => f.endsWith('.json')).sort(); } catch { return []; } };
    writeFileSync(join(root, 'index.json'), JSON.stringify({ pato: ls('pato'), quem: ls('quem') }, null, 2) + '\n');
    console.log('content/index.json atualizado');
  }
  process.exit(p.errs.length + q.errs.length ? 1 : 0);
}
