#!/usr/bin/env bash
# Prova da cópia de segurança: copia a loja ligada, restaura em outro banco e compara tabela por tabela e foto por foto. Uso: testes/operacao.sh
set -uo pipefail; cd "$(dirname "$0")/.."; PGP="${PG_PORTA:-5433}"; H="postgres://postgres@127.0.0.1:$PGP"; T=$(mktemp -d); V="garagem_volta_$$"; F=0; N=0
ok(){ N=$((N+1)); if [ "$2" = "$3" ]; then echo "ok     $1"; else F=$((F+1)); echo "FALHOU $1: $2 / $3"; fi; }
set -a; . .local/env; COPIA_SENHA="$(openssl rand -hex 16)"; set +a; trap 'dropdb -h 127.0.0.1 -p "$PGP" -U postgres --force --if-exists "$V"; rm -rf "$T"' EXIT; createdb -h 127.0.0.1 -p "$PGP" -U postgres "$V"
soma(){ psql "$1" -qAtc "select tablename from pg_tables where schemaname='public' and tablename not in ('pulso','limite_tentativa','fila') order by 1" | while read -r t; do echo "$t $(psql "$1" -qAtc "select count(*)||' '||coalesce(md5(string_agg(md5(x::text),'' order by md5(x::text))),'-') from \"$t\" x")"; done; }
fotos(){ (cd "$1" && find . -type f | sort | xargs -r sha256sum | sha256sum); }
for i in 1 2 3; do A=$(soma "$H/garagem"); C=$(DATABASE_URL_DONO="$H/garagem" ARMAZENAMENTO=.local/arquivos operacao/copia.sh "$T/copias"); [ "$A" = "$(soma "$H/garagem")" ] && break; done
ok 'cópia sai cifrada, sem texto legível' "$(grep -caE 'PGDMP|exemplo\.test|ustar' "$C")" 0
volta(){ DATABASE_URL_DONO="$H/$V" ARMAZENAMENTO="$T/arquivos" operacao/restaura.sh "$@" 2>&1 | tail -1; }
ok 'senha errada: recusada' "$(COPIA_SENHA=senha-errada-1234567 volta "$C")" 'RECUSADO: senha errada ou cópia estragada'; head -c 90000 "$C" > "$T/cortada"; ok 'cópia cortada: recusada' "$(volta "$T/cortada")" 'RECUSADO: senha errada ou cópia estragada'
ok 'restaura num banco vazio' "$(volta "$C")" restaurado; B=$(soma "$H/$V"); ok "$(echo "$A" | wc -l) tabelas voltam iguais, linha por linha" "$B" "$A"; ok 'fotos e documentos voltam iguais' "$(fotos "$T/arquivos")" "$(fotos .local/arquivos)"
ok 'nunca escreve por cima de um banco com dados' "$(volta "$C")" 'RECUSADO: o banco de destino não está vazio'; ok 'usuário do site entra no banco restaurado, sem poder apagar auditoria' "$(psql "postgres://gdp_site:$SENHA_APP@127.0.0.1:$PGP/$V" -qAtc "select has_table_privilege('pedido','select')::text||has_table_privilege('auditoria','delete')::text")" truefalse
echo "$((N-F)) de $N verificações passaram"; exit $((F>0))
