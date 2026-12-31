# Missão 013 — Auditoria adversarial dos motores V2/V3

Dono: Codex · Branch `codex/m013-auditoria` · Worktree `../resenha-wt/m013`
Arquivos permitidos: **novos** `tests/unit/impostor.audit.test.js`, `tests/unit/mimica.audit.test.js`, `tests/unit/cidade-plus.audit.test.js`, `tests/unit/senha.audit.test.js`, `tests/unit/onde.audit.test.js`, `tests/unit/unissono.audit.test.js`, e `reports/013-auditoria-v3.md`. **Não altere os motores.**

Motores: `app/src/games/{impostor,mimica,cidade-plus,senha,onde,unissono}/engine.js` (regras documentadas em `docs/REGRAS_E_FONTES.md`, códigos I*, M*, CP*, e cabeçalhos dos arquivos).
Procure: ações ilegais aceitas, estado inconsistente após sequências incomuns (desfazer não existe no motor; o app guarda estados anteriores), empates mal resolvidos, pontuação errada, vazamento de segredo (o estado de Senha Cruzada **não** deve conter a chave), contagens de voto além do possível, índices fora do intervalo, NaN/strings onde se esperam inteiros, prazos (tempo) que pontuam depois do fim, partidas que não terminam, mutação do estado de entrada (todas as ações devem ser puras).
Para cada defeito: um teste que FALHA hoje, marcado com `{ todo: 'defeito: …' }` para não quebrar a suíte, e descrição no relatório (gravidade, reprodução, correção sugerida). Testes que passam e cobrem casos-limite também são bem-vindos.
Aceite: `npm test` sem falhas (todos os testes de defeito como todo). Não tente commitar.
