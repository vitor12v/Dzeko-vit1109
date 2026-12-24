# O que o SC precisa providenciar

Nada disso trava a Fase 1, que roda com simuladores. Situação de todos: **BLOQUEADO-CONTA**.

| Item | Passo exato | Preciso para |
|---|---|---|
| CNPJ | Falar com contador: regime, inscrição estadual e emissão de NF-e | Fase 3 (ver decisão 2 do gate) |
| Mercado Pago | Entrar em mercadopago.com.br/developers com a conta do Paulão, criar uma aplicação de pagamento online e gerar as credenciais **de teste** | Fase 2 |
| Melhor Envio | Criar conta em sandbox.melhorenvio.com.br e gerar um token de acesso no painel | Fase 2 |
| Domínio | Escolher o nome e registrar no registro.br, no CPF ou CNPJ do dono | Fase 3 |
| Hospedagem | Aprovar a proposta e criar a conta em nome do dono | Fase 3 |
| E-mail de envio | Escolher o serviço. Precisa do domínio pronto | Fase 3 |
| Correios direto | Opcional. Contrato comercial, cartão de postagem e os serviços 38202 (preço) e 38210 (prazo) no contrato | Só se quiser |
| Jadlog direto | Opcional. Pedir à franquia que atende a região: usuário, código de cliente, conta corrente e token | Só se quiser |

**Chave e senha nunca vão no chat nem no Git.** Entram como segredo do ambiente de hospedagem.

# Custos estimados

Consulta em 23/12/2026. Preço em dólar sofre câmbio e imposto do cartão. Confirmar na página oficial antes de assinar.

| Serviço | Custo | Base |
|---|---|---|
| Domínio .com.br | cerca de R$ 40 por ano | [Nuvemshop](https://www.nuvemshop.com.br/blog/quanto-custa-dominio-de-site/) e similares; não abri a tabela do registro.br |
| Railway: site, worker e banco | estimo US$ 20 a 35 por mês | [Pro US$ 20/mês com US$ 20 de uso](https://docs.railway.com/pricing/understanding-your-bill); memória US$ 10/GB e CPU US$ 20/vCPU. Conta para cerca de 2 GB no total |
| Imagens: Cloudflare R2 | US$ 0 até 10 GB, depois US$ 0,015/GB | [Cloudflare](https://developers.cloudflare.com/r2/pricing) |
| E-mail | **não confirmado** | Costuma haver faixa grátis para volume baixo; cotar antes |
| Melhor Envio | API sem mensalidade; paga o frete de cada etiqueta | [Melhor Envio](https://melhorenvio.com.br/blog/frete-e-logistica/api-de-frete/) |
| Mercado Pago | Referência: Pix 0,99%; crédito 4,98% na hora ou 3,99% em 30 dias; boleto 3,99% | [Link de pagamento](https://www.mercadopago.com.br/ferramentas-para-vender/link-de-pagamento). É a tabela do **link**, não a do checkout: conferir na conta do Paulão |
| Certificado HTTPS | incluso na hospedagem | |
| Contador e NF-e | cotar na região | |
