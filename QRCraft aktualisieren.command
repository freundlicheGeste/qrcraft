#!/usr/bin/env bash
set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE" || exit 1

notify() {
  osascript -e "display notification \"$1\" with title \"QRCraft\"${2:+ sound name \"$2\"}" >/dev/null 2>&1 || true
}

echo "== QRCraft – aktualisieren und veröffentlichen =="
echo

if ./work/web-qrc/build-web.sh && ./work/web-qrc/deploy-web.sh; then
  echo
  echo "Fertig."
  notify "QRCraft ist veröffentlicht."
  sleep 2
else
  echo
  echo "Abgebrochen – die Seite wurde nicht veröffentlicht."
  notify "Veröffentlichung fehlgeschlagen." Basso
  echo "Taste drücken zum Schließen."
  read -r -n 1 -s
fi
