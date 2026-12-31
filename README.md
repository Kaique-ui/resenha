# Resenha! — a mesa é de vocês

Caixa de jogos presenciais para a família: **um celular conduz a partida**, a conversa continua à mesa. PWA estático, sem conta, sem anúncio, sem servidor, funciona offline depois da primeira visita.

**Jogar:** https://kaique-ui.github.io/resenha/

**Jogáveis:** Palpite de Pato (estimativas com palpites crescentes; mecânica de referência: Nem a Pato!), Quem Sou Eu? (5 modos, celular na testa) e Cidade Dorme (narrador humano ou por voz).
**Em breve:** Cidade Dorme+, O Impostor, Mímica, Palavra Proibida, Bomba Relógio, Quiz da Família. Cidade Não Dorme aguarda confirmação de regra.

## Rodar
```bash
export PATH=$HOME/Documents/Desenvolvimento/node/bin:$PATH
npm ci
npm run serve     # http://localhost:8080
npm test          # motores + validação de conteúdo
npm run e2e       # Playwright: Chromium (Android) e WebKit (iPhone) emulados
```
Publicação: a pasta `app/` é o site inteiro (qualquer hospedagem estática HTTPS). Workflow de GitHub Pages em `.github/workflows/ci-pages.yml`.

## Documentação
`AGENTS.md` (Claude + Codex) · `docs/STATUS.md` · `docs/HANDOFF.md` · `docs/REGRAS_E_FONTES.md` · `docs/CONTRATOS.md` · `docs/MATRIZ_JOGOS.md` · `docs/adr/` · `missions/` e `reports/`.
O kit visual original (ChatGPT) está preservado em `kit-original/`.

## Créditos e licença
Conteúdo, textos e ilustrações originais. Os jogos comerciais citados são apenas referências de mecânica; sem afiliação. Uso familiar (licença a definir antes de publicar).
