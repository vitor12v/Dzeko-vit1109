# 01 — Jarvis

| Comando | Onde | O que faz |
|---|---|---|
| `/briefing` | Claude Code | roda o script + acrescenta só o que vier de integração **conectada e autorizada** |
| `python sistema.py briefing` | terminal (grátis, sem IA) | gera `saida/AAAA-MM-DD-briefing-manha.md` |
| `/fechamento o que fiz hoje…` | Claude Code | marca no painel o que você disse que fez e gera o fechamento |
| `python sistema.py fechamento --nota "…"` | terminal | gera `saida/AAAA-MM-DD-fechamento-dia.md` |

**Briefing:** 3 prioridades · compromissos · grade de vídeos (12h/18h/21h + TikTok/Shorts quando informados) · tarefas · pendências do Claude · esperando aprovação · alertas.
**Fechamento:** feito · ficou pendente · entra amanhã.

**De onde vêm os dados:** `03-painel-da-vida/dados/painel.json` (o que você cadastra no painel), `saida/` e `entrada/`.
**3 prioridades:** regra fixa, sem palpite — atrasadas → vencem hoje → vídeo do dia não fechado → aprovações → tarefas "alta" sem prazo → horários vazios da grade. Se não houver 3, o briefing diz "defina você".

**Integrações:** `integracoes/` tem um arquivo por serviço com: o que seria lido, o que nunca é feito sem aprovação e o checklist para conectar. Hoje **todas estão `nao-conectado`**.

**Horário:** o briefing **não roda sozinho**. Roda quando você dá o comando (ou pelo Agendador do Windows, com o PC ligado — ver README principal).
