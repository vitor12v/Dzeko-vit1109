import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { aleatorio, Falha, sha } from './base';
import { registraErro } from './erro'; import { atual, ip, pode, type Papel, type Usuario } from './conta';
import { limitar } from './limite';
z.config(z.locales.pt());
const limpo = (v: FormDataEntryValue | null) => typeof v === 'string' ? v.replaceAll('\0', '') : v;   // o Postgres não aceita caractere nulo
export type Estado = { erro?: string; ok?: string; campo?: string };
type Quem<P> = P extends 'publico' ? Usuario | null : Usuario;
/** Porta única das ações: papel, limite e só os campos declarados. Campo a mais (role=admin) é recusado. */
export function acao<P extends Papel | 'publico', S extends z.ZodRawShape>(papel: P, campos: S, fn: (d: z.infer<z.ZodObject<S>>, u: Quem<P>) => Promise<string | void>, [max, seg]: [number, number] = [60, 60]) {
  const esquema = z.strictObject(campos); const nome = sha([papel, max, ...Object.keys(campos)].join()).slice(0, 12);   // contador próprio de cada ação
  return async (_: Estado, fd: FormData): Promise<Estado> => {
    try {
      const u = await atual();
      if (papel !== 'publico' && !u) return { erro: 'Entre na sua conta para continuar.' };
      if (papel !== 'publico' && !pode(u!, papel as Papel)) return { erro: 'Não encontrado.' };
      await limitar(`acao:${u?.id ?? await ip()}:${nome}`, max, seg);
      const o: Record<string, unknown> = {};
      for (const k of new Set(fd.keys())) if (!k.startsWith('$ACTION')) o[k] = k.endsWith('[]') ? fd.getAll(k).map(limpo) : limpo(fd.get(k));
      const r = esquema.safeParse(o);
      if (!r.success) { const i = r.error.issues[0]; return i.code === 'unrecognized_keys' ? { erro: 'Dados inválidos.' } : { erro: i.message, campo: String(i.path[0] ?? '') }; }
      return { ok: (await fn(r.data as z.infer<z.ZodObject<S>>, u as Quem<P>)) ?? '' };
    } catch (e) {
      unstable_rethrow(e); if (e instanceof Falha) return { erro: e.message, ...(e.campo ? { campo: e.campo } : {}) };
      const id = aleatorio(4); console.error('erro', id, e instanceof Error ? e.stack : 'desconhecido'); await registraErro(id, 'ação ' + nome, e instanceof Error ? e.name : undefined);
      return { erro: `Algo deu errado do nosso lado. Tente de novo. (${id})` };
    }
  };
}
const t = (min: number, max: number, nome: string) => z.string(`Preencha: ${nome}.`).trim().min(min, min > 1 ? `${nome}: mínimo de ${min} caracteres.` : `Preencha: ${nome}.`).max(max, `${nome}: máximo de ${max} caracteres.`);
export const c = {
  texto: t, opcional: (max: number, nome: string) => z.string().trim().max(max, `${nome}: máximo de ${max} caracteres.`).default(''),
  id: z.uuid('Dados inválidos.'), numero: z.coerce.number('Dados inválidos.').int().positive().max(1e12), marcado: z.string().optional().transform(v => v === 'on'),
  int: (min: number, max: number, nome: string) => z.string(`Preencha: ${nome}.`).trim().regex(/^\d+$/, `${nome}: use só números.`).transform(Number).refine(n => n >= min && n <= max, `${nome}: entre ${min} e ${max}.`),
  dinheiro: (nome: string) => z.string(`Preencha: ${nome}.`).trim().regex(/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/, `${nome}: use o formato 149,90.`).transform(v => Math.round(Number(v.replace(/\./g, '').replace(',', '.')) * 100)).refine(v => v > 0 && v <= 1e9, `${nome}: valor fora do limite.`),
  email: z.string('Preencha o e-mail.').trim().toLowerCase().pipe(z.email('E-mail inválido.').max(200)), senha: z.string('Preencha a senha.').min(10, 'A senha precisa de 10 caracteres ou mais.').max(200, 'Senha longa demais.'),
  codigo: z.string('Digite o código.').trim().regex(/^\d{6}$/, 'O código tem 6 números.'), cep: z.string('Digite o CEP.').transform(v => v.replace(/\D/g, '')).pipe(z.string().length(8, 'O CEP tem 8 números.')),
  arquivo: z.instanceof(File, { message: 'Escolha um arquivo.' }), arquivos: z.array(z.instanceof(File)).max(10, 'Até 10 arquivos por vez.').default([]),
};
export { z };
