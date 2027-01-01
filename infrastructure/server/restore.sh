#!/usr/bin/env bash
# Puts a backup back. It replaces everything that is in ScribbleIT now.
#   sudo ./restore.sh /var/backups/scribbleit/scribbleit-20270102-203000.dump
set -euo pipefail
dump=${1:?Give the .dump file to restore}
[ -s "$dump" ] || { echo "No such backup: $dump" >&2; exit 1; }
uploads=${dump%.dump}.uploads.tar.gz
if [ "${2:-}" != --yes ]; then
  read -rp "This replaces the current ScribbleIT data with $(basename "$dump"). Type RESTORE to go on: " answer
  [ "$answer" = RESTORE ] || { echo "Nothing changed."; exit 1; }
fi
pg() { scribbleit exec -T postgres "$@"; }
pg pg_restore --list < "$dump" > /dev/null
scribbleit stop web worker backend
pg psql -q -v ON_ERROR_STOP=1 -U postgres_bootstrap -d postgres \
  -c 'DROP DATABASE IF EXISTS scribble_it WITH (FORCE)' -c 'CREATE DATABASE scribble_it' \
  -c 'GRANT CREATE ON DATABASE scribble_it TO scribble_migrator'
pg pg_restore -U postgres_bootstrap -d scribble_it --exit-on-error < "$dump"
scribbleit up -d --wait
if [ -s "$uploads" ]; then
  scribbleit exec -T backend tar -C /var/lib/scribble-it -xzf - < "$uploads"
fi
echo "Restored $(basename "$dump"). If this is a different server, also copy the matching .env file to /etc/scribbleit/scribbleit.env."
