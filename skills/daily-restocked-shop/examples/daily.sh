#!/bin/bash
# Every day on the spare computer: drops -> screening -> crawl -> enrich -> build -> commit data. Nothing goes live.
# Publishing happens Tuesdays and Fridays (tools/publish.sh).
set -uo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs
exec >> "logs/$(date +%Y-%m-%d).log" 2>&1
echo "=== collect $(date) ==="
step() { echo "--- $*"; "$@" || echo "!!! failed: $*"; }       # one broken source must not stop the day
step git pull -q --rebase --autostash
step tools/upload.sh fetch-drops                              # drop box file from the server
step node tools/drops.mjs                                     # screen drops: on / held / no
step node tools/crawl.mjs --budget 450 --minutes 40           # polite: gap, budget, time limit
step node tools/enrich.mjs --budget 120
step node tools/build.mjs
git add data >/dev/null 2>&1 && git commit -qm "collect $(date +%Y-%m-%d)" >/dev/null 2>&1
step bash -c "git push -q || { git pull -q --rebase --autostash && git push -q; }"
case "$(date +%u)" in 2|5) step tools/publish.sh ;; esac       # Tue + Fri
held=$(node -e "console.log(Object.keys(JSON.parse(require('fs').readFileSync('data/held.json'))).length)" 2>/dev/null || echo 0)
[ "$held" != 0 ] && osascript -e "display notification \"$held drops wait for you\" with title \"Shop\"" 2>/dev/null
