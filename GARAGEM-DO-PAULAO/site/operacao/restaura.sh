#!/usr/bin/env bash
# Volta uma cópia para um banco VAZIO e uma pasta VAZIA. Nunca escreve por cima. Uso: DATABASE_URL_DONO=... SENHA_APP=... ARMAZENAMENTO=... COPIA_SENHA=... operacao/restaura.sh ARQUIVO
set -euo pipefail; umask 077; A="$(realpath "${1:?arquivo}")"; : "${DATABASE_URL_DONO:?}" "${SENHA_APP:?}" "${ARMAZENAMENTO:?}" "${COPIA_SENHA:?}"; export COPIA_SENHA; cd "$(dirname "$0")/.."
[ "$(psql "$DATABASE_URL_DONO" -qAtc "select count(*) from pg_tables where schemaname='public'")" = 0 ] || { echo 'RECUSADO: o banco de destino não está vazio'; exit 1; }
[ -z "$(ls -A "$ARMAZENAMENTO" 2>/dev/null)" ] || { echo 'RECUSADO: a pasta de destino não está vazia'; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:COPIA_SENHA -in "$A" 2>/dev/null | tar -C "$T" -xf - 2>/dev/null && (cd "$T" && sha256sum -c --quiet soma >/dev/null 2>&1) || { echo 'RECUSADO: senha errada ou cópia estragada'; exit 1; }
pg_restore --exit-on-error --no-owner --no-acl -d "$DATABASE_URL_DONO" "$T/banco"; mkdir -p "$ARMAZENAMENTO"; tar -C "$ARMAZENAMENTO" -xf "$T/arquivos.tar"; npx tsx db/migrar.ts; echo restaurado
