# ADR 0001 — PWA estático sem build (JS ES modules), em vez de React/Vite/TypeScript

Data: 31/12/2026 · Status: aceito (revisável)

**Contexto.** A especificação prefere TypeScript + React/Vite + PWA + IndexedDB, mas aceita solução mais simples justificada. Uso presencial em celulares variados, offline, sem servidor; notebook de desenvolvimento com 5,6 GiB; colaboração Claude + Codex em worktrees.

**Decisão.** HTML + CSS + JavaScript em ES modules servidos como estão (`app/` é o site publicado). Motores puros e serializáveis (`src/games/<id>/engine.js`), views em template string, persistência em `localStorage` versionado (`resenha:v1`, migração do kit), service worker com cache versionado. Tipos documentados em `docs/CONTRATOS.md`; validação de conteúdo por script.

**Consequências.** + Zero dependências de runtime, ~120 KB de JS sem minificar, deploy = copiar pasta, depuração simples, nenhum passo de build para quebrar. + Testes com `node:test` direto nos motores. − Sem checagem de tipos estática (mitigada por testes adversariais e validação de conteúdo). − `localStorage` (~5 MB) em vez de IndexedDB: suficiente para turma, partidas e desfazer limitado; migrar se surgir foto/áudio. Reavaliar se a UI crescer além de ~10 jogos.
