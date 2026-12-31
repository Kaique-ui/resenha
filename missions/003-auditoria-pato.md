# Missão 003 — Auditoria independente do motor Palpite de Pato

Dono: Codex · Branch: `codex/m003-auditoria` · Worktree: `../resenha-wt/m003`
Arquivos permitidos: `tests/unit/pato.audit.test.js`, `reports/003-auditoria-pato.md`. **Não altere o motor.**

## Objetivo
1. Leia o manual de referência (Nem a Pato!, 1ª edição, Grok Games): https://ludopedia-anexos.nyc3.digitaloceanspaces.com/nem_a_pato_manual_de_regras_em_pt_br_272005.pdf e procure (web) o manual/regras da **edição 2** ("Nem a Pato! 2") — Ludopedia, BGG, Grok Games, vídeos. Registre URL e o que cada fonte confirma.
2. Compare com `app/src/games/pato/engine.js`, as decisões [D1–D6] comentadas no código e `docs/REGRAS_E_FONTES.md` (se existir). Liste divergências, com trecho da regra (paráfrase, não cópia longa) e gravidade.
3. Escreva testes adversariais em `tests/unit/pato.audit.test.js` (node:test, ESM) para casos extremos: 2 e 10 jogadores, palpites gigantes (Number.MAX_SAFE_INTEGER), sequência de recusas de aposta, Dobrei em cadeia, Na Mosca com monte vazio, modo mesa inválido, partição do baralho após cada ação, determinismo por semente. Testes que revelem bug devem falhar e ser descritos no relatório (não "consertar" o teste para passar).
4. Rode `node --test "tests/unit/*.test.js"` e registre a saída resumida.

## Aceite
Relatório `reports/003-auditoria-pato.md`: fontes, divergências (gravidade alta/média/baixa), bugs encontrados, sugestões. Não faça commit se o git estiver bloqueado; deixe os arquivos na worktree.
