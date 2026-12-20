---
description: Marca uma entrega de saida/ como aprovada ou com ajuste pedido (não publica nada)
argument-hint: <arquivo ou tema> <aprovado|ajuste> [nota]
---
Pedido do SC: $ARGUMENTS

1. Rode `python sistema.py aprovacoes` para ver a fila e ache o arquivo certo. Na dúvida, pergunte qual.
2. Só com a ordem expressa do SC nesta mensagem: troque o `status:` do cabeçalho para `aprovado` ou `ajuste-pedido` e grave a nota em `nota_aprovacao:` (o painel também faz isso pelos botões).
3. **Aprovar não é publicar.** Não publique, não agende, não envie. Se for ajuste, diga qual papel do time refaz.
