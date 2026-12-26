#!/bin/sh
# Install or update the Odyssey API on this server. Run as root from an unpacked bundle:
#
#   sh install.sh
#
# The first run writes /opt/odyssey/.env (a new random database password, the server's own
# address) and starts everything. Later runs keep .env and the database, and only replace the
# program. To change a setting, pass it in front:  ADMIN_EMAILS=you@example.com sh install.sh
set -eu
# cron and some remote shells start with a short PATH; the aws command lives in /snap/bin.
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin
# SSM Run Command starts a shell with no HOME, and docker looks for its settings there.
export HOME="${HOME:-/root}"

HERE=$(cd "$(dirname "$0")" && pwd)
HOME_DIR=/opt/odyssey
ENV_FILE=$HOME_DIR/.env

[ "$(id -u)" = "0" ] || { echo "Run this as root (sudo sh install.sh)."; exit 1; }
[ -d "$HERE/app/dist" ] || { echo "No app/dist beside install.sh: unpack a bundle made by scripts/make-api-bundle.mjs."; exit 1; }
mkdir -p "$HOME_DIR/backups"
chmod 700 "$HOME_DIR"
umask 077

# One line of .env, changed in place or added. Values here never contain a '|' or a newline.
set_env() {
  key=$1
  value=$2
  case "$value" in *'|'*|*'
'*) echo "The value for $key has a character that is not allowed."; exit 1 ;; esac
  if grep -q "^$key=" "$ENV_FILE" 2>/dev/null; then
    sed -i "s|^$key=.*|$key=$value|" "$ENV_FILE"
  else
    echo "$key=$value" >> "$ENV_FILE"
  fi
}

public_ip() {
  token=$(curl -fsS -m 5 -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' 2>/dev/null) || return 1
  curl -fsS -m 5 -H "X-aws-ec2-metadata-token: $token" http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null
}

first=no
if [ ! -f "$ENV_FILE" ]; then
  first=yes
  echo "First install: writing $ENV_FILE"
  : > "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  set_env DB_PASSWORD "$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  if [ -z "${API_HOST:-}" ]; then
    ip=$(public_ip) || { echo "Could not read this server's public address. Run again with API_HOST=<address> in front."; rm -f "$ENV_FILE"; exit 1; }
    API_HOST="api-$(echo "$ip" | tr . -).sslip.io"
  fi
  set_env API_HOST "$API_HOST"
  set_env ADMIN_EMAILS "${ADMIN_EMAILS:-}"
  set_env ALLOWED_ORIGINS "${ALLOWED_ORIGINS:-https://odyssey-tech.pages.dev}"
  set_env BACKUP_BUCKET "${BACKUP_BUCKET:-}"
else
  # An update: only what was passed in changes. The database password is never touched.
  [ -n "${API_HOST:-}" ] && set_env API_HOST "$API_HOST"
  [ -n "${ADMIN_EMAILS:-}" ] && set_env ADMIN_EMAILS "$ADMIN_EMAILS"
  [ -n "${ALLOWED_ORIGINS:-}" ] && set_env ALLOWED_ORIGINS "$ALLOWED_ORIGINS"
  [ -n "${BACKUP_BUCKET:-}" ] && set_env BACKUP_BUCKET "$BACKUP_BUCKET"
fi

compose() { docker compose -p odyssey --env-file "$ENV_FILE" -f "$HERE/docker-compose.yml" --profile server "$@"; }

compose up -d --build --remove-orphans
# An update moves this folder into place under the same name, and Caddy would go on reading the
# old folder's Caddyfile: start it again so it reads this one.
[ "$first" = "yes" ] || compose up -d --force-recreate --no-deps caddy

echo "Waiting for the API to answer..."
n=0
until curl -fsS -m 5 http://127.0.0.1:8080/health >/dev/null 2>&1; do
  n=$((n + 1))
  if [ "$n" -ge 40 ]; then
    echo "The API did not answer after 2 minutes. Last lines of its log:"
    compose logs --tail 40 api || true
    exit 1
  fi
  sleep 3
done

# Nightly copy of the database at 20:15 UTC (01:45 in India).
cat > /etc/cron.d/odyssey-backup <<CRON
15 20 * * * root sh $HERE/backup.sh >> /var/log/odyssey-backup.log 2>&1
CRON
chmod 644 /etc/cron.d/odyssey-backup

docker image prune -f >/dev/null 2>&1 || true
host=$(grep '^API_HOST=' "$ENV_FILE" | cut -d= -f2-)
echo "Odyssey API is running: https://$host  (version: $(cat "$HERE/VERSION" 2>/dev/null || echo unknown))"
