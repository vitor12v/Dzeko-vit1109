# 05 — Time de agentes

Um **Chefe** divide a tarefa entre subagentes especializados, junta tudo, passa pela **Revisão/QA** e entrega em `saida/`.

## Como usar
No Claude Code, aberto na pasta `meu-sistema-claude/`:
```
/chefe <a tarefa>
```
Exemplos:
- `/chefe roteiro completo da ideia 2 aprovada em saida/2026-12-20-ideias.md`
- `/chefe audite os roteiros da fila pelo defeito "mapa sem crédito"`

## Como funciona de verdade (honesto)
- O **Chefe é a conversa principal** do Claude Code seguindo `papeis/chefe.md` (o comando `/chefe` carrega isso). No Claude Code, subagente não chama outro subagente — por isso o Chefe fica na conversa principal.
- Os outros papéis são **subagentes do Claude Code** em `.claude/agents/` (pesquisa, roteiro, design, edicao, revisao). Cada um só aponta para o seu arquivo em `papeis/` — a instrução fica num lugar só.
- Tudo roda **dentro do seu plano Claude Pro** e gasta do mesmo limite de uso. Rodar em paralelo não fica mais barato; só mais rápido. Por isso o Chefe só paraleliza o que é independente.
- Nada roda sozinho com o computador desligado. Roda quando você digita o comando.

## Fluxo padrão
```
SC dá a tarefa → Chefe
  1. Chefe escreve o plano em saida/AAAA-MM-DD-<slug>/00-plano.md (modelo: modelos/plano-da-tarefa.md)
  2. Partes independentes em paralelo (ex.: Pesquisa de fatos ‖ Design levantando imagens)
  3. Partes dependentes em sequência (Roteiro precisa dos fatos; Edição precisa do roteiro + visuais)
  4. Chefe junta tudo
  5. Revisão/QA confere TODAS as regras → aprovado / reprovado com lista
     reprovado → Chefe devolve ao papel certo e refaz (sem economizar)
  6. Entrega em saida/…/ com 99-entrega.md (modelo: modelos/entrega.md), status: aguardando-aprovacao
SC e Raul aprovam (painel ou /aprovar). Ninguém publica.
```

## Papéis
| Papel | Arquivo | Lê do cérebro | Entrega |
|---|---|---|---|
| Chefe | `papeis/chefe.md` | `indice.md`, `grades-e-pendencias.md` | plano + entrega final |
| Pesquisa | `papeis/pesquisa.md` | `canais.md`, `fatos-e-correcoes.md` | `fatos.md` com fonte e risco |
| Roteiro | `papeis/roteiro.md` | `canais.md`, `regras-de-producao.md` (seções Estrutura, Apelo, Dublagem), `fatos-e-correcoes.md`, `muse-raul.md` (preferências) | `roteiro.md`, `roteiro-dublagem.txt`, `legenda.txt` |
| Design | `papeis/design.md` | `regras-de-producao.md` (P3, P4, P10, P11, A1) | `plano-visual.md` (capa, mapas, fotos com crédito) |
| Edição | `papeis/edicao.md` | `regras-de-producao.md` (P1–P11, D1) | `plano-de-montagem.md` (+ vídeo, se houver material e ffmpeg) |
| Revisão/QA | `papeis/revisao.md` | `regras-de-producao.md` inteiro, `fatos-e-correcoes.md` | `revisao.md` (aprovado/reprovado) |

## Regras do time (valem para todos)
- Nenhum subagente **publica, agenda, envia mensagem ou gasta dinheiro**.
- Cada um lê **só** os arquivos do cérebro da tabela acima.
- Sem fonte, sem fato. Sem dado do SC, campo vazio — nunca inventar.
- **Defeito achado num vídeo obriga auditar os outros da fila** (o Chefe abre essa auditoria).
- Short do O Lado do Mapa é do Raul até 31/12/2026: o time só sugere tema.
