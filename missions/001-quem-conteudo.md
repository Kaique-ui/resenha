# Missão 001 — Conteúdo Quem Sou Eu? (lote 01)

Dono: Codex · Branch: `codex/m001-quem-conteudo` · Worktree: `../resenha-wt/m001`
Arquivos permitidos: `app/content/quem/*.json`, `reports/001-quem-conteudo.md`. Nada mais.

## Objetivo
Criar **400 identidades originais** em português do Brasil seguindo o schema da seção 2 de `docs/CONTRATOS.md`,
em 4 arquivos: `quem-lote-01a.json` … `quem-lote-01d.json` (100 cada; ids `quem-0001`…`quem-0400`).

Distribuição mínima: animais 70, objetos 70, comidas 60, profissoes 40, lugares 45 (cidades/países/pontos famosos e lugares cotidianos), personagens 35 (folclore brasileiro, contos de fadas e mitologia de domínio público, tipos genéricos como "Pirata", "Astronauta" vão em profissoes), esportes 30 (modalidades e objetos esportivos), pessoas 25 (figuras históricas consagradas, ex.: Santos Dumont, Tiradentes, Einstein — nada de pessoas vivas controversas), acoes 25 (verbos/ações para mímica: "Escovar os dentes").

## Qualidade
- Repertório brasileiro e de várias gerações; crianças de ~8 anos devem conhecer as de dificuldade 1.
- `pistas`: 3, da mais vaga à mais específica; nunca contém o nome nem aliases (o validador checa).
- `aliases`: grafias alternativas aceitas ("Celular" → ["Telefone celular", "Smartphone"]).
- `ambiguidade`: preencha quando houver confusão provável ("Rato" x "Camundongo").
- Sem termos ofensivos, sem marcas registradas como identidade, sem personagens protegidos por direitos autorais recentes.
- Nomes únicos globalmente (sem acento/caixa).

## Aceite
`node scripts/validate-content.mjs` sem erros. Commit na branch com mensagem `content(quem): lote 01 com 400 identidades`.
Relatório em `reports/001-quem-conteudo.md` com contagem por categoria/dificuldade e itens duvidosos.
