# 04 — Agente de conteúdo

Pesquisa → 3 ideias priorizadas → (você aprova uma) → roteiro completo. **Nunca publica.**

## Comandos (no Claude Code, na pasta `meu-sistema-claude/`)
| Comando | O que faz | Entrega |
|---|---|---|
| `/ideias` | Pesquisa (concorrentes, alta do dia com data, pedidos de cidades que você colou em `entrada/`) e entrega 3 ideias | `saida/AAAA-MM-DD-ideias.md` |
| `/roteiro <ideia aprovada>` | Roteiro completo pelo time (Pesquisa → Roteiro → Revisão) | `saida/AAAA-MM-DD-roteiro-<tema>/` |
| `python sistema.py checar <pasta ou arquivo>` | Verificador automático das regras (grátis, sem IA, sem internet) | relatório na tela |

## O que vem no roteiro
`roteiro.md` (cenas com texto na tela, narração completa, visual real com fonte, fontes, legenda com gancho em CAIXA ALTA), `roteiro-dublagem.txt` (para o Raul) e `legenda.txt`. Modelos em `modelos/`.

## O verificador confere sozinho
≥ 60 s no @scteexplica · cenas de 3–6 s · visual real com fonte em toda cena · nada de "preto", "fundo vazio", "transição", "música", "selo", "barra verde", "legenda queimada" · mesma imagem no máx. 2× · mapa com "satélite" e "crédito" · loop nos 3 primeiros s · contradição até 10 s · lista numerada · progresso 1/3 na tela · virada a cada ≤10 s · CTA "X ou Y?" · última cena abre o próximo · toda referência [n] com link · legenda em caixa alta · escala do canal · bloqueia Short do O Lado do Mapa até 31/12/2026 · dublagem sem algarismo, janela batendo com as cenas e folga ~10%.
Ele **não** confere se o fato é verdadeiro, nem a imagem/áudio de verdade — isso é a Revisão/QA (e você).

## "Trabalha enquanto eu durmo" — como é de verdade
- O Claude Code **só roda quando é disparado**. Não existe servidor 24 h no seu plano.
- **Opção 1 (funciona hoje):** antes de dormir, rode `/ideias` e deixe o computador terminar; de manhã está em `saida/`.
- **Opção 2 (agendado, só com o PC ligado e logado):** o Agendador de Tarefas do Windows pode rodar de madrugada
  `claude -p "/ideias"` dentro da pasta `meu-sistema-claude`. Só funciona se o computador estiver **ligado**, com o Claude Code **logado** na sua conta Pro, e gasta do mesmo limite de uso do Pro. Não deixei isso agendado: agendar é decisão sua (passo a passo no README principal).
- **Pesquisa na web:** usa a busca/leitura de páginas do próprio Claude Code, se estiver disponível na sua conta. Se não estiver, o arquivo de ideias diz "o que faltou" em vez de inventar tendência.
- **Comentários do Instagram/TikTok/YouTube:** não conectados. Cole os pedidos em `entrada/` (ou no chat).
- **Concorrentes:** você ainda não informou — preencha a tabela em `02-segundo-cerebro/canais.md`.

## Pastas
- `modelos/` — ideias, roteiro, roteiro-dublagem.
- `pesquisas/` — anotações brutas de pesquisa (links, datas), para reaproveitar e não pesquisar de novo.
