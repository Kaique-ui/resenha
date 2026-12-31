# Missão 006 — Quem Sou Eu? e Cidade Dorme

Em 31/12/2026, na branch `codex/m006-auditoria`, com Node v24.24.0, executei
`node --test "tests/unit/*.test.js"`. Saída 1. O executor agregou os resultados por arquivo.
Os quatro anteriores passaram e os dois novos falharam. Repeti com
`node --test --test-isolation=none "tests/unit/*.test.js"` para detalhar os casos.
Dos 78 testes, 73 passaram e 5 falharam, todos novos. Mantive as falhas ativas.
Motores e views intactos.

## Falhas reproduzidas

Gravidade média quando a falha pode alterar a partida e baixa quando afeta uma API com caminho seguro já usado na aplicação. Os testes exercitam os motores diretamente.

| Caso | Gravidade | Reprodução e efeito | Correção sugerida |
|---|---|---|---|
| Cidade, revotação | Média | Após empate A/B, A vota em C e B em A. O empate A/C encerra o dia sem expulsão. Em `applyTally` apenas o vencedor isolado é validado. A tela já restringe a lista. | Validar cada alvo com contagem positiva contra `s.revote` antes de apurar, nas duas modalidades. |
| Cidade, autovoto implícito | Média | Com três vivos, `voteCounts` aceita três votos em A. Para isso A teria de votar em si, vedado em `vote`. | Limitar cada alvo a vivos menos um e preservar o teto global de vivos. |
| Quem, equipes | Média | Com quatro pessoas, `[[0,1],[2,4]]` passa em `setup`. O jogador 3 fica fora e o índice 4 assume um turno. | Exigir índices inteiros no intervalo de 0 até N−1 antes de conferir unicidade e tamanho. |
| Quem, livre | Média | `markFree` aceita o índice 20 em mesa de 20. O participante inexistente entra em primeiro lugar e o registro fica sem identidade válida. | Validar índice inteiro dentro da mesa antes de consultar ou escrever em `done`. |
| Quem, pureza | Baixa | No prazo, a função exportada `expire` altera diretamente a partida recebida, incluindo histórico e fase. `tick` protege a entrada com cópia. | Separar o auxiliar mutável privado da função pública que clona a entrada. |

## Cobertura e limites

- Cidade percorreu partidas de 4 e 30 pessoas duas vezes por semente (0, 6 e 4294967295). Após cada transição foram verificados entrada intacta, JSON, papéis, sobreviventes e condição de vitória. Também passaram autoproteção sob ataque, bloqueio da repetição, investigação e votos envolvendo mortos e segundo empate válido.
- Vitória simultânea é inalcançável pelas ações atuais. Cada resolução elimina no máximo uma pessoa e termina imediatamente ao atingir paridade ou eliminar o último assassino. Com três vivos e um assassino, o teste percorre cada expulsão possível e verifica o bloqueio da próxima noite.
- Quem passou em pausas e retomadas duplicadas, ações no prazo e depois dele, equipes 3 × 2, empate, privacidade e classificação com 20 pessoas, última carta, baralho inicial insuficiente, filtro de vistas e restauração JSON. Na equipe menor uma pessoa repete para igualar turnos por equipe.

## Referências e comparação

Todas as fontes abaixo foram consultadas em **31/12/2026**. A confiança indicada vale para a variante descrita. As fontes divergem e nenhuma estabelece um padrão brasileiro único.

- [Tempojunto, relato familiar brasileiro](https://www.tempojunto.com/2018/07/19/cidade-dorme-e-um-jogo-que-envolve-os-filhos-de-varias-idades/) — média, relato direto com esclarecimentos da autora. Sustenta a sequência relativa assassino, anjo e detetive [C1] e a resposta privada binária [C4]. A versão simplificada dá ao detetive a decisão final do dia.
- [Buzzin, guia de Cidade Dorme](https://playbuzzin.com/pt/artigos/cidade-dorme-como-jogar-regras-papeis-apps) — média a baixa, guia comercial com ano divergente entre índice e página. Chama detetive antes do anjo. Admite autoproteção e relata mesas que vedam repetir o alvo. Revela o papel nas duas eliminações, preserva todos no empate e dá vitória ao crime na paridade [C5]. Coincide com esses padrões do motor. Ocultar papel e revotar uma vez são opções locais.
- [Cidade Dorme, roteiro comunitário](https://pt.scribd.com/document/840785340/CIDADE-DORME) — baixa, publicação de usuário sem revisão identificada. Também usa paridade e sugere dois assassinos para sete pessoas, acrescentando um por quatro extras acima de quinze. O Buzzin indica 1/2/3/4 para 5–6/7–9/10–12/13–18. [C2] usa 1/2/3/4 para 4–7/8–11/12–15/16–30. Em especial, quatro para trinta é escolha de equilíbrio a validar em mesa.
- [A Cidade Dorme, roteiro com médico](https://www.scribd.com/document/380443062/A-Cidade-Dorme) — baixa, texto contraditório sobre salvar a si mesmo, mas descreve alternância da autoproteção. Isso não resolve a repetição de terceiros. O motor separa as duas opções. A exclusão de aliados como alvos [C3] e chamadas simuladas de mortos [C6] são decisões locais sem confirmação uniforme.
- [Guia Decola, brincadeira escoteira](https://www.guiadecola.com.br/jogos/quem-sou-eu-testa/) — média, roteiro prático brasileiro. A negativa passa a vez [Q1].
- [TretasGame, Quem Sou Eu?](https://tretasgame.com.br/jogos/quem-sou-eu) — alta para o próprio aplicativo, baixa para generalizar. Palpite errado passa a vez e permite nova tentativa em turno futuro [Q2]. Premia quem descobre antes. O clássico do Resenha usa ordem de acerto, com desistentes ao fim [Q4]. Nos modos por pontos, 2 por acerto ou 1 com dica tarifada [Q3] e vitória compartilhada [Q6] são escolhas locais. [Q5] reinicia o conjunto se sobrarem menos de duas identidades por pessoa, mesmo havendo cartas inéditas.

## Pendências documentais

Buscas pela expressão exata “Cidade Não Dorme” com brincadeira, assassino, jogo e nos domínios da [Google Play](https://play.google.com/store/apps) e da [App Store](https://apps.apple.com/br/) em 31/12/2026 não confirmaram variante, aplicativo ou modo específico. Confiança baixa para concluir ausência, pois a busca depende de indexação. Manter o termo pendente.

Nesta worktree faltam `docs/STATUS.md`, `docs/HANDOFF.md` e `docs/REGRAS_E_FONTES.md`. A única referência preliminar encontrada, `kit-original/docs/REGRAS_E_FONTES.md`, linha 11, descreve Quem como protótipo de turno simples e registra Cidade Não Dorme como não confirmado. Não contém as decisões numeradas. A comparação acima usa os comentários e o comportamento dos motores. A conferência com o documento definitivo permanece pendente.
