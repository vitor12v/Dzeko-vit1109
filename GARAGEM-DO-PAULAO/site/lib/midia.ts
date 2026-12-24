import 'server-only';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'; import path from 'node:path'; import sharp from 'sharp';
import { aleatorio, env, Falha } from './base';
const pasta = async (p: 'publico' | 'privado') => { const d = path.resolve(/*turbopackIgnore: true*/ env.arquivos, p); await mkdir(d, { recursive: true }); return d; };
export const caminho = async (p: 'publico' | 'privado', nome: string) => { if (!/^[a-f0-9]{32}(-[pm])?\.(webp|mp4|pdf|xml)$/.test(nome)) throw new Falha('Não encontrado.'); return path.join(await pasta(p), nome); };
/** A imagem é redesenhada: nada do arquivo original (script, metadado, GPS) sobrevive. */
export async function gravaImagem(b: Buffer) {
  if (b.length > 8e6) throw new Falha('Cada foto pode ter até 8 MB.'); const nome = aleatorio(16);
  try {
    const i = sharp(b, { limitInputPixels: 5e7, failOn: 'error' }), m = await i.metadata(); if (!['jpeg', 'png', 'webp'].includes(m.format ?? '')) throw 0; const base = i.rotate().flatten({ background: '#fff' });
    const [g, m2, p] = await Promise.all([base.clone().resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(), base.clone().resize(900, 900, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(), base.clone().resize(480, 480, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()]);
    await writeFile(await caminho('publico', nome + '.webp'), g); await writeFile(await caminho('publico', nome + '-m.webp'), m2); await writeFile(await caminho('publico', nome + '-p.webp'), p); return nome + '.webp';
  } catch { throw new Falha('Foto inválida. Envie JPG, PNG ou WebP.'); }
}
export async function gravaMidia(f: File): Promise<{ chave: string; tipo: 'foto' | 'video' }> {
  if (f.size > 25e6) throw new Falha('Arquivo grande demais: fotos até 8 MB, vídeo até 25 MB.'); const b = Buffer.from(await f.arrayBuffer());
  if (b.subarray(4, 8).toString() === 'ftyp' && /^(isom|iso\d|mp4\d|avc1|M4V |dash)/.test(b.subarray(8, 12).toString('latin1'))) { const n = aleatorio(16) + '.mp4'; await writeFile(await caminho('publico', n), b); return { chave: n, tipo: 'video' }; }
  return { chave: await gravaImagem(b), tipo: 'foto' };
}
export async function gravaDocumento(f: File) {
  if (f.size > 5e6) throw new Falha('O documento pode ter até 5 MB.'); const b = Buffer.from(await f.arrayBuffer()), t = b.subarray(0, 5).toString() === '%PDF-' ? 'pdf' : /^\uFEFF?\s*<(\?xml|nfe|NFe|dce|DCe)/.test(b.subarray(0, 200).toString()) ? 'xml' : null;
  if (!t) throw new Falha('Envie o documento em PDF ou XML.'); const n = `${aleatorio(16)}.${t}`; await writeFile(await caminho('privado', n), b); return n;
}
/** Foto antiga sem o tamanho médio: entrega a grande. */
export const le = async (p: 'publico' | 'privado', n: string) => { const c = await caminho(p, n); return n.endsWith('-m.webp') ? readFile(c).catch(async () => readFile(await caminho(p, n.replace('-m.webp', '.webp')))) : readFile(c); };
export const apaga = async (n: string) => { for (const x of new Set([n, n.replace('.webp', '-m.webp'), n.replace('.webp', '-p.webp')])) await unlink(await caminho('publico', x)).catch(() => {}); };
