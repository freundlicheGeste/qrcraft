#!/usr/bin/env bash
set -euo pipefail

VERSION="0.0.4"

HERE="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$HERE/../.." && pwd)"
SITE="$HERE/site"
OUT="$PROJECT_DIR/outputs/website"
DOCS="$PROJECT_DIR/docs"
HIST="$PROJECT_DIR/info/Versionshistorie.md"
ICON="$PROJECT_DIR/resources/qrc_icon.png"
ICON_DST="$SITE/assets/img/icon.png"

echo "== QRCraft – Build $VERSION =="

if [ -f "$HIST" ]; then
  TOP="$(awk -F'|' 'NR>2 && $2 ~ /[0-9]/ {gsub(/^[ \t]+|[ \t]+$/,"",$2); print $2; exit}' "$HIST")"
  if [ "${TOP:-}" != "$VERSION" ]; then
    echo "WARNUNG: oberste Zeile der Versionshistorie nennt '${TOP:-leer}', Build ist '$VERSION'."
  else
    echo "Version konsistent mit Versionshistorie: $VERSION"
  fi
else
  echo "HINWEIS: Versionshistorie.md fehlt."
fi

if [ -f "$ICON" ] && { [ ! -f "$ICON_DST" ] || [ "$ICON" -nt "$ICON_DST" ]; }; then
  mkdir -p "$(dirname "$ICON_DST")"
  cp "$ICON" "$ICON_DST"
  echo "Icon aus resources/ aktualisiert."
fi

if ! grep -Fq "QRCraft · Version $VERSION" "$SITE/index.html"; then
  echo "FEHLER: Footer-Version in index.html passt nicht zu $VERSION."
  exit 1
fi

rm -rf "$OUT"
mkdir -p "$OUT"
cp -R "$SITE"/. "$OUT"/
touch "$OUT/.nojekyll"

if command -v node >/dev/null 2>&1; then
  for script in "$OUT"/assets/js/*.js; do
    node --check "$script"
  done
  echo "JavaScript-Syntax geprüft."
fi

mkdir -p "$DOCS"
rsync -a --delete "$OUT"/ "$DOCS"/
touch "$DOCS/.nojekyll"

pages="$(find "$OUT" -maxdepth 1 -name '*.html' | wc -l | tr -d ' ')"
echo "Seiten: $pages HTML-Dateien"
echo "Fertig: outputs/website/"
echo "GitHub Pages: docs/"
echo "Vorschau: open \"$OUT/index.html\""
echo "Öffnen: ./preview-web.sh"
