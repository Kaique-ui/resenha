# HANDOFF — como retomar (Claude Code ou Codex)

1. Leia `AGENTS.md`, depois `docs/STATUS.md`, `docs/REGRAS_E_FONTES.md`, `docs/CONTRATOS.md`, `docs/MATRIZ_JOGOS.md`.
2. `export PATH=$HOME/Documents/Desenvolvimento/node/bin:$PATH && npm ci && npm test && npm run e2e` (Playwright fixado em 1.66.0 para usar os navegadores já baixados em `~/.cache/ms-playwright`).
3. Rodar localmente: `npm run serve` → http://localhost:8080 (abrir no celular na mesma rede exigiria expor porta — **não fazer sem autorização**).

## Fluxo Claude ↔ Codex usado neste ciclo
- Claude escreve a missão em `missions/NNN-*.md` (arquivos permitidos, aceite), cria `git worktree add ../resenha-wt/mNNN -b codex/mNNN-...` e roda `codex exec -s workspace-write -C <worktree> "..."` em segundo plano.
- O sandbox do Codex **não consegue commitar** (o índice git da worktree fica fora da área gravável). Claude valida, commita com `Co-Authored-By: Codex` e integra na `main`.
- Missões V3: 010 (pesquisa de 13 referências + noite única), 011 (500 palavras Senha + 80 locais), 012 (motores Cofre e Frota), 013 (auditoria adversarial: 27 defeitos, corrigidos), 014 (motor Noite Única).
- Missões concluídas: 001 (400 identidades), 002 (40 cartas), 003 (auditoria Pato), 004 (50 cartas), 005 (400 identidades), 006 (auditoria Quem/Cidade), 007 (600 palavras + 150 pares do Impostor), 008 (pesquisa Mimicando + 600 cartas + 30 desafios), 009 (60 fichas de papéis + auditoria de licenças).
- Catálogo do Cidade Dorme+: editar **só** `docs/PAPEIS_CIDADE.md` e rodar `node scripts/build-papeis.mjs` (gera `app/content/cidade-plus/papeis.json`).

## Pendências que dependem do Kaique
- [P1] Folheto de regras da edição 2 de Nem a Pato! (foto) para homologar fidelidade.
- [P2] Dobrei! com palpite anterior 0: vale ou não?
- [P3] Como a família joga "Cidade Não Dorme"?
- Confirmar nome final ("Resenha!" e "Palpite de Pato" são provisórios).

## Próximo prompt de continuidade
> Continue a OPERAÇÃO RESENHA! em `~/Projetos/resenha` (v0.3, 12 jogos). Leia AGENTS.md, docs/STATUS.md, docs/HANDOFF.md e docs/PESQUISA_V3.md. Ciclo V4, em ordem: (1) Codex audita adversarialmente Cofre, Frota e Noite Única (como a missão 013) e Claude corrige; (2) próximas adaptações com um só celular: Uma Pista Só (Just One), Sintonia (Wavelength, ponteiro na tela), Monikers (3 rodadas) e Taco-Gato (reflexo, tela única); depois Coup e Love Letter (exigem mãos secretas: avaliar código da mesa); (3) jogos originais da lista V3, começando pelos de um celular (Tribunal do Absurdo, Bomba de Palavras, Rei da Resenha); (4) Cidade Dorme+: automatizar os 13 papéis "família" após teste presencial; (5) conteúdo: revisão humana por amostra e lotes até 1.000; (6) axe e aparelho real. Worktrees separadas, testes verdes antes de integrar, gitleaks antes de commit.
