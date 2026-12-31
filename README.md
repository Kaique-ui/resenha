# Resenha! — a mesa é de vocês

Caixa de jogos presenciais para a família: **um celular conduz a partida**, a conversa continua à mesa. PWA estático, sem conta, sem anúncio, sem servidor, funciona offline depois da primeira visita.

**Jogar:** https://kaique-ui.github.io/resenha/

**Jogáveis (12):** Palpite de Pato (estimativas com palpites crescentes; mecânica de referência: Nem a Pato!), Quem Sou Eu? (5 modos, celular na testa), Cidade Dorme (narrador humano ou por voz), O Impostor (clássico, às cegas, infiltrado), Mimicando (mímica em equipes, tabuleiro opcional) Cidade Dorme+ (60 papéis, narrador humano assistido), Senha Cruzada (pistas em equipes ou dupla cooperativa; ref. Codenames), Onde Estamos? (espião; ref. Spyfall), Uníssono (cartas em ordem sem falar, um celular por pessoa; ref. The Mind), Cofre (código de cores; ref. Mastermind), Frota (navios; ref. Batalha Naval) e Noite Única (lobisomem sem narrador; ref. One Night Ultimate Werewolf).
**Qual jogo agora?** sugere jogos por pessoas, idade, tempo e clima. **Código da mesa** liga vários celulares sem internet quando o segredo exige.
**Em breve:** Palavra Proibida, Bomba Relógio, Quiz da Família. Cidade Não Dorme aguarda confirmação de regra.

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
`AGENTS.md` (Claude + Codex) · `docs/STATUS.md` · `docs/HANDOFF.md` · `docs/REGRAS_E_FONTES.md` · `docs/CONTRATOS.md` · `docs/MATRIZ_JOGOS.md` · `docs/PESQUISA_V3.md` · `docs/AUDITORIA_V3.md` · `docs/adr/` · `missions/` e `reports/`.
Os kits visuais originais (ChatGPT) estão preservados em `kit-original/` (V1) e `kit-v2/` (V2).

## Créditos e licença
Conteúdo, textos e ilustrações originais. Os jogos comerciais citados são apenas referências de mecânica; sem afiliação. Uso familiar (licença a definir antes de publicar).
