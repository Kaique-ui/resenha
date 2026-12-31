# Missão 014 — Noite Única

Motor e testes implementados em codex/m014-noite conforme §7.3. Sem commit.

## Integração

- Use setup(players, undefined, seed) para o padrão. A composição explícita aceita as substituições da proposta, inclusive quantidades zero para cartas removidas. O Bibliotecário consulta os papéis presentes na composição pública.
- Assentos numéricos de 0 a n−1, centro A/B/C. Em act e receipt, s.seat indica a vez. actPrompt fornece role, alvo, count e options. Envie null para zero escolhas, valor simples para uma e array de dois valores distintos para duas.
- receiptFor devolve role inicial, choice e result. Lobo recebe lista dos demais lobos (vazia se sozinho), Gêmeos recebe assento ou “centro”, Oráculo e Fotógrafo recebem contagens. Cidadão, Bobo e Ilusionista recebem null. Os demais recebem booleanos conforme a pergunta do papel.
- Exibir apenas o retorno privado da vez. O estado completo contém segredos. Persistir após cada ação. A última ação resolve a noite uma vez. A interface controla os três minutos de debate e envia todos os votos juntos.
- No fim, initial, finalCards, swaps (pares de posições em ordem), votes, eliminated (assento ou null), winners e boboWins ficam no estado. Consultar ROLES[id].faccao para a equipe final.

## Verificação

Node 24.24.0, npm test passou nos 16 arquivos, validação de conteúdo sem erros. Os testes incluem os quatro casos de aceitação e 2.000 partidas com escolhas e votos pseudoaleatórios, 400 por tamanho, com verificação de pureza, serialização e conservação das cartas. A simulação verifica término e invariantes. Duração real e equilíbrio dependem de partidas presenciais.
