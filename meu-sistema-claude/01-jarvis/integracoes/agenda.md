---
nome: Agenda (Google Agenda)
status: nao-conectado
---
# Integração: Agenda

**Status: NÃO CONECTADO.** Os compromissos do briefing vêm só do que você digita no painel (+ Compromisso).

## O que eu leria (só depois de você conectar e autorizar)
- Eventos de hoje e de amanhã: horário, título e local.

## O que eu NUNCA faço sem sua ordem expressa
- Criar, mudar, recusar, aceitar ou apagar evento; convidar alguém.

## Como conectar (checklist)
- [ ] Em claude.ai → Configurações → Conectores, veja se o conector oficial do Google Agenda aparece para a sua conta Pro (sem custo extra). Se não aparecer, fica manual.
- [ ] Conecte com sua conta Google.
- [ ] No Claude Code, confira com `/mcp`.
- [ ] Me diga "autorizo ler a agenda no briefing". Eu troco `status:` para `conectado` e registro em `decisoes.md`.
