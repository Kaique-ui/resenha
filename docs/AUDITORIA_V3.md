# Auditoria do estado real — início da V3 (31/12/2026)

Base: `main` em `6a7a4fa`, sem outras branches nem worktrees. CI: `637945a` verde (testes + deploy). `6a7a4fa` **falhou** por teste E2E instável (corrida com o carregamento do baralho), corrigido no início da V3 com o helper `loaded()`. Site publicado: versão `637945a` (v0.2.0).

Legenda: **concluída** (fluxo completo + testes) · **parcial** (joga, mas falta parte do prometido) · **protótipo** · **pendente** · **defeituosa**.

## Jogos

| Jogo | Estado | Evidência | Falta |
|---|---|---|---|
| Palpite de Pato | **parcial** | Motor clássico + 4 módulos, modo mesa/assistido, 35+ testes, 2 E2E ×2 navegadores | Conteúdo 100% rascunho (0 revisadas); manual da edição 2 [P1]; Dobrei com anterior 0 [P2] |
| Quem Sou Eu? | **parcial** | 5 modos, testa, prazo real, auditoria Codex | 800/1.000 identidades; sem revisão humana |
| Cidade Dorme (clássico) | **concluída** | Narrador humano e automático, 3.000 simulações, auditoria Codex | Teste com áudio real |
| O Impostor | **parcial** | 3 modos + vários impostores, 13 unit, 2 E2E | 600/1.000 palavras; sem auditoria independente |
| Mimicando | **parcial** | 5 modos, tabuleiro, 16 unit, 2 E2E | Manual da referência não localizado; 600/1.000 cartas; sem auditoria |
| Cidade Dorme+ | **parcial** | Narrador humano assistido, 10 unit (2.000 simulações), E2E | Poderes não automatizados; sem noite única; sem arte por papel |
| Cidade Não Dorme | **pendente** | Página de pendência | Regra da família [P3] |
| Palavra Proibida, Bomba Relógio, Quiz da Família | **pendente** | Capa "Em breve" | Tudo |

## Plataforma

| Funcionalidade | Estado | Observação |
|---|---|---|
| Shell PWA, roteador, catálogo | concluída | — |
| Turma salva, retomar partida, desfazer | concluída | — |
| Offline após 1ª visita (SW versionado) | concluída | E2E só no Chromium |
| Ajustes (voz, vibração, animação, apagar) | concluída | Bug de ações duplicadas corrigido na v0.2 |
| Wake Lock, voz pt-BR | parcial | Sem teste em aparelho real |
| Seleção inteligente de jogos | pendente | Catálogo é lista fixa |
| Multi-celular presencial | pendente | — |
| Modos dedicados a 2 pessoas | parcial | Pato e Quem aceitam 2; nenhum jogo desenhado para dupla |
| Acessibilidade medida (axe/Lighthouse) | pendente | Só checagem de alvos ≥44 px |
| Testes em aparelho físico | pendente | Somente emulação |

## Defeitos encontrados nesta auditoria
1. **E2E instável** (`pato.spec.js` "módulos"): clique na tela de preparo enquanto o pacote carregava → corrigido (`loaded()` em todos os specs).
2. Nenhum outro defeito conhecido em aberto; auditoria adversarial dos motores V2 delegada ao Codex (missão 010).

## Fechamento da V3 (31/12/2026)
| Item | Antes | Depois |
|---|---|---|
| Seleção inteligente de jogos | pendente | **concluída** (`#/escolher`) |
| Multi-celular presencial | pendente | **concluída** para Senha, Onde e Uníssono (código da mesa, G1) |
| Modos dedicados a 2 pessoas | parcial | **concluída**: Senha dupla, Uníssono, Cofre, Frota |
| Cidade Dorme+ noite única | pendente | **concluída** como jogo próprio "Noite Única" |
| Auditoria adversarial V2 | pendente | **concluída**: 27 defeitos corrigidos (missão 013) |
| Impostor, Mimicando | parcial | continuam **parciais** (conteúdo < 1.000, sem revisão humana), agora auditados |
| Cofre, Frota, Noite Única | — | **parciais**: jogáveis, ainda sem auditoria adversarial independente |
