#!/bin/bash
# runs every route in parallel, 4 at a time
cd "$(dirname "$0")"
H=${1:-8}
{ for l in 0 1 2 3 4 5 7; do for g in exit o0 o1 o2; do echo "$l $g"; done; done; } | xargs -P 4 -L 1 sh -c 'timeout 50 node --max-old-space-size=3000 solve.js $0 $1 '$H' 30 || true' 2>&1 | sort
