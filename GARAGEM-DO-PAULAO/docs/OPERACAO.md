# Operação: cópia, alerta e volta atrás

Para quem cuida do servidor. Nada disto está ligado ainda: entra na Fase 3.

## Cópia de segurança
`operacao/copia.sh PASTA` guarda banco e arquivos num só pacote cifrado e mantém os 14 últimos. Rodar todo dia, com a pasta em **outra máquina**.

Guardar `COPIA_SENHA` e `SEGREDO_CIFRA` longe das cópias. **Sem a primeira, a cópia não abre. Sem a segunda, CPF e verificação em duas etapas ficam ilegíveis.**

## Restaurar
1. Criar um banco vazio e uma pasta vazia.
2. Rodar `operacao/restaura.sh ARQUIVO`, com `DATABASE_URL_DONO` e `ARMAZENAMENTO` apontando para eles. O roteiro se recusa a escrever por cima de dados.
3. Apontar o site e o worker para o banco e a pasta novos.
4. Conferir no Mercado Pago os pagamentos feitos depois da hora da cópia.

Ensaiar uma vez por mês. O teste `testes/operacao.sh` faz esse ensaio sozinho.

## Alerta
- `/api/saude` responde 200 quando site, banco e worker estão vivos, e 503 quando não. Apontar um vigia gratuito para ele.
- Erros do site e tarefas paradas viram e-mail aos administradores, no máximo um por hora, e aparecem em Administração, Resumo.

## Voltar atrás
1. Antes de publicar, fazer uma cópia e guardar a pasta da versão que está no ar.
2. Se a nova quebrar, religar site e worker da pasta anterior. **O banco fica como está**, porque as mudanças só acrescentam tabelas e colunas.
3. Mudança que apague ou renomeie coluna só entra uma versão depois de o site parar de usá-la.
4. Restaurar a cópia é o último recurso: perde os pedidos feitos depois dela.
