# Missão 013 — Auditoria adversarial V2/V3

Branch `codex/m013-auditoria`, Node v24.24.0. Seis motores examinados pela API pública, sem alterar implementação. A gravidade considera o impacto no jogo. Entradas inválidas exercitam o contrato do motor, sem demonstrar que a interface as produz. Os IDs abaixo são nomes de testes, independentes dos códigos de regras.

## Verificação

`npm test` passou nos 21 arquivos e a validação de conteúdo registrou zero erros. Para ver cada asserção em Bash, execute

```bash
node --test --test-isolation=none --test-reporter=tap tests/unit/{cidade-plus,impostor,mimica,onde,senha,unissono}.audit.test.js
```

34 testes novos. Os 27 marcados como TODO falharam como esperado. Os sete controles passaram. Remover a marcação ao corrigir cada caso. Priorizar os dois acessos a segredos, o desempate com morte duplicada e a correção de chegada, que pode mudar o vencedor.

## Cidade Dorme+

Com cinco vivos, um assassino e quatro cidadãos, abrir o dia após distribuir as cartas.

| Teste | Gravidade | Reprodução e efeito | Correção sugerida |
|---|---|---|---|
| C1 | Alta | tally aceita 6 e 5 votos, mais que o dobro dos vivos somados. | Limitar a soma aos votos possíveis, considerando o peso autorizado do Prefeito. |
| C2 | Média | -1 e 1 eliminam a segunda pessoa. | Rejeitar negativos antes de filtrar zeros. |
| C3 | Média | NaN e 1 também eliminam a segunda pessoa. | Validar inteiros antes do filtro. |
| C4 | Baixa | '1' elimina como voto numérico. | Validar o valor original sem coerção. |
| C5 | Média | setup com 1,5 assassino e 3,5 cidadãos lança RangeError ao montar o baralho. | Validar quantidades inteiras não negativas antes de somar e lançar RegraError. |
| C6 | Média | Na primeira noite, step com NaN deixa o índice NaN. | Validar deslocamento inteiro. |
| C7 | Média | useCharge após finish altera cargas e histórico. | Bloquear a ação na fase end. |
| C8 | Média | useCharge com 0,5 registra meia carga. | Exigir variação inteira. |
| C9 | Alta | Empatar 0 e 1, matar 0 e desempatar por 0 registra duas mortes da mesma pessoa. | Revalidar sobrevivência e atualizar os empatados após mortes. |

## O Impostor

Quatro pessoas e voto aberto.

| Teste | Gravidade | Reprodução e efeito | Correção sugerida |
|---|---|---|---|
| I-A | Alta | secretFor com NaN entrega a palavra dos inocentes. | Validar assento inteiro existente antes de consultar o papel. |
| I-B | Baixa | openTally aceita '2' e 2 como empate. | Exigir inteiro no valor original. |
| I-C | Média | Chaves 0 e 00 com 2 e 1 votos sobrescrevem a contagem de 0. Com mais um voto em 1 surge empate indevido. | Aceitar apenas a representação decimal canônica de cada índice. |
| I-D | Média | Após acusar o impostor por 3 a 1, judgeGuess com 'false' premia o impostor. | Exigir booleano. |

## Mimicando

| Teste | Gravidade | Reprodução e efeito | Correção sugerida |
|---|---|---|---|
| M-A | Alta | hit com NaN contorna a comparação com o prazo e pontua. | Exigir horário numérico finito antes da comparação. |
| M-B | Média | Pausar em 10 ms e chamar expire no prazo original encerra o turno com saldo. | Ignorar expiração enquanto pausado. |
| M-C | Alta | Relâmpago, chegada em 16, seis acertos de 3 e desistência. Retirar um acerto deixa 15 pontos e posição 13. | Recalcular posição pelo placar corrigido limitado à chegada. |
| M-D | Média | Salvar e restaurar em JSON após acerto e corrigir o índice 0 deixa turnLog desatualizado em relação a log. | Manter fonte única ou sincronizar os dois registros sem depender da identidade dos objetos. |
| M-E | Média | setup cooperativo aceita meta -1, atingida mesmo sem acertos. | Exigir meta inteira positiva. |
| M-F | Baixa | toggleLast aceita '0' após acerto. | Validar índice inteiro dentro do turno. |
| M-G | Média | startTurn com '1000' concatena a duração ao horário. | Validar horário finito antes da soma. |

## Onde Estamos?

Três pessoas, dez locais e relógio iniciado em zero.

| Teste | Gravidade | Reprodução e efeito | Correção sugerida |
|---|---|---|---|
| O1 | Alta | secretFor com -1 entrega o local secreto. | Validar o assento antes de consultar a função. |
| O2 | Média | Pausar em 1 ms e chamar timeUp no prazo original abre a final com tempo restante. | Preservar a pausa enquanto houver saldo. |
| O3 | Alta | Na final, a pessoa seguinte consegue acusar no lugar da primeira. | Conferir finalAccuser antes de registrar a acusação. |
| O4 | Média | voteResult com 'false' confirma unanimidade e distribui pontos. | Exigir booleano. |
| O5 | Média | resume com '2' concatena o saldo ao horário. | Exigir horário numérico finito. |

## Senha Cruzada e Uníssono

| Teste | Gravidade | Reprodução e efeito | Correção sugerida |
|---|---|---|---|
| S1 | Baixa | setup da dupla aceita players igual à string 'AB' e usa caracteres como pessoas. | Exigir array com dois nomes válidos. |
| U1 | Alta | Com seis pessoas e sem erros, concluir o nível 3 reduz vidas de 6 para 5 ao conceder a recompensa. | Harmonizar teto e vidas iniciais. Garantir que uma recompensa nunca diminua o saldo. |

## Controles e limites

Em Senha Cruzada, as matrizes da chave não apareceram no JSON inicial, após a pista ou após a armadilha nos dois modos. A semente permite recalcular a chave por projeto. Os controles também cobrem empate persistente no Impostor, empate sem eliminação na Cidade, limite exato do prazo em Mimicando, abstenção de todos na final de Onde e término de Uníssono com 2 a 6 pessoas. As comparações de estado cobrem sequências selecionadas, sem prova exaustiva de pureza. Não houve teste de interface ou aparelho físico.
