# Pesquisa V3 — jogos presenciais com um celular

**Consulta de todos os links, inclusive repositórios, em 31/12/2026.** Ano da estreia salvo indicação de edição. Os links apontam para editoras, manuais (alguns hospedados por terceiros) ou fichas complementares. “Sem desempate localizado” indica lacuna na consulta. As sugestões de implementação abaixo são propostas de teste.

**Prioridade sugerida.** Cofre e Frota já têm contratos e permitem conferir cada jogada sem expor o segredo. Depois, testar pistas por turnos e noite única. Deixar por último mãos simultâneas e reflexos, que perdem informação ou precisão ao passar o aparelho.

**Critério para as 13 referências.** Estudar os procedimentos descritos e escrever motor e instruções próprios. A [Lei 9.610, art. 8º, II](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm) exclui regras de jogos da proteção autoral. Evitar em produto todos os títulos comerciais, logos, textos, ilustrações e composições gráficas das caixas. Cada ficha destaca outros materiais a evitar. Não se presume registro de marca nem autorização sobre acervos de terceiros. Licença indicada conforme arquivo, declaração do autor ou identificação do GitHub no projeto vinculado, apenas para código. Nenhuma importação proposta. **B** indica o motor genérico [boardgame.io, MIT](https://github.com/boardgameio/boardgame.io/blob/main/LICENSE), para estudar fases e turnos quando não foi confirmada implementação específica.

**Convenções das propostas.** Em **1**, bloquear a tela entre pessoas, confirmar destinatário, ocultar ao sair e retomar coberto, sem histórico privado acessível pelo botão voltar nem voz para segredos. Protege de olhadas casuais. Em **vários**, sem servidor, o anfitrião mantém o estado e troca QR de ação e resposta por assento, partida e número de etapa, recusando duplicatas. Mostrar QR privado só ao destinatário. Código curto e semente compartilhada reproduzem apenas elementos públicos. Uma semente que distribui segredos permite reconstruí-los. Os aparelhos precisam estar juntos e confiar no anfitrião. Para reflexos, usar um único árbitro físico.

## 1. Codenames

[CGE, Vlaada Chvátil, 2015](https://filemanager.czechgames.com/storage/files/codenames/rules/codenames-rules-en.pdf), 4+ em equipes, 2–3 com ajustes. Grade de 25 palavras, chave, coberturas de equipes, neutros e perigo, ampulheta opcional. Começa quem tem nove alvos contra oito. Guia dá palavra e número. Equipe indica ao menos uma casa e pode parar após acerto ou tentar até número + 1. Erro encerra a vez. Revelar o último alvo adversário dá vitória imediata ao rival, perigo dá derrota imediata. Sem empate. Pistas zero e ilimitada removem o teto. Manual inclui dupla contra marcador e trio com um adivinhador comum.

- **1** — Guias compartilham a chave, demais precisam da grade pública. Consulta privada alternada preserva segredo, mas interrompe a leitura. Restaurar a grade antes da pista.
- **Vários** — Grade pública comum, chave só nos dois guias, anunciar coordenadas reveladas. Evitar lista de palavras e padrões das chaves. [mderijk, MIT](https://github.com/mderijk/codenames) para geração de grades.

## 2. Codenames Duet

[Chvátil e Scot Eaton, CGE, 2017](https://www.czechgames.com/for-press-games/codenames-duet), 2+. [Manual](https://czechgames.com/files/rules/codenames-duet-rules-en.pdf). Grade de 25, chave frente e verso, agentes, perigo, fichas de tempo e mapa. Cada lado vê nove alvos, três em comum. Pista de palavra e número, tentativas sem teto até parar ou errar. Gasta-se uma ficha por turno normal. Neutro vale só na direção assinalada. Perigo perde mesmo que a outra face o classifique diferente. Encontrar os 15 vence. Esgotado o tempo, prosseguir sem pistas e qualquer erro perde. Sem empate. Campanha varia tempo e erros disponíveis.

- **1** — Chaves diferentes precisam continuar consultáveis. Alternar telas por lado funciona com pausas, nunca mostrar ambas após acerto comum.
- **Vários** — Cada lado recebe sua face e registra neutros direcionais. Evitar mapas e pares impressos. [Gerador de pares de mderijk, MIT](https://github.com/mderijk/codenames).

## 3. The Mind

[Manual](https://themindcafe.sg/wp-content/uploads/2019/06/The-Mind.pdf). Wolfgang Warsch, NSV, 2018, 2–4. Cartas 1–100, níveis, vidas e estrelas. Distribuir tantas cartas por pessoa quanto o nível. Sem turnos, fala ou sinais de valor, baixar a própria menor em ordem crescente. Se pular valores ainda nas mãos, perder uma vida por interrupção e retirar todos os menores. Unanimidade permite gastar estrela para descartar simultaneamente a menor de cada mão. Níveis marcados dão bônus. Completar 12/10/8 níveis com 2/3/4 pessoas vence, perder a última vida encerra. Sem empate. Desafio posterior com jogadas fechadas e conferência no fim do nível.

- **1** — Todos precisam ver as próprias mãos ao mesmo tempo. Revezamento denuncia intenção. Usar papéis numerados e celular para níveis e recursos.
- **Vários** — Mãos locais, declarar número em voz alta ao jogar e confirmar na mesa, sem ordenar por chegada de QR. Evitar símbolos e ilustrações de recompensa. B para transição de níveis.

## 4. Wavelength

[Manual](https://news.lincc.org/sites/default/files/lot-manuals/Wavelength%20rules.pdf). Alex Hague, Justin Vickers e Wolfgang Warsch, Palm Court, 2019, 2–12+. Disco com alvo ocultável, ponteiro, extremos conceituais, marcadores de pontos e lado. Guia vê alvo sorteado, fecha janela e dá pista. Equipe posiciona ponteiro, rival prevê de que lado está o centro. Revelar vale 0/2/3/4 pela zona e 1 ao rival se acertar o lado fora do centro de quatro. Quatro pontos ainda em desvantagem dão novo turno. Ao alcançar 10, maior total vence. Empate exige pares de turnos extras até separar. Cooperativo usa sete cartas e avaliação coletiva.

- **1** — Só guia vê o alvo. Fechar antes de liberar ponteiro e travar escolha antes da previsão. Funciona sem segredo simultâneo.
- **Vários** — Guia recebe posição, equipe envia ângulo, rival confirma lado antes da abertura. Criar escalas e mostrador próprios. [Taajuus, MIT](https://github.com/Hamatti/taajuus).

## 5. Mastermind

[Manual da Pressman](https://www.gameon.cafe/Pdf/GameInstructions/Mastermind_EN.pdf). Mordecai Meirowitz, Invicta, 1971, 2. Tabuleiro, anteparo, pinos de cores e de resposta. Um fixa sequência, outro tenta. Marcar primeiro coincidências exatas, depois cores deslocadas sem reutilizar ocorrência nem indicar posições. Quatro exatas resolvem. Após dez falhas, revelar e dar 11 pontos ao criador. Resposta incorreta do criador exige repetir a partida e dá três ao oponente. Alternar criadores por número par de partidas, maior pontuação de resistência vence. Sem desempate localizado. Dificuldade pode incluir vazios conforme edição.

- **1** — Basta entrada protegida inicial. Cofre segue §7.1 de CONTRATOS, inclusive tentativas + 1 em falha e empate dividido. Exemplo com segredo AABC e tentativa AAAA dá dois exatos e zero parciais.
- **Vários** — Criador mantém código, recebe tentativas e devolve contagens. Revelar para conferir histórico. Evitar desenho do tabuleiro e embalagem. [bvelt/mastermind, MIT](https://github.com/bvelt/mastermind).

## 6. Batalha Naval

[Origem em papel, autoria coletiva incerta, Milton Bradley, 1967](https://www.museumofplay.org/toys/battleship/), 2. [Hasbro](https://www.hasbro.com/common/instruct/Battleship.PDF). Cada maleta tem dois mapas 10×10, cinco barcos de comprimentos 5/4/3/3/2 e marcadores. Posicionar horizontal ou verticalmente dentro da grade sem sobrepor. Alternar coordenadas, informar água, acerto e naufrágio ao completar o casco. Último barco perdido encerra imediatamente, sem empate. Salva dá tantos disparos quanto barcos próprios restantes.

- **1** — Mapas privados permanentes, mas só o atirador precisa consultar se o motor resolver. Frota §7.2 separa passagem e mira. Distância diagonal obrigatória por padrão, rajada e mapa reduzido são escolhas locais.
- **Vários** — Cada dono resolve tiros recebidos em seu mapa. Na salva fechar lista sem repetições antes da resposta. Evitar silhuetas e maleta comercial. [Dbz/Battleship, MIT](https://github.com/Dbz/Battleship).

## 7. Coup

[Manual](https://northstreetgames.com/images/Rulebooks/Coup-Rules.pdf). Rikki Tahta, La Mame Games, 2012, edição Indie Boards & Cards, 2–6. Quinze influências em cinco trios, moedas e resumos. Começar com duas ocultas e duas moedas. Obter renda, auxílio, pagar sete para derrubar influência ou alegar poder de arrecadar, trocar, roubar ou atacar. Com dez ou mais, golpe obrigatório. Resolver contestação da alegação antes de bloqueio e eventual contestação deste. Quem prova devolve e repõe a carta, desafiante perde influência. Blefe descoberto custa influência e invalida alegação. Contestar em falso um ataque pode custar as duas cartas. Último com influência vence, sem empate normal. Duelo básico reduz a uma moeda o início do primeiro jogador, há preparação avançada por seleção.

- **1** — Todos podem reagir e conferir mãos. Memorizar duas funciona parcialmente. Pausar para consulta de todos em ordem fixa evita denunciar dúvida. Trocas exigem tela privada.
- **Vários** — Mãos locais, fechar reações em ordem de assento antes de prosseguir, reposição privada. Evitar elenco, retratos e resumos. [Cheneth/coup-online, MIT](https://github.com/Cheneth/coup-online).

## 8. Love Letter

[Manual Z-Man, 2019](https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/LL_Rulebook_with_Bag-1.pdf). Seiji Kanai, Kanai Factory, 2012. Edição de 2–6 com 21 cartas, referências e fichas de favor. Reservar uma fechada, em dupla retirar também três abertas. Cada pessoa guarda uma, compra outra e descarta uma aplicando efeito. Combinações específicas obrigam descarte da Condessa. Descartar Princesa elimina inclusive sob efeito alheio. Último ativo ou maior valor quando acaba a compra ganha favor, todos os empatados no topo recebem. Único sobrevivente entre usuários da Espiã ganha favor extra. Meta 6/5/4/3/3 para 2–6, vitória compartilhada se simultânea. Modo clássico para até quatro reduz o baralho a 16.

- **1** — Mãos persistentes, mas pequenas. Motor compara sem abrir ao público e mostra inspeção só ao autor. Troca exige nova consulta privada do afetado.
- **Vários** — Entregar compras individualmente, registrar descartes públicos e invalidar mão antiga após troca. Evitar hierarquia narrativa, personagens e redação. [user01/love-letter, MIT](https://github.com/user01/love-letter) para estudar informação parcial.

## 9. Just One

[Repos Production](https://www.rprod.com/index.php/en/games/just-one), [manual](https://cdn.1j1ju.com/medias/1f/0e/8f-just-one-rulebook.pdf). Ludovic Roudy e Bruno Sautter, 2018, 3–7. Cartas com cinco opções, suportes e canetas. Separar 13. Adivinhador escolhe número sem ver. Demais escrevem uma pista cada e excluem inválidas e todas as equivalentes antes de mostrar. Uma tentativa. Acerto guarda ponto, passe perde carta, erro perde também a seguinte ou desconta acerto anterior se era a última e houver ponto. Sem pistas restantes, descartar a atual. Avaliação coletiva 0–13, sem empate. Com três, cada ajudante escreve duas.

- **1** — Escrita independente pode ser sequencial se ninguém vir entradas anteriores. Adivinhador desvia o olhar na revisão coletiva de flexões e homófonos. Desativar sugestões do teclado quando possível.
- **Vários** — Distribuir termo aos ajudantes, fechar envios antes da comparação no aparelho de um deles. Criar banco e agrupamentos próprios. [JustOneBot, MIT](https://github.com/kesslermaximilian/JustOneBot).

## 10. Spyfall

[Cryptozoic](https://cryptozoic.com/products/spyfall-game), [manual](https://fgbradleys.com/wp-content/uploads/rules/Spyfall%20-%20rules.pdf). Alexandr Ushan, Hobby World, 2014, 3–8. Pacotes por local com ocupações e um espião, guia de locais e relógio. Todos menos um conhecem o cenário. Perguntado responde e escolhe próximo, sem devolver imediatamente. Em oito minutos cada pessoa pode interromper uma vez para acusar. Exige unanimidade dos demais exceto acusado, falha retoma tempo. Espião pode se revelar e tentar o lugar uma vez. Esgotado prazo, rodada final de acusações. Espião leva dois se escapar, quatro se acertar local ou condenarem inocente. Se descoberto ou errar, demais ganham um cada, mas o acusador bem-sucedido recebe dois no total. Maior soma após rodadas acordadas, sem desempate localizado. Variante interpretativa usa ocupações.

- **1** — Memorizar na distribuição funciona. Exibir lista completa igualmente a todos, inclusive ao espião. Consulta seletiva denuncia.
- **Vários** — Enviar função privada, manter relógio e acusações no anfitrião. Evitar catálogo de combinações e mapa. [tannerkrewson/spyfall, MIT](https://github.com/tannerkrewson/spyfall).

## 11. One Night Ultimate Werewolf

[Bézier Games](https://beziergames.com/collections/all-games/products/one-night-ultimate-werewolf), [manual](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/One%20Night%20Ultimate%20Werewolf%20Instructions.pdf). Ted Alspach e Akihisa Okui, 2014, 3–10. Cartas de papéis, fichas de referência e locução opcional. Uma noite, debate e voto simultâneo. Trocas alteram equipe, mesmo sem ciência do jogador. Maior votação elimina todos os líderes empatados a partir de dois votos. Um por pessoa não elimina ninguém. Vitória e exceções detalhadas ao final. Variante do lobo sozinho permite consultar o centro.

- **1** — Reconhecimento mútuo vira recibos privados, voto simultâneo vira voto lacrado. Passar por todos inclusive inativos. Não chamar pessoas por poder.
- **Vários** — Recolher escolhas antes de emitir resultados privados, revelar votos juntos. Evitar elenco ilustrado, roteiro e áudio. [TylerYep/wolfbot, MIT](https://github.com/TylerYep/wolfbot).

## 12. Monikers

[Alex Hague e Justin Vickers, 2015](https://boardgamegeek.com/boardgame/156546/monikers), Palm Court, 4–16+ na referência clássica. [Manual anterior](https://fungames4casualplayers.com/wp-content/uploads/2022/03/Monikers.pdf). Cartas de identidades com valores e relógio. Formar monte comum por seleção, alternar equipes em turnos de 60 segundos. Permitir passes, devolver pendentes, encerrar etapa quando esgotar. Reembaralhar as mesmas cartas para cada restrição sucessiva, descrição livre sem o nome, uma palavra, gestos. Somar valores conquistados nas três etapas. Maior total vence, sem desempate localizado. [Reedição CMYK](https://www.cmyk.games/products/monikers) elimina valores diferenciados.

- **1** — Só quem dá pistas vê a carta. Ocultar ao soar o tempo e devolver a incompleta. Seleção individual coberta.
- **Vários** — Enviar próximo item ao condutor ativo, centralizar passes e acertos com identificadores únicos. Evitar seleção de nomes, biografias e arte. [Fishbowl, MIT](https://github.com/avimoondra/fishbowl).

## 13. Taco Gato Cabra Queijo Pizza

[Dave Campbell, Dolphin Hat Games, 2018](https://boardgamegeek.com/boardgame/253664), [edição Blue Orange](https://blueorangegames.eu/wp-content/uploads/2023/05/TacoCat-Rules-EN.pdf), 2–8. Cartas comuns e especiais. Distribuir fechadas, virar para fora em ritmo regular enquanto se recita um ciclo. Coincidência exige tocar a pilha, especial exige gesto antes. Último recolhe e reinicia. Antecipar gesto, espiar ou quebrar ritmo também penaliza. Sem cartas, continuar recitando e ser primeiro na próxima reação válida para vencer. Sem desempate de reflexos localizado. Distribuição desta edição varia com a mesa, 12 por pessoa até cinco, 10 com seis, oito com sete ou oito. Não confirmei outra variante interna.

- **1** — Informação futura oculta para todos. Automatizar viradas e usar fichas pessoais sobre a mesa, sem bater no aparelho. Grupo identifica último, repetir evento inconclusivo.
- **Vários** — Um visor comum dita ritmo, demais só registram saldos entre eventos. Latência impede arbitrar por toques remotos. Criar sequência, gestos e imagens próprios. B para pilha e penalidades.

## Noite única para Cidade Dorme+

### O que muda na referência

No [manual da Bézier](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/One%20Night%20Ultimate%20Werewolf%20Instructions.pdf), distribuir uma carta por pessoa e três fechadas no centro. Na caixa básica, acordam em ordem a copiadora, lobos, aliado dos lobos, dupla que se reconhece, vidente, ladrão, causadora de trocas, bêbado e insone. A cópia tem instruções próprias conforme a identidade vista, inclusive verificação tardia se copiar a insone. A vidente consulta outra pessoa ou duas posições centrais. O ladrão pode trocar consigo e conferir o recebido, a próxima troca envolve terceiros às cegas, depois alguém troca consigo pelo centro sem olhar. A insone confere a própria carta ao fim. A ação segue a identidade inicial e a vitória segue a final.

A aldeia procura eliminar pelo menos um lobo ou, sem lobos sentados, evitar qualquer morte. Lobos escapando vencem. O aliado sem lobos precisa sobreviver à eliminação de outro. O caçador eliminado leva seu votado. O personagem que deseja morrer vence ao ser eliminado e pode dividir com aldeia se um lobo também cair. Essas exceções exigem apurar todas as mortes antes de proclamar resultado.

### Triagem das 56 fichas

Números são os IDs de [PAPEIS_CIDADE](PAPEIS_CIDADE.md), excluídos 41, 50, 51 e 57 por descarte prévio. Cada ID aparece uma vez. Critério para 3–7 pessoas sem ataque, mortos prévios ou segundo dia.

|Destino|IDs|Motivo ou ajuste necessário|
|---|---|---|
|Teste inicial|1, 2, 10, 11, 19, 21, 24, 26, 32, 38, 46, 49|Reconhecimento, consultas, duas trocas e objetivo pessoal definidos abaixo|
|Viáveis em módulos|7, 8, 20, 27, 45|Retaliação, voto duplo, nova votação, abertura e marca cabem em um dia. Testar um por vez com 5+ para medir influência|
|Viáveis com registro de ações|12, 29, 36, 40, 42, 43, 44|Rastreio e comparação exigem fotografia inicial. Disfarce, inspeção, ocultação e roubo precisam especificar quais pistas afetam|
|Viáveis com alvo ou previsão|47, 48, 53, 54, 55, 59|Sobrevivência, vínculo, aposta, alvo, adesão e votos recebidos cabem no encerramento. Reservar para 6–7, pois três votos em si são impossíveis com três pessoas|
|Redesenhar em conjunto|13, 15, 22, 23, 25, 37|Prisão, limpeza, repulsão e bloqueio só rendem se houver poderes compatíveis. Em trio podem apagar a única pista|
|Redesenhar equipe hostil|31, 33, 34, 35|Assassino pode ser tema alternativo. Alfa e Adormecido perdem gatilho. Cúmplice precisa de objetivo sem lobos|
|Fora sem ataques|3, 4, 5, 6, 14, 17, 18, 30, 39|Proteção, veneno, armadura, aviso e sabotagem dependem de golpes ou criam exclusão antes do único debate|
|Fora sem histórico|9, 16, 28, 52, 56, 58, 60|Leitura de mortos, recado, herança, coleção, pista póstuma e metas de dias posteriores não têm janela suficiente|

### Proposta original para teste com 12 papéis

Modo separado das prioridades do clássico. Sem narrador humano obrigatório. Publicar composição, embaralhar com RNG do projeto, dar uma carta por assento e três ao centro A/B/C. Guardar distribuição inicial imutável e cópia de trabalho. Centro nunca age. Duas passagens privadas em ordem de assento, uma para ler papel e registrar escolhas, outra para receber resultado. Cada pessoa confirma ambas, mesmo sem ação. As etapas abaixo são internas ao motor. Nenhuma escolha depende de resposta intermediária.

|Ordem|Papel inicial|Efeito obrigatório se sentado|
|---|---|---|
|0|Cidadão|Sem consulta. Debate e vota.|
|0|Bobo da Corte|Sem consulta. Objetivo individual da carta final.|
|1|Lobisomem|Conhece os demais lobos iniciais sentados. Se sozinho recebe só essa informação. Não ataca.|
|1|Gêmeos|Duas cartas no conjunto. Cada um sabe o assento do par ou que ficou no centro.|
|2|Detetive|Escolhe outro assento e descobre se começou como lobo.|
|2|Oráculo|Escolhe duas posições centrais distintas e sabe quantos lobos havia nelas.|
|2|Bibliotecário|Indica um papel da lista pública e sabe se alguma cópia começou sentada.|
|2|Cartógrafo|Escolhe outros dois assentos distintos e sabe se começaram na mesma facção. Bobo é independente.|
|3|Ilusionista|Escolhe outros dois assentos distintos e permuta suas cartas sem vê-las. Pertence à cidade neste modo.|
|4|Amnésico|Escolhe uma posição central e troca a carta que está agora em seu assento pela central. Descobre somente se recebeu carta da cidade.|
|5|Vigia|Escolhe outro assento e sabe se entrou em alguma troca, inclusive a segunda de duas.|
|5|Fotógrafo|Escolhe um assento, inclusive o próprio, e recebe o número de trocas daquele assento, de zero a duas.|

Todos são cidade salvo lobo e Bobo. Mesmo deslocado, o Amnésico inicial executa a troca no assento de origem. Ninguém herda ação. Rejeitar alvo inválido antes de confirmar. Sem consulta livre à identidade final.

**Composições cumulativas.** Com três, usar dois Lobisomens, Cidadão, Detetive, Amnésico e Vigia. Com quatro acrescentar Ilusionista. Com cinco acrescentar Oráculo. Com seis acrescentar Cartógrafo. Com sete acrescentar Fotógrafo. Para testar Gêmeos com 5+, substituir Cidadão e Vigia juntos. Bibliotecário pode substituir Oráculo. Bobo substitui Cidadão com 6+ sem Gêmeos. São hipóteses, inclusive o risco de dois lobos entre três.

**Dia e resultado.** Debater por três minutos, depois cada pessoa registra em segredo outro assento ou “ninguém”. Revelar em conjunto. Só eliminar líder individual com pelo menos dois votos e mais votos que “ninguém”. Qualquer empate no topo poupa todos. Com lobo sentado ao final, cidade vence se eliminar lobo, senão vencem lobos. Sem lobo sentado, cidade vence sem eliminação. Se eliminar inocente sem lobos, cidade perde e não há vencedor coletivo. Bobo final ganha individualmente apenas se eliminado, podendo dividir com lobos. Revelar distribuição, trocas, votos e equipes finais. Sem paridade, nova noite ou desempate.

**Casos de aceitação para o protótipo**

- Três votos circulares e dois lobos no centro final dão vitória à cidade. Com um lobo sentado, o mesmo voto dá vitória aos lobos.
- Ilusionista troca Amnésico com lobo. Amnésico inicial envia esse lobo ao centro e recebe Cidadão. Fotógrafo que consultou o assento do Amnésico registra duas trocas. Detetive que o consultou informa que começou sem lobo.
- Dois votos em lobo e dois em “ninguém” preservam o lobo. Se o eliminado for Bobo com lobo sentado, ambos vencem.
- Retomar entre passagens não pode aplicar trocas novamente nem abrir o recibo anterior. Comparar duração e taxa de vitória por tamanho de mesa e presença de lobo final antes de recomendar equilíbrio.
