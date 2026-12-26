#!/bin/bash
# First boot of a new server (given to EC2 as "user data"). Ubuntu 24.04.
# It prepares the machine only; the program arrives later as a bundle (see README.md).
set -eu
exec > /var/log/odyssey-bootstrap.log 2>&1
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin

# The server's public address changes once in its first minute (the fixed address is attached
# after it starts), which can cut a download in half: every download below is tried again.
try() {
  n=0
  until "$@"; do
    n=$((n + 1))
    if [ "$n" -ge 8 ]; then echo "gave up after $n tries: $*"; return 1; fi
    echo "failed (try $n), again in 15 s: $*"
    sleep 15
  done
}

# 1 GB of memory is tight for Postgres + Node + Docker: add swap so a spike slows down instead of killing.
if [ ! -f /swapfile ]; then
  fallocate -l 1G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo 'vm.swappiness=10' > /etc/sysctl.d/60-odyssey.conf
  sysctl -p /etc/sysctl.d/60-odyssey.conf
fi

export DEBIAN_FRONTEND=noninteractive
try apt-get -o DPkg::Lock::Timeout=300 update -y
try apt-get -o DPkg::Lock::Timeout=300 install -y docker.io docker-compose-v2 curl cron
systemctl enable --now docker
# For the nightly copy to S3 and for fetching a bundle.
snap wait system seed.loaded
try snap install aws-cli --classic

mkdir -p /opt/odyssey/backups
chmod 700 /opt/odyssey
date -u > /opt/odyssey/.bootstrapped
echo "bootstrap finished"
