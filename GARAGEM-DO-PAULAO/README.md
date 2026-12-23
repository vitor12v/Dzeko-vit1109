# A Garagem do Paulão

Loja geral de vendedor único. **Situação: Fase 1 entregue, funcionando em modo de teste.** Pagamento, frete e e-mail são simulados e nada está publicado.

- [Entrega da Fase 1: como rodar, testes e o que falta](ENTREGA-83-FASE-1.md)
- [Relatório de segurança](docs/SEGURANCA-RELATORIO.md)
- [Telas](docs/telas)
- [Arquitetura](docs/ARQUITETURA.md), [mapa de telas](docs/MAPA-DE-TELAS.md), [providências e custos](docs/PROVIDENCIAS-E-CUSTOS.md)
- [Créditos das fotos de exemplo](site/db/fotos/CREDITOS.md)

Fase 0, histórico: [entrega](ENTREGA-83-FASE-0.md), `prototipo/` (identidades descartadas pelo SC) e `docs/modelo.sql` (o banco em uso é `site/db/001_base.sql`).

## Primeira conta de admin e vendedor em produção
A pessoa cria a conta no site e confirma o e-mail. Depois, no servidor: `npm run papel -- admin e-mail` ou `npm run papel -- vendedor e-mail CEP CNPJ`.
