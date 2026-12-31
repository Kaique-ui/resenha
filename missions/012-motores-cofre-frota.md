# Missão 012 — Motores Cofre e Frota (jogos para 2)

Dono: Codex · Branch `codex/m012-motores` · Worktree `../resenha-wt/m012`
Arquivos permitidos: `app/src/games/cofre/engine.js`, `app/src/games/frota/engine.js`, `tests/unit/cofre.test.js`, `tests/unit/frota.test.js`, `reports/012-motores.md`.

Implemente exatamente o contrato de `docs/CONTRATOS.md` seção 7 (leia também `app/src/core/rng.js` e, como exemplo de estilo, `app/src/games/impostor/engine.js` + `tests/unit/impostor.test.js`).
Testes obrigatórios: feedback do Cofre com repetições (casos clássicos difíceis, ex. segredo [0,0,1,1] vs [1,1,0,0] → 0 exatos 4 parciais), código inválido, esgotar tentativas, pontuação do duelo, alternância de papéis, rodadas pares; Frota: posicionamento inválido (fora, sobreposto, encostado quando proibido), autoPlace sempre válido (1000 sementes), tiro repetido/fora, afundar, vitória, salva (nº de tiros = navios restantes), rajada (acerto mantém a vez), `view` nunca vaza navios inimigos não atingidos, estado serializável, simulação de 500 partidas aleatórias que sempre terminam.
`npm test` deve passar inteiro. Não tente commitar.
