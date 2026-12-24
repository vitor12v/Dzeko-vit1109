import 'server-only';
import { sql } from './base';
export const registraErro = (codigo: string, onde: string, tipo = 'Error') => sql`insert into erro_site(codigo,onde,tipo) select ${codigo.slice(0, 40)},${onde.slice(0, 120)},${tipo.slice(0, 60)} where (select count(*) from erro_site where em>now()-interval '1 hour')<500`.then(() => {}, () => {});
