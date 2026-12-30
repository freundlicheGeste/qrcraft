# QRCraft (qrc)

Kostenloser QR-Code-Generator für den Browser mit Logo, Farbverlauf, eigenen Formen und Export als PNG, SVG und PDF. Die Seite läuft vollständig auf dem Gerät, speichert Einstellungen nur lokal und lädt keine externen Ressourcen.

## Bauen

```bash
cd work/web-qrc
./preview-web.sh
```

`preview-web.sh` baut die Seite, legt sie in `docs/` ab und öffnet `docs/index.html` im Standardbrowser. Alternativ `./build-web.sh` ausführen und `outputs/website/index.html` selbst öffnen. Der Build legt den fertigen Stand in `outputs/website/` und für GitHub Pages in `docs/` ab.

## Veröffentlichen

Mit einem Klick: im Finder `QRCraft aktualisieren.command` doppelklicken. Das Script
baut die Seite, legt sie in `docs/` ab, committet, pusht und meldet das Ergebnis als
Mitteilung des Systems.

Ist der Stand bereits gebaut und geprüft, veröffentlicht ihn ohne Neubau:

```bash
work/web-qrc/deploy-web.sh
```

Das Script committet `docs/`, legt bei Bedarf das Repository `freundlicheGeste/qrcraft` an und richtet GitHub Pages auf `main /docs` ein.

Zieladresse: `https://freundlichegeste.github.io/qrcraft/`

## Aufbau

- `work/web-qrc/site/` – Quellcode der Website (HTML, CSS, JavaScript)
- `work/web-qrc/site/assets/js/payload.js` – Inhaltstypen, Eingabeprüfung und QR-Inhalte
- `work/web-qrc/site/assets/js/render.js` – QR-Darstellung als SVG und Canvas sowie PNG-, SVG- und PDF-Export
- `work/web-qrc/site/assets/js/app.js` – Oberfläche, Vorlagen, Logo, lokale Speicherung
- `info/Beschreibung.md` – vollständige Beschreibung und Bedienung
