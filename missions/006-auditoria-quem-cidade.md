# Missão 006 — Auditoria independente: Quem Sou Eu? e Cidade Dorme

Dono: Codex · Branch: `codex/m006-auditoria` · Worktree: `../resenha-wt/m006`
Arquivos permitidos: `tests/unit/quem.audit.test.js`, `tests/unit/cidade.audit.test.js`, `reports/006-auditoria-quem-cidade.md`. **Não altere motores nem views.**

1. Pesquise (web) regras tradicionais brasileiras de **Cidade Dorme** (ordem das chamadas, anjo pode se salvar/repetir, detetive, empate na votação, revelação de papel, proporção de assassinos) e de **Quem Sou Eu?** (passagem de vez, palpites, pontuação). Também procure o significado de **"Cidade Não Dorme"** (variante? app? modo?). Registre URL, data e confiabilidade de cada fonte. Paráfrase, sem cópia longa.
2. Compare com `app/src/games/cidade/engine.js` e `app/src/games/quem/engine.js` (decisões [Cn] e [Qn] nos comentários) e com `docs/REGRAS_E_FONTES.md`.
3. Testes adversariais (node:test, ESM): Cidade — 4 e 30 jogadores, assassino mirando anjo protegido, detetive investigando morto (deve ser proibido), votos de mortos, revotação com novo empate, vitória simultânea, determinismo por semente, invariantes após cada ação em simulação. Quem — pausa/retomada repetidas, tempo esgotado no meio de ação, equipes desiguais, livre com 20 pessoas, esgotamento do baralho, exclusão de identidades vistas, estado JSON.
4. Rode `node --test "tests/unit/*.test.js"`. Testes que revelam bug devem falhar e ser descritos (gravidade + correção sugerida). Não tente commitar.
