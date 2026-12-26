#!/bin/sh
# Put a backup back. EVERYTHING on the server is replaced by it. Devices that still hold newer
# work send it again the next time they are used.
#
#   sh restore.sh /opt/odyssey/backups/odyssey-20270101-201500.sql.gz --yes
#
# It first takes a fresh backup of what is there now, so the step can itself be undone. If that is
# impossible because the database is damaged, add --without-backup.
set -eu
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin
# SSM Run Command starts a shell with no HOME, and docker looks for its settings there.
export HOME="${HOME:-/root}"

HERE=$(cd "$(dirname "$0")" && pwd)
ENV_FILE=/opt/odyssey/.env
file=${1:-}
[ -n "$file" ] && [ -f "$file" ] || { echo "Name the backup file to restore."; exit 1; }
yes=no
copy=yes
shift
for a in "$@"; do
  case "$a" in
    --yes) yes=yes ;;
    --without-backup) copy=no ;;
    *) echo "Unknown option: $a"; exit 1 ;;
  esac
done
[ "$yes" = "yes" ] || { echo "This replaces the live database with $file. Add --yes to go ahead."; exit 1; }
gzip -t "$file"
gunzip -c "$file" | tail -n 5 | grep -q 'PostgreSQL database dump complete' || { echo "$file is not a complete backup. Nothing was changed."; exit 1; }

compose() { docker compose -p odyssey --env-file "$ENV_FILE" -f "$HERE/docker-compose.yml" --profile server "$@"; }

echo "Stopping the API, so that nothing is saved in between..."
finish() {
  status=$?
  [ "$status" = "0" ] || echo "Restore FAILED: the database is as it was before. Starting the API again."
  compose start api
}
trap finish EXIT
compose stop api
if [ "$copy" = "yes" ]; then
  echo "Saving what is there now first..."
  sh "$HERE/backup.sh"
fi
echo "Restoring $file ..."
# All in one transaction: if any line fails, nothing has changed. Removing the epoch tells every
# device that version numbers have gone back (see epoch() in apps/api/src/app.ts).
{
  echo 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
  gunzip -c "$file"
  echo "DELETE FROM public.meta WHERE name = 'epoch';"
} | compose exec -T db psql --single-transaction -v ON_ERROR_STOP=1 -q -o /dev/null -U odyssey -d odyssey
echo "Restored. Check: curl -s http://127.0.0.1:8080/health"
