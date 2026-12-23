#!/usr/bin/env bash
# Prova as travas do modelo num Postgres descartável. Uso: DATABASE_URL de um banco VAZIO de teste.
set -euo pipefail
cd "$(dirname "$0")"; : "${DATABASE_URL:?defina DATABASE_URL de um banco vazio de teste}"
P(){ psql "$DATABASE_URL" -qAt -v ON_ERROR_STOP=1 "$@"; }
P -f modelo.sql
export PGOPTIONS="-c app.origem=teste"   # a aplicação informa quem mudou o status
P <<'SQL'
insert into usuario(id,email,nome,senha_hash) values ('00000000-0000-0000-0000-000000000001','a@exemplo.test','A','x'),('00000000-0000-0000-0000-000000000002','p@exemplo.test','P','x');
insert into seller(id,usuario_id,nome,tipo,documento_cifrado,cep_origem) values ('00000000-0000-0000-0000-0000000000aa','00000000-0000-0000-0000-000000000002','Loja','PJ','x','01001000');
insert into categoria(id,nome,slug) values ('00000000-0000-0000-0000-0000000000ca','Casa','casa');
insert into anuncio(id,seller_id,categoria_id,titulo,condicao,peso_g,altura_cm,largura_cm,comprimento_cm,status) values ('00000000-0000-0000-0000-0000000000bb','00000000-0000-0000-0000-0000000000aa','00000000-0000-0000-0000-0000000000ca','Panela de teste','novo',1,1,1,1,'ativo');
insert into variacao(id,anuncio_id,preco,estoque) values ('00000000-0000-0000-0000-0000000000cc','00000000-0000-0000-0000-0000000000bb',1000,1);
insert into pedido(id,comprador_id,seller_id,chave_idempotencia,subtotal,frete,total,endereco,reserva_ate) values ('00000000-0000-0000-0000-0000000000dd','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000aa',gen_random_uuid(),1000,200,1200,'{}',now());
SQL
recusa(){ local e; if e=$(P -c "$2" 2>&1); then echo "FALHOU  aceitou: $1"; exit 1; fi; [[ $e == *"$3"* ]] || { echo "FALHOU  $1, erro inesperado: $e"; exit 1; }; echo "ok  recusa: $1"; }
PED="where id='00000000-0000-0000-0000-0000000000dd'"; ID="'00000000-0000-0000-0000-0000000000dd'"
recusa "total adulterado" "update pedido set total=1 $PED" total_fecha
recusa "desconto maior que o pedido" "update pedido set desconto=5000,total=-3800 $PED" desconto_no_limite
recusa "pular de aguardando para entregue" "update pedido set status='entregue' $PED" "transicao invalida"
recusa "pago sem pagamento aprovado" "update pedido set status='pago' $PED" "sem pagamento"
recusa "reservar mais que o estoque" "update variacao set reservado=2" nao_vende_mais
recusa "anúncio ativo sem embalagem" "update anuncio set peso_g=null" ativo_tem_embalagem
P -c "insert into pagamento(pedido_id,provedor,provedor_id,metodo,valor,status) values ($ID,'mp','1','pix',1200,'aprovado')"
PGOPTIONS= recusa "mudar status sem registrar a origem" "update pedido set status='pago' $PED" origem
P -c "update pedido set status='pago' $PED" -c "update pedido set status='preparando' $PED"
recusa "segundo pagamento aprovado" "insert into pagamento(pedido_id,provedor,provedor_id,metodo,valor,status) values ($ID,'mp','2','pix',1200,'aprovado')" um_pagamento_aprovado
recusa "postar sem documento e rastreio" "update pedido set status='postado' $PED" "postagem exige"
P -c "insert into webhook_evento(provedor,evento_id,corpo) values ('mp','e1','{}')"
recusa "webhook repetido" "insert into webhook_evento(provedor,evento_id,corpo) values ('mp','e1','{}')" webhook_evento_pkey
recusa "apagar histórico" "delete from pedido_evento" "so aceita inclusao"
# corrida real: 8 compradores ao mesmo tempo, 1 unidade
n=$(for i in $(seq 8); do P -c "with u as (update variacao set reservado=reservado+1 where estoque-reservado>=1 returning 1) select count(*) from u" & done | paste -sd+ | bc)
[ "$n" = 1 ] && echo "ok  última unidade: 8 tentativas simultâneas, 1 reserva" || { echo "FALHOU corrida: $n"; exit 1; }
