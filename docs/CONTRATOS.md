# Contratos de módulos e dados

Validação automática: `node scripts/validate-content.mjs` (roda dentro de `npm test`).

## 1. Pacote de cartas — Palpite de Pato (`app/content/pato/*.json`)

```json
{
  "pacote": "pato-lote-01",
  "versao": 1,
  "licenca": "Original Resenha! — uso familiar",
  "cartas": [
    {
      "id": "pato-0001",
      "tema": "Corpo humano",
      "area": "ciencia",
      "pontos": 2,
      "status": "rascunho | revisado | descartado",
      "perguntas": [
        {
          "id": "pato-0001-1",
          "texto": "Quantos ossos tem o esqueleto de um adulto humano típico?",
          "resposta": 206,
          "unidade": "ossos",
          "explicacao": "Contagem anatômica padrão em adultos; recém-nascidos têm mais ossos que se fundem.",
          "arredondamento": null,
          "fonte": "Encyclopaedia Britannica — Human skeleton",
          "url": "https://www.britannica.com/science/human-skeleton",
          "dataReferencia": "2026-12",
          "faixaEtaria": "10+",
          "dificuldade": 1
        }
      ]
    }
  ]
}
```

Regras: exatamente 6 perguntas por carta; `resposta` inteiro ≥ 0 (seguro); `pontos` ∈ {1,2,3}; ids únicos globalmente; textos únicos (normalizados) globalmente; `url` https; `dificuldade` 1–3; `faixaEtaria` ∈ {"livre","10+","14+"}; `area` ∈ animais, cinema, musica, brasil, gastronomia, ciencia, esportes, mundo, espaco, tecnologia, historia, arquitetura, cotidiano, geografia, curiosidades, matematica. Números voláteis (população, recordes atuais) exigem `dataReferencia` e `arredondamento` explícito no texto. O app só usa cartas com `status: "revisado"` no baralho padrão; `rascunho` aparece apenas se a opção "incluir cartas em revisão" estiver ligada.

## 2. Pacote de identidades — Quem Sou Eu? (`app/content/quem/*.json`)

```json
{
  "pacote": "quem-lote-01",
  "versao": 1,
  "identidades": [
    {
      "id": "quem-0001",
      "nome": "Girafa",
      "aliases": [],
      "categoria": "animais",
      "descricao": "Mamífero africano de pescoço muito longo.",
      "pistas": ["É um ser vivo.", "Vive na savana.", "Tem o pescoço mais longo entre os animais."],
      "faixaEtaria": "livre",
      "dificuldade": 1,
      "ambiguidade": null
    }
  ]
}
```

Categorias: animais, objetos, comidas, personagens, profissoes, lugares, pessoas, cultura-pop, esportes, acoes. `pistas`: exatamente 3, da mais vaga para a mais específica, sem conter o nome nem alias. Nomes únicos (normalizados, sem acento/caixa) globalmente. `personagens` = personagens de domínio público ou folclore/genéricos (Saci, Papai Noel, Pirata); marcas registradas e pessoas vivas controversas: evitar. `pessoas`: só figuras históricas amplamente conhecidas.

## 3. Motores (`app/src/games/<id>/engine.js`)

- Exportam funções puras `(estado, acao) → novoEstado` ou mutam uma cópia; estado 100% JSON.
- `setup(config, rngSeed)` valida a configuração e lança `RegraError` com mensagem em português.
- Toda ação ilegal lança `RegraError`; a UI exibe a mensagem.
- `view.js` nunca decide regra; só chama o motor e renderiza.
- Persistência: `store.saveMatch(gameId, state)` a cada ação; `schemaVersion` no estado.

## 4. Responsáveis

| Área | Dono | Branch |
|---|---|---|
| core, ui, engines pato/quem/cidade | Claude | main |
| conteúdo Quem Sou Eu lote 01 | Codex | codex/m001-quem-conteudo |
| conteúdo Pato lote 01 (rascunho com fontes) | Codex | codex/m002-pato-conteudo |
| revisão de regras + testes adversariais | Codex | codex/m003-auditoria |

## 5. Palavras — O Impostor (`app/content/impostor/*.json`)

```json
{ "pacote": "impostor-lote-01", "versao": 1,
  "palavras": [ { "id": "imp-0001", "palavra": "Pão de queijo", "categoria": "comidas", "faixaEtaria": "livre", "dificuldade": 1, "ambiguidade": null } ],
  "pares": [ { "id": "par-0001", "a": "Praia", "b": "Piscina", "categoria": "lugares", "faixaEtaria": "livre" } ] }
```
Categorias: comidas, objetos, animais, lugares, profissoes, cotidiano, esportes, festas, natureza, transporte, brasil, fantasia. Palavras únicas (normalizadas) dentro de `palavras`. `pares` (modo Infiltrado): duas palavras parecidas mas distinguíveis com 2–3 pistas; `a` ≠ `b`.

## 6. Cartas — Mimicando (`app/content/mimica/*.json`)

```json
{ "pacote": "mimica-lote-01", "versao": 1,
  "cartas": [ { "id": "mim-0001", "texto": "Escovar os dentes", "categoria": "acoes", "pontos": 1, "dificuldade": 1, "faixaEtaria": "livre", "acessibilidade": ["sentado"] } ],
  "desafios": [ { "id": "des-001", "texto": "Faça em câmera lenta", "requer": [] } ] }
```
Categorias: acoes, animais, profissoes, objetos, situacoes, ditados, filmes, musicas, esportes, lugares. `pontos` 1–3 (= dificuldade). `acessibilidade` ⊂ {sentado, sem-som-ok, uma-mao}: indica que dá para fazer nessas condições. `desafios`: originais, seguros e confortáveis (nada humilhante, perigoso ou de contato físico obrigatório); `requer` ⊂ {dupla, de-pe}.

## 7. Motores entregues pelo Codex (V3)

Regras gerais: módulo ES puro em `app/src/games/<id>/engine.js`, sem DOM, sem `Math.random`, aleatoriedade só via `../../core/rng.js` (`int`, `shuffle`, `pick` sobre `state.rng`), toda ação pública retorna **novo** estado (`clone`) e lança `RegraError` em ação ilegal. Estado 100% JSON. Testes em `tests/unit/<id>.test.js` com `node:test`.

### 7.1 Cofre (`cofre`) — dedução de código (referência de mecânica: Mastermind)
- `setup(config, seed)` · config `{ mode: 'solo'|'duelo'|'coop', players: [nomes] (duelo: exatamente 2), length: 3–6 (padrão 4), colors: 4–8 (padrão 6), repeats: bool (padrão true), attempts: 8|10|12 (padrão 10), rounds: 2|4|6 (duelo, padrão 2; par → cada um cria o mesmo número de códigos) }`.
- Fases: `set` (duelo: quem cria digita o código em segredo) → `play` → `round-end` → … → `end`. Solo/coop: código sorteado pelo motor, sem fase `set`.
- `setCode(s, code)` (array de inteiros 0..colors−1; respeita `repeats`), `guess(s, code)` → registra `{code, exact, partial}` em `s.rows`. `feedback(secret, code)` exportada (algoritmo padrão: exatos + min por cor − exatos). `nextRound(s)`.
- Pontuação duelo (regra clássica): quem criou ganha 1 ponto por tentativa usada pelo outro, +1 se o outro não decifrar. Vence o maior total após as rodadas; empate = dividida. Solo/coop: resultado = tentativas usadas (ou falha).
- Papéis alternam a cada rodada (`s.maker`, `s.breaker`).

### 7.2 Frota (`frota`) — batalha naval para 2
- `setup(config, seed)` · config `{ players: [a, b], size: 8|10 (padrão 10), fleet: 'classica'|'rapida' (classica = [5,4,3,3,2]; rapida = [4,3,2,2] para 8×8), touching: bool (padrão false: navios não encostam nem na diagonal), mode: 'classico'|'salva'|'rajada' }`.
  - classico: 1 tiro por vez. salva: tiros por vez = navios restantes do atirador. rajada: acertou, atira de novo.
- Fases: `place` (jogador `s.placing` 0 depois 1) → `handoff` → `aim` → `result` → `handoff` … → `end`.
- `place(s, ship, r, c, dir 'h'|'v')`, `unplace(s, ship)`, `autoPlace(s)` (do jogador atual, determinístico pela semente), `ready(s)`; `shoot(s, r, c)` (célula nova, dentro do tabuleiro) → resultado `agua|acerto|afundou`; em salva, `shoot` acumula até o número de tiros e `fire(s)` resolve todos; `endTurn(s)` passa a vez (vai para `handoff`). `view(s, p)` exportada: o que o jogador p pode ver (próprio mar completo; mar inimigo só com tiros).
- Vitória ao afundar toda a frota adversária. Sem empate no clássico; na salva, se ambos afundarem tudo na mesma rodada não acontece (tiros resolvem em sequência por turno).

### 7.3 Noite Única (`noite`) — modo separado do Cidade Dorme+
Especificação: `docs/PESQUISA_V3.md`, seção "Proposta original para teste com 12 papéis" (fonte única; implementar exatamente, incluindo os 4 casos de aceitação).
- `setup(players 3–7, comp?: {roleId: q} (padrão = composição cumulativa por tamanho), seed)` → `initial` (imutável: assento→papel e centro A/B/C), `cards` (cópia de trabalho), `phase: 'act'`.
- `ROLES` (12 ids: cidadao, bobo-da-corte, lobisomem, gemeos, detetive, oraculo, bibliotecario, cartografo, ilusionista, amnesico, vigia, fotografo) com `ordem`, `faccao`, `alvo` (tipo de escolha).
- 1ª passagem: `actPrompt(s, seat)` (o que perguntar) → `act(s, seat, choice)` registra a escolha (valida alvo; papéis sem escolha confirmam com `null`). Quando todos agiram, o motor resolve as etapas em ordem interna (0→5) e vai para `phase: 'receipt'`.
- 2ª passagem: `receiptFor(s, seat)` (texto/dados privados do resultado), `confirmReceipt(s, seat)`; depois `phase: 'day'`.
- `vote(s, votes: {seat: alvo|null})` → aplica a regra de eliminação e resultado; `phase: 'end'` com `{ eliminated, winners: 'cidade'|'lobos'|null, boboWins, finalCards, swaps }`.
- Puro, serializável, RNG do projeto. Retomar não reaplica trocas.
