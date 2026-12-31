# Validação realizada no kit

- Node: sintaxe de app.js e engine.js verificada.
- `node --test tests/engine.test.cjs`: 8 testes passaram, 0 falharam.
- SVGs renderizados em prancha com CairoSVG.
- Tentativa de teste de navegador com Playwright/Chromium: bloqueada pela política do ambiente tanto em file:// quanto em localhost (ERR_BLOCKED_BY_ADMINISTRATOR); o Chromium empacotado pelo Playwright não está instalado. Fluxos de interface, instalação PWA, áudio, desempenho e compatibilidade mobile ainda precisam ser testados em navegador real. Não contabilizar como testes aprovados.

## V2
- `node --test tests/*.test.cjs`: 21/21 aprovados (8 anteriores + 13 novos).
- Node: sintaxe dos novos motores, interface e cache verificada.
- Chromium headless com HTML/CSS/JS injetados (sem navegação externa, viewport 390×844): abriu O Impostor, revelou e ocultou carta; abriu Mimicando, iniciou turno e pontuou; abriu catálogo Cidade Dorme+ e confirmou 60 cartões. Nenhum erro de JavaScript nestes fluxos.
- Navegação normal `file://` segue bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR. O teste com conteúdo injetado não valida carregamento de imagens, service worker, modo offline, navegação real, áudio ou compatibilidade iPhone/Android. Não há teste humano de balanceamento. Não alegar cobertura integral.
