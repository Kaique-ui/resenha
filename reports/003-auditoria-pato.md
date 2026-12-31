# Missão 003 — Auditoria do Palpite de Pato

A prioridade é impedir o bloqueio após recusa e validar os índices de jogadores antes de resolver a rodada. O motor ficou intacto. As seis falhas abaixo permanecem reproduzíveis em `tests/unit/pato.audit.test.js`.

## Fontes e limites

- [Manual Grok de 2024, 1ª edição](https://ludopedia-anexos.nyc3.digitaloceanspaces.com/nem_a_pato_manual_de_regras_em_pt_br_272005.pdf). A página 1 cobre preparação, turnos, contestação, duração e desempate. A página 2 cobre os quatro módulos combináveis. É a referência normativa desta comparação.
- [Catálogo da Grok](https://loja.grokgames.com.br/jogos-de-cartas?pagina=2&sort=%2Bnome) lista os dois títulos separadamente. A [ficha da Ludopedia](https://ludopedia.com.br/jogo/nem-a-pato-2) identifica o segundo jogo e a mecânica de estimativa. O [anúncio na Ludopedia](https://ludopedia.com.br/produto/418813/nem-a-pato-2) informa 2 a 10 pessoas, 60 cartas e um folheto de regras.
- As buscas na Grok, Ludopedia, BGG e YouTube não localizaram manual ou vídeo verificável com as regras completas do segundo título. Não foi possível confirmar mudanças de módulos ou desempates. Não presumir equivalência entre edições.
- Nesta worktree faltam STATUS, HANDOFF e REGRAS_E_FONTES em docs. Usei os comentários do motor e a seção 3 de CONTRATOS, que exige RegraError para ações ilegais.

## Falhas reproduzidas

| Gravidade | Caso e impacto | Correção sugerida |
|---|---|---|
| Alta | Após palpite Number.MAX_SAFE_INTEGER, contestação, oferta e recusa, mustBid impede contestar e nenhum inteiro seguro permite aumentar. | Rejeitar a recusa com RegraError nesse limite e sinalizar a restrição na interface. |
| Alta | Em dupla na mesa, desafiante 2 contra palpite exato recebe carta em coleção inexistente. resolve lança TypeError. Com palpite alto o índice inválido pode virar o próximo inicial. | Validar challenger antes de abrir aposta ou resolver. |
| Alta | setup aceita starter 2 em dupla. O primeiro lance fica atribuído a alguém sem coleção. | Validar índice inteiro dentro da turma. |
| Média | mesa aceita previousBidder −1 e grava autor inexistente no histórico. | Aplicar a mesma validação de bidder. |
| Média | mesa funciona no assistido. Com inicial 0, jogador 1 consegue abrir com zero, sequência impossível com aumentos estritos. | Restringir o registro direto ao modo mesa. |
| Baixa | checkPartition aceita trocar uma carta por id estranho mantendo a cardinalidade. Pode mascarar corrupção. | Conferir também a pertinência de cada id ao baralho. |

## Comparação com o manual

No assistido, a ordem circular, o aumento estrito, a penalidade do desafiante na igualdade e a abertura seguinte por quem contestou correspondem à página 1. O básico ordena por cartas e depois pontos. O módulo Pontos inverte os critérios e ambos preservam derrotas compartilhadas, conforme as páginas 1 e 2.

| Decisão | Avaliação e recomendação |
|---|---|
| D1 | Compatível. O grupo pode definir o inicial por qualquer critério, inclusive sorteio. |
| D2 | Baixa. Cada Dobrei cancela um ponto. O piso zero é interpretação plausível sem indicação explícita de saldo negativo. Documentar seu efeito nos empates. |
| D3 | Média. A regra de pelo menos o dobro não exclui zero expressamente. O motor ignora a passagem de zero para positivo, o que pode alterar o perdedor. Explicitar a exceção. |
| D4 | Baixa. O erro na Mosca implica derrota e entrega da pilha. Como a pergunta física está no topo, incluir a carta ativa é coerente. No acerto ninguém recebe a carta. Descarte e próximo inicial por quem declarou são interpretações a registrar. |
| D5 | Média. O manual prevê dez rodadas. O padrão coincide, mas o motor permite 1 a 30 e encerra antes se faltar carta. Avisar ao configurar monte curto. |
| D6 | Média. A aposta mantida exige a próxima carta além da atual. Sem reserva o motor entrega só uma e marca betShort. Para garantir ambas em todas as rodadas, reservar duas cartas por rodada com aposta habilitada. |

Outras diferenças de gravidade média no modo mesa merecem aviso. O manual prevê contestação pelo próximo jogador, mas challenge permite outro participante. O registro dos últimos dois lances também não recupera bônus anteriores. Por exemplo, em 1 → 2 → 4, registrar apenas 2 e 4 perde o bônus de quem disse 2. Recomendo registrar a sequência completa quando Dobrei estiver ativo. No assistido, a cadeia testada preservou onze bônus e retirou apenas o último contestado acima da resposta.

Diferenças de gravidade baixa incluem limitar palpites a inteiros seguros não negativos e deixar a escolha aleatória de 1 a 6 a cargo da pessoa que usa choose. O manual não especifica limites computacionais.

## Execução

Node v24.24.0, branch codex/m003-auditoria.

- `node --test "tests/unit/*.test.js"` retornou falha em 5,99 s. O resumo por arquivo mostrou um aprovado e um com falha, pato.audit.test.js.
- `node --test --test-isolation=none "tests/unit/*.test.js"` detalhou 40 testes em 5,60 s, 34 aprovados, 6 falhas, nenhum cancelado ou ignorado. Dos 15 novos, 9 passaram.
- O auxiliar compara os ids das zonas com os do baralho após cada ação válida, verifica a serialização JSON e confere se a entrada permaneceu intacta. As simulações incluem dupla, dez pessoas, seis recusas, limite seguro, reprodução por semente e Mosca com a última carta.
