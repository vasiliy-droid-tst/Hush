#!/bin/sh
# tools/pass.sh: a new link that lets ONE device on the home network play the maps of data/private; the device before it loses its pass
cd "$(dirname "$0")/.."; umask 077; c=$(python3 -c "import secrets; print(''.join(secrets.choice('abcdefghjkmnpqrstuvwxyz') for _ in range(9)))"); printf 'code %s' "$c" > private-pass.txt; chmod 600 private-pass.txt; echo "http://$(hostname -I | cut -d' ' -f1):8610/own/$c"
