---
description: Jarvis — fechamento do dia (feito, pendente, amanhã)
argument-hint: [o que você fez hoje, em texto livre]
---
Fechamento do dia. O que o SC contou: $ARGUMENTS

1. Se o SC contou o que fez, marque as tarefas correspondentes como feitas em `03-painel-da-vida/dados/painel.json` (`feito: true`, `feito_em: <hoje>`) e atualize o status dos vídeos do dia. Só o que ele disse — não deduza.
2. Rode `python sistema.py fechamento --nota "<resumo curto do que o SC disse>"`.
3. Se surgiu decisão nova, siga o protocolo do `02-segundo-cerebro/indice.md` (ou sugira `/decidi`).
4. Mostre o fechamento (curto) e o caminho do arquivo.
