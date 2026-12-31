// Catálogo: metadados de cada jogo e recomendação pura (testável) para o seletor "Qual jogo?".
// dupla: 0 = não serve para 2 · 1 = funciona com 2 · 2 = desenhado/ótimo para 2.
export const GAMES = [
  { id: 'pato', nome: 'Palpite de Pato', sub: 'Palpites cada vez maiores — conteste quem exagerou', pessoas: '2–10', min: 2, max: 10, tempo: '20 min', status: 'pronto', ref: 'Mecânica de referência: Nem a Pato!', idade: 10, minutos: 20, estilos: ['competitivo'], complexidade: 2, caos: 2, equipes: false, dupla: 1, load: () => import('../games/pato/view.js') },
  { id: 'quem', nome: 'Quem Sou Eu?', sub: 'Descubra quem você é fazendo perguntas de sim ou não', pessoas: '2–20', min: 2, max: 20, tempo: '15 min', status: 'pronto', idade: 6, minutos: 15, estilos: ['competitivo', 'cooperativo', 'equipes'], complexidade: 1, caos: 2, equipes: false, dupla: 1, load: () => import('../games/quem/view.js') },
  { id: 'cidade', nome: 'Cidade Dorme', sub: 'Assassinos, anjo e detetive: a cidade descobre a tempo?', pessoas: '4–30', min: 4, max: 30, tempo: '30 min', status: 'pronto', idade: 10, minutos: 30, estilos: ['deducao', 'equipes'], complexidade: 1, caos: 2, equipes: false, dupla: 0, load: () => import('../games/cidade/view.js') },
  { id: 'cidade-plus', nome: 'Cidade Dorme+', sub: '60 papéis em três facções, com narrador humano assistido', pessoas: '5–30', min: 5, max: 30, tempo: '40 min', status: 'pronto', idade: 12, minutos: 40, estilos: ['deducao', 'equipes'], complexidade: 3, caos: 3, equipes: false, dupla: 0, load: () => import('../games/cidade-plus/view.js') },
  { id: 'cidade-dia', nome: 'Cidade Não Dorme', sub: 'Variante em pesquisa — regra ainda não confirmada', pessoas: '—', status: 'pesquisa' },
  { id: 'impostor', nome: 'O Impostor', sub: 'Todos sabem a palavra, menos um. Quem está blefando?', pessoas: '3–20', min: 3, max: 20, tempo: '10 min', status: 'pronto', idade: 8, minutos: 10, estilos: ['deducao'], complexidade: 1, caos: 2, equipes: false, dupla: 0, load: () => import('../games/impostor/view.js') },
  { id: 'mimica', nome: 'Mimicando', sub: 'Mímica em equipes contra o relógio, com tabuleiro opcional', pessoas: '4–30', min: 4, max: 30, tempo: '25 min', status: 'pronto', idade: 6, minutos: 25, estilos: ['equipes', 'cooperativo'], complexidade: 1, caos: 3, equipes: true, dupla: 0, load: () => import('../games/mimica/view.js') },
  { id: 'noite', nome: 'Noite Única', sub: 'Uma noite só, sem narrador: troque cartas, deduza e vote', pessoas: '3–7', min: 3, max: 7, tempo: '10 min', status: 'pronto', ref: 'Mecânica de referência: One Night Ultimate Werewolf', idade: 10, minutos: 10, estilos: ['deducao', 'equipes'], complexidade: 2, caos: 2, equipes: false, dupla: 0, load: () => import('../games/noite/view.js') },
  { id: 'senha', nome: 'Senha Cruzada', sub: 'Uma palavra, um número: sua equipe acha as palavras certas na grade', pessoas: '2–20', min: 2, max: 20, tempo: '15 min', status: 'pronto', ref: 'Mecânica de referência: Codenames e Codenames Duet', idade: 10, minutos: 15, estilos: ['equipes', 'cooperativo'], complexidade: 2, caos: 1, equipes: false, dupla: 2, multi: true, load: () => import('../games/senha/view.js') },
  { id: 'onde', nome: 'Onde Estamos?', sub: 'Todos sabem o local, menos o espião', pessoas: '3–12', min: 3, max: 12, tempo: '10 min', status: 'pronto', ref: 'Mecânica de referência: Spyfall', idade: 10, minutos: 10, estilos: ['deducao'], complexidade: 1, caos: 2, equipes: false, dupla: 0, multi: true, load: () => import('../games/onde/view.js') },
  { id: 'unissono', nome: 'Uníssono', sub: 'Baixem as cartas em ordem sem dizer nada — um celular por pessoa', pessoas: '2–6', min: 2, max: 6, tempo: '20 min', status: 'pronto', ref: 'Mecânica de referência: The Mind', idade: 8, minutos: 20, estilos: ['cooperativo'], complexidade: 1, caos: 1, equipes: false, dupla: 2, multi: true, so_multi: true, load: () => import('../games/unissono/view.js') },
  { id: 'cofre', nome: 'Cofre', sub: 'Decifre o código de cores do adversário com o menor número de tentativas', pessoas: '1–20', min: 1, max: 20, tempo: '15 min', status: 'pronto', ref: 'Mecânica de referência: Mastermind', idade: 8, minutos: 15, estilos: ['competitivo', 'cooperativo'], complexidade: 2, caos: 1, equipes: false, dupla: 2, load: () => import('../games/cofre/view.js') },
  { id: 'frota', nome: 'Frota', sub: 'Esconda seus navios e afunde os do outro', pessoas: '2', min: 2, max: 2, tempo: '20 min', status: 'pronto', ref: 'Mecânica de referência: Batalha Naval', idade: 7, minutos: 20, estilos: ['competitivo'], complexidade: 1, caos: 1, equipes: false, dupla: 2, load: () => import('../games/frota/view.js') },
  { id: 'palavra', nome: 'Palavra Proibida', sub: 'Explique sem dizer as palavras vetadas', pessoas: '4+', status: 'planejado' },
  { id: 'bomba', nome: 'Bomba Relógio', sub: 'Responda e passe antes que exploda', pessoas: '3+', status: 'planejado' },
  { id: 'quiz', nome: 'Quiz da Família', sub: 'Perguntas sobre a própria turma', pessoas: '2+', status: 'planejado' },
];
export const ESTILOS = { competitivo: 'Competição', cooperativo: 'Cooperação', equipes: 'Equipes', deducao: 'Dedução e blefe' };

/**
 * filtros: { players, age (idade da pessoa mais nova), minutes, style, maxComplex 1–3, chaos 'calmo'|'medio'|'caos', teams 'sim'|'nao'|null }
 * Retorna { fit: [{ g, score, why[] }], out: [{ g, why }] } — internet nunca é requisito (todos funcionam offline).
 */
export function recommend(f, games = GAMES) {
  const fit = [], out = [];
  for (const g of games.filter((x) => x.status === 'pronto')) {
    const why = [];
    if (f.players && (f.players < g.min || f.players > g.max)) { out.push({ g, why: `é para ${g.pessoas} pessoas` }); continue; }
    if (f.players === 2 && !g.dupla) { out.push({ g, why: 'não funciona bem com 2' }); continue; }
    if (f.age && f.age < g.idade) { out.push({ g, why: `a partir de ${g.idade} anos` }); continue; }
    if (f.minutes && g.minutos > f.minutes * 1.5) { out.push({ g, why: `leva cerca de ${g.minutos} min` }); continue; }
    if (f.maxComplex && g.complexidade > f.maxComplex) { out.push({ g, why: 'mais complexo que o pedido' }); continue; }
    if (f.teams === 'sim' && !g.estilos.includes('equipes') && !g.equipes) { out.push({ g, why: 'não é em equipes' }); continue; }
    if (f.teams === 'nao' && g.equipes) { out.push({ g, why: 'exige equipes' }); continue; }
    let score = 10;
    if (f.style) { if (g.estilos.includes(f.style)) { score += 6; why.push(ESTILOS[f.style].toLowerCase()); } else score -= 4; }
    if (f.chaos) { const want = { calmo: 1, medio: 2, caos: 3 }[f.chaos]; score -= 2 * Math.abs(g.caos - want); if (g.caos === want) why.push(f.chaos === 'caos' ? 'bem agitado' : f.chaos === 'calmo' ? 'tranquilo' : 'agitação na medida'); }
    if (f.minutes && g.minutos <= f.minutes) { score += 2; why.push(`cabe em ${f.minutes} min`); }
    if (f.players === 2 && g.dupla === 2) { score += 5; why.push('ótimo a dois'); }
    if (f.players && f.players >= 8 && g.max >= 20) { score += 2; why.push('aguenta grupo grande'); }
    if (g.so_multi) why.push('um celular por pessoa');
    else if (g.multi) why.push('aceita vários celulares');
    fit.push({ g, score, why });
  }
  fit.sort((a, b) => b.score - a.score || a.g.minutos - b.g.minutos);
  return { fit, out };
}
