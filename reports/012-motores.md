# Missão 012 — Cofre e Frota

Implementados os dois motores e seus testes na branch codex/m012-motores. Sem commit. Este relatório concentra as notas de integração porque STATUS e HANDOFF estão fora do escopo permitido.

## Integração do Cofre

Papéis e vencedores usam índices a partir de zero. A rodada começa em 1. Toda conclusão passa por `round-end`, inclusive em solo e coop. Chame `nextRound` para chegar a `end` ou preparar o próximo segredo. O campo `result` contém `{ solved, used }`. No duelo, consulte `scores` e, ao final, `winners` (dois índices em caso de empate). Oculte `secret` durante as tentativas.

## Integração da Frota

- Índices de navios, linhas e colunas começam em zero. Cada célula usa `r * size + c`. A frota padrão é rápida em 8×8 e clássica em 10×10. O motor aceita escolha explícita de qualquer frota nos dois tamanhos. O modo padrão é clássico.
- `autoPlace` substitui toda a formação do jogador atual. Use `unplace` antes de reposicionar manualmente.
- `ready` confirma cada formação e também abre a mira em `handoff`. O jogador 0 começa. Após `result`, chame `endTurn` e confira `turn`, inclusive na rajada. A vitória leva diretamente a `end`.
- Na salva, mostre `pending` ao atirador e chame `fire` quando `remaining` chegar a zero. A cota se limita às casas inéditas disponíveis. Consulte `results` para o lote de objetos `{ cell, result }` e `result` para o último tiro.
- Renderize pelo retorno de `view(s, p)`. O campo `own` contém os navios próprios. Os mapas `incoming` e `enemy` trazem apenas tiros recebidos e efetuados, respectivamente.

## Verificação

Node 24.24.0, `npm test` passou nos 11 arquivos de testes e a validação de conteúdo registrou zero erros. A suíte inclui 1.000 sementes de posicionamento e 500 partidas aleatórias da Frota.
