---
nome: E-mail (Gmail)
status: nao-conectado
---
# Integração: E-mail

**Status: NÃO CONECTADO.** O Jarvis não lê nada do seu e-mail hoje.

## O que eu leria (só depois de você conectar e autorizar)
- Assunto, remetente e horário dos e-mails não lidos das últimas 24 h, para listar no briefing o que parece pedir resposta sua.
- Nada de anexos, a não ser que você peça um específico.

## O que eu NUNCA faço sem sua ordem expressa
- Responder, enviar, encaminhar, apagar, arquivar, marcar como lido, criar filtro.
- Copiar conteúdo de e-mail para arquivos do projeto (por segurança, mesmo com o repositório privado).

## Como conectar (checklist)
- [ ] Em claude.ai → Configurações → Conectores, veja se o conector oficial do Gmail aparece para a sua conta Pro (gratuito, sem custo extra). Se não aparecer, não conecte nada pago: fica manual.
- [ ] Conecte com a sua conta Google e dê só a permissão de leitura, se houver essa opção.
- [ ] No Claude Code, confira com `/mcp` se o conector aparece na sessão.
- [ ] Me diga "autorizo ler e-mail no briefing". Eu troco `status:` para `conectado` e registro em `02-segundo-cerebro/decisoes.md`.

## Enquanto não conectar
Cole em `entrada/` o que for importante (sem senha nem dado bancário).
