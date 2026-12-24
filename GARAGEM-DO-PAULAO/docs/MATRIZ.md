# Matriz de cuidados da Garagem do Paulão

24/12/2026. Junta as ordens 83, 99, 100 e 103, sem repetir item. **Vale para o ambiente de teste no computador. Tudo se repete no endereço final antes de publicar.**

Como ler a prova: **A** = `site/testes/ataques.cjs` · **B** = `banco.ts` e `unidade.ts` · **P** = `provedores.ts` · **T** = `telas-provedores.ts` · **J** = `jornada.cjs` · **O** = `operacao.sh` · **D** = `detalhes.cjs`. Todos rodam com `site/testes/tudo.sh`. Prints em [provas](provas). Os prints com WhatsApp e CNPJ usam dados fictícios, só para o teste.

## Segurança

| Cuidado | Origem | Onde | Prova | Status |
|---|---|---|---|---|
| Script em nome, título, descrição, ficha, foto, pergunta, chat e avaliação | 83, 103.1 | Toda tela escapa o texto; CSP ativa | A 10, A 103.1: cadastro com `<script>`, SVG, onerror, iframe e markdown, vistos também no painel e no admin | Pronto |
| Trocar o número e ver dado de outro | 83, 103.2 | Servidor confere dono e papel | A 2, A 103.2: pedido, nota, conversa, endereço, favorito | Pronto |
| Abrir /admin ou /painel direto | 83, 103.3 | Páginas e ações do servidor | A 1: lista lida do código, anônimo, comprador e vendedor | Pronto |
| Segredo no navegador, log ou resposta | 83, 103.4 | Só no servidor | A 3: varredura do pacote, dos logs e do admin | Pronto |
| Injeção na IA de suporte | 83, 103.5 | Não existe IA no site | A 9: mensagem no chat não muda pedido, dinheiro nem papel | Não se aplica. Se um dia houver IA, a bateria de testes vem antes |
| Virar admin no cadastro ou no perfil | 83, 103.6 | Só entram os campos declarados | A 7, A 103.6: role, isAdmin, premium, desconto | Pronto |
| Mudar preço, frete ou total | 83, 103.7 | Servidor recalcula pelo banco | A 4, A 103.7 | Pronto |
| Fingir pagamento | 83, 103.8 | Aviso assinado e consulta ao provedor | A 5: sem assinatura, errada, velha e repetida; P | Pronto contra imitação. Real: BLOQUEADO-CONTA 1 |
| Cupom usado 100 vezes | 83, 103.9 | Trava no banco | B: 100 usos ao mesmo tempo de um cupom de 10 dão 10 | Pronto |
| Pedir −1 item | 103.10 | Carrinho, cookie, painel e o próprio banco | A 103.10: −1, zero, 1,5, texto e gigante; preço, estoque, peso, medida e cupom negativos | Pronto |
| Valor de reembolso | 103.10 | Ninguém digita valor: sai do pagamento | A 103.10 | Pronto |
| Chutar senha ou código | 83, 103.11 | Bloqueio que dobra até 1 hora; código morre em 5 erros | A 8, A 103.11: bloqueio fica na auditoria, sem o e-mail | Pronto |
| SQL na busca, nos filtros e na ordenação | 83, 103.12 | Consulta com parâmetros e ordem de lista fixa | A 13, A 103.12 | Pronto |
| .env e .git | 83, 103.13 | `.gitignore`, `.env.example` vazio | A 3 no histórico deste projeto; A 103.13 no repositório inteiro e nos endereços do site | Pronto |
| Arquivo que não é foto | 83, 103.14 | Conteúdo conferido, imagem refeita, nome aleatório | A 12, A 103.14: foto.jpg.php, PHP com início de JPG, SVG, ZIP, programa, 9 MB, bomba | Pronto |
| Arquivo privado | 83, 103.14 | Página que confere o dono a cada abertura, no lugar de link assinado | A 2, A 12 | Pronto |
| Banco fechado | 83 | Postgres próprio; usuário do site não cria tabela nem apaga auditoria | B, O | Pronto em teste. RLS não se aplica: o navegador nunca fala com o banco. Rede: conferir na hospedagem |
| Cabeçalhos, CORS, envio de outro site, limites | 83 | `proxy.ts`, `lib/limite.ts` | A 10, 13, 14 | Pronto |
| LGPD | 83 | Baixar dados, excluir conta, consentimento, logs limpos | A 15, J | Pronto. Textos precisam de revisão do SC |
| Auditoria e teste como estranho | 83 | [Relatório](SEGURANCA-RELATORIO.md) | Feito na Fase 1 e repetido na 2 | Repetir na Fase 3 |

**Se um segredo entrar no Git um dia:** trocar a chave no provedor na mesma hora, depois limpar o histórico. Apagar o arquivo não basta, porque o repositório é público.

## Comércio

| Cuidado | Origem | Onde | Prova | Status |
|---|---|---|---|---|
| Estoque com reserva e trava | 83 | Banco | B | Pronto |
| Etapas do pedido | 83 | Só as mudanças permitidas no banco | B, J | Pronto |
| Aviso repetido não duplica | 83 | Chave única | A 5, B, P | Pronto |
| Devolução em 7 dias com etiqueta de volta | 83 | Pedido e painel | J, P | Pronto contra imitação |
| Nota ou declaração antes de postar | 83 | Painel não libera sem ela | B, J | Pronto |
| Mercado Pago ponta a ponta | 83 | `lib/mercadopago.ts` | P, T | **BLOQUEADO-CONTA 1** |
| Melhor Envio, Correios e Jadlog ponta a ponta | 83 | `lib/melhorenvio.ts` | P, T | **BLOQUEADO-CONTA 2** |

## Acabamento (os 10 detalhes da ordem 99)

| Cuidado | Nº | Prova | Status |
|---|---|---|---|
| Navbar some ao descer e volta ao subir; fixa no checkout e no painel; barra inferior no celular | 1 | D, `01-*`, [vídeo](provas/video-navbar-e-rolagem.mp4) | Pronto |
| Barra de rolagem da marca, some parada | 2 | D, vídeo | Pronto |
| Rolagem com inércia leve na vitrine, na busca e no produto; âncoras | 3 | D, vídeo | Pronto |
| Logo leva ao início e avisa antes de sair do pagamento | 4 | `04-logo-avisa` | Pronto |
| Favicon em todos os tamanhos | 5 | `05-favicon`, aba clara e escura | Pronto |
| Imagem de compartilhar da loja, de cada categoria e de cada produto | 6 | `06-compartilhar-*` | Pronto. Ver no WhatsApp real só com o site no ar |
| Transições, carrinho lateral, aviso, esqueleto e telas vazias | 7 | `07-*`; D: sem pulo de layout em 15 telas | Pronto |
| Foco, espera e clique duplo | 8 | `08-foco-teclado`; D: clique duplo envia uma vez | Pronto |
| Rodapé útil | 9 | `14-obrigado` | Pronto, sem dados da empresa: BLOQUEADO-CONTA 3 |
| Auditoria tela a tela | 10 | `tela-*`: 15 telas no computador e no celular | Pronto |
| Qualidade | Extra | D: LCP de 2,3 s no início e 1,4 s no produto, em 4G simulado; contraste AA; toque de 44 px; compra inteira pelo teclado | Pronto |

## Lançamento (os 20 itens da ordem 100)

| Nº | Item | Onde | Prova | Status |
|---|---|---|---|---|
| 1 | Páginas 404 e 500 | `not-found`, `error` | `tela-nao-existe-*`, `01-erro-500` | Pronto |
| 2, 3 | Título e descrição por página | `lib/seo.ts` | D: 53 páginas, nenhum repetido | Pronto |
| 4 | Botão de compra à vista | Início e barra fixa do produto | `04-comprar-fixo-cel` | Pronto |
| 5 | Favicon | Ordem 99, nº 5 | Acima | Pronto |
| 6 | Robots | `/robots.txt` | B. Em teste, bloqueia tudo | Pronto |
| 7 | Sitemap com data | `/sitemap.xml` | D: produto pausado sai | Pronto. Enviar ao Google: BLOQUEADO-CONTA 5 |
| 8 | Imagem de compartilhar | Ordem 99, nº 6 | Acima | Pronto |
| 9 | Descrição das fotos | Painel, Anúncio | D: 15 telas | Pronto |
| 10 | Celular | Todas as telas | D: 320, 360, 390 e 412 px | Pronto. Falta um aparelho real |
| 11 | WhatsApp | Botão no celular | `11-whatsapp-cel-numero-ficticio` | **BLOQUEADO-CONTA 3** |
| 12 | Aviso de carregando | Botões e busca | `12-calculando-frete` | Pronto |
| 13 | Erro ao lado do campo | Todos os formulários | `13-*` | Pronto |
| 14 | Página de obrigado | Pedido | `14-*`: só diz "pago" quando está pago | Pronto |
| 15 | Privacidade | `/ajuda/privacidade` | `tela-ajuda-*` | Rascunho para o SC revisar |
| 16 | Termos com versão gravada | Cadastro e pedido | D | Rascunho para o SC revisar |
| 17 | Cookies: aceitar, recusar, mudar | Todas as páginas | `17-cookies-cel` | Pronto |
| 18 | Google Analytics | `lib/medicao.ts` | T: nada carrega antes do aceite; sem dado pessoal; compra só depois de paga e uma vez | **BLOQUEADO-CONTA 4** |
| 19 | Contato e endereço | Rodapé e ajuda | `19-contato-cel-dados-ficticios` | **BLOQUEADO-CONTA 3** |
| 20 | Imagens leves | WebP em 3 tamanhos | D | Pronto. AVIF ficou de fora: demora no envio, e a meta de velocidade já passou |

## Operação

| Cuidado | Origem | Prova | Status |
|---|---|---|---|
| Cópia cifrada com restauração | 103 | O: 45 tabelas e todos os arquivos voltam iguais; senha errada e cópia cortada recusadas | Pronto. Agendar e guardar fora: Fase 3 |
| Alerta de erro | 103 | A: erro vira e-mail ao administrador, no máximo um por hora; `/api/saude` para vigia externo | Pronto em teste. E-mail real: BLOQUEADO-CONTA 5 |
| Log sem dado pessoal | 83, 103 | A 15 | Pronto |
| Teste separado de produção | 83, 103 | A: em produção os simuladores não existem; modo de teste só abre em localhost | Pronto |
| Variáveis por ambiente | 103 | `.env.example`; o site para se faltar segredo | Pronto |
| Voltar atrás | 103 | Versão anterior do site aberta com o banco novo: início, busca, produto e entrada responderam | Pronto. Ensaiar na hospedagem |

Passo a passo em [OPERACAO.md](OPERACAO.md).

## BLOQUEADO-CONTA: o que o SC precisa fazer

1. **Mercado Pago:** criar a aplicação e pegar as chaves de teste. Passos em [Fase 2](../ENTREGA-83-FASE-2.md).
2. **Melhor Envio:** criar a conta de teste e gerar o token. Passos no mesmo lugar.
3. **Contato e empresa:** com o site ligado, entrar como Paulão e abrir Painel, Loja, "Contato e empresa". Preencher WhatsApp oficial, e-mail, razão social, CNPJ e endereço. O botão do WhatsApp e o rodapé mudam na hora.
4. **Google Analytics:** criar uma propriedade em analytics.google.com, copiar o código `G-...` e pôr em `GA4_ID`.
5. **Fase 3:** domínio, hospedagem e e-mail da loja. Com o domínio no ar, cadastrar o site em search.google.com/search-console e enviar `/sitemap.xml`.
