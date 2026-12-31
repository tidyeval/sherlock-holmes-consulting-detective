#!/bin/sh
# Startet das Spiel im Browser. Beenden: dieses Fenster schließen oder Strg+C.
cd "$(dirname "$0")" || exit 1
PORT=8790
(sleep 1; open "http://127.0.0.1:$PORT/") &
exec python3 -m http.server "$PORT" --bind 127.0.0.1
