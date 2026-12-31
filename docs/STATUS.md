# STATUS — Resenha! (31/12/2026, fim do ciclo 1)

Versão `0.1.0` · branch `main` · repositório local `~/Projetos/resenha` (sem remoto ainda).

## O que está pronto e verificado
- **3 jogos jogáveis de ponta a ponta** num único celular: Palpite de Pato (clássico + Pontos de Pato, Quer Apostar?, Dobrei!, Na Mosca!, modos assistido/mesa), Quem Sou Eu? (clássico na testa, tempo, equipes, cooperativo, livre simultâneo), Cidade Dorme clássico (narrador humano ou automático por voz).
- Shell PWA: catálogo, turma salva, guia, ajustes (voz, vibração, animações, apagar dados), retomar partida após recarregar, desfazer, Wake Lock, offline após 1ª visita.
- Conteúdo original: 90 cartas do Pato (82 jogáveis, todas **rascunho** com fonte/URL por pergunta) e 800 identidades do Quem Sou Eu?.
- Testes: `npm test` → **78 unitários passando** + validação de conteúdo (0 erros). `npm run e2e` → **22 E2E passando, 2 pulados** (Chromium/Pixel 7 e WebKit/iPhone 13 emulados; offline só no Chromium).
- Capturas mobile reais (emuladas) em `reports/capturas/` (320, 360, 390, 430 px + telas de partida).
- Duas auditorias independentes do Codex (11 bugs encontrados, todos corrigidos e cobertos por teste).

## O que NÃO foi feito / não foi verificado
- Nenhum teste em iPhone/Android físicos; nenhum teste com leitor de tela real; nenhuma auditoria Lighthouse/axe.
- Conteúdo do Pato sem revisão humana; manual da edição 2 de Nem a Pato! não localizado [P1].
- Cidade Dorme+ (expansão), Cidade Não Dorme [P3] e os 5 jogos do catálogo ampliado: não iniciados (aparecem como "Em breve"/"Em pesquisa", sem botões falsos).
- Narração automática do Cidade Dorme testada só no fluxo (sem áudio real no ambiente de teste).
- Repositório privado `Kaique-ui/resenha` (31/12/2026). Publicação no Pages desligada: em repo privado exige plano pago. Opções gratuitas: tornar o repo público ou outra hospedagem estática.
- Nenhum balanceamento humano: simulações só provam término e invariantes.

## Riscos conhecidos
- `localStorage` em modo privado do Safari pode falhar silenciosamente (partida não persiste).
- Voz em pt-BR depende das vozes instaladas no aparelho.
- O app protege segredos de olhadas honestas, não de quem abre as ferramentas do navegador.
