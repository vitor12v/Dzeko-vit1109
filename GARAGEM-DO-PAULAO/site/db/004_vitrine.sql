-- Data real da última mudança do anúncio, para o sitemap.
alter table anuncio add column atualizado_em timestamptz not null default now();
create function marca_mudanca() returns trigger language plpgsql as $$ begin new.atualizado_em := now(); return new; end $$;
create trigger anuncio_mudou before update on anuncio for each row execute function marca_mudanca();
create function marca_mudanca_pai() returns trigger language plpgsql as $$ begin update anuncio set atualizado_em=now() where id=coalesce(new.anuncio_id,old.anuncio_id); return null; end $$;
create trigger variacao_mudou after insert or update of nome,preco,preco_promocional,ativa on variacao for each row execute function marca_mudanca_pai();
create trigger midia_mudou after insert or update or delete on midia for each row execute function marca_mudanca_pai();
