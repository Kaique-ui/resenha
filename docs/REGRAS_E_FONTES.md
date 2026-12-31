# Regras, fontes e decisões de adaptação

Consultas em 31/12/2026. Relatórios completos: `reports/003-auditoria-pato.md`, `reports/006-auditoria-quem-cidade.md`.
Legenda: **[D]** decisão de adaptação tomada sem fonte explícita · **[P]** pendência que precisa de resposta do Kaique ou de fonte.

## Palpite de Pato (referência de mecânica: Nem a Pato!, Grok Games, design Rodrigo Rego)

**Fonte primária lida:** manual da 1ª edição (© 2024) — https://ludopedia-anexos.nyc3.digitaloceanspaces.com/nem_a_pato_manual_de_regras_em_pt_br_272005.pdf (p. 1 regras básicas, p. 2 módulos).
**Edição 2:** manual **não localizado** (Grok, Ludopedia, BGG, YouTube, lojas). Ludopedia indica 2–10 pessoas, 60 cartas e folheto de regras (https://ludopedia.com.br/produto/418813/nem-a-pato-2). Implementação usa a 1ª edição como referência provisória. **[P1]** Se você tiver o folheto da edição 2, fotografe as regras: conferimos diferenças.

Implementado conforme o manual: escolha 1–6 pela pessoa inicial; palpites inteiros estritamente maiores em sentido horário; contestação só do último palpite; palpite > resposta → quem palpitou leva; ≤ resposta (inclui exato) → quem contestou leva; a carta inteira sai do monte; quem contestou começa a rodada seguinte; 10 rodadas; mais cartas perde, desempate por pontos, empate persistente = todos perdem. Módulos: Pontos de Pato (pontos primeiro, cartas no desempate), Quer Apostar? (manter = carta atual + próxima do monte; recuar = palpite maior), Dobrei! (≥ 2× o anterior, bônus cancela 1 ponto, perdido se esse palpite for contestado e errado), Na Mosca! (exato: ninguém leva; errado: leva o monte e perde).

| Código | Decisão |
|---|---|
| D1 | Primeiro jogador sorteado pelo app (manual permite qualquer critério) ou escolhido. |
| D2 | Dobrei! não deixa pontos negativos (piso 0). |
| D3 [P2] | Palpite anterior 0 não gera Dobrei! (2×0 = 0 tornaria qualquer número um "dobro"). Manual não trata o caso. |
| D4 | Na Mosca! errado: a carta da rodada faz parte do monte (é a do topo) e vai junto; partida acaba com essa pessoa como única perdedora. Na Mosca! certo: carta vai para o descarte; quem gritou começa a próxima. |
| D5 | Monte da partida = 50 cartas sorteadas do banco (como a caixa física). Se acabar, a partida termina. |
| D6 | Aposta mantida com monte vazio: leva só a carta atual (aviso na tela). |
| D7 | Palpite máximo 999.999.999.999 para sempre existir um palpite maior (achado da auditoria Codex). |
| D8 | Modo mesa (registro só do último palpite) não é permitido com Dobrei! ligado, para não perder bônus de palpites intermediários. |

**Conteúdo:** 90 cartas originais no banco (82 jogáveis, 8 descartadas por serem contas aritméticas). Todas em `status: rascunho` — fonte e URL por pergunta, mas **sem revisão humana**. O app mostra a fonte no verso.

## Quem Sou Eu?

Fontes (secundárias, nenhuma oficial): Guia Decola (https://www.guiadecola.com.br/jogos/quem-sou-eu-testa/) — "não" passa a vez; TretasGame (https://tretasgame.com.br/jogos/quem-sou-eu) — palpite errado passa a vez. Versão comercial "Eu Sou...?" (Estrela) sem regras acessíveis.

| Código | Decisão |
|---|---|
| Q1 | Clássico: a vez passa ao ouvir "não" (ou ao atingir limite de perguntas/tempo, se configurado). |
| Q2 | Clássico: palpite errado passa a vez. |
| Q3 | Modos com tempo: acerto vale 2, acerto com dica vale 1 (opção "dica custa ponto"). |
| Q4 | Clássico: ranking pela ordem de acerto; desistentes ao fim. Quem descobre primeiro vence. |
| Q5 | Identidades vistas não se repetem entre partidas até zerar nos Ajustes; se o filtro esgotar, o banco recomeça. |
| Q6 | Empate em pontos = vitória compartilhada. |

Modos: Clássico na testa, Rodadas com tempo, Equipes, Cooperativo, Livre simultâneo (variantes documentadas na tela de preparo). Conteúdo: 800 identidades originais em 9 categorias (Codex lotes 01 e 02).

## Cidade Dorme

Fontes (secundárias, divergentes): Tempojunto (relato familiar, ordem assassino → anjo → detetive), Buzzin (guia; autoproteção do anjo, revelação do papel, empate sem eliminação, paridade dá vitória ao crime), roteiros comunitários no Scribd (baixa confiabilidade). Nenhum padrão brasileiro único.

| Código | Decisão |
|---|---|
| C1 | Ordem noturna: assassinos → anjo → detetive. |
| C2 | Assassinos sugeridos: 1 (4–7), 2 (8–11), 3 (12–15), 4 (16–30). Ajustável com avisos. |
| C3 | Assassinos não podem escolher outro assassino. |
| C4 | Detetive recebe sim/não ("é assassino?") — o narrador faz sinal de positivo/negativo. |
| C5 | Crime vence quando assassinos vivos ≥ demais vivos; cidade vence sem assassinos vivos. |
| C6 | Papéis mortos continuam sendo chamados à noite, com espera aleatória (6–11 s no automático), para a voz não revelar quem saiu. |
| C7 | Padrões configuráveis: anjo pode se proteger (sim), repetir alvo em noites seguidas (não), revelar papel de quem sai (sim), empate (ninguém sai | nova votação só entre empatados). |

**Cidade Dorme+ (expansão):** não implementado. Papéis candidatos (vidente, bruxa, cupido, caçador, prefeito, bobo, vampiro…) precisam de lote de design com regras originais.
**Cidade Não Dorme [P3]:** nenhuma fonte confiável encontrada (pesquisa de Claude e de Codex). Pergunta pendente: *como a família joga essa variante? A cidade fica de olhos abertos o tempo todo e os assassinos agem por sinais/piscadas durante o dia?* Nada foi implementado para não inventar.
