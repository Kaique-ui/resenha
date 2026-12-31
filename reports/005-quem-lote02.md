# Missão 005 — Quem Sou Eu? · Lote 02

Quatro pacotes de 100 identidades, de `quem-lote-02a.json` a `quem-lote-02d.json`, com IDs consecutivos de `quem-0401` a `quem-0800`. O nível 3 representa 25% das novas cartas.

| Categoria | Nível 1 | Nível 2 | Nível 3 | Total |
|---|---:|---:|---:|---:|
| animais | 9 | 31 | 10 | 50 |
| objetos | 33 | 14 | 13 | 60 |
| comidas | 18 | 24 | 8 | 50 |
| profissoes | 10 | 16 | 14 | 40 |
| lugares | 13 | 22 | 15 | 50 |
| personagens | 5 | 18 | 17 | 40 |
| esportes | 3 | 18 | 9 | 30 |
| pessoas | 0 | 16 | 14 | 30 |
| acoes | 35 | 15 | 0 | 50 |
| **Total** | **126** | **174** | **100** | **400** |

## Pontos de atenção

- Substituí Raia por Enguia porque o lote 01 aceita raia como nome de pipa. Também troquei Dançarino por Florista pela proximidade com Bailarina.
- Guaraná designa o fruto. A última pista descreve a aparência do fruto aberto para distingui-lo da bebida.
- A carta de Matinta Pereira usa a versão do folclore em que a personagem cobra o tabaco prometido. A tradição varia por região.
- As dificuldades são estimativas editoriais. A familiaridade das crianças com as cartas de nível 1 ainda precisa ser observada em partida.

## Verificação

`npm test` passou nos quatro arquivos de teste. O validador contabilizou 800 identidades e zero erros. Uma verificação adicional com a normalização do projeto conferiu a sequência de IDs, os tamanhos dos pacotes e três pistas distintas por carta nova. Nenhum nome ou alias novo colide com outra identidade dos dois lotes.
