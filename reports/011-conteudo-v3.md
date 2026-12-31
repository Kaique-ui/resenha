# Missão 011 — Conteúdo V3

Os dois pacotes seguem a versão 1 e usam faixa livre em todos os itens. O título da missão menciona Uma Pista Só, mas o escopo só prevê os dois lotes abaixo.

- Senha Cruzada recebeu 500 substantivos de 3 a 12 letras, com IDs de `sen-0001` a `sen-0500`. A seleção combina palavras com vários sentidos e palavras que permitem pistas de temas diferentes.
- Onde Estamos? recebeu 80 locais de `loc-001` a `loc-080`, com oito funções distintas por local. São 13 de cotidiano, 11 de viagem e 14 de cada uma das demais categorias (trabalho, lazer, fantasia e brasil).

## Verificação

Com Node 24.24.0, um script descartável releu os JSONs e conferiu pacotes, versões, IDs sequenciais, contagens, faixa etária, categorias e formato das palavras. A verificação de unicidade ignorou caixa e acentos nas palavras, nos nomes dos locais e nas funções dentro de cada local. As 640 atribuições passaram. Funções podem se repetir entre locais.

Após a gravação, `npm test` passou com 9 testes e zero erros de conteúdo. O validador permanente ainda não cobre esses dois lotes.

## Pontos para revisão em mesa

- “Búzio” e “órbita” podem exigir ajuda com crianças menores. A classificação livre indica adequação do conteúdo.
- “Tripa do boi” (Festival de boi-bumbá) designa quem movimenta o boi. Avaliar se o grupo entende o papel pelo nome. No Ensaio de coral, os nomes dos naipes podem exigir explicação semelhante.
- Não houve teste com jogadores.
