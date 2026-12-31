# Missão 002 — Conteúdo Palpite de Pato (lote 01, rascunho com fontes)

Dono: Codex · Branch: `codex/m002-pato-conteudo` · Worktree: `../resenha-wt/m002`
Arquivos permitidos: `app/content/pato/pato-lote-01.json`, `reports/002-pato-conteudo.md`. Nada mais.

## Objetivo
Criar **40 cartas temáticas originais** (`pato-0101`…`pato-0140`), 6 perguntas cada, schema da seção 1 de `docs/CONTRATOS.md`, todas com `status: "rascunho"`.
Mecânica do jogo: cada pergunta tem resposta numérica inteira; jogadores dão palpites crescentes e contestam quem exagerou. Boas perguntas têm respostas que as pessoas conseguem **estimar** com conversa (nem triviais, nem impossíveis), com dispersão interessante (ex.: "Quantas teclas tem um piano padrão?" 88; "Em que ano foi inaugurado o Cristo Redentor?" 1931).

Áreas (variar): animais, cinema, musica, brasil, gastronomia, ciencia, esportes, mundo, espaco, tecnologia, historia, arquitetura, cotidiano, geografia, curiosidades, matematica. Uma carta = um tema específico (ex.: "Piano", "Copa do Mundo", "Lua", "Abelhas").

## Regras de qualidade (críticas)
- Somente fatos **estáveis e verificáveis**. Para cada pergunta, `fonte` + `url` https de fonte confiável (enciclopédia, órgão oficial, organização esportiva, NASA, IBGE etc.). Se tiver acesso à web, confirme a resposta na página; se não tiver, use só fatos que você conhece com alta confiança e anote isso no relatório.
- Perguntas de cálculo puro: `fonte: "Cálculo aritmético"`, `url: null`.
- Nada volátil sem data (população, recordes vigentes, preços). Se usar, `dataReferencia` + "(em AAAA)" e "arredondado para ..." no texto.
- Ambiguidades de unidade proibidas: diga a unidade na pergunta ("em metros", "em anos").
- Não copiar perguntas do jogo comercial Nem a Pato! nem de bancos de quiz.
- `pontos`: 1 (fácil), 2 (médio), 3 (difícil) conforme a dificuldade média da carta.

## Aceite
`node scripts/validate-content.mjs` sem erros. Commit `content(pato): lote 01 em rascunho (40 cartas)`.
Relatório `reports/002-pato-conteudo.md`: lista de perguntas com confiança baixa/média, quais URLs foram efetivamente abertas.
