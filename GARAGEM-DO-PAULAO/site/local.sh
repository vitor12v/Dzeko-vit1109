#!/usr/bin/env bash
# Sobe a loja inteira no computador, em modo de teste. Uso: ./local.sh [porta] | ./local.sh parar
# Precisa de Node 22+ e PostgreSQL 16+. Só fala com a internet se PAGAMENTO ou FRETE forem ligados no .local/env (ver ../ENTREGA-83-FASE-2.md).
set -euo pipefail; cd "$(dirname "$0")"; umask 077; L="${LOCAL_DIR:-$PWD/.local}"; PORTA="${1:-3000}"; PGP="${PG_PORTA:-5433}"
PG=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true); PG="${PG:-$(dirname "$(command -v initdb)")}"; command -v node >/dev/null
como(){ if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
DADOS="$L/pg"; [ "$(id -u)" = 0 ] && DADOS="/var/lib/postgresql/garagem-$PGP"
para(){ for p in site worker; do [ -s "$L/$p.pid" ] && kill "$(cat "$L/$p.pid")" 2>/dev/null || true; : > "$L/$p.pid"; done; }
mkdir -p "$L"
if [ "$PORTA" = parar ]; then para; como "$PG/pg_ctl" -D "$DADOS" stop -m fast >/dev/null 2>&1 || true; echo parado; exit; fi
r(){ node -e "console.log(require('crypto').randomBytes($1).toString('hex'))"; }
[ -f "$L/env" ] || cat > "$L/env" <<V
SENHA_APP=$(r 16)
SENHA_EXEMPLO=garagem-$(r 4)
SEGREDO_CIFRA=$(r 32)
WEBHOOK_SECRET=$(r 32)
V
set -a; . "$L/env"; MODO=teste APP_URL="http://localhost:$PORTA" ARMAZENAMENTO="$L/arquivos" DATABASE_URL="postgres://gdp_site:$SENHA_APP@127.0.0.1:$PGP/garagem" DATABASE_URL_DONO="postgres://postgres@127.0.0.1:$PGP/garagem"; set +a
[ -d "$DADOS" ] || como "$PG/initdb" -D "$DADOS" -U postgres -A trust --locale=C.UTF-8 >/dev/null
como "$PG/pg_ctl" -D "$DADOS" status >/dev/null || como "$PG/pg_ctl" -D "$DADOS" -o "-p $PGP -c listen_addresses=127.0.0.1 -k /tmp" -l "$DADOS/log" -w start >/dev/null
psql "postgres://postgres@127.0.0.1:$PGP/postgres" -Atc "select 1 from pg_database where datname='garagem'" | grep -q 1 || createdb -h 127.0.0.1 -p "$PGP" -U postgres garagem
[ -d node_modules ] || npm ci; export TSX_TSCONFIG_PATH=tsconfig.worker.json; X="node --import tsx"
npx tsx db/migrar.ts; $X db/exemplo.ts; [ "${SEM_BUILD:-}" ] || npx next build >"$L/build.log" 2>&1 || { tail -40 "$L/build.log"; exit 1; }
para; export NODE_ENV=production; [ -z "${HTTPS_PROXY:-}" ] || export NODE_USE_ENV_PROXY=1
nohup node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$PORTA" >"$L/site.log" 2>&1 & echo $! >"$L/site.pid"
nohup $X worker.ts >"$L/worker.log" 2>&1 & echo $! >"$L/worker.pid"
for _ in $(seq 60); do curl -so /dev/null "http://localhost:$PORTA/robots.txt" && break; sleep .5; done
echo "Loja: http://localhost:$PORTA   Senha das contas de exemplo: $SENHA_EXEMPLO"; echo "Contas: ana@exemplo.test (compra), paulao@exemplo.test (vende), admin@exemplo.test (administra)"
