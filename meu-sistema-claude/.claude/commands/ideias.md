---
description: Agente de conteúdo — pesquisa e entrega 3 ideias de vídeo priorizadas em saida/
argument-hint: [canal ou foco opcional]
---
Gere as **3 ideias de vídeo priorizadas** de hoje. Foco opcional do SC: $ARGUMENTS

1. Leia `04-agente-de-conteudo/README.md` (só a seção de comandos e a de "como é de verdade") e `02-segundo-cerebro/canais.md`.
2. Use o subagente `pesquisa` para: concorrentes listados em `canais.md`; o que está em alta **com data e link** (notícia, clima, céu, esporte, economia); pedidos de cidades que o SC colou em `entrada/`.
3. Monte `saida/<data de hoje>-ideias.md` a partir de `04-agente-de-conteudo/modelos/ideias.md`: cada ideia com canal, gancho dos 3 primeiros segundos, por que pode performar, fatos com fonte, risco de estar errado.
4. Respeite a escala (SC no Instagram/TikTok; Brasil/mundo no YouTube). Short do O Lado do Mapa: só sugestão (Raul produz até 31/12/2026).
5. Se faltou internet, conta conectada ou concorrentes informados, escreva isso em "O que faltou na pesquisa". **Nunca invente tendência.**
6. Rode `python sistema.py checar saida/<arquivo>` e corrija até não ter ERRO.
Responda em até 6 linhas com os títulos das 3 ideias e o caminho do arquivo.
