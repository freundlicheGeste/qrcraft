#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$HERE/../.." && pwd)"
DOCS="$PROJECT_DIR/docs"
REPO="freundlicheGeste/qrcraft"

if [ ! -f "$DOCS/index.html" ]; then
  echo "docs/index.html fehlt – zuerst ./build-web.sh ausführen."
  exit 1
fi

echo "== QRCraft veröffentlichen =="
echo "Stand aus docs/: $(date -r "$DOCS/index.html" '+%d.%m.%Y %H:%M')"

cd "$PROJECT_DIR"
if [ ! -d .git ]; then
  git init -q -b main
fi

git add -A
if git diff --cached --quiet; then
  echo "Keine Änderungen zu veröffentlichen."
else
  if ! git config user.name >/dev/null 2>&1; then
    git config user.name "freundlicheGeste"
  fi
  if ! git config user.email >/dev/null 2>&1; then
    git config user.email "freundlicheGeste@users.noreply.github.com"
  fi
  git commit -q -m "QRCraft aktualisiert"
fi

if ! gh repo view "$REPO" >/dev/null 2>&1; then
  OWNER="${REPO%%/*}"
  ACTIVE="$(gh api user --jq .login 2>/dev/null || true)"
  if [ "$ACTIVE" = "$OWNER" ]; then
    echo "Repository $REPO wird angelegt."
    gh repo create "$REPO" --public \
      --description "QRCraft: QR-Codes mit Logo, Farben und eigenen Formen im Browser gestalten" \
      --source . --remote origin --push
  else
    echo "Das Repository $REPO ist nicht erreichbar."
    echo "Angemeldet ist '${ACTIVE:-niemand}', benötigt wird '$OWNER'."
    echo "Bitte einmal als $OWNER anmelden:"
    echo "  gh auth login"
    echo "  gh auth switch --user $OWNER"
    exit 1
  fi
fi

git remote get-url origin >/dev/null 2>&1 || \
  git remote add origin "https://github.com/$REPO.git"

git push -u origin main

if gh api "repos/$REPO/pages" >/dev/null 2>&1; then
  printf '{"source":{"branch":"main","path":"/docs"}}' | \
    gh api -X PUT "repos/$REPO/pages" --input - >/dev/null 2>&1 || true
else
  printf '{"source":{"branch":"main","path":"/docs"}}' | \
    gh api -X POST "repos/$REPO/pages" --input - >/dev/null 2>&1 || true
fi

echo "Fertig: https://freundlichegeste.github.io/qrcraft/"
