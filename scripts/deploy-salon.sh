#!/usr/bin/env bash
# Bezpieczny deploy salon.odart.pl (foto-server → 51.75.243.41).
#
# DOMYŚLNIE (bez --app): tylko warstwa ochrony CEIDG/RODO — NIE buduje Next, NIE rusza DB/nginx.
#   - scripts/import-ceidg-beauty-woj.py (+ freeze)
#   - scripts/freeze-existing-ceidg-clinics.py
#   - prisma/enrichGscTopPublicSources.py
#   - data/ceidg-import.disabled (kill-switch)
#   - next.config.js (redirecty RODO w źródle; runtime Next wymaga --app)
#
# NIGDY nie rusza:
#   - SQLite Clinic DB (/www/wwwroot/zabiegi.../dev.db)
#   - data/rodo/**
#   - nginx vhostów
#   - .env*
#
# Użycie:
#   ./scripts/deploy-salon.sh              # ochrona CEIDG/RODO na produkcję
#   ./scripts/deploy-salon.sh --app        # + build Next + rsync kodu (bez data/, bez DB)
#   ./scripts/deploy-salon.sh --verify     # tylko audyt na serwerze
#
# DEPLOY_JUMP=foto-server DEPLOY_HOST=root@51.75.243.41 ./scripts/deploy-salon.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JUMP="${DEPLOY_JUMP:-foto-server}"
HOST="${DEPLOY_HOST:-root@51.75.243.41}"
DST="${DEPLOY_DST:-/www/wwwroot/salon.odart.pl}"
MODE_APP=0
MODE_VERIFY=0

for arg in "$@"; do
  case "$arg" in
    --app) MODE_APP=1 ;;
    --verify) MODE_VERIFY=1 ;;
    -h|--help) sed -n '2,22p' "$0"; exit 0 ;;
    *) echo "Nieznany argument: $arg" >&2; exit 1 ;;
  esac
done

cd "$ROOT"
export PATH="/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:${PATH:-}"

remote_bash() {
  ssh -o BatchMode=yes "$JUMP" "ssh -o BatchMode=yes $HOST bash -s"
}

echo "==> salon.odart.pl deploy → $JUMP → $HOST:$DST"

if [[ "$MODE_VERIFY" -eq 1 ]]; then
  remote_bash <<'REMOTE'
set -euo pipefail
DST=/www/wwwroot/salon.odart.pl
echo "flag=$(test -f $DST/data/ceidg-import.disabled && echo OK || echo MISSING)"
grep -q EXISTING_CLINICS_FROZEN $DST/scripts/import-ceidg-beauty-woj.py && echo "import_freeze=OK" || { echo "import_freeze=MISSING"; exit 1; }
grep -q icehair-gdansk $DST/next.config.js && echo "next_icehair=OK" || { echo "next_icehair=MISSING"; exit 1; }
grep -q icehair-gdansk-hanna-kovalova /www/server/panel/vhost/nginx/salon.odart.pl.conf && echo "nginx_icehair=OK" || { echo "nginx_icehair=MISSING"; exit 1; }
python3 - <<'PY'
import sqlite3, json, subprocess
con = sqlite3.connect("/www/wwwroot/zabiegi.odart.pl/frontend/prisma/dev.db")
con.row_factory = sqlite3.Row
r = con.execute("SELECT slug,name,kontakt FROM Clinic WHERE slug='icehair-gdansk'").fetchone()
assert r, "ICEHAIR missing"
k = json.loads(r["kontakt"] or "{}")
assert r["name"] == "ICEHAIR GDAŃSK", r["name"]
assert k.get("rodoAnonymized") is True
assert k.get("ceidgFrozen") is True
frozen = 0
for row in con.execute(
    "SELECT kontakt FROM Clinic WHERE listingSource='ceidg' OR (ceidgId IS NOT NULL AND ceidgId!='')"
):
    try:
        kk = json.loads(row[0] or "{}")
    except Exception:
        continue
    if isinstance(kk, dict) and kk.get("ceidgFrozen") and kk.get("ceidgSync") == "never":
        frozen += 1
print(f"icehair=OK frozen={frozen}")
p = subprocess.run(
    ["python3", "/www/wwwroot/salon.odart.pl/scripts/import-ceidg-beauty-woj.py", "Pomorskie"],
    capture_output=True,
    text=True,
)
out = p.stdout + p.stderr
assert p.returncode == 0 and "DISABLED" in out, (p.returncode, out)
print("import_killswitch=OK")
PY
REMOTE
  echo "==> verify OK"
  exit 0
fi

test -f "$ROOT/data/ceidg-import.disabled"
test -f "$ROOT/scripts/import-ceidg-beauty-woj.py"
test -f "$ROOT/scripts/freeze-existing-ceidg-clinics.py"
test -f "$ROOT/prisma/enrichGscTopPublicSources.py"
grep -q EXISTING_CLINICS_FROZEN "$ROOT/scripts/import-ceidg-beauty-woj.py"
grep -q 'icehair-gdansk-hanna-kovalova-gdansk' "$ROOT/next.config.js"

echo "==> 1/3 Staging na jump + target"
ssh -o BatchMode=yes "$JUMP" 'rm -rf /tmp/salon-safe-deploy && mkdir -p /tmp/salon-safe-deploy'
scp -o BatchMode=yes \
  "$ROOT/data/ceidg-import.disabled" \
  "$ROOT/scripts/import-ceidg-beauty-woj.py" \
  "$ROOT/scripts/freeze-existing-ceidg-clinics.py" \
  "$ROOT/prisma/enrichGscTopPublicSources.py" \
  "$ROOT/next.config.js" \
  "$JUMP:/tmp/salon-safe-deploy/"
ssh -o BatchMode=yes "$JUMP" "ssh -o BatchMode=yes $HOST 'rm -rf /tmp/salon-safe-deploy && mkdir -p /tmp/salon-safe-deploy' && scp -o BatchMode=yes /tmp/salon-safe-deploy/* $HOST:/tmp/salon-safe-deploy/"

echo "==> 2/3 Install ochrony (bez data/rodo, bez DB, bez nginx)"
remote_bash <<'REMOTE'
set -euo pipefail
DST=/www/wwwroot/salon.odart.pl
mkdir -p "$DST/data" "$DST/scripts" "$DST/prisma" "$DST/data/rodo"
chmod 700 "$DST/data/rodo"
cp -a "$DST/next.config.js" "$DST/next.config.js.bak.pre-safe-deploy-$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
install -m 644 /tmp/salon-safe-deploy/ceidg-import.disabled "$DST/data/ceidg-import.disabled"
install -m 755 /tmp/salon-safe-deploy/import-ceidg-beauty-woj.py "$DST/scripts/import-ceidg-beauty-woj.py"
install -m 755 /tmp/salon-safe-deploy/freeze-existing-ceidg-clinics.py "$DST/scripts/freeze-existing-ceidg-clinics.py"
install -m 644 /tmp/salon-safe-deploy/enrichGscTopPublicSources.py "$DST/prisma/enrichGscTopPublicSources.py"
install -m 644 /tmp/salon-safe-deploy/next.config.js "$DST/next.config.js"
python3 "$DST/scripts/freeze-existing-ceidg-clinics.py"
echo "protection files installed"
REMOTE

if [[ "$MODE_APP" -eq 1 ]]; then
  echo "==> 3/3 Build + rsync app (EXCLUDE data/ .env DB)"
  npm run build
  ssh -o BatchMode=yes "$JUMP" 'rm -rf /tmp/salon-app-deploy && mkdir -p /tmp/salon-app-deploy'
  rsync -az \
    --exclude 'node_modules/' \
    --exclude '.git/' \
    --exclude 'data/' \
    --exclude '.env' \
    --exclude '.env.*' \
    --exclude '*.db' \
    --exclude '*.db-*' \
    --exclude '.next/cache/' \
    -e "ssh -o BatchMode=yes" \
    "$ROOT/" "$JUMP:/tmp/salon-app-deploy/"
  ssh -o BatchMode=yes "$JUMP" bash -s <<REMOTE
set -euo pipefail
rsync -az \
  --exclude 'data/' \
  --exclude '.env' \
  --exclude '.env.*' \
  --exclude '*.db' \
  --exclude '*.db-*' \
  --exclude '.next/cache/' \
  /tmp/salon-app-deploy/ $HOST:$DST/
ssh -o BatchMode=yes $HOST 'test -f /www/wwwroot/salon.odart.pl/data/ceidg-import.disabled && cd /www/wwwroot/salon.odart.pl && pm2 restart salon-next --update-env'
REMOTE
else
  echo "==> 3/3 Skip --app (nginx RODO 301 aktywne; Next redirect po --app)"
fi

echo "==> verify"
"$ROOT/scripts/deploy-salon.sh" --verify
echo "==> DONE safe deploy salon"
