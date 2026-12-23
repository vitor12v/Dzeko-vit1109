# Entrega 83, Fase 0: prévia para o gate

23/12/2026. **Decidido pelo SC em 23/12:** visual novo, nenhum dos dois; não anunciar veículos nem imóveis; bloquear boleto na última unidade; começar a Fase 1. O texto abaixo é o da época. Nada foi comprado, contratado ou publicado, e nenhuma chave real foi usada.

## Decisões que preciso

1. **Identidade.** *Oficina* (vermelho e azul de macacão, letra de placa, cantos retos) ou *Perua* (verde-água e coral, letra redonda, a perua carregada). Recomendo **Perua**: diz "vende de tudo" sem parecer só autopeça, que é o risco do nome.
2. **Paulão vende com CNPJ?** Recomendo **sim, antes da Fase 3**. A ordem previa pessoa física com declaração de conteúdo. Desde 06/04/2026 a de papel não vale mais: agora é a eletrônica, DC-e ([Fazenda PR](https://www.fazenda.pr.gov.br/Noticia/Declaracao-de-Conteudo-Eletronica-agora-e-obrigatoria-em-todo-o-Pais)). E as fontes que achei dizem que ela não serve para quem vende com frequência ([Loggi](https://www.loggi.com/conteudos/logistica/dce/), [Nuvemshop](https://atendimento.nuvemshop.com.br/pt_BR/declaracao-de-conteudo-digital/o-que-e-a-declaracao-de-conteudo-digital-dc-e)). Um contador precisa confirmar.
3. **Veículos e imóveis só como classificado?** Recomendo **sim**: sem carrinho, sem pagamento e sem frete. Está assim no protótipo.
4. **Boleto quando resta só 1 unidade?** Recomendo **não**: o boleto demora a compensar e prenderia a última peça para quem talvez não pague.
5. **Hospedagem.** Railway, estimada em US$ 20 a 35 por mês. Só contrata na Fase 3.
6. **Desconto no Pix e parcelas.** O protótipo usa 5% e 10x como exemplo. O SC define os valores.
7. **Reel 1:** a ordem fala em 14 ataques e descreve 13. Sigo com os 13; se o SC lembrar do que falta, entra.

## O que está pronto

| Item | Onde | Prova |
|---|---|---|
| Protótipo, 15 telas, 2 identidades, claro e escuro | `prototipo/index.html` | `teste.cjs` verde: compra completa, devolução, telas em 360, 700 e 1280 px |
| Modelo de dados, 39 tabelas | `docs/modelo.sql` | `teste-modelo.sh` verde: 11 tentativas inválidas recusadas; 8 compras simultâneas da última unidade, só 1 passa |
| Arquitetura, telas, custos, segurança | `docs/` | Revisão do gate |

## O que ainda não está provado

- **Segurança: os 16 itens seguem abertos.** O protótipo roda só no navegador. Servem de prova os testes da Fase 1.
- **Admin não está no protótipo**, só no mapa de telas. A Fase 0 pedia as telas principais.
- **Melhor Envio:** não consegui abrir a documentação técnica daqui. Assinatura do webhook, etiqueta reversa e transportadoras do sandbox vieram da ordem, sem confirmação minha. Confirmo antes de programar o adaptador.
- **Mercado Pago:** a assinatura do webhook apareceu na busca da documentação oficial; não abri a página. As taxas são da tabela do link de pagamento.
- **Rede:** para a Fase 2, este ambiente precisa liberar os endereços do Mercado Pago e do Melhor Envio.

## Depois do "pode ir"
Fase 1: site completo com pagamento e frete simulados, testes automáticos e roteiro de invasão executado.
