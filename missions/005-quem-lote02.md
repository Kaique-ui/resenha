# Missão 005 — Conteúdo Quem Sou Eu? (lote 02)

Dono: Codex · Branch: `codex/m005-quem-lote02` · Worktree: `../resenha-wt/m005`
Arquivos permitidos: `app/content/quem/*.json`, `reports/005-quem-lote02.md`. Nada mais.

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
Relatório em `reports/005-quem-lote02.md` com contagem por categoria/dificuldade e itens duvidosos.

## Ajustes do lote 02 (prevalecem sobre o texto acima)
- **400 novas identidades** `quem-0401`…`quem-0800` em `quem-lote-02a.json` … `quem-lote-02d.json`. Não repetir nenhum nome/alias do lote 01 (o validador checa nomes globais).
- Distribuição: animais 50, objetos 60, comidas 50, profissoes 40, lugares 50 (inclua capitais e pontos turísticos brasileiros), personagens 40 (folclore, contos, mitologia, figuras de festa popular), esportes 30, pessoas 30 (históricas brasileiras e mundiais consagradas), acoes 50 (verbos para mímica, úteis para crianças).
- Mais itens de dificuldade 3 (meta: ~25%) para adultos.
- Não tente commitar (git bloqueado no sandbox).
