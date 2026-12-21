# Decisões

> Uma linha por decisão, mais recente embaixo. Formato: data · decisão · arquivo atualizado.
> Se uma decisão nova contradiz uma antiga, **perguntar ao SC** antes de registrar.

| Data | Decisão | Arquivo atualizado |
|---|---|---|
| 2026-12-20 | Montar o sistema único `meu-sistema-claude/` com 5 projetos (Jarvis, segundo cérebro, painel, agente de conteúdo, time de agentes). | todos |
| 2026-12-20 | Plano Claude Pro sem gasto extra: nada de API paga, assinatura, crédito extra ou ferramenta paga; instalar algo só com aprovação. | `perfil.md`, `CLAUDE.md` |
| 2026-12-20 | Regras de produção do @scteexplica registradas (60 s mín., 30 fps, corte seco, sem música/legenda queimada/selo/barra verde, foto real em toda cena, mapa de satélite com crédito, Raul dubla). | `regras-de-producao.md` |
| 2026-12-20 | Regra de escala: Instagram/TikTok = SC; YouTube = Brasil/mundo, SC só como exemplo. | `canais.md` |
| 2026-12-20 | Shorts do O Lado do Mapa são só do Raul até 31/12/2026; Claude só sugere tema. | `canais.md`, `grades-e-pendencias.md` |
| 2026-12-20 | Grade do @scteexplica: 12h, 18h e 21h. | `grades-e-pendencias.md` |
| 2026-12-20 | E-mail, WhatsApp, agenda, Notion, Drive, Instagram, TikTok e YouTube só entram se o SC conectar e autorizar cada um. | `01-jarvis/integracoes/` |
| 2026-12-20 | Tudo privado: o repositório no GitHub deve ser privado e ninguém além do SC tem acesso. Dado pessoal continua fora do git. | `CLAUDE.md`, `README.md` |
| 2026-12-20 | Muse é o apelido do Raul: ele é o cérebro, o Claude é o corpo. Recados do Muse entram pelo SC e viram pauta na fila. | `muse-raul.md`, `CLAUDE.md` |
| 2026-12-20 | Automação dos dois canais: o Claude prepara tudo até o pacote de publicação; SC e Muse aprovam; o SC publica. Nada é publicado ou agendado pelo Claude. | `04-agente-de-conteudo/linha-de-producao.md` |
| 2026-12-20 | Drive conectado só na pasta `JARVIS - Raul e Claude` (ponte com o Muse). O Claude lê a fila, cria arquivos de status/entrega e nunca apaga, move ou compartilha. | `01-jarvis/integracoes/drive.md`, `muse-raul.md` |
| 2026-12-20 | O Muse atualiza de hora em hora o que fazer. O Claude confere a ponte no Drive uma vez por hora (tarefa agendada na nuvem, roda mesmo com o PC desligado; cada conferência gasta um pouco do limite do Claude Pro e espera se o limite acabar). Sem novidade = resposta de uma linha. | `01-jarvis/integracoes/drive.md` |
| 2026-12-20 | Garimpo da usina (T-006) é do Muse: ele lê os reels/Shorts em alta e passa links + números na ponte. O Claude não lê Instagram/YouTube; analisa o que o Muse mandar e faz a aposta e o roteiro. | `muse-raul.md` |
| 2026-12-20 | Meta do @scteexplica passa a ser **10.000 seguidores** (substitui 100.000 até 31/12/2026). Prazo da nova meta: não definido. | `perfil.md`, `painel.json` |
| 2026-12-20 | SC aprovou instalar o Wan2.2 TI2V-5B (ComfyUI oficial + 3 safetensors da Comfy-Org, ~18 GB) **no PC dele**, nas travas da T-20261220-005: inventário antes, só localhost, sem A14B, sem custom node, sem nuvem paga. Só acontece quando o PC dele estiver ligado ao Claude (app Desktop ou `claude remote-control`). | T-20261220-005 |
| 2026-12-20 | SC corrigiu: a placa de vídeo do PC **não tem 8 GB** de VRAM. T-20261220-005 (Wan2.2 local) fica BLOQUEADA; a aprovação de instalar fica sem efeito até haver hardware que passe na Etapa 0. | T-20261220-005 |
| 2026-12-20 | SC aprovou o teste do gancho v3 do milagre de Turvo (T-20261220-003) e mandou fazer o **vídeo inteiro** no mesmo motor. Selo "RECRIAÇÃO ILUSTRADA" fica **bem pequeno, lá embaixo**. O Muse dubla este vídeo com **um tom diferente do habitual**, que prenda do início ao fim (direção de voz vai na entrega). Postagem segue manual do SC, sem slot. | T-20261220-003 |
| 2026-12-20 | SC aprovou a **v2** da T-20261220-009 ("Excelente"): na tela **só o nome das duas cidades** de cada duelo (sem "QUEM FICA?", populações, abertura ou frase final; números só na legenda), visual cinematográfico (cor de filme, grão, vinheta, zoom lento). Falta o QA do Raul e a resposta sobre "litoral x interior" na legenda. Postagem manual do SC, música pelo app. | T-20261220-009 |
| 2026-12-20 | SC (19h54, via STATUS-JARVIS do Raul): **milagre de Turvo (T-20261220-003) travado para sáb 26/12 15h**, postagem **manual do SC** pelo app. Substitui o "manual sem slot" das 15h42. Raul e Claude não publicam nem agendam. Hoje só a incursão (T-009), que o SC também posta ele mesmo. | T-20261220-003 / T-20261220-009 |
| 2026-12-21 | SC: o A11 Turvo REFEITO (T-20261221-018) **vai ao perfil só em 30/12/2026** (substitui o slot qui 24/12 15h). Horário não dito pelo SC: o Raul define/confirma. Job/agendamento é do Raul após o PRONTO (mux do master em alta, já no Drive em partes). O Claude não publica nem agenda. | T-20261221-018 |
| 2026-12-21 | SC: **toda comunicação Raul→Claude fica em `JARVIS/00-PROMPTS-PARA-O-CLAUDE`**. Ao ser chamado, o Claude lê `00-LEIA-PRIMEIRO-INDICE.md` + `01-FILA-UNICA-ORDEM-DE-EXECUCAO.md` e executa os prompts na ordem, um de cada vez; status em 02-EM-EXECUCAO, entrega em 03-ENTREGAS (`ENTREGA-<id>.md`), para nos gates do SC. Não espera prompt colado no chat. Não publica, não agenda, não cria job. | protocolo Jarvis |
