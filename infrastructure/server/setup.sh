#!/usr/bin/env bash
# Installs or updates ScribbleIT on an Ubuntu server. Safe to run again: it keeps the settings,
# passwords and data that are already there.
#
#   sudo ./setup.sh --domain app.example.com
#   sudo ./setup.sh --domain app.example.com,other.example.com
#   sudo ./setup.sh                 (again later, with the same address)
#
# The first address must already point at this server, because its HTTPS certificate is checked at the
# end. The others may get their DNS entry later: each gets its certificate when it is first opened.
set -euo pipefail

CONFIG_DIR=/etc/scribbleit
ENV_FILE=$CONFIG_DIR/scribbleit.env
BACKUP_DIR=/var/backups/scribbleit
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

say() { printf '\n== %s\n' "$*"; }
die() { printf 'STOPPED: %s\n' "$*" >&2; exit 1; }

domains=
while [ $# -gt 0 ]; do
  case $1 in
    --domain) domains=${2:?--domain needs an address}; shift 2 ;;
    *) die "Unknown option $1" ;;
  esac
done
[ "$(id -u)" = 0 ] || die "Run this with sudo."
domains=${domains// /}
[[ -z $domains || $domains =~ ^[A-Za-z0-9.-]+(,[A-Za-z0-9.-]+)*$ ]] || die "Give host names only, such as app.example.com."

say "Packages"
missing=()
docker compose version >/dev/null 2>&1 && docker buildx version >/dev/null 2>&1 || missing+=(docker.io docker-compose-v2 docker-buildx)
for tool in curl openssl; do command -v $tool >/dev/null || missing+=("$tool"); done
if [ ${#missing[@]} -gt 0 ]; then
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${missing[@]}" >/dev/null
fi
systemctl enable --now docker >/dev/null 2>&1
echo "Docker $(docker version --format '{{.Server.Version}}')"

say "Memory"
if [ -z "$(swapon --show --noheadings)" ] && [ ! -e /swapfile ]; then
  # Room for the build of the web app next to the running services.
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
free -h | awk '/^(Mem|Swap)/ {print $1, $2}'

say "Settings"
install -d -m 700 "$CONFIG_DIR" "$BACKUP_DIR"
[ -e "$ENV_FILE" ] || install -m 600 /dev/null "$ENV_FILE"
has() { grep -q "^$1=" "$ENV_FILE"; }
put() { # put NAME VALUE: replaces the line or adds it
  local rest
  rest=$(grep -v "^$1=" "$ENV_FILE" || true)
  printf '%s\n' "$rest" "$1=$2" | sed '/^$/d' > "$ENV_FILE.new"
  chmod 600 "$ENV_FILE.new"
  mv "$ENV_FILE.new" "$ENV_FILE"
}
for name in POSTGRES_SUPERUSER_PASSWORD POSTGRES_MIGRATOR_PASSWORD POSTGRES_APP_PASSWORD \
  JWT_SECRET_KEY INTEGRATION_ENCRYPTION_KEY; do
  has $name || put $name "$(openssl rand -hex 32)"
done
# Short enough to type. It works once, for the first administrator, and the API limits the tries.
has BOOTSTRAP_SETUP_CODE || put BOOTSTRAP_SETUP_CODE "$(openssl rand -hex 8 | sed 's/..../&-/g; s/-$//')"
if [ -n "$domains" ]; then
  put SITE_ADDRESS "${domains//,/, }" # Caddy wants the space
  put PUBLIC_ORIGINS "https://${domains//,/,https://}"
fi
has SITE_ADDRESS || die "Give the address the first time: --domain app.example.com"
site=$(sed -n 's/^SITE_ADDRESS=//p' "$ENV_FILE")
first=${site%%,*}
echo "Address: $site"

cat > /usr/local/bin/scribbleit <<EOF
#!/bin/sh
# docker compose for ScribbleIT, for example: sudo scribbleit ps, sudo scribbleit logs backend
exec docker compose --env-file $ENV_FILE -f $HERE/compose.yml "\$@"
EOF
chmod 755 /usr/local/bin/scribbleit

if [ -n "$(scribbleit ps -q --status running backend)" ]; then
  say "Backup before the update"
  "$HERE/backup.sh"
fi

say "Build (several minutes on a small server)"
export COMPOSE_PARALLEL_LIMIT=1
# Both use the same image, and only the migrator carries the build, so each is built once.
scribbleit build --quiet migrator
scribbleit build --quiet web

say "Start"
log=/var/log/scribbleit-setup.log
scribbleit up -d --remove-orphans --wait --wait-timeout 300 > "$log" 2>&1 \
  || { tail -n 20 "$log"; scribbleit ps -a; die "Not everything started. See: sudo scribbleit logs"; }
scribbleit ps --format '{{.Service}}: {{.Status}}'
docker image prune -f >/dev/null

say "Daily backup"
cat > /etc/systemd/system/scribbleit-backup.service <<EOF
[Unit]
Description=ScribbleIT backup
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
ExecStart=$HERE/backup.sh
EOF
cat > /etc/systemd/system/scribbleit-backup.timer <<'EOF'
[Unit]
Description=ScribbleIT daily backup

[Timer]
OnCalendar=*-*-* 20:30:00 UTC
RandomizedDelaySec=10m
Persistent=true

[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now scribbleit-backup.timer >/dev/null 2>&1
"$HERE/backup.sh"

say "Checks"
failed=0
check() { # check NAME COMMAND...
  local name=$1; shift
  if "$@" >/dev/null 2>&1; then echo "PASS  $name"; else echo "FAIL  $name"; failed=1; fi
}
retry() { # retry SECONDS COMMAND...
  local end=$((SECONDS + $1)); shift
  until "$@"; do [ $SECONDS -lt $end ] || return 1; sleep 3; done
}
# Caddy signs "localhost" itself, so only a real address is checked against the public authorities.
trust=(); [ "$first" = localhost ] && trust=(-k)
get() { curl -fsS "${trust[@]}" --max-time 10 --resolve "$first:443:127.0.0.1" "https://$first$1"; }
page_ok() { [[ $(get /) == *'<div id="root"'* ]]; }
api_ok() { get /api/v1/health/ready; }
setup_status() { get /api/v1/auth/setup-status; }
accounts_answer() { [[ $(setup_status) == *needs_first_admin* ]]; }
metrics_closed() { [ "$(curl -s "${trust[@]}" -o /dev/null -w '%{http_code}' --resolve "$first:443:127.0.0.1" "https://$first/api/v1/metrics")" = 404 ]; }
worker_alive() { scribbleit exec -T backend python -c "
import re, urllib.request as u
text = u.urlopen('http://127.0.0.1:8000/api/v1/metrics').read().decode()
age = float(re.search(r'^scribble_worker_heartbeat_age_seconds (\S+)', text, re.M)[1])
raise SystemExit(0 if 0 <= age < 60 else 1)"; }
only_web_ports() { ! docker ps --filter label=com.docker.compose.project=scribbleit --format '{{.Ports}}' | grep -oE '(0\.0\.0\.0|\[::\]):[0-9]+' | grep -vE ':(80|443)$'; }
check "HTTPS certificate and web app on $first" retry 120 page_ok
check "API, database and Redis" api_ok
check "Account service" accounts_answer
check "Background worker" retry 30 worker_alive
check "Service counters hidden from the internet" metrics_closed
check "Only ports 80 and 443 opened by ScribbleIT" only_web_ports
check "Daily backup scheduled" systemctl is-active scribbleit-backup.timer
check "First backup written" test -n "$(find "$BACKUP_DIR" -name '*.dump' -mmin -10)"
check "Starts again after a reboot" systemctl is-enabled docker

echo
if [ $failed = 0 ]; then
  echo "ALL CHECKS PASSED: https://$first"
  if [[ $(setup_status) == *'"needs_first_admin":true'* ]]; then
    echo "Create your administrator at https://$first/#/login/admin"
    echo "The setup code it asks for: sudo sed -n 's/^BOOTSTRAP_SETUP_CODE=//p' $ENV_FILE"
  fi
else
  echo "SOME CHECKS FAILED. See: sudo scribbleit logs --tail 50"
  exit 1
fi
