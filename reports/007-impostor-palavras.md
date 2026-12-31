# Missão 007 — O Impostor

O lote 01 contém 600 palavras e 150 pares, todos de faixa livre. São 449 palavras de dificuldade 1, 140 de dificuldade 2 e 11 de dificuldade 3.

| Categoria | Palavras | Pares |
|---|---:|---:|
| comidas | 50 | 13 |
| objetos | 50 | 12 |
| animais | 50 | 13 |
| lugares | 50 | 12 |
| profissoes | 50 | 13 |
| cotidiano | 50 | 12 |
| esportes | 50 | 13 |
| festas | 50 | 12 |
| natureza | 50 | 13 |
| transporte | 50 | 12 |
| brasil | 50 | 13 |
| fantasia | 50 | 12 |
| **Total** | **600** | **150** |

## Pontos para testar em família

- Sítio e fazenda podem ser sinônimos para algumas famílias. Verificar se pistas de tamanho e produção bastam para distinguir o par.
- Chuva e garoa dependem de pistas sobre intensidade e tamanho das gotas. Observar se a primeira pista já entrega a resposta.
- Pinhata e bodyboard podem exigir explicação para crianças. Ambos ficaram no nível 2.
- Guaraná indica o fruto e Pão de Açúcar indica o morro carioca. O campo de ambiguidade registra esses sentidos.

## Verificação

Node 24. O validador retornou zero erros e npm test passou nos seis testes. Uma checagem em memória confirmou 300 termos distintos nos pares, todos presentes na categoria correspondente. O validador rejeitou sete alterações isoladas envolvendo ID repetido ou fora de sequência, palavra duplicada, par igual após normalização, categoria, faixa e dificuldade inválidas.

A sequência de IDs continua entre arquivos em ordem de nome, separadamente para palavras e pares. Não houve teste em partida nem alteração do índice de conteúdo.
