---
nome: Google Drive
status: conectado
---
# Integração: Google Drive

**Status: CONECTADO — só para UMA pasta**, autorizada pelo SC em 2026-12-20 ("conecte-se a ele").

| Item | Valor |
|---|---|
| Pasta | `JARVIS - Raul e Claude` (dentro de `SC te Explica - Sombrio em diante`) |
| ID da pasta | `10RUlHhRp2Ypejvlxz1YYwZnCH4Z8h47_` |
| Quem tem acesso | só o dono (conferido em 2026-12-20). Se aparecer outra pessoa, avisar o SC. |
| Quem criou | o Muse (Raul), pela conta do SC |
| Protocolo | `PROTOCOLO-JARVIS.md` dentro da pasta (o Claude leu e confirmou em `02-EM-EXECUCAO/CLAUDE-LEU-O-PROTOCOLO.txt`) |
| Como usar | `/ponte` no Claude Code (só funciona onde o conector do Google Drive estiver ligado) |

## Subpastas
| Pasta | Quem mexe | O quê |
|---|---|---|
| `01-FILA` | Muse | uma pasta por tarefa: `T-AAAAMMDD-NNN-slug/` com `tarefa.md` + `status.txt` |
| `02-EM-EXECUCAO` | Claude | `<id>.txt` com status `EM_EXECUCAO` ou `BLOQUEADO` (+ motivo) |
| `03-ENTREGAS` | Claude | `ENTREGA-<id>.md` (o que fez, onde estão os arquivos, fontes, pendências) |
| `04-REVISAO-RAUL` | Muse | `APROVADO` ou `CORRECAO` |
| `05-CONCLUIDO`, `99-ARQUIVO` | Muse | encerrado / arquivo |

## Frequência
O Muse atualiza de hora em hora. Uma tarefa agendada na nuvem do Claude Code acorda a sessão **1 vez por hora** para conferir `01-FILA`, `04-REVISAO-RAUL` e as pastas `materiais/`.
- Roda na nuvem, **não depende do PC ligado**. Se a sessão ou o limite do Claude Pro acabarem, a conferência fica esperando; não há "24 horas" garantido.
- Sem novidade: uma linha ("nada novo"), para gastar pouco.
- Pedido para publicar, agendar, apagar, mandar mensagem ou gastar: não executa, só avisa o SC.

## Limites reais (não fingir)
- O conector do Drive **só edita arquivos que o próprio Claude criou**. O `status.txt` criado pelo Muse **não** pode ser alterado pelo Claude: o status do lado do Claude fica nos arquivos de `02-EM-EXECUCAO` e `03-ENTREGAS`. Se o Muse deixar a pasta da tarefa sem `status.txt`, o Claude cria e consegue atualizar.
- O Claude **não vigia** a pasta sozinho. Só olha quando o SC roda `/ponte` (ou por tarefa agendada, se o SC mandar criar uma).
- O script `python sistema.py briefing` não lê o Drive (é offline). O briefing só lembra de rodar `/ponte`.
- Vídeo depende de material real (fotos, clipes, mapas) na pasta do episódio.

## O que eu NUNCA faço sem ordem expressa do SC
- Apagar, mover, renomear, mandar para a lixeira, compartilhar ou mudar permissão.
- Mexer em qualquer pasta fora de `JARVIS - Raul e Claude` (as pastas de episódio só são **lidas** quando uma tarefa da fila apontar para elas).
- Publicar ou agendar. Trabalho antigo (EP105–124, Turvo, Itaiópolis) não é feito por iniciativa própria.
