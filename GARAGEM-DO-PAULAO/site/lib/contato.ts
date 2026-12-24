export type Contato = { whatsapp?: string; email?: string; razao?: string; cnpj?: string; endereco_publico?: string; horario?: string };
/** Contato e dados da empresa, só o que a loja preencheu. Nada é inventado: o que falta aparece como falta. Vai no rodapé e nas páginas de ajuda. */
export function contatoHtml(c: Contato) {
  const X = (s: string) => s.replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`), z = (c.whatsapp ?? '').replace(/\D/g, ''), d = (c.cnpj ?? '').replace(/\D/g, ''), falta = [!c.razao && 'razão social', !d && 'CNPJ', !c.endereco_publico && 'endereço', !z && 'WhatsApp', !c.email && 'e-mail'].filter(Boolean) as string[];
  return (z ? `<p>WhatsApp: <a href="https://wa.me/55${z}" target="_blank" rel="noopener noreferrer" data-zap="">(${z.slice(0, 2)}) ${z.slice(2, -4)}-${z.slice(-4)}</a></p>` : '') + (c.email ? `<p>E-mail: <a href="mailto:${X(c.email)}">${X(c.email)}</a></p>` : '') + (c.horario ? `<p>Atendimento: ${X(c.horario)}</p>` : '')
    + (c.razao || d || c.endereco_publico ? `<p>${[c.razao && X(c.razao), d && 'CNPJ ' + d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5'), c.endereco_publico && X(c.endereco_publico)].filter(Boolean).join('. ')}</p>` : '') + (falta.length ? `<p class="mut">A preencher antes da publicação: ${falta.join(', ')}.</p>` : '');
}
