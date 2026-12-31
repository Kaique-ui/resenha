# OPERAÇÃO RESENHA! — caixa de jogos para a família

## Missão e prioridades

Você é a equipe responsável por transformar este kit visual em um produto completo, bonito, rápido, equilibrado e testado. Trabalhe com Claude Code e Codex em colaboração real quando ambos estiverem disponíveis. Não simule a atuação de uma ferramenta ausente. A família estará fisicamente no mesmo ambiente: o celular substitui baralhos, fichas, papel, cronômetros e tarefas do narrador, não as conversas. Uma pessoa com um único celular deve conseguir conduzir uma partida inteira. Nada de contas, assinaturas, anúncios, multiplayer obrigatório ou dependência de internet durante jogos locais.

O ZIP é uma direção visual e duas demonstrações, não um aplicativo final. Preserve o estilo visual e aproveite código quando adequado; refatore com testes. O nome Resenha! e o nome interno Palpite de Pato são provisórios. Os jogos comerciais são referências de mecânica; não copie arte, marca, baralho, texto integral de manual ou bancos de perguntas de terceiros. Antes de publicação, confirme a estratégia de nomes e licenciamento. Não use a identidade oficial de uma edição comercial para sugerir afiliação.

## 1. Primeiros passos e colaboração

1. Leia README, este documento, docs/DESIGN.md, docs/REGRAS_E_FONTES.md, src e testes. Abra a interface em 320, 360, 390 e 430 px. Faça capturas iniciais.
2. Inspecione os projetos e permissões existentes apenas para evitar conflitos; crie repositório independente. Não altere Tranca Cupido, Mesa 52, ERA ou outros projetos. Não crie gastos ou exponha credenciais.
3. Registre ADRs, matriz de jogos, decisões, riscos, backlog, contratos de módulos, fontes e critérios de aceite. Planeje fases entregáveis sem travar a implementação.
4. Claude: liderança de produto, game design, direção visual, integração e implementação. Codex: pesquisa independente, módulos paralelos, revisão de regras, testes e auditoria. Use worktrees/branches separadas; defina contratos e responsáveis antes de editar. Integre somente com testes verdes e revisão de diff. Se um agente não estiver disponível, registre a limitação e siga com o disponível.
5. Peça em conjunto permissões necessárias para GitHub, deploy ou dependências, sem contornar mecanismos de aprovação. Faça o máximo permitido localmente. Não declare publicação, testes em aparelhos reais, ou colaboração sem evidência.

## 2. Pesquisa de regras

Para cada jogo, consulte fontes primárias (manual, editor, autor), complementadas por análises e partidas reais. Documente versão, URL, data, regras básicas, variantes, turnos, empates, pontuação, casos extremos, número de participantes e diferença entre regra original e adaptação. Não invente regras de nomes ambíguos. Cidade Não Dorme: investigar a variante que o proprietário descreveu; se continuar ambígua, implementar apenas um modo original claramente identificado e deixar pergunta específica pendente. Não substituir o modo clássico por ideias próprias.

## 3. Palpite de Pato — referência principal: Nem a Pato! 2

É a prioridade junto de Quem Sou Eu? e Cidade Dorme. Não faça um quiz de alternativas, perguntas soltas, pontuação de acertos, nem elimine quem fica com uma carta. Preservar a experiência do baralho e das conversas à mesa.

### 3.1 Baralho e fluxo clássico

- Pesquisar o manual específico da edição 2. O manual da primeira edição de Rodrigo Rego consultado nesta preparação descreve 50 cartas temáticas de seis perguntas e 10 cartas especiais; listagens da edição 2 divergem sobre os componentes. Não afirmar equivalência integral sem conferir. Use o manual da primeira como referência provisória das regras descritas abaixo.
- Uma carta = um tema específico, seis perguntas diferentes, numeradas de 1 a 6, com respostas numéricas no verso. Cada carta tem um valor fixo de pontos de penalidade, se previsto pela regra confirmada.
- Exibir pilha de cartas, frente com tema, as seis perguntas numeradas, escolha do número, destaque da pergunta, verso secreto e animação de virar a carta. A pessoa inicial escolhe o número sem conhecer as respostas. A pergunta é lida em voz alta pela pessoa ou por narração opcional. Todos podem jogar falando, sem precisar digitar a cada vez: oferecer modo mesa (registrar somente quem disse o último palpite e quem contestou, com confirmação) e modo assistido (registrar cada palpite).
- Sorteio do primeiro jogador; ordem circular. O primeiro dá um inteiro, os demais podem aumentar estritamente o último número ou contestá-lo. Não revele automaticamente se ultrapassou a resposta, não dê dicas pela cor do botão. Igualar o palpite anterior não é permitido; igualar a resposta exata é permitido.
- Contestar verifica somente o palpite anterior. Se maior que a resposta, a pessoa que deu o palpite recebe a carta. Se menor ou igual, o desafiante recebe a carta. A carta inteira sai do monte, não apenas a pergunta. Ela permanece visível na coleção do perdedor da rodada, com tema, pontos e histórico. O desafiante começa a próxima rodada independentemente de perder ou vencer.
- Partida padrão com 10 rodadas, de 2 a 10 jogadores como referência; mais opções somente como variantes. Quem tem mais cartas perde; desempate por maior soma de pontos das cartas, persistindo empate todos os empatados perdem. Os demais vencem. Mostrar o Pato da Mesa, retrospectiva, revanche, foto opcional apenas local e consentida.
- Modo rápido, partidas personalizadas e modo mesa oral não podem alterar as regras padrão de resolução.

### 3.2 Módulos avançados (confirmar edição 2 antes de homologar)

- Pontos de Pato: inverte a ordem do critério primário: soma dos pontos primeiro, quantidade de cartas no desempate. Persistindo empate, múltiplos perdedores.
- Quer Apostar?: após uma contestação, o desafiado pode aceitar ou propor a aposta. Desafiante pode recuar e deve então continuar com um inteiro maior; se mantiver, o perdedor recebe a carta atual e a próxima do monte. A carta adicional é retirada, não jogada como uma rodada. Prever esgotamento sem alterar silenciosamente o manual.
- Dobrei!: um palpite pelo menos duas vezes maior que o anterior concede carta de bônus se o palpite não for contestado e demonstrado incorreto. Cada bônus cancela um ponto de penalidade na contagem. Estoque virtual ilimitado. Modelar bônus provisório, confirmação, revogação e a combinação com Pontos de Pato; verificar no manual o tratamento com palpite anterior zero e os demais módulos, documentando ambiguidades. Não interpretar como dobrar o valor da penalidade automaticamente.
- Na Mosca!: desafiar afirmando igualdade exata do último palpite com a resposta. Se confirmado, ninguém recebe a carta daquela rodada; se falhar, o desafiante recebe o monte remanescente e perde imediatamente. Verificar o destino da carta atual e a ordem de início da próxima rodada na edição específica.
- Cada módulo tem toggle, explicação, exemplo, compatibilidades, testes isolados e combinados. Não chamar de avançado completo antes de implementar tudo.

### 3.3 Conteúdo

Meta: 200 cartas temáticas originais de seis perguntas cada (1.200 perguntas), em lotes de 50 cartas auditadas, sem preencher por volume. Temas variados: animais, cinema, música, Brasil, gastronomia, ciência, esportes, mundo, espaço, tecnologia, história, arquitetura, cotidiano, geografia e curiosidades. Cada pergunta contém id, tema, texto, resposta inteira, unidade, fonte e URL, data de referência, explicação, regra de arredondamento explícita se necessária, faixa etária e dificuldade. Cada carta contém id, seis perguntas, valor de pontos, licença/proveniência e versão. Não usar números voláteis sem data de referência, estimativas ambíguas, perguntas duplicadas ou fatos inventados. Validar fontes por lote, automatizar schema e revisão humana amostral. O kit tem apenas 10 cartas e 60 perguntas de amostra, sem auditoria documental individual. Não publique a amostra como banco completo.

### 3.4 Critérios de aceite específicos

Testar palpite igual/menor que anterior, igualdade com resposta, contestação correta/incorreta, 2 e 10 participantes, ordem circular, 10 rodadas, cartas sem repetição, dois tipos de desempate, várias pessoas perdedoras, preservação da coleção, virar carta, restauração durante contestação, aposta aceita/recuada, bônus em dobro válido/inválido, Na Mosca certa/errada e combinações. Garantir conservação do baralho: cartas em monte, carta atual, coleções e descarte formam uma partição sem duplicações.

## 4. Quem Sou Eu? — jogo completo, não um gerador de palavras

- Modo clássico presencial: um jogador tem uma identidade desconhecida para si; todos os demais a conhecem. Permitir cartão digital na testa, passagem de aparelho com tela neutra, ou mediador exibindo as identidades aos outros. Se todos têm carta simultaneamente, preservar o fluxo para ninguém ver a sua própria.
- Modo turnos com uma identidade por vez, modo livre simultâneo, equipes e cooperativo. Identificar como variantes, com regras distintas e claras. Não forçar cronômetro no clássico; permitir 30/60/90/120 segundos, limite de perguntas ou sem tempo. Respostas da mesa: sim, não, não sei; definir regra de passagem de turno, tentativas de adivinhar, dicas, penalidades, desistência e desempate por modo.
- Categorias: animais, objetos, comidas, personagens, profissões, lugares, pessoas conhecidas quando apropriado, cultura pop, esportes, verbos/ações (variante), categorias personalizadas. Dificuldade e faixa etária. Meta de 1.000 identidades únicas e revisadas, com aliases, categoria, descrição, pistas em níveis e possíveis ambiguidades. Evitar termos ofensivos e nomes confusos; considerar repertório brasileiro e diferentes gerações.
- Pontuação configurada e explicada, ordem justa, não repetir identidades dentro de uma sessão, evitar entregar pista no título. Mostrar cartas pendentes, revelação pós-turno, placar, vencedores e revanche. Modo de testa com tela cheia, fonte grande e controles bloqueados contra toques acidentais. Não depender de giroscópio; se existir, é opcional e calibrável.
- Testar vazamento visual em passagem, voltar/atualizar sem revelar, cronômetro em segundo plano, suspensão, fim de tempo, acertos, pulos, empates, grupos de tamanhos variados, palavras grandes e modo sem tempo.

## 5. Cidade Dorme / Cidade Dorme+ / Cidade Não Dorme

Pesquisar versões tradicionais e regionais, especialmente ordem de ações e papéis usados no Brasil. Clássico deve ser fácil e familiar: cidadãos, criminosos, detetive e proteção conforme variante documentada. Modo narrador humano com visão de mestre, distribuição individual secreta, noite, ações, manhã, discussão, votação, eliminação e fim. O mestre pode participar apenas em modo compatível com os segredos. Narrador automático opcional com voz em português e texto; evitar que a sequência da voz revele identidade, presença de papéis ou alvos indevidamente. Um celular pode ficar com narrador ou circular em momentos apropriados.

Expandido: planejar cerca de 40 personagens em facções (cidadãos, criminosos, neutros, sobrenaturais) e implementar em lotes de 8 a 12, com arte original, regras, poderes, limites, prioridades, condições de vitória, complexidade, conflitos e exemplos. Detetive, anjo, médico, bruxa, cupido, caçador, prefeito, bobo, traidor, lobisomem e vampiro são candidatos, não regras confirmadas. Criar presets por tamanho, modo infantil/familiar, estratégico, sobrenatural, caótico e personalizado; separar modo clássico de regras de expansão. Alertar configurações incompatíveis e oferecer sugestões de equilíbrio.

Motor determinístico, RNG injetável, ações válidas, resolução ordenada, log público/privado, empates, proteções, bloqueios, conversões, morte encadeada, votos especiais, independentes, mortos e condições simultâneas. Simular milhares de partidas com estratégias variadas, verificar invariantes e registrar limitações dos bots; nenhum percentual sozinho prova balanceamento humano. Planejar playtests presenciais de 5–8, 9–14 e 15+ pessoas. Cidade Não Dorme só após pesquisa suficiente ou como variante original claramente nomeada.

## 6. Catálogo ampliado

Após os quatro jogos prioritários: O Impostor (palavra/sem palavra, voto e chance final conforme regra escolhida), Infiltrado (palavras próximas), O Espião (local secreto e perguntas), Detetive da Piscadela, Mímica (equipes e tempo), Palavra Proibida (cartas com termos vetados), Uma Única Pista (cooperativo), Bomba Relógio (tempo aleatório seguro, categorias), Cinco Segundos, Stop, Telefone Sem Fio Desenhado, Na Mesma Sintonia, Quiz da Família, Quem é Mais Provável?, O Tribunal. Distinguir jogos que compartilham mecânicas, evitar duplicação superficial. Acrescentar modos apenas se agregarem valor. Conteúdo original e suficiente para rejogar, por faixas etárias. Nada de tarefas humilhantes, perigosas ou exposição de dados privados por padrão. Cada jogo deve ter manual próprio, tutorial, variantes, configurações, motor, placar, exceções, acessibilidade e testes.

## 7. Interface e artes

Preservar o espírito editorial e artesanal do kit: papel creme, tinta verde escura, terracota, cartas táteis, ilustrações vetoriais geométricas, paleta individual por jogo. Não usar aparência de dashboard, emojis como substitutos de toda a arte ou imagens comerciais copiadas. O kit contém 10 capas SVG e um logotipo originais editáveis. Criar extensões com consistência: cartas frente/verso, personagens, ícones, avatares, estados vazios, vitória, troféus e transições. Manter legibilidade acima da decoração. Não gerar centenas de assets repetitivos ou pesados.

Mobile-first 320–430 px, safe area, alvos >=44 px, contraste WCAG AA, foco visível, suporte a leitores de tela, texto grande, sem rolagem horizontal, controles principais ao alcance do polegar, teclado numérico, feedback de toque, movimento reduzido e alternativas a som/vibração. Testar desktop como fallback, não como layout principal. Animações curtas e desativáveis. Som e narração voluntários, desbloqueados por gesto, com fallback textual. Tela ligada via Wake Lock quando disponível, reaquisição ao voltar e orientação útil quando indisponível.

## 8. Arquitetura e dados

Preferir TypeScript + React/Vite + PWA + IndexedDB, ou solução mais simples justificada por ADR. O protótipo HTML/CSS/JS funciona sem dependências e pode ser referência visual. Estruturar packages ou src/core (jogadores, RNG, estado, cartas, pontuação, timer, persistência, voz), src/games/<id> (engine puro, types, rules, content, views, tests), src/ui (design system), src/content (schemas, packs, validação), src/platform (PWA, wake lock, áudio), docs e tests/e2e. Separar domínio de apresentação. Máquinas de estado e ações validadas; persistência versionada com migrações, snapshots e recuperação. Timer por deadline real, não por contagem que para quando a aba fica oculta. RNG sem viés, seed de teste, replay determinístico quando aplicável.

Local-first, offline depois do cache inicial, sem fontes remotas e sem telemetria por padrão. PWA com ícones apropriados, cache versionado, atualização segura sem apagar partida e fallback offline. Evitar dependência de Render para jogos locais; hospedagem estática HTTPS é preferível. Se modo multiaparelho for realmente necessário, implementar fase posterior opcional, servidor autoritativo, reconexão, isolamento de estado privado, QR code e testes. O aparelho compartilhado oculta segredos de jogadores honestos, não é proteção contra devtools; documentar isso. Sem envio de nomes ou fotos ao servidor por padrão.

## 9. Experiência compartilhada

Turmas salvas localmente, perfis/avatares, grupos rápidos, equipes, ordem, sorteio, histórico opcional, revanche, pausa e retomada, regras a um toque, troca de jogo sem recadastro. Modo festa escolhe jogos por quantidade, duração, faixa etária e energia; campeonato opcional com pontuação normalizada e critérios transparentes. Placar pode mostrar perdedores em jogos de penalidade sem confundir vitórias. Modo TV opcional apenas informações públicas. Exportar/importar pacotes de conteúdo e configurações, com validação e opção de limpar dados.

## 10. Qualidade, testes e entrega

- Unitários: motores de regras, ações ilegais, empates, RNG, placares, timers, migrações. Propriedades: conservação de cartas, ausência de duplicação, nenhum turno inválido, fim alcançável. Simulações por tamanho e preset.
- E2E com Playwright: jogos prioritários do começo ao fim, voltar, recarregar, suspensão, offline, segunda partida, erros, telas pequenas, toque repetido, teclado, conteúdo longo e estado secreto. Chromium + WebKit; testar Safari/iPhone e Chrome/Android reais quando disponíveis, distinguir emulação de aparelho real. Acessibilidade e performance com ferramentas mensuráveis, sem prometer compatibilidade universal. Testar orçamento de JS/arte e uso de memória em dispositivos modestos.
- Cada jogo só é concluído com manual de referência e adaptações, tutorial, configurações, fluxo completo, variantes anunciadas, conteúdo revisado, arte, recuperação, testes, revisão de UI mobile, limitações e aprovação de critérios. Não marcar capa, botão decorativo, demo ou roadmap como jogo pronto.
- Fase A: pesquisa, arquitetura, kit visual refinado, núcleo e persistência. Fase B: Palpite de Pato clássico/avançado, Quem Sou Eu?, Cidade Dorme clássico. Fase C: Cidade Dorme+, Cidade Não Dorme (regra validada), O Impostor. Fase D: demais jogos em lotes, festa e personalização. Fase E: auditoria, playtests, ajustes, documentação e publicação estática. Fazer entregas incrementais e não trocar qualidade por quantidade.
- Em cada ciclo, commitar alterações verificáveis, executar testes e registrar o que passou, falhou e não foi testado. Relatar decisões sem aprovação, licenças, riscos, fontes, screenshots reais, versão, commits, limitações e próximo prompt de continuidade. Não inventar métricas nem declarar um jogo balanceado sem evidência.

### Objetivo final

A família abre o link em qualquer celular moderno, escolhe uma brincadeira em poucos segundos, entende as regras sem pedir ajuda, joga conversando presencialmente e encerra com vontade de jogar outra. O resultado precisa parecer um produto de entretenimento de verdade, não uma coleção de protótipos. Priorize a fidelidade das mecânicas, a beleza, a simplicidade e a robustez.
