# Linha de produção dos dois canais

> **Muse (Raul) = cérebro · Claude = corpo · SC = dono e quem publica.**
> Automação até o **pacote de publicação**. O Claude nunca publica, agenda ou manda mensagem.

## A fila
A fila é a lista de vídeos do painel (`03-painel-da-vida/dados/painel.json` → `videos`). Cada vídeo anda por estas etapas:

| Etapa (`status`) | Quem age | O que acontece |
|---|---|---|
| `pauta` | Claude | Recado do Muse (ou ideia aprovada) virou pauta. Próximo: pesquisa + roteiro. |
| `roteiro` | Claude | Time faz pesquisa → roteiro → dublagem → legenda → verificador → Revisão. |
| `aguardando aprovação` | **SC e Muse** | Aprovar ou pedir ajuste (painel ou `/aprovar`). |
| `aprovado` | Claude + Muse | Claude: plano visual e montagem **sem narração**. Muse: grava a dublagem com o `roteiro-dublagem.txt`. |
| `em produção` | Claude / Muse | Montagem e dublagem em andamento; QA confere 1 folha de quadros. |
| `pronto` | **SC** | Pacote de publicação pronto em `saida/` (vídeo/arquivos, capa, legenda, horário). SC publica. |
| `publicado` | SC | SC marca no painel depois de publicar. |
| `segurado` | — | Parado até nova ordem. |

Etapas antigas `ideia` e `em produção` continuam valendo.

## Comandos
| Comando | O que faz |
|---|---|
| `python sistema.py fila` | Mostra a fila por canal e a **próxima ação** de cada vídeo (grátis, sem IA). |
| `python sistema.py muse "recado"` | Registra um recado do Muse em `entrada/`. |
| `/ponte` | Lê a fila do Muse na pasta do Drive `JARVIS - Raul e Claude` e executa pelo protocolo (status e entrega na própria pasta). |
| `/muse` | Transforma os recados do Muse em pautas na fila (ou regra criativa em `muse-raul.md`). |
| `/producao` | Avança **toda a fila** o máximo possível sem aprovação: pauta → roteiro → aguardando aprovação; aprovado → plano visual/montagem → pacote. Para em cada aprovação. |

## Regras da linha
- Cada canal na sua escala: @scteexplica (Instagram/TikTok) = Santa Catarina; O Lado do Mapa = Brasil/mundo.
- **Shorts do O Lado do Mapa:** etapa é do Muse até 31/12/2026. O Claude só sugere tema; `/producao` pula esses itens.
- Grade do @scteexplica: 12h, 18h, 21h. Horário vazio vira alerta, **não** pauta automática (cidade na lista não é ordem).
- Tudo passa pelo verificador (`python sistema.py checar`) e pela Revisão antes de `aguardando aprovação`.
- Defeito num vídeo → auditar os outros da fila.
- Pacote de publicação: modelo em `modelos/pacote-publicacao.md`.

## Quando roda (honesto)
- Roda quando você digita `/producao` (ou `/muse`) no Claude Code.
- Agendado: só com o computador ligado e o Claude Code logado (ver README principal, seção 9), ou numa tarefa agendada na nuvem do Claude, se você pedir e ela estiver disponível no seu plano.
