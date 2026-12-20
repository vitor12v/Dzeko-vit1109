# 03 — Painel da vida

```
python sistema.py painel            # só no computador → abre http://localhost:8765
python sistema.py painel --celular  # também no celular, na mesma rede Wi-Fi (endereço com chave aparece na tela)
```
No Windows dá para dar dois cliques em `atalhos-windows/abrir-painel.bat`.

- **Primeira tela:** Hoje (grade de vídeos + tarefas + compromissos) · Metas (seguidores grande, uma vez só; inscritos e horas) · Dinheiro do mês · Esperando aprovação.
- **Atrás (abas):** Métricas (histórico) · Hábitos · Tarefas · Collabs (de `pessoas-e-collabs.md`) · Pastas e integrações.
- **Atualizar sem mexer em código:** botões "+ Tarefa", "+ Vídeo na grade", "Atualizar números", "+ Gasto", "Saldo do mês", "+ Hábito", "Aprovar/Ajuste". Aceita vírgula (1.500,5).
- **Dados:** `dados/painel.json` (criado vazio a partir de `dados/painel.exemplo.json`; fora do GitHub). Cada salvamento guarda cópia em `dados/backups/` (últimas 30). Pode editar o JSON à mão também; `null` = não preenchido.
- **Honesto:** só funciona com o comando rodando e o computador ligado. No modo `--celular`, qualquer pessoa da sua rede **com a chave** abre; a chave muda a cada vez e não fica gravada. Não use em Wi-Fi público. Nada vai para a internet.
- **Aprovar não publica.** Só muda o `status:` do arquivo em `saida/`.

## Versão no app do Claude (sem computador)
- Página privada no Claude: **Painel da vida** (fica na sua lista de artefatos no claude.ai). Abre no celular pelo app do Claude.
- Código em `no-claude/index.html`. Os dados ficam guardados no armazenamento da própria página, numa área que **só o dono lê e escreve** (regra `painel` = owner). Nem quem tiver o link consegue ver.
- Atenção: essa versão e a do computador (`dados/painel.json`) são **separadas**. Escolha uma para usar no dia a dia; o Claude consegue copiar os dados de uma para a outra se você pedir.
- Aprovações nessa versão: o Claude coloca a fila lá e lê suas respostas quando você pedir.

