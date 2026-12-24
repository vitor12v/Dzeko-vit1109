# A Garagem do Paulão

Loja geral de vendedor único. **Situação: Fase 1 entregue. Fase 2 escrita, esperando as chaves de teste para ser provada.** Pagamento, frete e e-mail são simulados e nada está publicado.

- [Fase 2: Mercado Pago e Melhor Envio, o que falta e como ligar](ENTREGA-83-FASE-2.md)
- [Entrega da Fase 1: como rodar, testes e o que falta](ENTREGA-83-FASE-1.md)
- [Matriz de cuidados: cada item, a prova e a situação](docs/MATRIZ.md)
- [Operação: cópia, alerta e volta atrás](docs/OPERACAO.md)
- [Relatório de segurança](docs/SEGURANCA-RELATORIO.md)
- [Telas](docs/telas). Prévia navegável num arquivo só: `cd site && ROTEIRO=testes/previa.ts testes/telas-provedores.sh ../PREVIA-DO-SITE.html`, com a loja já ligada pelo `./local.sh`
- [Arquitetura](docs/ARQUITETURA.md), [mapa de telas](docs/MAPA-DE-TELAS.md), [providências e custos](docs/PROVIDENCIAS-E-CUSTOS.md)
- [Créditos das fotos de exemplo](site/db/fotos/CREDITOS.md)

Fase 0, histórico: [entrega](ENTREGA-83-FASE-0.md), `prototipo/` (identidades descartadas pelo SC) e `docs/modelo.sql` (o banco em uso é `site/db/001_base.sql`).

## Primeira conta de admin e vendedor em produção
A pessoa cria a conta no site e confirma o e-mail. Depois, no servidor: `npm run papel -- admin e-mail` ou `npm run papel -- vendedor e-mail CEP CNPJ`.
