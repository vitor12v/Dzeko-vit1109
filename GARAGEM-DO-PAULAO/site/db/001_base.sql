-- A Garagem do Paulão: banco da Fase 1.
-- PostgreSQL 16. Dinheiro sempre em centavos (bigint). Datas em timestamptz.
-- As regras que "não podem falhar" ficam também no banco, não só no código.

create extension if not exists pg_trgm;
create function sem_acento(t text) returns text language sql immutable strict parallel safe as
 $$ select translate(lower(t),'áàâãäéèêëíìîïóòôõöúùûüçñ','aaaaaeeeeiiiiooooouuuucn') $$;

create type papel as enum ('comprador','vendedor','admin');
create type anuncio_status as enum ('rascunho','em_analise','ativo','pausado','reprovado','excluido');
create type pedido_status as enum ('aguardando_pagamento','pago','preparando','postado','em_transito','entregue','cancelado','devolucao','devolvido');
create type pagamento_status as enum ('pendente','aprovado','recusado','expirado','reembolsado','reembolso_parcial','chargeback');

-- ── Contas ───────────────────────────────────────────────
create table usuario (
  id uuid primary key default gen_random_uuid(),
  email text not null, nome text not null check (length(nome) between 1 and 120),
  senha_hash text not null,                       -- argon2id
  email_verificado_em timestamptz, totp_secreto_cifrado text,
  bloqueado_em timestamptz, excluido_em timestamptz,
  criado_em timestamptz not null default now());
create unique index usuario_email on usuario (lower(email));
-- papel em tabela à parte: nenhum formulário de cadastro escreve aqui
create table usuario_papel (usuario_id uuid references usuario on delete cascade, papel papel not null,
  concedido_por uuid references usuario, primary key (usuario_id, papel));
create table sessao (token_hash text primary key, usuario_id uuid not null references usuario on delete cascade,
  expira_em timestamptz not null, criada_em timestamptz not null default now());
create table codigo_verificacao (id uuid primary key default gen_random_uuid(), usuario_id uuid not null references usuario on delete cascade,
  finalidade text not null, codigo_hash text not null, tentativas int not null default 0 check (tentativas <= 5),
  expira_em timestamptz not null, usado_em timestamptz);
create table limite_tentativa (chave text primary key, contagem int not null, janela_ate timestamptz not null, bloqueado_ate timestamptz);
create table consentimento (id bigint generated always as identity primary key, usuario_id uuid not null references usuario,
  documento text not null, versao text not null, aceito_em timestamptz not null default now());
create table endereco (id uuid primary key default gen_random_uuid(), usuario_id uuid not null references usuario on delete cascade,
  destinatario text not null, cep char(8) not null check (cep ~ '^\d{8}$'), rua text not null, numero text not null,
  complemento text, bairro text not null, cidade text not null, uf char(2) not null);

-- ── Loja e catálogo ──────────────────────────────────────
create table seller (id uuid primary key default gen_random_uuid(), usuario_id uuid not null unique references usuario,
  nome text not null, tipo char(2) not null check (tipo in ('PF','PJ')), documento_cifrado text not null,
  cep_origem char(8) not null, suspenso_em timestamptz, configuracao jsonb not null default '{}');
create table seller_credencial (seller_id uuid references seller, provedor text, token_cifrado text not null,
  renovar_cifrado text, expira_em timestamptz, primary key (seller_id, provedor));
create table categoria (id uuid primary key default gen_random_uuid(), pai_id uuid references categoria, nome text not null,
  slug text not null unique, atributos jsonb not null default '[]', comissao_bp int check (comissao_bp between 0 and 10000));
create table categoria_sugerida (id uuid primary key default gen_random_uuid(), seller_id uuid not null references seller,
  nome text not null, decidida_por uuid references usuario, categoria_id uuid references categoria, criado_em timestamptz not null default now());
create table anuncio (
  id uuid primary key default gen_random_uuid(), seller_id uuid not null references seller,
  categoria_id uuid references categoria, categoria_sugerida_id uuid references categoria_sugerida,
  titulo text not null check (length(titulo) between 8 and 80), descricao text not null default '' check (length(descricao) <= 20000),
  condicao text not null check (condicao in ('novo','usado')), marca text, garantia text, ficha jsonb not null default '{}',
  frete_gratis boolean not null default false, prazo_postagem_dias int not null default 1 check (prazo_postagem_dias between 0 and 30),
  peso_g int check (peso_g > 0), altura_cm int check (altura_cm > 0), largura_cm int check (largura_cm > 0), comprimento_cm int check (comprimento_cm > 0),
  status anuncio_status not null default 'rascunho', criado_em timestamptz not null default now(),
  busca tsvector generated always as (to_tsvector('portuguese', sem_acento(titulo || ' ' || coalesce(marca,'') || ' ' || descricao))) stored,
  constraint ativo_tem_categoria check (status <> 'ativo' or categoria_id is not null),
  constraint ativo_tem_embalagem check (status <> 'ativo' or (peso_g is not null and altura_cm is not null and largura_cm is not null and comprimento_cm is not null)));
create index anuncio_busca on anuncio using gin (busca) where status = 'ativo';
create index anuncio_seller on anuncio (seller_id, status);
create table variacao (id uuid primary key default gen_random_uuid(), anuncio_id uuid not null references anuncio,
  nome text not null default '', sku text, ordem int not null default 0, ativa boolean not null default true, preco bigint not null check (preco > 0), preco_promocional bigint check (preco_promocional > 0 and preco_promocional < preco),
  promocao_ate timestamptz, estoque int not null default 0 check (estoque >= 0), reservado int not null default 0 check (reservado >= 0),
  constraint nao_vende_mais_que_tem check (reservado <= estoque));
create function preco_atual(v variacao) returns bigint language sql stable as
 $$ select case when v.preco_promocional is not null and (v.promocao_ate is null or v.promocao_ate > now()) then v.preco_promocional else v.preco end $$;
create table midia (id uuid primary key default gen_random_uuid(), anuncio_id uuid references anuncio, chave text not null unique,
  tipo text not null check (tipo in ('foto','video')), alt text, ordem int not null default 0);

-- ── Relacionamento ───────────────────────────────────────
create table favorito (usuario_id uuid references usuario on delete cascade, anuncio_id uuid references anuncio, primary key (usuario_id, anuncio_id));
create table visto (usuario_id uuid references usuario on delete cascade, anuncio_id uuid references anuncio, em timestamptz not null default now(), primary key (usuario_id, anuncio_id));
create table pergunta (id uuid primary key default gen_random_uuid(), anuncio_id uuid not null references anuncio, usuario_id uuid not null references usuario,
  texto text not null check (length(texto) <= 300), resposta text check (length(resposta) <= 500),  respondida_em timestamptz, criada_em timestamptz not null default now());
create table denuncia (id uuid primary key default gen_random_uuid(), anuncio_id uuid not null references anuncio, usuario_id uuid references usuario,
  motivo text not null, decidida_por uuid references usuario, criada_em timestamptz not null default now());

-- ── Carrinho e cupom ─────────────────────────────────────
create table carrinho_item (usuario_id uuid references usuario on delete cascade, variacao_id uuid references variacao,
  quantidade int not null check (quantidade between 1 and 99), primary key (usuario_id, variacao_id));   -- sem preço, de propósito
create table cupom (id uuid primary key default gen_random_uuid(), seller_id uuid references seller, codigo text not null unique check (codigo = upper(codigo)),
  percentual int check (percentual between 1 and 90), valor_fixo bigint check (valor_fixo > 0), desconto_maximo bigint,
  pedido_minimo bigint not null default 0, usos_max int not null, usos int not null default 0, usos_por_pessoa int not null default 1,
  inicia_em timestamptz not null default now(), termina_em timestamptz not null,
  constraint um_tipo check (num_nonnulls(percentual, valor_fixo) = 1), constraint cupom_no_limite check (usos between 0 and usos_max));

-- ── Pedido ───────────────────────────────────────────────
create table pedido (
  id uuid primary key default gen_random_uuid(), numero bigint generated always as identity unique,
  comprador_id uuid not null references usuario, seller_id uuid not null references seller,
  chave_idempotencia uuid not null, status pedido_status not null default 'aguardando_pagamento',
  subtotal bigint not null check (subtotal > 0), desconto bigint not null default 0 check (desconto >= 0), desconto_pix bigint not null default 0 check (desconto_pix between 0 and desconto),
  frete bigint not null check (frete >= 0), total bigint not null check (total > 0), comissao bigint not null default 0 check (comissao >= 0),
  endereco jsonb not null, entrega jsonb not null,                        -- cópia do momento da compra
  reserva_ate timestamptz not null, entregue_em timestamptz, criado_em timestamptz not null default now(),
  constraint desconto_no_limite check (desconto < subtotal), constraint total_fecha check (total = subtotal - desconto + frete),
  unique (comprador_id, chave_idempotencia));
create index pedido_seller on pedido (seller_id, status, criado_em desc);
create table pedido_item (id uuid primary key default gen_random_uuid(), pedido_id uuid not null references pedido, variacao_id uuid not null references variacao,
  titulo text not null, preco bigint not null check (preco > 0), quantidade int not null check (quantidade > 0));
create table cupom_uso (cupom_id uuid references cupom, pedido_id uuid references pedido, usuario_id uuid not null references usuario, primary key (cupom_id, pedido_id));
create table transicao_permitida (de pedido_status, para pedido_status, primary key (de, para));
insert into transicao_permitida values
 ('aguardando_pagamento','pago'),('aguardando_pagamento','cancelado'),('pago','preparando'),('pago','cancelado'),
 ('preparando','postado'),('preparando','cancelado'),('postado','em_transito'),('postado','entregue'),('em_transito','entregue'),
 ('postado','devolucao'),('em_transito','devolucao'),('entregue','devolucao'),('devolucao','devolvido'),('devolucao','entregue');
create table pedido_evento (id bigint generated always as identity primary key, pedido_id uuid not null references pedido,
  de pedido_status, para pedido_status not null, origem text not null default current_setting('app.origem', true), em timestamptz not null default now());

create table pagamento (id uuid primary key default gen_random_uuid(), pedido_id uuid not null references pedido, provedor text not null,
  provedor_id text, metodo text not null, parcelas int not null default 1, valor bigint not null check (valor > 0), taxa bigint,
  status pagamento_status not null default 'pendente', liberacao_em date, criado_em timestamptz not null default now(), unique (provedor, provedor_id));
create unique index um_pagamento_aprovado on pagamento (pedido_id) where status = 'aprovado';
create table reembolso (id uuid primary key default gen_random_uuid(), pagamento_id uuid not null references pagamento, valor bigint not null check (valor > 0),
  motivo text not null, status text not null default 'pendente' check (status in ('pendente','feito')), provedor_id text unique, criado_em timestamptz not null default now());
create table webhook_evento (provedor text, evento_id text, recebido_em timestamptz not null default now(), corpo jsonb not null,
  processado_em timestamptz, erro text, primary key (provedor, evento_id));   -- mesmo evento 2x: a segunda não entra
create table webhook_rejeitado (id bigint generated always as identity primary key, provedor text not null, motivo text not null, ip inet, em timestamptz not null default now());

create table documento_fiscal (id uuid primary key default gen_random_uuid(), pedido_id uuid not null references pedido,
  tipo text not null check (tipo in ('nfe','dce')), chave char(44) not null unique check (chave ~ '^\d{44}$'), arquivo text);
create table envio (id uuid primary key default gen_random_uuid(), pedido_id uuid not null references pedido, sentido text not null default 'ida' check (sentido in ('ida','volta')),
  adaptador text not null, transportadora text not null, servico text not null, custo bigint not null check (custo >= 0), prazo_dias int not null,
  provedor_id text, rastreio text, etiqueta text, unique (adaptador, provedor_id));
create table envio_evento (id bigint generated always as identity primary key, envio_id uuid not null references envio, codigo text not null, descricao text not null, em timestamptz not null, unique (envio_id, codigo, em));

-- status só muda por transição válida, sempre com histórico e origem (set local app.origem = 'webhook:mp'); postar exige documento e rastreio
create function pedido_muda_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if not exists (select 1 from transicao_permitida where de = old.status and para = new.status) then
      raise exception 'transicao invalida: % -> %', old.status, new.status; end if;
    if new.status = 'pago' and not exists (select 1 from pagamento where pedido_id = new.id and status = 'aprovado') then
      raise exception 'pedido sem pagamento aprovado'; end if;
    if new.status = 'postado' and not (exists (select 1 from documento_fiscal where pedido_id = new.id)
       and exists (select 1 from envio where pedido_id = new.id and sentido = 'ida' and rastreio is not null)) then
      raise exception 'postagem exige documento fiscal e rastreio'; end if;
    insert into pedido_evento (pedido_id, de, para) values (new.id, old.status, new.status);
  end if; return new;
end $$;
create trigger pedido_status_valido before update of status on pedido for each row execute function pedido_muda_status();
create function pedido_nasce_aguardando() returns trigger language plpgsql as $$
begin if new.status <> 'aguardando_pagamento' then raise exception 'pedido nasce aguardando pagamento'; end if; return new; end $$;
create trigger pedido_novo before insert on pedido for each row execute function pedido_nasce_aguardando();

-- ── Pós-venda, dinheiro e auditoria ──────────────────────
create table mensagem (id uuid primary key default gen_random_uuid(), pedido_id uuid not null references pedido, autor_id uuid not null references usuario,
  texto text not null check (length(texto) <= 2000), lida_em timestamptz, criada_em timestamptz not null default now());
create table disputa (id uuid primary key default gen_random_uuid(), pedido_id uuid not null references pedido, tipo text not null check (tipo in ('reclamacao','arrependimento','troca')),
  motivo text not null, status text not null default 'aberta' check (status in ('aberta','mediacao','encerrada')), resposta text, responder_ate timestamptz not null, decisao text, decidida_por uuid references usuario, criada_em timestamptz not null default now());
create table avaliacao (id uuid primary key default gen_random_uuid(), pedido_item_id uuid not null unique references pedido_item, usuario_id uuid not null references usuario,
  nota_produto int not null check (nota_produto between 1 and 5), nota_loja int not null check (nota_loja between 1 and 5), texto text check (length(texto) <= 2000), foto text, criada_em timestamptz not null default now());
create table lancamento (id bigint generated always as identity primary key, seller_id uuid not null references seller, pedido_id uuid not null references pedido,
  tipo text not null check (tipo in ('venda','taxa_pagamento','comissao','frete','reembolso','chargeback')), valor bigint not null check (valor <> 0),
  referencia text not null, em timestamptz not null default now(), unique (tipo, referencia));   -- extrato: só acrescenta
create table auditoria (id bigint generated always as identity primary key, ator_id uuid references usuario, acao text not null, alvo text not null, detalhe jsonb, ip inet, em timestamptz not null default now());
create function so_acrescenta() returns trigger language plpgsql as $$ begin raise exception 'tabela % so aceita inclusao', tg_table_name; end $$;
create trigger auditoria_fixa before update or delete on auditoria for each row execute function so_acrescenta();
create trigger lancamento_fixo before update or delete on lancamento for each row execute function so_acrescenta();
create trigger evento_fixo before update or delete on pedido_evento for each row execute function so_acrescenta();

create table conteudo (slug text primary key, titulo text not null, corpo text not null, versao int not null default 1, publicado_em timestamptz);
create table configuracao (chave text primary key, valor jsonb not null);   -- nunca segredo
insert into configuracao values ('MARKETPLACE_ABERTO','false'),('comissao_padrao_bp','0'),('pix_desconto_bp','500'),('parcelas_max','10'),('frete_gratis_minimo','0'),('reserva_minutos','30'),('boleto_dias','3'),('disputa_dias','3'),('banner','{"texto":"","ativo":false}'),('correios_direto','false'),('jadlog_direto','false'),('whatsapp','false');

create unique index uma_disputa_por_vez on disputa (pedido_id) where status <> 'encerrada';
create index anuncio_titulo_trgm on anuncio using gin (sem_acento(titulo) gin_trgm_ops);
create table promo_oferta (anuncio_id uuid primary key references anuncio, ordem int not null default 0);

-- ── Fila e e-mail ────────────────────────────────────────
create table fila (id bigint generated always as identity primary key, tipo text not null, dados jsonb not null, chave text unique,
  executar_em timestamptz not null default now(), tentativas int not null default 0, travado_ate timestamptz, erro text, feito_em timestamptz);
create index fila_aberta on fila (executar_em) where feito_em is null;
create table email_saida (id bigint generated always as identity primary key, para text not null, assunto text not null, corpo text not null, em timestamptz not null default now());

-- ── Simuladores (só existem quando MODO=teste) ───────────
create table mock_pagamento (id text primary key, referencia uuid not null unique, valor bigint not null, metodo text not null, status text not null default 'pending', reembolsado bigint not null default 0);
create table mock_envio (id text primary key, referencia uuid not null unique, rastreio text not null, status text not null default 'gerada');
create view reputacao as select s.id seller_id,
  (select round(avg(nota_loja),1)::float from avaliacao r join pedido_item i on i.id=r.pedido_item_id join pedido p on p.id=i.pedido_id where p.seller_id=s.id) nota,
  (select count(*)::int from avaliacao r join pedido_item i on i.id=r.pedido_item_id join pedido p on p.id=i.pedido_id where p.seller_id=s.id) notas,
  (select count(*)::int from pedido where seller_id=s.id and status='entregue') entregues,
  (select count(*)::int from disputa d join pedido p on p.id=d.pedido_id where p.seller_id=s.id and d.tipo='reclamacao') reclamacoes,
  (select count(*)::int from pedido where seller_id=s.id and status not in ('aguardando_pagamento','cancelado')) vendas,
  (select count(*) filter (where po.em<=pa.em+interval '2 days')::float/nullif(count(*),0) from pedido p join pedido_evento pa on pa.pedido_id=p.id and pa.para='pago' join pedido_evento po on po.pedido_id=p.id and po.para='postado' where p.seller_id=s.id) no_prazo
from seller s;
