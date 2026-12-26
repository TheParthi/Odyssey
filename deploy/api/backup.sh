#!/bin/sh
# Copy the whole database to a file, check the file, keep the newest 14 on this server, and send
# it to S3 if a bucket is set. Run by cron every night; safe to run by hand at any time.
# Any night without a good copy in both places ends with a line that says FAILED.
set -eu
# cron starts with a short PATH; the aws command lives in /snap/bin.
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin
# SSM Run Command starts a shell with no HOME, and docker looks for its settings there.
export HOME="${HOME:-/root}"

HERE=$(cd "$(dirname "$0")" && pwd)
HOME_DIR=/opt/odyssey
ENV_FILE=$HOME_DIR/.env
DIR=$HOME_DIR/backups
mkdir -p "$DIR"
umask 077

name="odyssey-$(date -u +%Y%m%d-%H%M%S).sql.gz"
tmp="$DIR/.$name.tmp"
doing="copying the database"
finish() {
  status=$?
  rm -f "$tmp"
  [ "$status" = "0" ] || echo "$(date -u) backup FAILED while $doing"
}
trap finish EXIT

docker compose -p odyssey --env-file "$ENV_FILE" -f "$HERE/docker-compose.yml" exec -T db pg_dump -U odyssey --no-owner odyssey | gzip > "$tmp"
# A dump that does not end properly is not a backup: this also catches pg_dump stopping half way.
doing="checking the copy"
gzip -t "$tmp"
gunzip -c "$tmp" | tail -n 5 | grep -q 'PostgreSQL database dump complete'
mv "$tmp" "$DIR/$name"
# Before the upload, so that a bucket that cannot be reached never fills this disk.
ls -1t "$DIR"/odyssey-*.sql.gz | tail -n +15 | xargs -r rm -f

bucket=$(grep '^BACKUP_BUCKET=' "$ENV_FILE" | cut -d= -f2- || true)
if [ -n "$bucket" ]; then
  doing="sending $name to s3://$bucket (the copy on this server is good)"
  aws s3 cp "$DIR/$name" "s3://$bucket/backups/$name" --only-show-errors
  echo "$(date -u) backup saved: $name ($(wc -c < "$DIR/$name") bytes), copied to s3://$bucket/backups/"
else
  echo "$(date -u) backup saved on this server only: $name ($(wc -c < "$DIR/$name") bytes)"
fi
