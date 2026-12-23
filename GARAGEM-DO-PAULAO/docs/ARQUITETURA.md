# Arquitetura

```mermaid
flowchart LR
  C[Comprador, Paulão, admin] -->|HTTPS| W[Next.js: páginas + API]
  W --> D[(PostgreSQL)]
  W --> I[Imagens: bucket público e bucket privado]
  MP[Mercado Pago] -->|webhook assinado| W
  ME[Melhor Envio] -->|webhook assinado| W
  D -->|fila| J[Worker de tarefas]
  J --> MP
  J --> ME
  J --> E[E-mail]
```

O mesmo código sobe como dois processos: o site e o worker. Os dois usam o mesmo Postgres.

| Peça | Escolha | Por quê |
|---|---|---|
| Site e API | Next.js + TypeScript | Como sugerido na ordem. Página de produto sai pronta do servidor, bom para Google |
| Banco | PostgreSQL 16 | Travas de estoque, status e dinheiro ficam no próprio banco |
| Acesso ao banco | Drizzle, não Prisma | Reservar a última unidade pede trava de linha, que o Drizzle faz sem SQL à parte |
| Fila | pg-boss, dentro do Postgres | Evita contratar Redis. E-mail, webhook e etiqueta tentam de novo se falharem |
| Busca | Texto em português do Postgres | Sem custo extra. Autocomplete e erro de digitação com `pg_trgm` |
| Login | Sessão no banco, cookie httpOnly, argon2id | Bloquear alguém derruba a sessão na hora |
| Imagens | Compatível com S3, reprocessadas no servidor | Troca de fornecedor sem mexer no código |
| Hospedagem | Railway (proposta) | Roda site, worker e banco juntos. A Vercel não mantém o worker ligado o tempo todo |

## Regras que guiam o código
- O navegador manda só ID, quantidade, CEP e código de cupom. Preço, frete e total saem do servidor.
- Toda consulta de dado pessoal filtra pelo dono dentro da própria consulta. Dado de outro responde 404.
- "Pago" só entra por webhook com assinatura válida **e** consulta ao Mercado Pago confirmando valor e pedido.
- Webhook grava, responde 200 e o worker processa. Evento repetido é barrado pela chave primária.
- Adaptadores: `PagamentoAdapter` (Mercado Pago, mock) e `FreteAdapter` (Melhor Envio, Correios direto, Jadlog direto, mock). Os diretos nascem desligados e, desligados, não aparecem na tela.
- `MARKETPLACE_ABERTO=false`: as rotas de vendedor terceiro respondem 404, não só somem do menu.

## Modelo de dados
39 tabelas em [`modelo.sql`](modelo.sql), testadas num Postgres 16 com [`teste-modelo.sh`](teste-modelo.sh).

```mermaid
erDiagram
  usuario ||--o{ usuario_papel : tem
  usuario ||--o| seller : opera
  seller ||--o{ anuncio : publica
  categoria ||--o{ anuncio : agrupa
  anuncio ||--|{ variacao : "preço e estoque"
  usuario ||--o{ pedido : compra
  seller ||--o{ pedido : recebe
  pedido ||--|{ pedido_item : contem
  variacao ||--o{ pedido_item : vendida
  pedido ||--o{ pagamento : tenta
  pedido ||--o{ envio : "ida e volta"
  pedido ||--o{ documento_fiscal : exige
  pedido ||--o{ pedido_evento : historico
  pedido ||--o{ disputa : abre
  pedido ||--o{ lancamento : extrato
```

```mermaid
stateDiagram-v2
  [*] --> aguardando_pagamento
  aguardando_pagamento --> pago
  aguardando_pagamento --> cancelado
  pago --> preparando
  pago --> cancelado
  preparando --> postado
  preparando --> cancelado
  postado --> em_transito
  postado --> entregue
  em_transito --> entregue
  postado --> devolucao
  em_transito --> devolucao
  entregue --> devolucao
  devolucao --> devolvido
  devolucao --> entregue: devolução negada
```
