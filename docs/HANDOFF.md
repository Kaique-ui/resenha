# HANDOFF — como retomar (Claude Code ou Codex)

1. Leia `AGENTS.md`, depois `docs/STATUS.md`, `docs/REGRAS_E_FONTES.md`, `docs/CONTRATOS.md`, `docs/MATRIZ_JOGOS.md`.
2. `export PATH=$HOME/Documents/Desenvolvimento/node/bin:$PATH && npm ci && npm test && npm run e2e` (Playwright fixado em 1.66.0 para usar os navegadores já baixados em `~/.cache/ms-playwright`).
3. Rodar localmente: `npm run serve` → http://localhost:8080 (abrir no celular na mesma rede exigiria expor porta — **não fazer sem autorização**).

## Fluxo Claude ↔ Codex usado neste ciclo
- Claude escreve a missão em `missions/NNN-*.md` (arquivos permitidos, aceite), cria `git worktree add ../resenha-wt/mNNN -b codex/mNNN-...` e roda `codex exec -s workspace-write -C <worktree> "..."` em segundo plano.
- O sandbox do Codex **não consegue commitar** (o índice git da worktree fica fora da área gravável). Claude valida, commita com `Co-Authored-By: Codex` e integra na `main`.
- Missões concluídas: 001 (400 identidades), 002 (40 cartas), 003 (auditoria Pato), 004 (50 cartas), 005 (400 identidades), 006 (auditoria Quem/Cidade).

## Pendências que dependem do Kaique
- [P1] Folheto de regras da edição 2 de Nem a Pato! (foto) para homologar fidelidade.
- [P2] Dobrei! com palpite anterior 0: vale ou não?
- [P3] Como a família joga "Cidade Não Dorme"?
- Escolher a publicação gratuita: repo público + Pages, ou outra hospedagem estática (repo privado já criado).
- Confirmar nome final ("Resenha!" e "Palpite de Pato" são provisórios).

## Próximo prompt de continuidade
> Continue a OPERAÇÃO RESENHA! no repositório `~/Projetos/resenha`. Leia AGENTS.md, docs/STATUS.md e docs/HANDOFF.md. Ciclo 2, em ordem: (1) revisão de conteúdo do Palpite de Pato — Codex verifica cada pergunta das 82 cartas contra a URL, Claude faz amostragem, promover para `revisado` só o que passar, meta de mais 50 cartas boas de estimar com temas brasileiros; (2) Quem Sou Eu? lote 03 até 1.000 identidades; (3) Cidade Dorme+: desenhar 8–12 papéis originais (facções, prioridade noturna, condições de vitória, conflitos), presets por tamanho e simulações; (4) O Impostor completo; (5) auditoria de acessibilidade com axe/Lighthouse e teste em aparelho real; (6) definir publicação gratuita (repo já está privado em Kaique-ui/resenha). Respostas pendentes: [P1] [P2] [P3] em docs/REGRAS_E_FONTES.md. Mantenha Claude e Codex em worktrees separadas, testes verdes antes de integrar, gitleaks antes de commit.
