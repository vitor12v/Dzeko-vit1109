# Meu sistema Claude — guia de uso

Cinco projetos num lugar só: **Jarvis** (rotina), **Segundo cérebro** (contexto), **Painel da vida**, **Agente de conteúdo** e **Time de agentes**.
Tudo roda no seu computador, dentro do Claude Pro, **sem gasto extra**: os scripts usam só o Python que vem pronto, sem instalar pacote nenhum e sem internet.

> 🔒 **Este repositório deve ficar PRIVADO** (pedido do SC em 20/12/2026). Para conferir: GitHub → repositório → Settings → General → "Danger Zone" → visibilidade = Private.
> Mesmo privado, o que é mais pessoal (números do painel, dinheiro, `entrada/`, `saida/`) continua fora do git pelo `.gitignore`, por segurança.

---

## 1. Antes de começar (uma vez)
1. **Abra o Claude Code dentro desta pasta** (senão ele não carrega o `CLAUDE.md` nem os comandos):
   ```
   cd meu-sistema-claude
   claude
   ```
2. **Python**: no terminal, rode `py --version` (Windows) ou `python3 --version`. Precisa ser 3.9 ou mais novo.
   Se não tiver, ele é gratuito e oficial (python.org). **Eu não instalei nada** — instalar é decisão sua.
   No Windows use `py sistema.py …`; no Mac/Linux use `python3 sistema.py …`. Neste guia escrevo `python sistema.py …`.
3. Rode `python sistema.py faltando` e preencha o que ele listar (seção 8).

---

## Muse (Raul) é o cérebro, o Claude é o corpo
- **Muse = Raul.** Ele decide pauta, ângulo, gancho e tom, e dubla o @scteexplica. O Claude executa tudo até o pacote de publicação. **Você aprova (com o Muse) e publica.**
- **Tarefa do Muse pelo Drive:** o Raul cria a tarefa em `01-FILA` da pasta `JARVIS - Raul e Claude`; você roda `/ponte` e eu executo e entrego em `03-ENTREGAS`. Só essa pasta está conectada; eu não vigio sozinho e não consigo editar arquivos que o Raul criou (detalhes em `01-jarvis/integracoes/drive.md`).
- Recado do Muse: `python sistema.py muse "fazer Treze Tílias com gancho do frio"` ou o botão **Recado do Muse** no painel. Depois `/muse` transforma em pauta.
- **Linha de produção dos dois canais:** `/producao` avança cada vídeo da fila até a próxima aprovação (pauta → roteiro → aguardando aprovação → aprovado → montagem sem narração → pronto). `python sistema.py fila` mostra quem age em cada vídeo. Detalhes: `04-agente-de-conteudo/linha-de-producao.md`.
- O Claude nunca fala com o Muse nem publica: quem leva e traz é você.

## 2. Os 5 comandos que você mais vai usar

| # | Comando | Onde | Para quê |
|---|---|---|---|
| 1 | `python sistema.py painel` (ou 2 cliques em `atalhos-windows/abrir-painel.bat`) | terminal | Abre o painel em http://localhost:8765. `--celular` abre no celular da mesma rede Wi-Fi. |
| 2 | `/briefing` | Claude Code | Briefing da manhã em `saida/AAAA-MM-DD-briefing-manha.md`. (Versão grátis, sem IA: `python sistema.py briefing`.) |
| 3 | `/producao` | Claude Code | Linha de produção: avança a fila dos dois canais até a próxima aprovação (use `/muse` antes, se houver recado do Muse). Para ideias novas: `/ideias`. |
| 4 | `/chefe <tarefa>` | Claude Code | O time de agentes faz a tarefa (ex.: roteiro completo da ideia aprovada) e entrega em `saida/` para aprovação. |
| 5 | `/fechamento <o que fiz hoje>` | Claude Code | Marca o que foi feito e gera o fechamento do dia. (Grátis: `python sistema.py fechamento`.) |

Outros úteis: `/ponte`, `/muse`, `/ideias`, `python sistema.py fila`, `python sistema.py muse "…"`, `/roteiro`, `/decidi <decisão>`, `/entrada`, `/aprovar`, `python sistema.py anotar "…"`, `python sistema.py aprovacoes`, `python sistema.py checar <pasta>`, `python sistema.py checar-cerebro`.

---

## 3. Projeto 1 — Jarvis (`01-jarvis/`)
- **Briefing da manhã:** 3 prioridades · compromissos · grade de vídeos (@scteexplica 12h/18h/21h; TikTok e Shorts do O Lado do Mapa quando você cadastrar) · tarefas · pendências do Claude · o que espera aprovação · alertas (metas, horários vazios, `entrada/`, cérebro, integrações).
- **Fechamento do dia:** feito · ficou pendente · entra amanhã.
- **De onde vem:** do que você cadastra no painel, de `saida/` e de `entrada/`. As 3 prioridades seguem uma regra fixa (atrasadas → vencem hoje → vídeo do dia → aprovações → …), nunca palpite.
- **Integrações** (`01-jarvis/integracoes/`): e-mail, agenda, Drive, Notion, WhatsApp, Instagram/TikTok/YouTube. **Todas NÃO CONECTADAS.** Cada arquivo diz o que eu leria, o que nunca faço sem sua ordem (responder, enviar, apagar…) e o checklist para conectar. Para ligar uma: siga o checklist e me diga "autorizo …".

## 4. Projeto 2 — Segundo cérebro (`02-segundo-cerebro/`)
- Comece por `indice.md`: diz o que tem em cada arquivo, **quem precisa ler** (para economizar crédito) e onde fica cada tipo de informação, para não duplicar.
- Arquivos: `perfil`, `canais` (com a regra de escala), `regras-de-producao` (todas as suas regras, numeradas P1–P11, D1–D3, A1–A3, R1–R8), `grades-e-pendencias`, `fatos-e-correcoes`, `pessoas-e-collabs`, `trabalho-faturamento`, `decisoes`.
- **Decidiu algo?** `/decidi <o que decidiu>` → registra em `decisoes.md` e no arquivo certo. Se contradizer algo, eu pergunto em vez de escolher.
- `python sistema.py checar-cerebro` confere índice, campos `[PREENCHER]` e se a grade/metas do cérebro batem com o painel.

## 5. Projeto 3 — Painel da vida (`03-painel-da-vida/`)
- **Primeira tela:** Hoje (grade + tarefas + compromissos), Metas (seguidores em destaque, inscritos e horas rumo à monetização, dias que faltam), Dinheiro do mês, Esperando aprovação (botões Aprovar / Ajuste).
- **Abas atrás:** Métricas (histórico), Hábitos, Tarefas, Collabs, Pastas e integrações.
- **Atualizar:** só pelos botões (aceita vírgula). Os dados ficam em `dados/painel.json` (começa vazio; fora do GitHub; backup automático a cada salvamento).
- **No celular:** `python sistema.py painel --celular` mostra um endereço com chave. Funciona na mesma rede Wi-Fi, com o computador ligado e o comando aberto. A chave muda toda vez e não é gravada. Não use em Wi-Fi público.

## 6. Projeto 4 — Agente de conteúdo (`04-agente-de-conteudo/`)
- `/ideias` → `saida/AAAA-MM-DD-ideias.md` com 3 ideias priorizadas (canal, gancho dos 3 primeiros segundos, por que pode performar, fatos com fonte, risco de erro, e **o que faltou na pesquisa**).
- Você/Raul aprova uma → `/roteiro <ideia>` → pasta `saida/AAAA-MM-DD-roteiro-<tema>/` com `roteiro.md` (texto na tela, narração completa, visual real com fonte por cena, fontes, legenda com gancho em CAIXA ALTA), `roteiro-dublagem.txt` (para o Raul: frase a frase, números por extenso, fonética, ~10% de folga) e `legenda.txt`.
- `python sistema.py checar <pasta>` confere sozinho, de graça: ≥60 s, cena de 3–6 s, foto real com fonte em toda cena, nada de música/transição/foto preta/selo/barra verde/legenda queimada, mesma foto no máx. 2×, mapa com satélite e crédito, loop, contradição, lista, progresso 1/3, virada a cada ≤10 s, CTA "X ou Y?", final que abre o próximo, fontes com link, escala do canal e o bloqueio do Short do O Lado do Mapa.
- **Short do O Lado do Mapa:** só sugestão de tema até 31/12/2026 (o verificador barra roteiro de Short).
- **Pedidos de cidades dos comentários:** cole em `entrada/`. **Concorrentes:** preencha a tabela em `canais.md`.

## 7. Projeto 5 — Time de agentes (`05-time-de-agentes/`)
- `/chefe <tarefa>`: o Chefe (a conversa principal do Claude Code) escreve o plano, chama os subagentes **pesquisa, roteiro, design, edicao, revisao** (definidos em `.claude/agents/`, cada um apontando para seu papel em `papeis/`), roda em paralelo só o que é independente, junta, passa pela Revisão e entrega `99-entrega.md` em `saida/`.
- Cada subagente lê só o pedaço do cérebro que precisa. Nenhum publica, agenda, envia ou gasta. Defeito num vídeo → auditoria dos outros da fila.
- **Edição de vídeo de verdade** depende de você ter as mídias e o `ffmpeg` no computador. Se não tiver, a Edição entrega o plano de montagem e pede aprovação antes de instalar qualquer coisa.

---

## 8. O que falta você preencher ou conectar
Rode `python sistema.py faltando` para a lista sempre atualizada. Hoje:
- **Painel:** seguidores atuais do @scteexplica; inscritos e horas do O Lado do Mapa; saldo do mês; tarefas; hábitos (opcional).
- **Conferir** o requisito de monetização (usei 1.000 inscritos + 4.000 h em 12 meses, da página de ajuda do YouTube, mas **não consegui abrir a página nesta sessão**). Depois de conferir, mude `requisito_conferido` para `true` em `painel.json`.
- **Cérebro (20 campos):** links dos perfis e do canal; diferenças Instagram × TikTok; duração e narrador do vídeo longo; concorrentes; se a grade 12h/18h/21h é todo dia; grade do TikTok e do vídeo longo; o que está segurado; temas candidatos; collabs; seu horário de trabalho; detalhes da calculadora da reforma tributária; ritmo real de fala do Raul (palavras por segundo).
- **Integrações:** e-mail, agenda, Drive (e qual pasta), Notion, Instagram/TikTok/YouTube — cada uma só se você quiser, com o checklist do arquivo dela. WhatsApp: sem caminho gratuito e oficial; fica manual (cole em `entrada/`).

## 9. Horários e automação — como é de verdade
- **Nada roda 24 horas.** Não existe servidor ligado por você no Claude Pro. Tudo roda quando você dispara, com o computador ligado.
- **Briefing automático de manhã (grátis, sem IA):** o Agendador de Tarefas do Windows pode rodar `atalhos-windows\briefing.bat` todo dia às 6h30 — **só se o PC estiver ligado** nesse horário. Exemplo (rode você, no Prompt de Comando, trocando o caminho):
  `schtasks /create /tn "Briefing da manha" /tr "C:\caminho\meu-sistema-claude\atalhos-windows\briefing.bat" /sc daily /st 06:30`
  Não deixei agendado: agendar é decisão sua.
- **Ideias "enquanto eu durmo":** só se o PC ficar ligado e o Claude Code logado. O comando seria `claude -p "/ideias"` na pasta do sistema, agendado pelo mesmo Agendador. Atenção: nesse modo o Claude **não consegue te pedir permissão**, então só faz o que você já tiver liberado; teste uma vez à mão antes, e lembre que gasta do mesmo limite do Pro. O jeito mais simples: rodar `/ideias` antes de dormir e deixar terminar.

## 10. O que ainda NÃO funciona de verdade
- **Pesquisa na internet:** depende da busca/leitura de páginas do Claude Code estar disponível na sua conta. Nesta montagem não havia acesso aos sites de consulta, então o **roteiro de teste está bloqueado até conferir os fatos** (é assim que o sistema deve se comportar).
- **Integrações:** nenhuma conectada. Compromissos, números e pedidos de cidade entram à mão.
- **Vídeo montado:** o time entrega roteiro, dublagem, plano visual e plano de montagem. Montar o vídeo exige as mídias reais e `ffmpeg` no seu PC.
- **Imagens e mapas:** o Design diz o que buscar e onde (fontes gratuitas com crédito), mas não baixou nada sem internet.
- **Agendamento:** não configurado (seção 9).
- **Subagentes:** os arquivos estão no formato do Claude Code, mas o fluxo completo com subagentes não foi rodado nesta montagem, para não gastar seu limite à toa. O primeiro `/chefe` real vai ser o teste de verdade.

## 11. Testes feitos nesta montagem
| Teste | Resultado |
|---|---|
| `python sistema.py briefing` e `fechamento` com painel vazio | ✅ arquivos em `saida/` sem inventar nada (tudo "não preenchido") |
| Briefing com dados de teste | ✅ 3 prioridades na ordem da regra |
| Roteiro de teste (Ponte Hercílio Luz) no verificador | ✅ 0 erros de formato · 🔒 6 bloqueios: fontes não abertas |
| Roteiro estragado de propósito | ✅ verificador pegou os 16 defeitos (música, transição, cena de 8 s, foto 3×, mapa sem crédito, Short do O Lado do Mapa, algarismo na dublagem…) |
| Painel no celular simulado (iPhone) | ✅ tarefa, vídeo na grade, números com vírgula, gasto, marcar feito, aprovar, histórico, abas |
| Segurança do painel | ✅ bloqueia outro site, endereço estranho, arquivo fora da pasta e pedido sem chave no modo celular |
| `checar-cerebro` | ✅ sem contradições; 20 campos a preencher |
Os dados de teste do painel foram apagados: ele começa vazio para você.

## 12. Mapa das pastas
```
meu-sistema-claude/
├── CLAUDE.md               instruções permanentes do Claude (lidas toda sessão)
├── README.md               este guia
├── sistema.py              comandos do terminal (grátis, sem IA)
├── comum.py                funções comuns dos scripts
├── .claude/commands/       /briefing /fechamento /ideias /roteiro /chefe /decidi /entrada /aprovar
├── .claude/agents/         subagentes: pesquisa, roteiro, design, edicao, revisao
├── 01-jarvis/              jarvis.py + integracoes/ (checklists de conexão)
├── 02-segundo-cerebro/     indice.md + 8 arquivos de contexto + cerebro.py (checagem)
├── 03-painel-da-vida/      painel.py + web/ + dados/ (painel.json fica só no seu PC)
├── 04-agente-de-conteudo/  modelos/ + checar_roteiro.py + pesquisas/
├── 05-time-de-agentes/     papeis/ + modelos/ + README (fluxo)
├── atalhos-windows/        .bat de 2 cliques: painel, painel no celular, briefing, fechamento
├── entrada/                você joga ideias soltas aqui
└── saida/                  eu entrego aqui, datado, para você aprovar
```
