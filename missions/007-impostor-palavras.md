# Missão 007 — O Impostor: 600 palavras + 150 pares do Infiltrado

Dono: Codex · Branch `codex/m007-impostor` · Worktree `../resenha-wt/m007`
Arquivos permitidos: `app/content/impostor/impostor-lote-01.json`, `reports/007-impostor-palavras.md`, e ampliar `scripts/validate-content.mjs` **apenas** com uma função `validateImpostor` exportada + chamada no bloco final (não mexa nas outras funções).

Leia `docs/CONTRATOS.md` seção 5. Base inicial: as 120 palavras de `kit-v2/src/party-content.js` (pode reaproveitar, recategorizando).
- **600 palavras** `imp-0001`…`imp-0600`, equilibradas entre as 12 categorias (mín. 35 cada). Mecânica: todos menos o impostor veem a palavra e dão uma pista oral cada; o impostor (sem palavra, às vezes só com a categoria) blefa. Boa palavra: concreta, conhecida por crianças de 8+ (dificuldade 1) ou adultos (2–3), com muitas pistas possíveis, sem homônimo confuso (se houver, preencha `ambiguidade`).
- **150 pares** `par-0001`…`par-0150` para o modo Infiltrado (palavras próximas: "Praia/Piscina", "Leão/Tigre").
- Sem marcas, sem termos ofensivos, sem pessoas reais.
- Validador: ids únicos e sequenciais, palavra única normalizada, categoria válida, faixa ∈ {livre,10+,14+}, dificuldade 1–3, par com a≠b.
Aceite: `node scripts/validate-content.mjs` sem erros; relatório com contagem por categoria e itens duvidosos. Não tente commitar.
