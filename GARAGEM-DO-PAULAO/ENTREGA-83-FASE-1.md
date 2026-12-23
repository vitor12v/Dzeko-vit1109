# Entrega 83, Fase 1: a loja funcionando em modo de teste

23/12/2026. **Parado aqui, esperando ordem do SC para a Fase 2.** Nada foi publicado, contratado ou comprado. Nenhuma chave real foi usada.

## Rodar

```
cd GARAGEM-DO-PAULAO/site
./local.sh          # precisa de Node 22+ e PostgreSQL 16+; mostra o endereço e a senha das contas de exemplo
./testes/tudo.sh    # refaz todos os testes, com banco novo
./local.sh parar
```

Contas: `ana@exemplo.test` compra, `paulao@exemplo.test` vende, `admin@exemplo.test` administra. Os e-mails enviados aparecem em `/teste/emails`.
Testado em Linux. No Windows, usar o WSL.

Telas: pasta [`docs/telas`](docs/telas).

## Resultado dos testes

| Parte | O que prova | Resultado |
|---|---|---|
| `testes/logica.sh` | Contas, estoque, cupom, reembolso, prazos, disputa e concorrência no banco | 40 de 40 |
| `testes/jornada.cjs` | Visitante, comprador, vendedor e admin no navegador; 90 combinações de página e largura | 59 de 59 |
| `testes/ataques.cjs` | Os 16 itens de segurança | 58 de 58 |
| `npm audit` | Falhas conhecidas nas bibliotecas | 0 |

- **Os testes pegam erro?** Tirei 5 proteções de propósito. Quatro reprovaram os testes. A quinta, o limite de usos do cupom, foi barrada pela segunda trava, no banco.
- **Catálogo grande:** com 20 mil anúncios de carga, o início abre em 0,4 s e a busca em 0,1 a 0,3 s nesta máquina.

"0 erros" quer dizer: nenhum erro conhecido depois destas provas. Não é garantia de que nunca haverá um.

## Decisões do SC aplicadas

- Visual novo do zero: branco, azul fechado e fotos grandes. As duas identidades do protótipo foram descartadas.
- Veículos e imóveis não são anunciados.
- Boleto não aparece quando resta a última unidade.
- 5% no Pix e 10x são valores de exemplo; mudam em Admin, Configurações.

## O que ainda NÃO é real

- **Pagamento:** simulador. Onde entram o QR Code, o boleto e o formulário de cartão há um aviso no lugar.
- **Frete, etiqueta e rastreio:** simulador. Preços e prazos são inventados.
- **E-mail:** fica guardado no site, não é enviado.
- **Produtos:** 33 exemplos com fotos de banco livre. Alguns mostram marca, como o tênis. Saem quando entrarem as fotos do Paulão.
- **Textos legais:** rascunho para revisão. Faltam CNPJ, endereço e contato.

## O que ficou de fora, para o SC saber

| Item da ordem | Como está |
|---|---|
| Filtro por localização e reputação do vendedor | Não existe: só há um vendedor |
| Troca | O comprador pede troca, recebe o dinheiro e compra de novo. Não há envio automático de outro item |
| Devolver só parte do pedido | Não dá: a devolução e o reembolso são do pedido inteiro |
| Reclamação com foto | Só texto. A avaliação aceita foto |
| Conversão no admin | Mede pedidos pagos sobre pedidos feitos. Não conta visitas |
| Vistos recentemente | Só para quem entrou na conta |
| Cupom | Quem cria é o painel do vendedor; o admin cuida das ofertas em destaque e do aviso do topo |
| Comissão | Sempre zero: a loja é própria |
| WhatsApp | Só a chave desligada. O envio não foi escrito |
| Correios e Jadlog diretos | Só as chaves desligadas. Os adaptadores não foram escritos |
| Aplicativo no celular (PWA) | Instala na tela inicial, mas não funciona sem internet |

## Para a Fase 2 (BLOQUEADO-CONTA)

1. **Mercado Pago:** entrar em mercadopago.com.br/developers com a conta do Paulão, criar uma aplicação e gerar as credenciais **de teste**.
2. **Melhor Envio:** criar conta no ambiente de testes (sandbox) e cadastrar um aplicativo.
3. **Rede:** liberar os endereços dos dois serviços neste ambiente. Hoje estão bloqueados.

Não mandar chave no chat. Na Fase 2 eu abro um campo seguro para isso.

Dois pontos a acertar lá: o prazo da reserva precisa passar do prazo de compensação do boleto, e a assinatura do aviso do Melhor Envio precisa ser conferida na documentação oficial.

## Antes da Fase 3

- **CNPJ e NF-e:** falar com um contador. As fontes que achei dizem que a declaração de conteúdo não serve para quem vende com frequência.
- **Hospedagem:** Railway segue como proposta, estimada em US$ 20 a 35 por mês.
- **Repositório público:** o código da loja está visível para qualquer pessoa. Nele também está a chave de assinatura do app Android com a senha (`android/dzeko.keystore`), que já existia e não toquei. Recomendo deixar o repositório privado e avaliar a troca da chave.
