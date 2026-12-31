# Missão 014 — Motor da Noite Única (Cidade Dorme+)

Dono: Codex · Branch `codex/m014-noite` · Worktree `../resenha-wt/m014`
Arquivos permitidos: `app/src/games/noite/engine.js`, `tests/unit/noite.test.js`, `reports/014-noite-unica.md`.
Implemente o contrato `docs/CONTRATOS.md` §7.3 seguindo a sua própria proposta em `docs/PESQUISA_V3.md` (seção "Proposta original para teste com 12 papéis", composições cumulativas e "Dia e resultado"). Estilo e utilitários: `app/src/core/rng.js`; exemplo de motor/teste: `app/src/games/onde/engine.js` + `tests/unit/onde.test.js`.
Testes obrigatórios: os 4 casos de aceitação da proposta, alvos inválidos (próprio assento onde proibido, posições repetidas), ordem de resolução (Ilusionista antes do Amnésico, Vigia/Fotógrafo depois das trocas, consultas lendo a identidade inicial), Gêmeos com par no centro, lobo sozinho, todas as composições de 3 a 7 válidas, simulação de 2.000 partidas com escolhas aleatórias que sempre terminam, estado serializável e ações puras (não mutam a entrada).
`npm test` deve passar inteiro. Não tente commitar.
