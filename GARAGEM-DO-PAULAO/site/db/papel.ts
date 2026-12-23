// Dá o papel de admin ou vendedor a quem JÁ tem conta com e-mail confirmado. Roda só no servidor, como dono do banco.
// Uso: npm run papel -- admin fulano@... | npm run papel -- vendedor fulano@... CEP CPF_OU_CNPJ
import postgres from 'postgres'; import { cifra } from '../lib/base';
const [papel, mail, cep, doc] = process.argv.slice(2), n = (doc ?? '').replace(/\D/g, ''); if (!['admin', 'vendedor'].includes(papel) || !mail) throw new Error('Uso: papel admin|vendedor e-mail [cep documento]');
const sql = postgres(process.env.DATABASE_URL_DONO!, { max: 1 });
await sql.begin(async t => { const [u] = await t`select id from usuario where lower(email)=lower(${mail}) and email_verificado_em is not null and excluido_em is null`; if (!u) throw new Error('Conta não existe ou o e-mail não foi confirmado');
  if (papel === 'vendedor') { if ((await t`select 1 from seller where usuario_id<>${u.id}`).length) throw new Error('MARKETPLACE_ABERTO=false: já existe um vendedor'); if (!/^\d{8}$/.test(cep ?? '') || ![11, 14].includes(n.length)) throw new Error('Informe CEP e CPF/CNPJ'); await t`insert into seller(usuario_id,nome,tipo,documento_cifrado,cep_origem) values(${u.id},'A Garagem do Paulão',${n.length === 14 ? 'PJ' : 'PF'},${cifra(n)},${cep}) on conflict do nothing`; }
  await t`insert into usuario_papel(usuario_id,papel) values(${u.id},${papel}) on conflict do nothing`; await t`insert into auditoria(acao,alvo) values(${'papel dado: ' + papel},${'usuario:' + u.id})`; });
await sql.end(); console.log('feito. Ligue a verificação em duas etapas em Minha conta.'); process.exit(0);
