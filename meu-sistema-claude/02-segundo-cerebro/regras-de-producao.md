# Regras de produção

> Fonte única das regras. Papéis dos agentes e modelos **apontam para cá**, não copiam.
> O verificador automático (`python sistema.py checar <roteiro>`) confere a parte que dá para conferir por texto. O resto é a Revisão/QA que confere.

## Vídeo do @scteexplica (Instagram e TikTok)
| # | Regra | Conferido por |
|---|---|---|
| P1 | Duração mínima **60 segundos**. | verificador + QA |
| P2 | Edição fluida a **30 fps**. | QA (ffprobe) |
| P3 | **Mudança visual a cada 3–6 segundos.** | verificador (duração de cena) + QA (folha de quadros) |
| P4 | **Foto, vídeo ou mapa real atrás de cada cena.** Nunca foto preta, nunca card em fundo vazio. **SC 21/12/2026: nenhum cartão só com texto/número** — todo cartão leva foto, vídeo, mapa ou gráfico (linha do tempo, barras). | verificador (campo Visual) + QA |
| P5 | **Sem música de fundo.** Mas também **sem silêncio morto** (SC 22/12/2026, "tá faltando alguma coisa"): som ambiente do lugar + efeitos curtos nas trocas e revelações, cerca de 20 dB abaixo da voz. | verificador + QA (áudio) |
| P6 | **Sem efeito de transição** entre imagens: troca é **corte seco**. **Cuidado com o corte (SC, 21/12/2026):** nunca no meio de uma palavra; trocar no começo de frase ou de trecho da fala, e sem piscar o fundo (nos episódios, o cartão antigo fica por baixo até o novo cobrir, ~0,3 s). | verificador + QA |
| P7 | **Sem legenda queimada** no vídeo — **exceção (SC 21/12/2026): série de episódios "Explicando todas as cidades" usa karaokê queimado no padrão EP46 Mafra**, feito pelo Claude sobre a voz final do Raul. | verificador + QA |
| P8 | **Sem selo do canal** — **exceção (SC 21/12/2026): série de episódios usa a faixa "EXPLICANDO TODAS AS CIDADES · SC TE EXPLICA" + logo + NN/295 do padrão EP46.** | verificador + QA |
| P9 | **Sem barra verde no topo.** | verificador + QA |
| P10 | A **mesma foto/clipe no máximo duas vezes** no vídeo. | verificador (IDs de visual) |
| P11 | **Mapa com base de satélite real em alta resolução e crédito** na tela. | verificador (campo Visual de mapa) + QA |

## Dublagem (Raul)
| # | Regra |
|---|---|
| D1 | Quem dubla é o **Raul**. Claude entrega o vídeo **sem narração final**. |
| D2 | Junto vai o **`roteiro-dublagem.txt`**: frase a frase, com **números por extenso** e **fonética** de nomes difíceis. |
| D3 | Cada trecho tem **cerca de 10% de folga** de tempo (a fala estimada ocupa ~90% da janela). Ritmo de referência para estimar: 2,6 palavras/segundo — [PREENCHER] trocar pelo ritmo real do Raul quando medido. |
| D4 | **Voz natural (SC 22/12/2026):** "a dublagem tem que ficar mais natural, tá muito robótica". Gravar em blocos de conversa, com pausas desiguais. Claude **não** estica, corta nem acrescenta silêncio na voz. |
| D5 | Na tela pode ser "SC"; **na voz é "Santa Catarina"**. "Emprego" se diz com o "e" fechado ("emprêgo"). |
| D6 | Ritmo da voz natural do Raul: **4,7 sílabas por segundo**, já com as pausas (medido na T-016 v2). Usar para prever a duração antes de gravar. |

## Apelo e verdade
| # | Regra |
|---|---|
| A1 | Apelar mais no **gancho, capa, legenda e CTA** — **sem clickbait falso**. A promessa da capa/gancho precisa ser cumprida no vídeo. |
| A2 | **Fato sempre com fonte.** Sem fonte = não entra, ou entra marcado como "a conferir" e bloqueia a entrega. |
| A3 | Antes de usar um fato, olhar `fatos-e-correcoes.md`. Erro já corrigido não se repete. |

## Estrutura de roteiro (agente de conteúdo)
| # | Regra |
|---|---|
| R1 | Loop aberto no começo (pergunta/promessa que só fecha no fim). |
| R2 | Contradição primeiro (o fato que parece errado vem antes da explicação). |
| R3 | Lista numerada incompleta (anuncia N itens; mostra a contagem; segura o último). |
| R4 | Progresso visível na tela (ex.: 1/3, 2/3). |
| R5 | Virada a cada 7–10 segundos. |
| R6 | CTA binário de identidade (ex.: "você é time X ou time Y?"). |
| R7 | Final que abre o próximo vídeo. |
| R8 | Entregar: texto na tela, narração completa, legenda com gancho em **CAIXA ALTA**. |

## Economia de crédito (sem perder qualidade)
- Reaproveitar arquivos e modelos; não reler tudo a cada tarefa.
- QA olha **só 1 folha de quadros de teste por vídeo**.
- Escolher fotos usando **poucas folhas de miniaturas**.
- Se a qualidade reprovar: refazer **sem economizar**.

## Defeito em fila
Defeito achado num vídeo obriga **auditar os outros vídeos da fila** pelo mesmo defeito.
