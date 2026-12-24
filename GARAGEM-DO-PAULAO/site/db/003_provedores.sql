-- Fase 2: dados que Mercado Pago e Melhor Envio exigem, e passos para nunca cobrar nem comprar duas vezes.
alter table endereco add column documento_cifrado text, add column telefone text check (telefone ~ '^\d{10,11}$');
alter table pagamento add column dados jsonb not null default '{}', add column consultado_em timestamptz, add column cobrando_ate timestamptz;
alter table envio add column consultado_em timestamptz;
-- Compra de etiqueta em etapas: se cair no meio, continua de onde parou em vez de pagar outra.
create table compra_frete (referencia uuid primary key, provedor_id text unique, etapa text not null default 'nova' check (etapa in ('nova','carrinho','paga','gerada')),
  custo bigint, travado_ate timestamptz, criado_em timestamptz not null default now());
create index pagamento_aberto on pagamento (consultado_em nulls first) where status = 'pendente';
