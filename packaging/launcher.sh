#!/bin/sh
# Settings are stored in ./settings.json (see README), so run from a writable per-user directory.
here="$(dirname "$(readlink -f "$0")")"
data="${XDG_DATA_HOME:-$HOME/.local/share}/surface-keyboard-always-on"
mkdir -p "$data" && cd "$data" || exit 1
exec "$here/surface-keyboard-always-on" "$@"
