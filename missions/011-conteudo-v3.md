# Missão 011 — Conteúdo V3: Senha Cruzada, Onde Estamos?, Uma Pista Só

Dono: Codex · Branch `codex/m011-conteudo` · Worktree `../resenha-wt/m011`
Arquivos permitidos: `app/content/senha/senha-lote-01.json`, `app/content/onde/onde-lote-01.json`, `reports/011-conteudo-v3.md`.

1. **Senha Cruzada** (mecânica de associação por equipes, grade 5×5 de palavras; referência Codenames — não copiar a lista de palavras dele): `{pacote, versao, palavras:[{id "sen-0001", palavra, faixaEtaria livre|10+}]}` — **500 palavras** únicas, substantivos comuns de UMA palavra (ou composta com hífen), 3–12 letras, com vários sentidos/associações (ex.: "Banco", "Manga", "Estrela", "Chave"), sem nomes próprios, sem marcas, sem termos ofensivos, faixa livre na maioria.
2. **Onde Estamos?** (mecânica de local secreto; referência Spyfall — não copiar a lista de locais dele): `{pacote, versao, locais:[{id "loc-001", nome, categoria cotidiano|viagem|trabalho|lazer|fantasia|brasil, funcoes:[8 funções distintas], faixaEtaria}]}` — **80 locais** originais e familiares (feira livre, rodoviária, festa junina, consultório do dentista…), 8 funções cada (ex.: feirante, freguês, fiscal…), locais bem distinguíveis entre si.
Valide você mesmo (script node descartável) unicidade e contagens; relate itens duvidosos. Não tente commitar.
