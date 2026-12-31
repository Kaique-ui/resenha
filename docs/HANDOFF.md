# HANDOFF — como retomar (Claude Code ou Codex)

1. Leia `AGENTS.md`, depois `docs/STATUS.md`, `docs/REGRAS_E_FONTES.md`, `docs/CONTRATOS.md`, `docs/MATRIZ_JOGOS.md`.
2. `export PATH=$HOME/Documents/Desenvolvimento/node/bin:$PATH && npm ci && npm test && npm run e2e` (Playwright fixado em 1.66.0 para usar os navegadores já baixados em `~/.cache/ms-playwright`).
3. Rodar localmente: `npm run serve` → http://localhost:8080 (abrir no celular na mesma rede exigiria expor porta — **não fazer sem autorização**).

## Fluxo Claude ↔ Codex usado neste ciclo
- Claude escreve a missão em `missions/NNN-*.md` (arquivos permitidos, aceite), cria `git worktree add ../resenha-wt/mNNN -b codex/mNNN-...` e roda `codex exec -s workspace-write -C <worktree> "..."` em segundo plano.
- O sandbox do Codex **não consegue commitar** (o índice git da worktree fica fora da área gravável). Claude valida, commita com `Co-Authored-By: Codex` e integra na `main`.
- Missões concluídas: 001 (400 identidades), 002 (40 cartas), 003 (auditoria Pato), 004 (50 cartas), 005 (400 identidades), 006 (auditoria Quem/Cidade), 007 (600 palavras + 150 pares do Impostor), 008 (pesquisa Mimicando + 600 cartas + 30 desafios), 009 (60 fichas de papéis + auditoria de licenças).
- Catálogo do Cidade Dorme+: editar **só** `docs/PAPEIS_CIDADE.md` e rodar `node scripts/build-papeis.mjs` (gera `app/content/cidade-plus/papeis.json`).

## Pendências que dependem do Kaique
- [P1] Folheto de regras da edição 2 de Nem a Pato! (foto) para homologar fidelidade.
- [P2] Dobrei! com palpite anterior 0: vale ou não?
- [P3] Como a família joga "Cidade Não Dorme"?
- Confirmar nome final ("Resenha!" e "Palpite de Pato" são provisórios).

## Próximo prompt de continuidade
> Continue a OPERAÇÃO RESENHA! no repositório `~/Projetos/resenha` (v0.2, 6 jogos). Leia AGENTS.md, docs/STATUS.md e docs/HANDOFF.md. Ciclo 3, em ordem: (1) auditoria independente do Codex dos motores novos (Impostor, Mimicando, Cidade Dorme+) com testes adversariais; (2) revisão de conteúdo: Codex audita palavras/cartas por ambiguidade e faixa etária, Claude amostra, e lotes 02 até 1.000 palavras do Impostor e 1.000 cartas do Mimicando; (3) Cidade Dorme+: após a família testar, automatizar em lote os 13 papéis "família" (resolução noturna por prioridade, log público/privado), narrador automático sem voz de segredos, ilustração por papel; (4) revisão de conteúdo do Pato; (5) acessibilidade com axe e teste em aparelho real; (6) conferir o site publicado após cada ciclo. Pendências: [P1] [P2] [P3] em docs/REGRAS_E_FONTES.md. Worktrees separadas, testes verdes antes de integrar, gitleaks antes de commit.
