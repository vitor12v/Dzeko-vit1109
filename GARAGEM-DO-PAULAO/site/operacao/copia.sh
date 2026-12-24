#!/usr/bin/env bash
# Cópia de segurança do banco e dos arquivos, cifrada. Uso: DATABASE_URL_DONO=... ARMAZENAMENTO=... COPIA_SENHA=... operacao/copia.sh PASTA
# Guarda as 14 últimas. A PASTA deve ficar em outra máquina. COPIA_SENHA e SEGREDO_CIFRA ficam fora dela: sem as duas a cópia não serve.
set -euo pipefail; umask 077; D="${1:?pasta}"; : "${DATABASE_URL_DONO:?}" "${ARMAZENAMENTO:?}"; [ "${#COPIA_SENHA}" -ge 16 ] || { echo 'COPIA_SENHA: 16+ caracteres'; exit 1; }; export COPIA_SENHA
mkdir -p "$D"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; N="garagem-$(date -u +%Y%m%d-%H%M%S)"
pg_dump -Fc --no-owner --no-acl -f "$T/banco" "$DATABASE_URL_DONO"; mkdir -p "$ARMAZENAMENTO"; tar -C "$ARMAZENAMENTO" -cf "$T/arquivos.tar" .
(cd "$T" && sha256sum banco arquivos.tar > soma && tar -cf - banco arquivos.tar soma) | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:COPIA_SENHA -out "$D/$N.parcial"
mv "$D/$N.parcial" "$D/$N.copia"; ls -1t "$D"/garagem-*.copia | tail -n +15 | xargs -r rm --; echo "$D/$N.copia"
