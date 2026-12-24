# 83, A Garagem do Paulão: Fase 2

24/12/2026. **A ligação com Mercado Pago e Melhor Envio está escrita, mas ainda não foi provada nos serviços de verdade.** Faltam as chaves de teste do SC. Até lá a loja segue nos simuladores da Fase 1.

## O que foi testado

409 verificações passam, somando as ordens 99, 100 e 103. As de Mercado Pago e Melhor Envio usam servidores que imitam os dois serviços, montados a partir da documentação oficial. Isso prova o nosso lado. Não prova que eles aceitam tudo o que mandamos.

Também chamei os endereços reais com uma chave inválida, sem dado de ninguém. Os dois responderam "não autorizado", então a conexão chega lá.

| Parte | Como funciona |
|---|---|
| Pix | QR Code e copia e cola no pedido |
| Boleto | Linha digitável e link. A reserva dura 5 dias além do vencimento, para dar tempo de compensar |
| Cartão | Formulário do Mercado Pago em página própria. Recusado, a pessoa tenta outro cartão no mesmo pedido |
| Reembolso | Sai uma vez só. Pagamento que chega depois do cancelamento volta inteiro |
| Frete | Cotação dos Correios e da Jadlog. Se o serviço cair, a loja continua aberta |
| Etiqueta | Compra, impressão, rastreio e aviso de problema na entrega |
| Devolução | Etiqueta de volta pelos Correios. Se não der, o vendedor é avisado e informa como devolver |

O site pergunta aos dois serviços de tempos em tempos, então funciona mesmo sem receber avisos.

O endereço agora pede CPF ou CNPJ e celular, exigidos para boleto, etiqueta e nota. O vendedor preenche de onde posta em Painel, Loja.

## Matriz de cuidados (ordens 99, 100 e 103)

A **[matriz única](docs/MATRIZ.md)** traz os 10 detalhes profissionais, os 20 itens de lançamento, os 14 ataques e a operação: onde está, a prova e a situação de cada um. Prints e vídeo em [docs/provas](docs/provas). Cópia, alerta e volta atrás em [docs/OPERACAO.md](docs/OPERACAO.md).

Defeitos que os testes novos acharam, já corrigidos:
- WhatsApp, e-mail e CNPJ digitados no painel não eram salvos.
- O logotipo e alguns links tinham menos de 44 px de altura no celular.
- A quantidade aceitava formas estranhas de número, como `1e1`.

Escolhas onde o enfeite perdeu:
- **"Pôr no carrinho"** deixou de trocar de página. Aparece um aviso, com o carrinho lateral a um toque. "Comprar agora" segue direto para o pagamento.
- **Rolagem com inércia** só na vitrine, na busca e no produto. Checkout e painel usam a do navegador.
- **Conta e checkout** não aparecem no Google.
- **Esqueleto de carregamento** só no início e na busca, onde há espera. A prévia não mostra, porque não carrega nada.

## O que falta do SC (BLOQUEADO-CONTA)

Contato, WhatsApp, Google Analytics, domínio e e-mail estão no fim da [matriz](docs/MATRIZ.md). Para provar a Fase 2 faltam estas duas:


1. **Mercado Pago:** em mercadopago.com.br/developers, criar uma aplicação de pagamento online com Checkout Transparente (API de Orders) e copiar as credenciais **de teste**: Access Token e Public Key.
2. **Melhor Envio:** criar conta em sandbox.melhorenvio.com.br e gerar um token de acesso no painel.

**Nunca mandar Access Token nem token do Melhor Envio no chat.** Há dois lugares para eles:

- **Testar nesta nuvem:** nas configurações do ambiente "Garagem do Paulao (testes)", como segredo de rede, um para `api.mercadopago.com` e outro para `sandbox.melhorenvio.com.br`. A Public Key é pública e pode vir no chat.
- **Testar no computador:** no arquivo `site/.local/env`, com as linhas da parte "Fase 2" do `.env.example`. Usar `PAGAMENTO=mercadopago` e `FRETE=melhorenvio`, e rodar `./local.sh` de novo.

Para testar o cartão nesta nuvem, também é preciso liberar na rede `http2.mlstatic.com` e `secure-fields.mercadopago.com`.

Se um Access Token de produção for colado por engano, o Pix é desfeito e o site se recusa a mostrá-lo. **Essa trava só cobre o Pix:** confira se a credencial é de teste antes de tentar cartão ou boleto. O Melhor Envio está preso ao endereço de teste.

## O que o ambiente de teste deles não permite provar

- Boleto pago: o de teste nunca muda para pago.
- Etiqueta de devolução: o sandbox não gera o código dos Correios.
- Avisos automáticos: não chegam a um computador sem endereço público. Só na Fase 3.

## Limites

- **Taxa do Mercado Pago:** esta API não informa. O financeiro avisa para conferir no extrato deles.
- **Parcelas sem juros:** dependem também de como a conta do Mercado Pago está configurada. Conferir antes de vender.
- **Devolução com mais de um pacote:** não tem etiqueta automática, porque os Correios só aceitam um.
- **Tempo para pagar:** passou a ser de no mínimo 30 minutos, limite do Pix no Mercado Pago.

## Próximo passo

Com as chaves no lugar, rodo Pix, cartão aprovado e recusado, reembolso, cotação, etiqueta e rastreio no ambiente de teste deles. Só então a Fase 2 conta como pronta. Fase 3 (publicar) só por ordem do SC.
