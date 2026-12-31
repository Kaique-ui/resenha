# Missão 008 — Mimicando

## Pesquisa de regras

Consulta em 31/12/2026. As comparações abaixo servem para distinguir mecânicas. As lacunas de Mimicando continuam abertas para a coordenação.

### Mimicando (NIG Brinquedos, ref. 1130)

- A [ficha da NIG](https://nigbrinquedos.com.br/produto/mimicando/) e o [catálogo de 2025, p. 80](https://nigbrinquedos.com.br/wp-content/uploads/2025/03/CATALOGO-NIG-2025-baixa.pdf#page=80) têm confiabilidade alta para componentes e dinâmica geral. Há 240 cartas, tabuleiro com percurso, peões e uma ampulheta. O participante representa o tema por gestos. A ampulheta limita a tentativa e o valor indicado na carta determina o avanço em casas.
- A [Ludopedia](https://ludopedia.com.br/jogo/mimicando) registra lançamento em março de 2020, cinco categorias e 2 a 12 jogadores. Confiança média por ser cadastro comunitário. O [varejista Kits e Gifts](https://www.kitsegifts.com.br/jogos/jogos-em-geral/mimicando-jogo-de-mimica-nig) lista seis peões e dois ou mais participantes. A [Ioiô de Pano](https://www.ioiodepano.com.br/jogo-de-mimica-mimicando-nig) informa 2 a 6. Confiança baixa para limites de participação. A quantidade de peões não determina quantas equipes jogam.
- Não localizei manual público da NIG. Permanecem sem confirmação o número de equipes, quem pode responder e quem avança, os segundos da ampulheta, a escala de pontos, o passe, as casas especiais e eventuais palpites simultâneos. A chegada aparece no tabuleiro, mas faltam os critérios de vitória, de avanço exato e de desempate. A escala de 1 a 3 do lote segue a seção 6 do contrato do Resenha!.

### Comparações de mímica sem desenho

**Charades for Kids, edição com tabuleiro.** O [regulamento hospedado no RulesPal](https://www.rulespal.com/charades-for-kids/rulebook) tem confiança média, com a dinâmica corroborada pela [biblioteca da Universidade da Geórgia](https://guides.libs.uga.edu/c.php?g=1392622&p=10305579). A disputa é individual, com peões, cartas e dado que seleciona a proposta. Os demais dão um palpite por vez em ordem. Quem acerta anda duas casas e quem encena anda uma. Sem acerto, ninguém avança. Na vez seguinte à parada em All Play, todos podem adivinhar juntos e ambos os envolvidos no acerto andam uma casa cada. Vence quem alcançar primeiro o fim, sem exigir contagem exata. Não encontrei cronômetro, passe ou desempate nessa regra.

**Guesstures, Hasbro B0638.** Fontes primárias de alta confiança, [ficha da Hasbro](https://instructions.hasbro.com/en-us/instruction/guesstures-game) e [manual da edição](https://assets-us-01.kc-usercontent.com/500e0a65-283d-00ef-33b2-7f1f20488fe2/8e065beb-c7e2-4102-8ff4-1aeb6dcc7fe6/B06380001_Guesstures_16_INST.pdf). Duas equipes alternam turnos e revezam o intérprete. Na modalidade principal só os colegas tentam acertar. Um temporizador mecânico derruba quatro cartas em sequência. Cada acerto exige recolher a carta antes da queda e rende 1, 2 ou 3 pontos conforme a dificuldade. Não há percurso nem casas especiais. Após duas rodadas completas, vence a maior soma. Não identifiquei regra explícita para passar ou desempatar.

## Lote 01

600 cartas de classificação livre, de mim-0001 a mim-0600. Ações, animais, objetos e situações têm 80 cada. Profissões e lugares têm 60 cada. Ditados, filmes, músicas e esportes têm 40 cada. São 190 cartas de um ponto, 214 de dois e 196 de três.

Os 30 desafios opcionais vão de des-001 a des-030. Os primeiros 25 não têm requisitos e os últimos cinco pedem dupla sem contato físico. Nenhum exige ficar de pé.

Dificuldade e acessibilidade são estimativas editoriais sem teste em família. Vale testar especialmente a distinção entre siri e caranguejo, variantes regionais de ditados e o reconhecimento de títulos curtos como Rio e O Sol. Pão de Açúcar designa o morro carioca. A marcação sem-som-ok pressupõe que títulos possam ser indicados por gestos em partes.

## Verificação

npm test passou nos seis testes e a validação de conteúdo retornou zero erros. Conferência separada confirmou as duas sequências completas e as contagens por categoria e dificuldade. Oito alterações inválidas em memória foram rejeitadas, incluindo duplicatas de ID e texto normalizado, pontuação divergente, categoria desconhecida, valores de acessibilidade e requisitos indevidos, carta nula e lista ausente. As quantidades específicas da missão foram verificadas separadamente para permitir novos lotes de outros tamanhos.
