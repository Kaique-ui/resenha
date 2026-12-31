# STATUS — Resenha! (31/12/2026, ciclo V3)

Versão `0.3.0` · branch `main` · repositório público https://github.com/Kaique-ui/resenha · site https://kaique-ui.github.io/resenha/ (deploy automático pelo CI, só com testes verdes).

## O que está pronto e verificado
- **12 jogos jogáveis**: Palpite de Pato, Quem Sou Eu?, Cidade Dorme, O Impostor, Mimicando, Cidade Dorme+ (v0.1–v0.2) e, nesta versão, **Senha Cruzada** (equipes 4+ ou dupla cooperativa), **Onde Estamos?** (3–12), **Uníssono** (2–6, um celular por pessoa), **Cofre** (solo, juntos ou duelo), **Frota** (2) e **Noite Única** (3–7, sem narrador).
- **"Qual jogo agora?"**: seletor por pessoas, idade, tempo, clima (competição/cooperação/equipes/dedução), agitação, complexidade e equipes; explica o motivo de cada sugestão e o que ficou de fora.
- **Código da mesa** (multi-celular sem internet): 5 caracteres derivados da semente. Senha Cruzada (chave do mestre em outro celular), Onde Estamos? (cada um vê a própria carta) e Uníssono (mão de cada um). Protege só de olhadas honestas (decisão G1).
- Modos de 2 pessoas desenhados para dupla: Senha Cruzada dupla, Uníssono, Cofre duelo, Frota.
- Auditoria adversarial do Codex (missão 013): **27 defeitos** em Cidade Dorme+, Impostor, Mimicando, Onde, Senha e Uníssono — **todos corrigidos**, cada um com teste de regressão (`tests/unit/*.audit.test.js`).
- Testes: `npm test` → **194 unitários passando** + conteúdo (0 erros). `npm run e2e` → **50 E2E passando, 2 pulados** (Chromium/Pixel 7 e WebKit/iPhone 13 emulados).
- Conteúdo novo (Codex m011): 500 palavras da Senha Cruzada, 80 locais com 8 funções cada.

## O que NÃO foi feito / não foi verificado
- Do pedido V3 ficaram **para os próximos ciclos**: adaptações de Wavelength (Sintonia), Coup, Love Letter, Just One, Monikers e Taco Gato Cabra Queijo Pizza; os 12 jogos originais (Duelo de Gênios, Mentiroso Profissional, Tribunal do Absurdo, Bomba de Palavras, Fuga Impossível, Arquivo Confidencial, Por Um Triz, Rei da Resenha, Desenho Desastroso, Missão Secreta, Efeito Borboleta; "Sintonia" coincide com a adaptação de Wavelength); a automação dos 60 poderes do Cidade Dorme+.
- Nenhum teste em aparelho físico nem com leitor de tela; sem axe/Lighthouse. Nenhuma partida presencial dos jogos novos: equilíbrio e duração são estimativas.
- Conteúdo sem revisão humana; metas de 1.000 itens não atingidas.
- Senha Cruzada dupla: sem "morte súbita" ao acabar as rodadas (acabou = derrota). Noite Única: lobo sozinho não espia o centro (decisão N2).
- Cidade Não Dorme [P3], Palavra Proibida, Bomba Relógio, Quiz da Família: não iniciados.

## Riscos conhecidos
- O código da mesa permite recalcular a distribuição a partir da semente: serve para família, não para quem quer trapacear.
- `localStorage` em modo privado do Safari pode falhar silenciosamente. Voz depende do aparelho.
