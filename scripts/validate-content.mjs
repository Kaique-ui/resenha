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

export function validateImpostor(list = packs('impostor')) {
  const categorias = new Set('comidas objetos animais lugares profissoes cotidiano esportes festas natureza transporte brasil fantasia'.split(' '));
  const errs = [], nomes = new Set(), ids = new Set();
  const totais = { palavras: 0, pares: 0 };
  const normalizar = (s) => typeof s === 'string' ? norm(s) : '';
  for (const { file, data } of list) {
    for (const campo of ['palavras', 'pares']) {
      const itens = data?.[campo];
      if (!Array.isArray(itens)) {
        errs.push(`${file}: lista ${campo} ausente ou inválida`);
        continue;
      }
      const palavra = campo === 'palavras';
      for (const item of itens) {
        const x = item ?? {};
        const esperado = (palavra ? 'imp-' : 'par-') + String(++totais[campo]).padStart(4, '0');
        const at = `${file}:${esperado}`;
        if (x.id !== esperado || ids.has(x.id)) errs.push(`${at}: id inválido ou duplicado`);
        ids.add(x.id);
        if (!categorias.has(x.categoria)) errs.push(`${at}: categoria inválida`);
        if (!FAIXAS.has(x.faixaEtaria)) errs.push(`${at}: faixaEtaria inválida`);
        if (palavra) {
          const nome = normalizar(x.palavra);
          if (!nome || nomes.has(nome)) errs.push(`${at}: palavra vazia ou duplicada`);
          nomes.add(nome);
          if (![1, 2, 3].includes(x.dificuldade)) errs.push(`${at}: dificuldade 1-3`);
          if (x.ambiguidade !== null && !normalizar(x.ambiguidade)) errs.push(`${at}: ambiguidade inválida`);
        } else {
          const a = normalizar(x.a), b = normalizar(x.b);
          if (!a || !b || a === b) errs.push(`${at}: par vazio ou igual`);
        }
      }
    }
  }
  return { errs, ...totais };
}

export function validateMimica(list = packs('mimica')) {
  const errs = [], ids = new Set(), textos = new Set();
  const categorias = new Set('acoes animais profissoes objetos situacoes ditados filmes musicas esportes lugares'.split(' '));
  let total = 0, desafios = 0;
  for (const { file, data } of list) {
    if (typeof data?.pacote !== 'string' || !data.pacote.trim() || data.versao !== 1)
      errs.push(`${file}: pacote ou versão inválida`);
    for (const campo of ['cartas', 'desafios']) {
      const carta = campo === 'cartas';
      if (!Array.isArray(data?.[campo])) { errs.push(`${file}: falta lista de ${campo}`); continue; }
      for (const [i, item] of data[campo].entries()) {
        const x = item ?? {}, at = `${file}#${campo}[${i}]`;
        const formato = carta ? /^mim-\d{4}$/ : /^des-\d{3}$/;
        if (typeof x.id !== 'string' || !formato.test(x.id) || ids.has(x.id)) errs.push(`${at}: id inválido ou duplicado`);
        ids.add(x.id);
        const texto = typeof x.texto === 'string' && norm(x.texto);
        if (!texto || textos.has(texto)) errs.push(`${at}: texto vazio ou duplicado`);
        textos.add(texto);
        const chave = carta ? 'acessibilidade' : 'requer';
        const opcoes = carta ? ['sentado', 'sem-som-ok', 'uma-mao'] : ['dupla', 'de-pe'];
        const valores = x[chave];
        if (!Array.isArray(valores) || valores.some(v => !opcoes.includes(v)) || new Set(valores).size !== valores.length)
          errs.push(`${at}: valores inválidos em ${chave}`);
        if (!carta) { desafios++; continue; }
        total++;
        if (!categorias.has(x.categoria)) errs.push(`${at}: categoria inválida`);
        if (!FAIXAS.has(x.faixaEtaria)) errs.push(`${at}: faixaEtaria inválida`);
        if (![1, 2, 3].includes(x.pontos) || x.pontos !== x.dificuldade)
          errs.push(`${at}: pontos e dificuldade devem coincidir entre 1 e 3`);
      }
    }
  }
  return { errs, total, desafios };
}

export function validateSenha(list = packs('senha')) {
  const errs = [], seen = new Set(); let total = 0;
  for (const { file, data } of list) for (const x of data?.palavras ?? []) {
    total++; const at = `${file}:${x?.id}`, w = norm(x?.palavra ?? '');
    if (x?.id !== `sen-${String(total).padStart(4, '0')}`) errs.push(`${at}: id fora de sequência`);
    if (!w || seen.has(w)) errs.push(`${at}: palavra vazia ou duplicada`); seen.add(w);
    if (!/^[\p{L}-]{3,12}$/u.test(x?.palavra ?? '')) errs.push(`${at}: uma palavra de 3–12 letras`);
    if (!FAIXAS.has(x?.faixaEtaria)) errs.push(`${at}: faixaEtaria inválida`);
  }
  if (total && total < 25) errs.push('senha: menos de 25 palavras');
  return { errs, total };
}

export function validateOnde(list = packs('onde')) {
  const errs = [], seen = new Set(); let total = 0;
  const cats = new Set(['cotidiano', 'viagem', 'trabalho', 'lazer', 'fantasia', 'brasil']);
  for (const { file, data } of list) for (const x of data?.locais ?? []) {
    total++; const at = `${file}:${x?.id}`, n = norm(x?.nome ?? '');
    if (x?.id !== `loc-${String(total).padStart(3, '0')}`) errs.push(`${at}: id fora de sequência`);
    if (!n || seen.has(n)) errs.push(`${at}: local vazio ou duplicado`); seen.add(n);
    if (!cats.has(x?.categoria)) errs.push(`${at}: categoria inválida`);
    const f = (x?.funcoes ?? []).map(norm);
    if (f.length !== 8 || new Set(f).size !== 8 || f.some((v) => !v)) errs.push(`${at}: precisa de 8 funções distintas`);
    if (!FAIXAS.has(x?.faixaEtaria)) errs.push(`${at}: faixaEtaria inválida`);
  }
  return { errs, total };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const p = validatePato(), q = validateQuem(), imp = validateImpostor(), mim = validateMimica(), sen = validateSenha(), onde = validateOnde();
  const erros = [...p.errs, ...q.errs, ...imp.errs, ...mim.errs, ...sen.errs, ...onde.errs];
  for (const e of erros) console.error('✗', e);
  console.log(`Pato: ${p.cards} cartas (${p.revisadas} revisadas) · Quem Sou Eu: ${q.total} identidades · Impostor: ${imp.palavras} palavras e ${imp.pares} pares · Mimicando: ${mim.total} cartas e ${mim.desafios} desafios · Senha Cruzada: ${sen.total} palavras · Onde Estamos?: ${onde.total} locais · erros: ${erros.length}`);
  if (process.argv.includes('--write')) {
    const { writeFileSync } = await import('node:fs');
    const ls = (d) => { try { return readdirSync(join(root, d)).filter((f) => f.endsWith('.json')).sort(); } catch { return []; } };
    writeFileSync(join(root, 'index.json'), JSON.stringify(Object.fromEntries(['pato', 'quem', 'impostor', 'mimica', 'senha', 'onde'].map((g) => [g, ls(g)])), null, 2) + '\n');
    console.log('content/index.json atualizado');
  }
  process.exit(erros.length ? 1 : 0);
}
