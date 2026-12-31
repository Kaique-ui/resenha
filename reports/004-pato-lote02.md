# Missão 004 — Palpite de Pato, lote 02

Em `codex/m004-pato-lote02`, foram criadas 50 cartas em rascunho, de `pato-0201` a `pato-0250`, com 300 perguntas. Nenhuma foi promovida a revisada. Sem commit.

- 20 temas brasileiros nas cartas 0211–0220 e 0231–0240.
- 29 cartas com as seis perguntas livres. As outras 21 são 10+.
- Nenhum tema do primeiro lote foi reutilizado. Não há problemas de cálculo. As medidas convertidas partem de dados publicados e as perguntas de preço tratam do anúncio original nos EUA.
- A dificuldade e a adequação etária são estimativas editoriais. Não houve partida com famílias.

## Verificação

Node 24.24.0. O comando `node scripts/validate-content.mjs` indicou zero erros em 90 cartas de Pato e 400 identidades. O comando `npm test` passou nos dois arquivos de testes e na validação. Uma checagem adicional em Node conferiu sequência dos IDs, status, temas contra o lote 01, médias de dificuldade e URLs HTTPS.

## Confiança por pergunta

Confiança alta nas demais perguntas. Nenhuma de confiança baixa. As seguintes têm confiança média.

| Perguntas | Motivo |
| --- | --- |
| pato-0214-6 | A média de público é a publicada na tabela do torneio, com precisão de uma pessoa. |
| pato-0216-3, pato-0216-4, pato-0216-5, pato-0216-6 | Área e quantidades de bebidas e alimentos vêm de um balanço histórico reproduzido em fonte secundária. Tratar como estimativas. |
| pato-0228-5, pato-0228-6 | Médias históricas do primeiro ano da ponte, sem consulta ao registro original de tráfego. |
| pato-0230-5, pato-0230-6 | Há medidas diferentes da arena em referências históricas. Vale a seção “Arena and hypogeum” indicada nas perguntas. |
| pato-0235-2, pato-0235-3, pato-0235-4 | A fonte distingue a extensão da estrutura da pista demarcada e usa medidas aproximadas. |
| pato-0236-5, pato-0236-6 | Contagens de degraus e janelas na descrição histórica reproduzida pela enciclopédia. |
| pato-0238-3, pato-0238-6 | A ficha separa episódios e histórias. Especiais podem mudar a contagem em outros catálogos. |

## Páginas abertas e usadas

Cada linha identifica a página consultada para as seis respostas da carta. As verificações foram divididas entre o executor e os agentes de pesquisa. Foram usadas fontes institucionais para animais, anatomia, astronomia, produtos da Apple e porções de alimentos. As demais cartas usam a Wikipédia como fonte secundária.

| Carta | Tema | Página |
| --- | --- | --- |
| pato-0201 | Girafa | [San Diego Zoo — giraffe](<https://animals.sandiegozoo.org/animals/giraffe>) |
| pato-0202 | Guepardo | [San Diego Zoo — cheetah](<https://animals.sandiegozoo.org/animals/cheetah>) |
| pato-0203 | Panda-gigante | [San Diego Zoo — giant panda](<https://animals.sandiegozoo.org/animals/giant-panda>) |
| pato-0204 | Avestruz | [San Diego Zoo — ostrich](<https://animals.sandiegozoo.org/animals/ostrich>) |
| pato-0205 | Capivara | [San Diego Zoo — capybara](<https://animals.sandiegozoo.org/animals/capybara>) |
| pato-0206 | Onça-pintada | [San Diego Zoo — jaguar](<https://animals.sandiegozoo.org/animals/jaguar>) |
| pato-0207 | Coala | [San Diego Zoo — koala](<https://animals.sandiegozoo.org/animals/koala>) |
| pato-0208 | Sorriso | [Cleveland Clinic — teeth](<https://my.clevelandclinic.org/health/body/24655-teeth>) |
| pato-0209 | Ossos do adulto | [Cleveland Clinic — axial skeleton](<https://my.clevelandclinic.org/health/body/22344-axial-skeleton>) |
| pato-0210 | Coração em ação | [Cleveland Clinic — how does the blood flow through your heart](<https://my.clevelandclinic.org/health/body/17060-how-does-the-blood-flow-through-your-heart>) |
| pato-0211 | Ayrton Senna | [Wikipédia (en) — Ayrton Senna](<https://en.wikipedia.org/wiki/Ayrton_Senna>) |
| pato-0212 | Pelé | [Wikipédia (en) — Pelé](<https://en.wikipedia.org/wiki/Pel%C3%A9>) |
| pato-0213 | Ronaldo Fenômeno | [Wikipédia (en) — Ronaldo (Brazilian footballer)](<https://en.wikipedia.org/wiki/Ronaldo_(Brazilian_footballer)>) |
| pato-0214 | Copa América no Brasil em 2019 | [Wikipédia (en) — 2019 Copa América](<https://en.wikipedia.org/wiki/2019_Copa_Am%C3%A9rica>) |
| pato-0215 | Brasil em Tóquio 2020 | [Wikipédia (en) — Brazil at the 2020 Summer Olympics](<https://en.wikipedia.org/wiki/Brazil_at_the_2020_Summer_Olympics>) |
| pato-0216 | Primeiro Rock in Rio | [Wikipédia (en) — Rock in Rio](<https://en.wikipedia.org/wiki/Rock_in_Rio>) |
| pato-0217 | Elis Regina | [Wikipédia (en) — Elis Regina](<https://en.wikipedia.org/wiki/Elis_Regina>) |
| pato-0218 | Tom Jobim | [Wikipédia (en) — Tom Jobim](<https://en.wikipedia.org/wiki/Tom_Jobim>) |
| pato-0219 | Disco dos Mamonas Assassinas | [Wikipédia (en) — Mamonas Assassinas (album)](<https://en.wikipedia.org/wiki/Mamonas_Assassinas_(album)>) |
| pato-0220 | Acabou Chorare | [Wikipédia (en) — Acabou Chorare](<https://en.wikipedia.org/wiki/Acabou_Chorare>) |
| pato-0221 | Netuno | [NASA — Netuno](<https://science.nasa.gov/neptune/neptune-facts/>) |
| pato-0222 | Urano | [NASA — Urano](<https://science.nasa.gov/uranus/facts/>) |
| pato-0223 | Plutão | [NASA — Plutão](<https://science.nasa.gov/dwarf-planets/pluto/facts/>) |
| pato-0224 | Primeiro iPhone | [Apple — Primeiro iPhone](<https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/>) |
| pato-0225 | Primeiro iPad | [Apple — Primeiro iPad](<https://www.apple.com/newsroom/2010/01/27Apple-Launches-iPad/>) |
| pato-0226 | Primeiro iPod | [Apple — Primeiro iPod](<https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/>) |
| pato-0227 | Roda-gigante London Eye | [Wikipédia (en) — London Eye](<https://en.wikipedia.org/wiki/London_Eye>) |
| pato-0228 | Tower Bridge | [Wikipédia (en) — Tower Bridge](<https://en.wikipedia.org/wiki/Tower_Bridge>) |
| pato-0229 | Torre de Pisa | [Wikipédia (en) — Leaning Tower of Pisa](<https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa>) |
| pato-0230 | Coliseu de Roma | [Wikipédia (en) — Colosseum](<https://en.wikipedia.org/wiki/Colosseum>) |
| pato-0231 | Ponte Rio–Niterói | [Wikipédia (pt) — Ponte Rio–Niterói](<https://pt.wikipedia.org/wiki/Ponte_Rio%E2%80%93Niter%C3%B3i>) |
| pato-0232 | Elevador Lacerda | [Wikipédia (pt) — Elevador Lacerda](<https://pt.wikipedia.org/wiki/Elevador_Lacerda>) |
| pato-0233 | Usina de Itaipu | [Wikipédia (pt) — Usina Hidrelétrica de Itaipu](<https://pt.wikipedia.org/wiki/Usina_Hidrel%C3%A9trica_de_Itaipu>) |
| pato-0234 | Bondinho do Pão de Açúcar | [Wikipédia (pt) — Bondinho do Pão de Açúcar](<https://pt.wikipedia.org/wiki/Bondinho_do_P%C3%A3o_de_A%C3%A7%C3%BAcar>) |
| pato-0235 | Marquês de Sapucaí | [Wikipédia (pt) — Sambódromo da Marquês de Sapucaí](<https://pt.wikipedia.org/wiki/Samb%C3%B3dromo_da_Marqu%C3%AAs_de_Sapuca%C3%AD>) |
| pato-0236 | Edifício Banespa | [Wikipédia (pt) — Edifício Altino Arantes](<https://pt.wikipedia.org/wiki/Edif%C3%ADcio_Altino_Arantes>) |
| pato-0237 | Castelo Rá-Tim-Bum | [Wikipédia (pt) — Castelo Rá Tim Bum](<https://pt.wikipedia.org/wiki/Castelo_R%C3%A1-Tim-Bum>) |
| pato-0238 | Sítio do Picapau Amarelo na Globo | [Wikipédia (pt) — Sítio do Picapau Amarelo (2001)](<https://pt.wikipedia.org/wiki/S%C3%ADtio_do_Picapau_Amarelo_(2001)>) |
| pato-0239 | Novelas das oito | [Wikipédia (pt) — Lista de telenovelas das oito da TV Globo](<https://pt.wikipedia.org/wiki/Lista_de_telenovelas_das_oito_da_TV_Globo>) |
| pato-0240 | Novelas das nove | [Wikipédia (pt) — Lista de telenovelas das nove da TV Globo](<https://pt.wikipedia.org/wiki/Lista_de_telenovelas_das_nove_da_TV_Globo>) |
| pato-0241 | Frutas na balança | [FDA — Raw Fruits Poster](<https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/raw-fruits-poster-text-version-accessible-version>) |
| pato-0242 | Horta na cozinha | [FDA — Nutrition Information for Raw Vegetables](<https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/nutrition-information-raw-vegetables>) |
| pato-0243 | Piano | [Wikipédia (en) — Piano](<https://en.wikipedia.org/wiki/Piano>) |
| pato-0244 | Xadrez | [Wikipédia (en) — Rules of chess](<https://en.wikipedia.org/wiki/Rules_of_chess>) |
| pato-0245 | Cubo mágico | [Wikipédia (en) — Rubik's Cube](<https://en.wikipedia.org/wiki/Rubik%27s_Cube>) |
| pato-0246 | Boliche | [Wikipédia (en) — Ten pin bowling](<https://en.wikipedia.org/wiki/Ten-pin_bowling>) |
| pato-0247 | Tênis de mesa | [Wikipédia (en) — Table tennis](<https://en.wikipedia.org/wiki/Table_tennis>) |
| pato-0248 | Piscina olímpica | [Wikipédia (en) — Olympic size swimming pool](<https://en.wikipedia.org/wiki/Olympic-size_swimming_pool>) |
| pato-0249 | Vôlei de quadra | [Wikipédia (en) — Volleyball](<https://en.wikipedia.org/wiki/Volleyball>) |
| pato-0250 | Big Ben | [Wikipédia (en) — Big Ben](<https://en.wikipedia.org/wiki/Big_Ben>) |
