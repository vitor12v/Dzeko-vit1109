#!/usr/bin/env bash
# Contas e regras de banco, num banco descartável. Sem argumentos roda unidade e banco. Precisa do PostgreSQL do ./local.sh ligado.
set -euo pipefail; cd "$(dirname "$0")/.."; PGP="${PG_PORTA:-5433}"; B="garagem_teste_$$"; D="postgres://postgres@127.0.0.1:$PGP"
createdb -h 127.0.0.1 -p "$PGP" -U postgres "$B"; trap 'dropdb -h 127.0.0.1 -p "$PGP" -U postgres --force "$B"' EXIT
set -a; . .local/env; MODO=teste APP_URL=http://localhost:3999 ARMAZENAMENTO=.local/teste-arquivos TSX_TSCONFIG_PATH=tsconfig.worker.json DATABASE_URL="postgres://gdp_site:$SENHA_APP@127.0.0.1:$PGP/$B" DATABASE_URL_DONO="$D/$B"; set +a
npx tsx db/migrar.ts >/dev/null; node --import tsx --test --test-reporter=spec ${@:-testes/unidade.ts testes/banco.ts}
