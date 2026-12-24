import QR from 'qrcode'; import { dia } from '@/lib/base'; import { FOLGA_BOLETO } from '@/lib/pedido'; import { Copiar } from './cliente';
/** O que a pessoa precisa para pagar, como o Mercado Pago devolveu. */
export async function Pagar({ pg, n, ate }: { pg: any; n: string; ate: Date }) {
  const { pix, link, linha } = pg.dados as { pix?: string; link?: string; linha?: string };
  if (pg.metodo === 'cartao') return pg.provedor_id ? <p>O banco está analisando o pagamento. Avisamos por e-mail assim que ele responder.</p> : <a className="bt" href={`/pedidos/${n}/cartao`}>Digitar o cartão</a>;
  if (pg.metodo === 'pix') return pix ? <><p>Abra o aplicativo do seu banco, escolha Pix e leia o código.</p><div className="qr" role="img" aria-label="QR Code do Pix" dangerouslySetInnerHTML={{ __html: await QR.toString(pix, { type: 'svg', margin: 1 }) }} /><label className="cp">Pix copia e cola<input readOnly value={pix} /></label><Copiar texto={pix} t="Copiar código Pix" /></> : <p>Estamos gerando o código Pix. Ele aparece aqui em instantes.</p>;
  return linha || link ? <><p>Vence em {dia(new Date(+new Date(ate) - FOLGA_BOLETO * 864e5))}. Depois de pago, leva até 3 dias úteis para compensar.</p>{linha && <><label className="cp">Linha digitável<input readOnly value={linha} /></label><Copiar texto={linha} t="Copiar linha digitável" /></>}{link && <a className="bt" href={link} target="_blank" rel="noopener noreferrer">Abrir o boleto</a>}</> : <p>Estamos gerando o boleto. Ele aparece aqui em instantes.</p>;
}
