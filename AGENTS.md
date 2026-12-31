# AGENTS.md — instruções compartilhadas (Claude Code + Codex)

Projeto: **Resenha!** — caixa de jogos presenciais para a família, um celular conduz a partida.
Retome sempre por: `docs/STATUS.md` → `docs/HANDOFF.md` → missão em `missions/` → doc específico.

## Papéis
- **Claude Code (coordenação)**: produto, game design, direção visual, contratos (`docs/CONTRATOS.md`), motores prioritários, UI, integração, commits na `main`.
- **Codex (executor/auditor)**: missões `missions/NNN-*.md` — conteúdo em lote, revisão independente de regras, testes adversariais. Trabalha **somente** na branch/worktree indicada na missão e só nos arquivos permitidos.
- Nunca dois agentes nos mesmos arquivos. Paralelismo ⇒ `git worktree` em `../resenha-wt/<missao>` com branch `codex/<missao>`.
- Integração na `main` só com `npm test` verde e diff revisado. Resultado de cada missão vai para `reports/NNN-*.md`.

## Mapa
```
app/                 SITE ESTÁTICO (é isso que é publicado). Sem build.
  index.html
  src/core/          rng, store (persistência versionada), timer (deadline), speech, wakelock, dom
  src/games/<id>/    engine.js (puro, sem DOM, sem Math.random) + view.js (DOM)
  src/ui/            app.js (roteador, catálogo, turma), componentes
  content/<id>/      pacotes JSON de conteúdo (schema em docs/CONTRATOS.md)
  assets/            SVG originais
tests/unit/          node:test — motores, conteúdo, invariantes, simulações
tests/e2e/           Playwright (Chromium + WebKit), viewports 320–430
scripts/             validate-content.mjs, serve.mjs
docs/                STATUS, HANDOFF, CONTRATOS, REGRAS_E_FONTES, MATRIZ_JOGOS, adr/
missions/ reports/   delegação e resultados
```

## Regras de trabalho
- Comandos: `npm test` (unit + conteúdo), `npm run e2e`, `npm run serve` (http://localhost:8080).
- Node 24: `export PATH=$HOME/Documents/Desenvolvimento/node/bin:$PATH`.
- Motores: funções puras sobre estado serializável (JSON). Aleatoriedade **somente** via `src/core/rng.js` com semente no estado.
- Não inventar regras: lacunas vão para `docs/REGRAS_E_FONTES.md` (seção Decisões [D] / Pendências [P]).
- Não copiar cartas, perguntas, textos de manual, arte ou marca de jogos comerciais. Conteúdo é original.
- Perguntas do Palpite de Pato: fato estável, com fonte e URL verificáveis; na dúvida, descarte.
- Sem dependências de runtime, sem fontes/CDN remotas, sem telemetria. Dependência de dev só se necessária (Playwright).
- Nada pago. Nenhum segredo no repositório. `gitleaks detect` antes de commit/push.
- Notebook com 5,6 GiB: não rode Playwright e vários agentes pesados ao mesmo tempo.
