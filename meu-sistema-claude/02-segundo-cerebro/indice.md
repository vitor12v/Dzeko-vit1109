# Índice do segundo cérebro

> Leia **só o arquivo que a tarefa pede**. Não releia tudo a cada tarefa.
> Marcador de campo vazio: `[PREENCHER]`. Nunca troque por número ou fato inventado.

| Arquivo | Para que serve | Quem precisa ler | Última revisão |
|---|---|---|---|
| [perfil.md](perfil.md) | Quem é o SC, trabalho, metas e prazos | Chefe, Jarvis | 2026-12-20 |
| [canais.md](canais.md) | Os 3 canais, a regra de escala, concorrentes | Pesquisa, Roteiro, Design | 2026-12-20 |
| [regras-de-producao.md](regras-de-producao.md) | Regras de vídeo, dublagem, fatos | Roteiro, Design, Edição, Revisão | 2026-12-21 |
| [psicologia-da-atencao.md](psicologia-da-atencao.md) | O que prende e faz compartilhar: achados com fonte, molde do episódio e prova antes de gravar | Roteiro, Revisão, Design (capa) | 2026-12-21 |
| [grades-e-pendencias.md](grades-e-pendencias.md) | Grade fixa, segurados, quem produz o quê | Chefe, Jarvis, Roteiro | 2026-12-20 |
| [fatos-e-correcoes.md](fatos-e-correcoes.md) | Fatos já corrigidos (com fonte e data) | Pesquisa, Roteiro, Revisão | 2026-12-20 |
| [pessoas-e-collabs.md](pessoas-e-collabs.md) | Parceiros confirmados pelo SC | Chefe, Roteiro (se citar alguém) | 2026-12-20 |
| [trabalho-faturamento.md](trabalho-faturamento.md) | Contexto do trabalho e da calculadora da reforma tributária | Só quando a tarefa for do trabalho | 2026-12-20 |
| [muse-raul.md](muse-raul.md) | Muse = Raul: papel de cérebro criativo, como passa direção, preferências criativas | Chefe, Roteiro, Jarvis | 2026-12-20 |
| [decisoes.md](decisoes.md) | Registro datado de cada decisão | Chefe; qualquer um em caso de dúvida | 2026-12-20 |

## Onde fica cada tipo de informação (para não duplicar)

| Informação | Fica em | Não repetir em |
|---|---|---|
| Regra de produção de vídeo | `regras-de-producao.md` | papéis dos agentes (eles apontam para cá) |
| Regra de escala dos canais | `canais.md` | roteiros, papéis |
| Horários fixos da grade | `grades-e-pendencias.md` (texto) + `03-painel-da-vida/dados/painel.json` → `config.grade_fixa` (para o painel) | — o comando `checar-cerebro` avisa se os dois divergirem |
| Vídeo de um dia específico, tarefas, compromissos, números | `03-painel-da-vida/dados/painel.json` | aqui no cérebro |
| Metas (texto oficial) | `perfil.md` | — o painel guarda os números das metas em `painel.json` → `metas`; `checar-cerebro` compara |
| Itens esperando aprovação | O próprio arquivo em `saida/` (`status: aguardando-aprovacao`) | listas manuais |
| Tarefa do Muse no Drive | pasta `JARVIS - Raul e Claude` → `/ponte` (ver `01-jarvis/integracoes/drive.md`) | — |
| Recado / direção do Muse (Raul) | vira pauta em `painel.json` → `videos`; se for regra criativa fixa, `muse-raul.md` | — |
| Decisão nova | `decisoes.md` **e** o arquivo do assunto | — |

## Protocolo de atualização

1. O SC decide algo → registrar em `decisoes.md` (data, decisão, arquivo afetado).
2. Atualizar **o arquivo do assunto** (só um lugar; ver tabela acima).
3. Atualizar a coluna "Última revisão" deste índice.
4. Se a decisão nova **contradiz** algo escrito, ou algo parece desatualizado: **não escolher sozinho**. Avisar o SC, mostrar os dois trechos e perguntar.
5. Rodar `python sistema.py checar-cerebro` para conferir índice, campos vazios e divergências.
6. Atalho no Claude Code: `/decidi <o que foi decidido>`.
