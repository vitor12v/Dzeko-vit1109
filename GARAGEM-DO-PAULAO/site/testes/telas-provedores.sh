#!/usr/bin/env bash
# Loja no navegador ligada aos provedores imitados, num banco descartável. Usa o site já compilado pelo ./local.sh.
set -euo pipefail; cd "$(dirname "$0")/.."; PGP="${PG_PORTA:-5433}"; B="garagem_telas_$$"; D="postgres://postgres@127.0.0.1:$PGP"
createdb -h 127.0.0.1 -p "$PGP" -U postgres "$B"; trap 'dropdb -h 127.0.0.1 -p "$PGP" -U postgres --force "$B"' EXIT
set -a; . .local/env; MODO=teste APP_URL=http://localhost:3001 ARMAZENAMENTO="$PWD/.local/arquivos" TSX_TSCONFIG_PATH=tsconfig.worker.json DATABASE_URL="postgres://gdp_site:$SENHA_APP@127.0.0.1:$PGP/$B" DATABASE_URL_DONO="$D/$B"; set +a
npx tsx db/migrar.ts >/dev/null; node --import tsx db/exemplo.ts >/dev/null; node --import tsx "${ROTEIRO:-testes/telas-provedores.ts}" "$@"
