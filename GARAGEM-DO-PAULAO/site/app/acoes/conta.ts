'use server';
import { redirect } from 'next/navigation'; import { revalidatePath } from 'next/cache';
import { acao, c, z } from '@/lib/acao'; import { audita, cifra, decifra, Falha, sql } from '@/lib/base'; import { junta } from '@/lib/carrinho';
import { documentoValido } from '@/lib/documento'; import * as k from '@/lib/conta'; import { limitar } from '@/lib/limite';
const volta = z.string().default('/').transform(v => /^\/(?![/\\])[\w\-/?=&%.]*$/.test(v) ? v : '/');   // só caminho interno
export const cadastrar = acao('publico', { nome: c.texto(2, 120, 'Nome'), email: c.email, senha: c.senha, aceite: z.literal('on', 'Para criar a conta, aceite os termos e a privacidade.') }, async d => {
  await limitar('cadastro:' + await k.ip(), 10, 3600); await k.cadastrar(d.nome, d.email, d.senha); await k.guardaPendente(d.email, 'cadastro'); redirect('/codigo?para=cadastro');
}, [15, 60]);
export const entrar = acao('publico', { email: c.email, senha: z.string().min(1, 'Preencha a senha.').max(200), voltar: volta }, async d => {
  const u = await k.conferirSenha(d.email, d.senha, await k.ip());
  if (!u.email_verificado_em) { await limitar('codigo:' + d.email, 4, 900); await k.mandaCodigo(u.id, d.email, 'cadastro'); await k.guardaPendente(d.email, 'cadastro'); redirect('/codigo?para=cadastro'); }
  if (u.totp_secreto_cifrado) { await k.guardaPendente(d.email, '2fa'); redirect('/codigo?para=2fa'); }
  await k.abreSessao(u.id); await junta(u.id); redirect(d.voltar);
}, [30, 60]);
export const confirmarCodigo = acao('publico', { para: z.enum(['cadastro', '2fa']), codigo: c.codigo }, async d => {
  const mail = await k.pendente(d.para); if (!mail) throw new Falha('O tempo acabou. Entre de novo.'); let id: string;
  if (d.para === 'cadastro') { id = await k.confereCodigo(mail, 'cadastro', d.codigo); await sql`update usuario set email_verificado_em=coalesce(email_verificado_em,now()) where id=${id}`; }
  else { const [u] = await sql`select id,totp_secreto_cifrado s from usuario where lower(email)=${mail} and bloqueado_em is null`; if (!u?.s) throw new Falha('Entre de novo.'); await k.confereTotp(u.id, u.s, d.codigo); id = u.id; }
  await k.abreSessao(id); await junta(id); redirect(d.para === 'cadastro' ? '/?conta=criada' : '/');
}, [20, 60]);
export const pedirSenha = acao('publico', { email: c.email }, async d => {
  await limitar('codigo:' + d.email, 4, 900); const [u] = await sql`select id from usuario where lower(email)=${d.email} and bloqueado_em is null and excluido_em is null`;
  if (u) await k.mandaCodigo(u.id, d.email, 'senha'); await k.guardaPendente(d.email, 'senha'); redirect('/nova-senha');
}, [10, 60]);
export const novaSenha = acao('publico', { codigo: c.codigo, senha: c.senha }, async d => {
  const mail = await k.pendente('senha'); if (!mail) throw new Falha('O tempo acabou. Peça outro código.'); await k.trocaSenha(await k.confereCodigo(mail, 'senha', d.codigo), d.senha); redirect('/entrar?ok=senha');
}, [20, 60]);
export const sair = acao('publico', {}, async () => { await k.sair(); redirect('/'); });
export const salvarNome = acao('comprador', { nome: c.texto(2, 120, 'Nome') }, async (d, u) => { await sql`update usuario set nome=${d.nome} where id=${u.id}`; revalidatePath('/conta'); return 'Nome salvo.'; });
export const salvarEndereco = acao('comprador', { destinatario: c.texto(2, 120, 'Quem recebe'), cep: c.cep, rua: c.texto(2, 160, 'Rua'), numero: c.texto(1, 20, 'Número'), complemento: c.opcional(80, 'Complemento'), documento: z.string('Digite o CPF.').transform(v => v.replace(/\D/g, '')).refine(documentoValido, 'CPF ou CNPJ inválido.'), telefone: z.string('Digite o celular.').transform(v => v.replace(/\D/g, '')).pipe(z.string().regex(/^[1-9]\d{9,10}$/, 'Digite o celular com DDD.')), bairro: c.texto(2, 80, 'Bairro'), cidade: c.texto(2, 80, 'Cidade'), uf: z.string().toUpperCase().regex(/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/, 'Escolha o estado.'), depois: z.enum(['conta', 'comprar']) }, async (d, u) => {
  const { depois, documento, ...e } = d; const [n] = await sql`select count(*)::int n from endereco where usuario_id=${u.id}`; if (n.n >= 20) throw new Falha('Limite de 20 endereços.');
  const [r] = await sql`insert into endereco ${sql({ ...e, documento_cifrado: cifra(documento), usuario_id: u.id })} returning id`; if (depois === 'comprar') redirect('/comprar?passo=2&e=' + r.id); revalidatePath('/conta'); return 'Endereço salvo.';
});
export const apagarEndereco = acao('comprador', { id: c.id }, async (d, u) => { await sql`delete from endereco where id=${d.id} and usuario_id=${u.id}`; revalidatePath('/conta'); });
export const ligar2fa = acao('comprador', { segredo: z.string().max(300), codigo: c.codigo }, async (d, u) => {
  if (u.tem2fa) throw new Falha('Já está ligada. Desligue antes, com sua senha.'); const s = decifra(d.segredo), [dono, seg] = (s ?? '').split(':'); if (dono !== u.id || !seg) throw new Falha('Recarregue a página e tente de novo.'); const g = cifra(seg);
  await k.confereTotp(u.id, g, d.codigo); await sql`update usuario set totp_secreto_cifrado=${g} where id=${u.id}`; await audita(sql, u.id, '2 etapas ligada', 'usuario:' + u.id); revalidatePath('/conta'); return 'Verificação em duas etapas ligada.';
}, [10, 60]);
export const desligar2fa = acao('comprador', { senha: z.string().min(1, 'Digite sua senha.').max(200) }, async (d, u) => { await k.conferirSenha(u.email, d.senha, await k.ip()); await sql`update usuario set totp_secreto_cifrado=null where id=${u.id}`; await audita(sql, u.id, '2 etapas desligada', 'usuario:' + u.id); revalidatePath('/conta'); return 'Desligada.'; }, [10, 60]);
export const excluirConta = acao('comprador', { senha: z.string().min(1, 'Digite sua senha.').max(200) }, async (d, u) => {
  if (u.papeis.length) throw new Falha('Conta de vendedor ou admin não pode ser excluída por aqui.'); await k.conferirSenha(u.email, d.senha, await k.ip());
  if ((await sql`select 1 from pedido where comprador_id=${u.id} and status not in ('entregue','cancelado','devolvido') limit 1`).length) throw new Falha('Espere seus pedidos terminarem antes de excluir a conta.');
  await sql.begin(async t => { for (const x of ['endereco', 'favorito', 'visto', 'carrinho_item', 'sessao', 'codigo_verificacao']) await t`delete from ${t(x)} where usuario_id=${u.id}`;
    await t`update usuario set nome='Conta excluída',email=${`excluida-${u.id}@invalido.local`},senha_hash='x',totp_secreto_cifrado=null,excluido_em=now() where id=${u.id}`; await audita(t, u.id, 'conta excluída', 'usuario:' + u.id); });
  await k.sair(); redirect('/?conta=excluida');
}, [5, 60]);
