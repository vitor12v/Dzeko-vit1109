---
description: Linha de produção — avança a fila dos dois canais até a próxima aprovação (nunca publica)
argument-hint: [canal ou vídeo específico, opcional]
---
Rode a linha de produção. Foco opcional: $ARGUMENTS

1. Leia `04-agente-de-conteudo/linha-de-producao.md` e rode `python sistema.py fila`.
2. Para cada vídeo (pule `segurado`, `publicado` e Shorts do O Lado do Mapa), aja como **Chefe** (`05-time-de-agentes/papeis/chefe.md`):
   - `pauta`/`ideia` → subagentes `pesquisa` → `roteiro` → verificador → `revisao`; entrega em `saida/<data>-roteiro-<tema>/` com `99-entrega.md` (status: aguardando-aprovacao). No painel: `status: aguardando aprovação`, `pasta: <caminho>`.
   - `aguardando aprovação` → não mexa; liste para o SC e o Muse.
   - `aprovado` → `design` + `edicao` (montagem sem narração, se houver mídia e ffmpeg) → `revisao` → pacote em `pacote-publicacao.md` (modelo em `04-agente-de-conteudo/modelos/`). Status `pronto` só se a Revisão aprovar.
3. Paralelo só entre vídeos independentes. Pare em toda aprovação.
4. Fato sem fonte aberta = bloqueado. Nada de publicar, agendar, enviar, instalar ou gastar.
5. Termine com um resumo de até 8 linhas: o que avançou, o que espera o SC/Muse, o que travou e por quê.
