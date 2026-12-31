# STATUS — Resenha! (31/12/2026, ciclo V2)

Versão `0.2.0` · branch `main` · repositório público https://github.com/Kaique-ui/resenha · site https://kaique-ui.github.io/resenha/ (deploy automático pelo CI, só com testes verdes).

## O que está pronto e verificado
- **6 jogos jogáveis de ponta a ponta** num único celular: Palpite de Pato, Quem Sou Eu?, Cidade Dorme (clássico), **O Impostor**, **Mimicando** e **Cidade Dorme+** (narrador humano assistido).
- Kit V2 preservado em `kit-v2/`; selos de facção usados nas cartas de papel; capas originais mantidas.
- Conteúdo original: 90 cartas do Pato (82 jogáveis, rascunho), 800 identidades, 600 palavras + 150 pares (Impostor), 600 cartas + 30 desafios (Mimicando), 60 fichas de papéis. Nada disso teve revisão humana ainda.
- Testes: `npm test` → **117 unitários passando** + validação de conteúdo (0 erros). `npm run e2e` → **34 E2E passando, 2 pulados** (Chromium/Pixel 7 e WebKit/iPhone 13 emulados; captura e offline só no Chromium).
- Bug corrigido nesta versão: mudar um ajuste fazia cada clique disparar a ação mais de uma vez (presente desde a v0.1); há teste de regressão.

## O que NÃO foi feito / não foi verificado
- Nenhum teste em iPhone/Android físicos, nem com leitor de tela real; sem auditoria Lighthouse/axe.
- Metas de 1.000 palavras/cartas/identidades não atingidas. Conteúdo sem revisão humana.
- Cidade Dorme+: poderes não automatizados (por decisão: fichas ainda não validadas em mesa); sem narrador automático; sem ilustração individual por papel; nenhuma composição validada como equilibrada.
- Mimicando: manual da referência comercial não localizado — regras são adaptação documentada (M1–M6).
- Cidade Não Dorme [P3] e Palavra Proibida, Bomba Relógio, Quiz da Família: não iniciados.
- Nenhum balanceamento humano: simulações só provam término e invariantes.

## Riscos conhecidos
- `localStorage` em modo privado do Safari pode falhar silenciosamente.
- Voz em pt-BR depende das vozes do aparelho (o Impostor e o Cidade Dorme+ não usam voz para segredos).
- O app protege segredos de olhadas honestas, não de quem abre as ferramentas do navegador.
