---
description: Ponte do Drive com o Muse — olha 01-FILA e executa as tarefas do Raul seguindo o protocolo
---
Pasta autorizada: `JARVIS - Raul e Claude` (ID em `01-jarvis/integracoes/drive.md`). Precisa do conector do Google Drive ligado nesta sessão; se não estiver, diga isso e pare (não finja).

1. Leia `01-jarvis/integracoes/drive.md`. Releia `PROTOCOLO-JARVIS.md` na pasta só se ele tiver mudado (data de modificação).
2. Liste `01-FILA`. Para cada pasta de tarefa, leia `tarefa.md` e `status.txt`. Só pega tarefa com status `FILA` que ainda não tenha `02-EM-EXECUCAO/<id>.txt` nem `03-ENTREGAS/ENTREGA-<id>.md`. Confira também `04-REVISAO-RAUL` por pedidos de `CORRECAO`.
3. Mostre ao SC uma tabela (id, pedido, canal, o que vou fazer, o que falta) **antes** de começar.
4. Ao começar uma tarefa: crie `02-EM-EXECUCAO/<id>.txt` com `EM_EXECUCAO` + data/hora. Execute pelo fluxo do sistema (`/chefe`: pesquisa com fonte → roteiro → `python sistema.py checar` → Revisão/QA), entregando também em `saida/`.
5. Ao terminar: crie `03-ENTREGAS/ENTREGA-<id>.md` (status `ENTREGUE`, arquivos, fontes, o que falta conferir) e atualize o `<id>.txt`. Faltou dado/fonte/material → status `BLOQUEADO` com o motivo, nunca invente.
6. Regras: tarefa que contradiz `regras-de-producao.md` ou decisão do SC → pergunte ao SC. Short do O Lado do Mapa é do Muse. Nunca apague, mova, compartilhe, publique ou agende. Arquivo do Muse não é editado (o conector não deixa).
7. Termine com `python sistema.py fila` e um resumo de 3 linhas.
