# Resenha! — kit inicial para Claude Code e Codex

**Abra `index.html`** no navegador para experimentar o protótipo local, ou rode `python3 -m http.server 8000` nesta pasta e acesse http://localhost:8000. O service worker só opera em ambiente HTTP localhost/HTTPS; instalação PWA depende do navegador. Para continuar o projeto, entregue a pasta inteira ao Claude/Codex e use `PROMPT_CLAUDE_CODEX.md`.

## O que existe
- 10 capas temáticas originais SVG + 1 logotipo vetorial, design mobile, catálogo e turma editável/salva localmente.
- Palpite de Pato (referência Nem a Pato! 2): demo clássica com 10 cartas, seis perguntas cada, escolha do número, leitura manual ou voz quando suportada, palpites registrados, contestação, atribuição de carta, placar e desempate. 5 rodadas é variante curta; 10 é padrão. Sem regras avançadas nesta demo.
- Quem Sou Eu?: demo de turnos com 50 identidades, 5 categorias, ocultação visual, cronômetro, acerto/passe e placar. Sem modos simultâneos, testa, equipes ou regras completas ainda.
- O Impostor: demo local de palavra secreta com 120 palavras, votação e última chance.
- Mimicando: demo local com 128 cartas, equipes e três modos.
- Cidade Dorme+: catálogo de 60 propostas de papéis, três emblemas originais de facção, configuração e distribuição secreta com narrador humano. Poderes ainda não automatizados.
- Cinco jogos planejados: capas e páginas informativas, não jogos funcionais.
- Manifesto e cache offline inicial experimental. Nenhum servidor remoto, login ou dependência de rede para o protótipo.

## Limites
Não é o aplicativo final. Partidas ainda não são persistidas quando a página recarrega; apenas a turma é salva. Conteúdo amostral não tem auditoria documental por pergunta. Modo voz depende do navegador e do idioma instalado. Não houve teste em iPhone/Android físicos. O manual específico de Nem a Pato! 2 ainda precisa ser confirmado. As regras avançadas e demais jogos estão no prompt para implementação. Não há promessa de compatibilidade universal nem de balanceamento humano validado.

## Estrutura
- `index.html`, `src/style.css`, `src/app.js`: interface navegável.
- `src/content.js`: conteúdo de amostra.
- `src/engine.js`: motor clássico isolado.
- `assets/`: ilustrações vetoriais originais.
- `docs/`: referências e design.
- `tests/`: verificações de regras do motor.
- `PROMPT_CLAUDE_CODEX.md`: especificação integral e plano de desenvolvimento.

Teste de motor: `node --test tests/*.test.cjs`.

## Novidades V2
Leia `docs/EXPANSAO_V2.md` e o adendo ao prompt. Nenhum repositório remoto foi criado ou alterado.
