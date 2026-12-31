# Missão 004 — Palpite de Pato lote 02 (50 cartas boas de estimar)

Dono: Codex · Branch: `codex/m004-pato-lote02` · Worktree: `../resenha-wt/m004`
Arquivos permitidos: `app/content/pato/pato-lote-02.json`, `reports/004-pato-lote02.md`.

Leia `missions/002-pato-conteudo.md` (regras de qualidade valem integralmente) e o lote 01 para não repetir temas/perguntas.
**Lição do lote 01 (revisão de Claude):** as cartas de "problema aritmético" foram descartadas — o jogo é sobre **estimar fatos do mundo conversando**, não resolver contas. Também evite números técnicos que ninguém consegue estimar (velocidade de escape em m/s, ano de lei obscura).

## Objetivo
50 cartas `pato-0201`…`pato-0250`, `status: "rascunho"`. Pelo menos 20 com temas brasileiros (Brasil, música brasileira, futebol, cidades, natureza, comidas, TV/cinema nacional com fatos estáveis, história). Equilibre: animais, corpo humano, cotidiano (ex.: "Quantas teclas tem um piano?"), esportes, espaço, tecnologia, arquitetura, mundo. Faixa etária: pelo menos 15 cartas `livre` jogáveis por crianças de 10 anos com adultos.
Bom teste: um adulto comum chuta algo na ordem de grandeza certa, mas não sabe o número exato.
Prefira fontes primárias/oficiais (IBGE, NASA, FIFA, CBF, Britannica, órgãos oficiais, Wikipédia em português como complemento). Confirme cada resposta na página.

## Aceite
`node scripts/validate-content.mjs` sem erros. Relatório com confiança por pergunta (só liste média/baixa) e páginas abertas. Não tente commitar (git bloqueado no sandbox).
