# Segurança: critério de aceite

Situação de todos hoje: **ABERTO**. O protótipo não tem servidor, então não prova nenhum destes itens. A coluna do teste é o que a Fase 1 executa e registra.

Reel 1 citado por número (R1.n) na ordem do texto do SC; reel 2 idem (R2.n).

| Nº | Cobre | Teste que precisa passar |
|---|---|---|
| 1 | R1.1, R2.4, R2.10 | Toda rota de `/admin` e `/painel` chamada sem login e como comprador: negada. A lista de rotas é lida do código, então rota nova sem proteção reprova |
| 2 | R1.2, R2.5, R2.6, R2.7 | Dois compradores: um tenta ler e alterar pedido, endereço, conversa e avaliação do outro. Sempre 404 |
| 3 | R1.3, R1.12, R2.1, R2.2, R2.3, R2.18 | Busca por segredo no pacote do navegador, no histórico do Git e nos logs |
| 4 | R1.4, R1.6 | Checkout com preço, frete e total falsos; mesmo cupom em 100 pedidos simultâneos |
| 5 | R1.5 | Webhook sem assinatura, com assinatura errada, com data velha e repetido |
| 6 | R1.7 | Alterar localStorage e cookie não muda papel, preço nem acesso |
| 7 | R1.8 | Cadastro com `role=admin`, `papel` e campos extras: recusado |
| 8 | R1.9, R2.17 | Sexta tentativa bloqueia; código usado ou vencido falha; resposta igual para e-mail que existe e que não existe |
| 9 | R1.10 | Não haverá IA de suporte na v1. O teste confirma que mensagem nunca muda pedido |
| 10 | R1.11, R2.14, R2.19 | Script em nome, título, descrição, pergunta, chat e avaliação aparece como texto; CSP ativa |
| 11 | R1.13, R2.8, R2.9 | Postgres próprio, sem acesso público. Usuário do site não cria nem apaga tabela |
| 12 | R2.15 | Arquivo disfarçado de imagem, SVG com script e arquivo gigante: recusados. Privado sem URL assinada: negado |
| 13 | R2.11, R2.12, R2.13, R2.16, R2.19 | Injeção de SQL em busca e filtros; CORS de outro site; erro forçado sem detalhe na tela |
| 14 | R2.4, R2.17 | Cookie httpOnly, secure e sameSite; pedido vindo de outro site negado; limite em login, cadastro, busca e checkout |
| 15 | LGPD | Exportar e excluir conta; e-mail, CPF e endereço fora de log e URL. Dado fiscal de venda fica guardado pelo prazo legal |
| 16 | R2.20, R2.21 | Roteiro completo como estranho, mais auditoria do código em passada separada, com relatório |

**Observação:** a ordem fala em 14 ataques no reel 1, mas descreve 13. Os 13 estão cobertos; se o SC lembrar do que falta, entra aqui.
