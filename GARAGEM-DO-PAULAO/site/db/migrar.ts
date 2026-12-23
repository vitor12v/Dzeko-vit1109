// Aplica as migrações como dono do banco e dá ao usuário do site só o necessário.
import postgres from 'postgres'; import { readdirSync, readFileSync } from 'node:fs';
const url = process.env.DATABASE_URL_DONO, senha = process.env.SENHA_APP;
if (!url || !senha) throw new Error('Defina DATABASE_URL_DONO e SENHA_APP');
if (!/^[\w-]{12,}$/.test(senha)) throw new Error('SENHA_APP: 12+ letras, números, _ ou -');
const sql = postgres(url, { max: 1, onnotice: () => {} }), dir = new URL('.', import.meta.url);
await sql`create table if not exists migracao (nome text primary key, em timestamptz not null default now())`;
for (const f of readdirSync(dir).filter(f => /^\d+.*\.sql$/.test(f)).sort()) {
  if ((await sql`select 1 from migracao where nome=${f}`).length) continue;
  await sql.begin(async t => { await t.unsafe(readFileSync(new URL(f, dir), 'utf8')); await t`insert into migracao(nome) values(${f})`; });
  console.log('aplicada', f);
}
if (!(await sql`select 1 from pg_roles where rolname='gdp_site'`).length) await sql.unsafe('create role gdp_site login');
await sql.unsafe(`alter role gdp_site password '${senha}' nosuperuser nocreatedb nocreaterole;
revoke create on schema public from public; grant usage on schema public to gdp_site;
grant select,insert,update,delete on all tables in schema public to gdp_site; grant usage on all sequences in schema public to gdp_site;
revoke update,delete on auditoria,lancamento,pedido_evento from gdp_site; revoke all on migracao from gdp_site; revoke insert,update,delete on transicao_permitida from gdp_site;`);
await sql.end(); console.log('banco pronto');
