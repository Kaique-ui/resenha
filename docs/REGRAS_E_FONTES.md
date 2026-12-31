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

## Cidade Dorme+ (narrador humano assistido) — v0.2

Fichas completas: `docs/PAPEIS_CIDADE.md` (60 papéis do kit V2 formalizados pelo Codex, missão 009: 13 família, 26 avançado, 17 experimental, 4 descartados). Catálogo do app gerado por script (`scripts/build-papeis.mjs` → `app/content/cidade-plus/papeis.json`). Referências públicas consultadas só como ideia; licenças auditadas em `reports/009-papeis-cidade.md`; **nenhum código, texto ou arte copiado**.

| Código | Decisão |
|---|---|
| CP1 | Poderes **não** são automáticos: o app dá composição, sorteio secreto, roteiro noturno por prioridade (10 bloqueio, 20 proteção, 30 ataque, 40 investigação, 50 informação), cargas, mortes, votação e registro; quem narra resolve cada poder pela ficha. |
| CP2 | Papéis mortos continuam no roteiro (inativos), como C6, para a narração não revelar mortes. Atacantes (Assassino, Lobisomem, Lobo Alfa) acordam juntos. |
| CP3 | Reconhecimento: atacantes, Cúmplice e Lobo Adormecido veem os atacantes; Gêmeos se veem. Atacantes não veem o Cúmplice. |
| CP4 | Composição: hostis < metade, ≥1 atacante, ≥1 papel da cidade, cartas únicas (exceto Cidadão/Assassino/Lobisomem; Gêmeos em par), descartados bloqueados, experimentais com aviso. Presets usam só família/avançado. **Nenhuma composição é chamada de equilibrada.** |
| CP5 | Vitória sugerida pela regra proposta nas fichas (sem atacante vivo → cidade; hostis ≥ demais vivos → hostis; após o 6º dia → empate); quem narra confirma e marca metas pessoais de independentes. |
| CP6 | Dia: maior total elimina; empate sem Juiz = ninguém sai (ou a mesa escolhe entre empatados). Peso do Prefeito revelado é somado à mão. |
| CP7 | Arte: cada carta usa o selo vetorial da facção + monograma do papel. Ilustração individual por papel: pendente. |

**Cidade Não Dorme [P3]:** nenhuma fonte confiável encontrada (pesquisa de Claude e de Codex). Pergunta pendente: *como a família joga essa variante? A cidade fica de olhos abertos o tempo todo e os assassinos agem por sinais/piscadas durante o dia?* Nada foi implementado para não inventar.

## O Impostor — v0.2

Regra de referência: jogo popular de dedução social ("impostor"/"spyfall de palavra"), sem manual único. Adaptação própria; nada copiado. Conteúdo: 600 palavras + 150 pares (missão 007).

| Código | Decisão |
|---|---|
| I1 | Quem começa as pistas é sorteado; ordem circular; 1–3 voltas; a mesa pode ir ao debate antes. |
| I2 | Clássico: impostor só vê "você é o impostor" (categoria opcional). **Às cegas** e **Infiltrado** são variantes separadas: o impostor recebe outra palavra (mesma categoria / par parecido) e não sabe que é o impostor. |
| I3 | Voto secreto (celular passa) ou aberto (contagem). Ninguém vota em si. Empate: uma nova votação só entre os empatados; persistindo, o impostor escapa. Opção: empate já favorece o impostor. |
| I4 | Impostores: no máximo ⌊(n−1)/3⌋. Com mais de um (variante **experimental**), acusar qualquer um conta como descoberta; impostores podem ou não se conhecer. |
| I5 | Última chance (opcional): o acusado diz a palavra em voz alta; a tela mostra a palavra para a mesa conferir (sem exigir digitação, acentos não importam). |
| I6 | Placar: mesa vence → +1 a cada inocente; impostor vence → +2 a cada impostor. Partidas de 1, 3 ou 5 rodadas; empate no total = vitória dividida. Palavras não se repetem entre partidas (recicla ao esgotar). Nenhum segredo é falado por voz. |

## Mimicando — v0.2

Pesquisa (missão 008, `reports/008-mimicando.md`): *Mimicando* (NIG Brinquedos, 2020) tem 240 cartas, tabuleiro, peões e ampulheta; o valor da carta determina o avanço. **Manual público não localizado**: número de equipes, tempo, passes, casas especiais e desempate não confirmados. Comparações: Guesstures (Hasbro; 2 equipes, cartas de 1–3 pontos, só a equipe adivinha) e Charades for Kids.

| Código | Decisão |
|---|---|
| M1 | Só a própria equipe adivinha; uma pessoa (ou dupla) encena sem falar; 2–4 equipes, sorteio equilibrado ou troca manual. |
| M2 | Todas as equipes jogam o mesmo número de turnos: no tabuleiro, a chegada só encerra ao fim da rodada; "encerrar antes" só entre rodadas. |
| M3 | Nada pontua depois do prazo (prazo absoluto); pausa congela o tempo e esconde a carta. |
| M4 | Vitória: mais pontos (tabuleiro: casa mais avançada, depois pontos), depois mais acertos; persistindo, vitória dividida. Tabuleiro avança os pontos da carta. |
| M5 | Baralho esgotado: recicla cartas não acertadas; sem nenhuma, a partida termina. |
| M6 | Modos: clássico (1 carta), relâmpago (várias no prazo), malucando (desafio original +1, sempre opcional/pulável), duplas (equipes ≥3), cooperativo (meta de acertos). Passes 0–3 ou livre (não confirmados no manual). |

## V3 — novos jogos (fontes em `docs/PESQUISA_V3.md`; nomes, textos, arte e conteúdo originais)

| Código | Decisão |
|---|---|
| G1 | **Código da mesa**: semente de 25 bits em 5 caracteres (sem 0/O/1/I). Cada celular deriva a mesma distribuição e mostra só o seu lugar. Não há servidor nem internet. Quem souber o algoritmo pode recalcular os segredos: proteção contra olhadas honestas, como no resto do app. |
| G2 | Um celular sempre que o segredo permite (passar com tela neutra e segurar para ver). Multi-celular só onde várias pessoas precisam ver segredos ao mesmo tempo (Uníssono) ou como opção de conforto (Senha, Onde). |
| S1 | Senha Cruzada (ref. Codenames): grade 5×5; equipes 9/8/7 neutras/1 armadilha, quem começa tem 9; pista = uma palavra fora da grade + número 0–9; palpites até n+1 (0 = livre). A chave não fica no estado salvo, é recalculada da semente. |
| S2 | Dupla (ref. Codenames Duet): cada lado 9 alvos e 3 armadilhas, 15 alvos distintos no total, 9 ou 11 rodadas; acabou o tempo = derrota (sem morte súbita, simplificação). |
| O1 | Onde Estamos? (ref. Spyfall): 6/8/10 min; 1 espião (2 com 7+); cada pessoa acusa uma vez por rodada; acusação pausa o tempo e exige unanimidade dos demais; o espião pode parar tudo e chutar o local. Final: uma acusação por pessoa em ordem. Pontos: espião +2 escapa / +4 acerta o local ou derruba inocente; cidadãos +1, +1 a quem acusou certo. |
| U1 | Uníssono (ref. The Mind): cartas 1–100; níveis 12/10/8/7 para 2/3/4/5–6 pessoas; vidas = pessoas, 1 estrela; recompensas a cada 3 níveis (vida) e no 2º de cada trio (estrela). |
| U2 | Recompensa nunca reduz vidas (teto = max(5, pessoas)) — correção da auditoria 013. |
| C1 | Cofre (ref. Mastermind): 3–6 posições, 4/6/8 cores com símbolos (daltonismo), repetição opcional, 8/10/12 tentativas. Duelo: quem cria ganha 1 ponto por tentativa usada, +1 se o outro não abrir. |
| F1 | Frota (ref. Batalha Naval): 8×8 (4 navios: 4,3,2,2) ou 10×10 (5 navios: 5,4,3,3,2); navios não encostam por padrão; modos clássico, salva (tiros = navios vivos) e rajada (acertou, atira de novo). |
| N1 | Noite Única (ref. One Night Ultimate Werewolf, só mecânica): n+3 cartas, 12 papéis originais; ordem 0–5 (lobos/gêmeos → investigadores → Ilusionista → Amnésico → Vigia/Fotógrafo); cada pessoa age na 1ª volta do celular e recebe o resultado na 2ª. |
| N2 | Lobo sozinho não espia o centro (simplificação); vitória: eliminou lobo → cidade; nenhum lobo eliminado → lobos; sem lobos na mesa, cidade vence se ninguém sair; Bobo da Corte vence se sair. Eliminação exige ≥2 votos, sem empate e mais que "ninguém". |
| A1 | Auditoria 013: votos validados como inteiros não negativos e com soma ≤ vivos (+1 por Prefeito vivo); horários finitos; respostas booleanas; assentos válidos antes de revelar segredos; pausa impede expiração; tabuleiro do Mimicando recalcula a casa pelos pontos. |
