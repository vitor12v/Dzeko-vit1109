# Relatório de segurança da Fase 1

23/12/2026, contra o site ligado em modo de teste. Roteiro: `site/testes/ataques.cjs`. **Vale para o ambiente de teste; repetir na Fase 3, no endereço final.**

| Nº | Item | Situação | Prova |
|---|---|---|---|
| 1 | Painel e admin fechados | Passou | 21 páginas e 25 ações, lidas do código, chamadas sem login, como comprador e como vendedor |
| 2 | Trocar o número | Passou | Pedido, nota, conversa, avaliação, cancelamento e endereço de outro: negados |
| 3 | Segredo exposto | Passou | Busca no pacote do navegador, nos logs, no admin e no histórico do Git deste projeto |
| 4 | Preço e cupom | Passou | Total falso, campo a mais, quantidade negativa; 100 usos simultâneos de um cupom de 10 dão 10 |
| 5 | Aviso de pagamento falso | Passou | Sem assinatura, errada, velha, trocada e repetida. Mesmo assinado, o site pergunta ao provedor |
| 6 | Cookie e localStorage | Passou | Cookie de papel inventado não abre nada. O site não usa localStorage |
| 7 | Cadastro com `role=admin` | Passou | Qualquer campo a mais é recusado |
| 8 | Força bruta | Passou | Sexta tentativa bloqueia e o bloqueio dobra; código morre em 5 chutes; resposta igual para e-mail que existe ou não |
| 9 | Chat | Passou | Não há IA. Mensagem não muda pedido nem dinheiro |
| 10 | Script nos textos | Passou | Nome, descrição, marca, pergunta, chat, denúncia e busca; CSP ativa |
| 11 | Banco | Passou em teste | Usuário do site não cria tabela nem apaga auditoria e extrato. A rede do banco só se confere na hospedagem |
| 12 | Arquivos | Passou | PHP, HTML, SVG, GIF, vídeo falso, 9 MB e imagem-bomba recusados; metadados somem; privado não sai |
| 13 | Injeção e erros | Passou | 60 combinações na busca; outro site não lê; erro sem detalhe |
| 14 | Sessão e limites | Passou em teste | httpOnly, sameSite, envio de outro site barrado, limites. O `secure` só liga com HTTPS: conferir na Fase 3 |
| 15 | LGPD | Passou | Baixar dados, excluir conta, consentimento, logs limpos. Falta revisão jurídica dos textos |
| 16 | Roteiro e auditoria | Feito | Abaixo |

## Defeitos achados e corrigidos

Pelos testes:
- Caractere nulo na busca dava erro 500.
- HTTPS obrigatório dependia de uma variável na hora do build.
- O limite de uso era um contador só para todas as ações da pessoa.
- A lista de pedidos do admin quebrava.

Pela auditoria do código, em passada separada:
- Salvar um anúncio durante uma venda devolvia estoque já vendido.
- Um pagamento com erro travava o vencimento dos outros pedidos.
- O aviso de pagamento lia o corpo antes de conferir a assinatura.
- Visitante podia mandar 30 MB para qualquer página.
- O vendedor podia comprar de si mesmo e se avaliar.
- Dava para trocar a chave das duas etapas sem a senha.
- Os totais do financeiro paravam nos 500 últimos pedidos.
- Vídeo acima de 10 MB era cortado.

## Acréscimos da Fase 2 (24/12/2026)

- O número do cartão é digitado no formulário do Mercado Pago. O site recebe só um token de uso único; valor e parcelas saem do pedido, não do navegador.
- Só a página do cartão pode carregar conteúdo do Mercado Pago. As outras seguem fechadas.
- Cobrança, reembolso e etiqueta não se repetem com clique duplo, queda de conexão ou nova tentativa.
- Aviso do Mercado Pago e do Melhor Envio só entra com a assinatura de cada um.
- CPF fica cifrado no banco. O vendedor vê no pedido, porque precisa dele para a nota.
- CPF e endereço continuam nos pedidos antigos depois que a conta é excluída, por causa da nota fiscal. Confirmar o prazo com o contador.
- Tirei quatro proteções de propósito, uma de cada vez. Os testes acusaram as quatro.

## Riscos que continuam

- A auditoria foi feita por mim, que escrevi o código. Antes de vender de verdade, vale um olhar de fora.
- Quem erra a senha de outra pessoa muitas vezes consegue travar o login dela por até 1 hora. É o preço do bloqueio.
- O limite por endereço de internet depende de configurar `IP_CABECALHO` conforme a hospedagem.
- Em produção, painel e admin só abrem com as duas etapas ligadas.
