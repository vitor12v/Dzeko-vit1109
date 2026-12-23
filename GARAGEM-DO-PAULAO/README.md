# A Garagem do Paulão

Loja geral de vendedor único. **Situação: Fase 0 entregue, parada no gate do Raul e do SC.** Ainda não existe site funcional, só protótipo e projeto.

- [Entrega da Fase 0 e decisões do gate](ENTREGA-83-FASE-0.md)
- [Arquitetura e modelo de dados](docs/ARQUITETURA.md)
- [Mapa de telas](docs/MAPA-DE-TELAS.md)
- [Providências e custos](docs/PROVIDENCIAS-E-CUSTOS.md)
- [Critério de segurança](docs/SEGURANCA-ACEITE.md)

## Ver o protótipo
Abra `prototipo/index.html` no navegador. A barra preta troca a identidade visual e a visão de comprador ou vendedor.

## Rodar as provas
```
node prototipo/teste.cjs                                    # precisa do Playwright com Chromium
DATABASE_URL=postgres://.../banco_vazio docs/teste-modelo.sh  # precisa do Postgres 16
```
