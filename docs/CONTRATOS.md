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
