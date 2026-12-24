#!/usr/bin/env bash
# Roda tudo: tipos, lógica e banco, provedores imitados, jornada no navegador e ataques. Banco novo a cada vez. Uso: ./testes/tudo.sh [pasta-das-telas]
set -uo pipefail; cd "$(dirname "$0")/.."; PGP="${PG_PORTA:-5433}"; T="${1:-}"; mkdir -p .local
dropdb -h 127.0.0.1 -p "$PGP" -U postgres --force --if-exists garagem 2>/dev/null; ./local.sh 3000 >.local/subir.txt 2>&1 || { cat .local/subir.txt; exit 1; }
declare -A P; roda(){ local n=$1; shift; "$@" >".local/teste-$n.txt" 2>&1 & P[$n]=$!; }
roda tipos npx tsc --noEmit; roda logica testes/logica.sh; roda provedores testes/logica.sh testes/provedores.ts; roda telas testes/telas-provedores.sh $T; roda jornada node testes/jornada.cjs $T; roda ataques node testes/ataques.cjs
F=0; for n in tipos logica provedores telas jornada ataques; do if wait "${P[$n]}"; then echo "PASSOU  $n  $(grep -ahE '^ℹ pass|verificações passaram' ".local/teste-$n.txt" | tr '\n' ' ')"; else F=1; echo "FALHOU  $n"; grep -aE "FALHOU|✖|error TS|PAROU" -A3 ".local/teste-$n.txt" | head -40; fi; done; exit $F
