#!/usr/bin/env bash
# Writes one backup: the database, the uploaded files and the settings (they hold the keys that
# the database needs). Keeps 14 days.
set -euo pipefail
umask 077
BACKUP_DIR=/var/backups/scribbleit
KEEP_DAYS=14
stamp=$(date -u +%Y%m%d-%H%M%S)
base=$BACKUP_DIR/scribbleit-$stamp
trap 'rm -f "$base".*.part' EXIT

scribbleit exec -T postgres pg_dump -U postgres_bootstrap -Fc scribble_it > "$base.dump.part"
# A dump that pg_restore can't list, or without the users table, is no backup.
contents=$(scribbleit exec -T postgres pg_restore --list < "$base.dump.part")
[[ $contents == *'TABLE DATA public users '* ]] || { echo "The new backup is not readable, so it was not kept." >&2; exit 1; }
scribbleit exec -T backend tar -C /var/lib/scribble-it -czf - uploads > "$base.uploads.tar.gz.part"
cp /etc/scribbleit/scribbleit.env "$base.env.part"
for part in "$base".*.part; do mv "$part" "${part%.part}"; done

find "$BACKUP_DIR" -name 'scribbleit-*' -type f -mtime +$KEEP_DAYS -delete
echo "Backup written: $base.dump ($(du -h "$base.dump" | cut -f1))"
