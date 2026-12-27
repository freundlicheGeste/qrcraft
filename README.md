# QRGenerator (qrg)

Kostenloser QR-Code-Generator für den Browser mit Logo, Farbverlauf, eigenen Formen und Export als PNG, SVG und PDF. Die Seite läuft vollständig auf dem Gerät, speichert Einstellungen nur lokal und lädt keine externen Ressourcen.

## Bauen

```bash
cd work/web-qrg
./build-web.sh
open "../../outputs/website/index.html"
```

Der Build legt den fertigen Stand in `outputs/website/` und für GitHub Pages in `docs/` ab.

## Veröffentlichen

```bash
./deploy-web.sh
```

Das Script committet `docs/`, legt bei Bedarf das Repository `freundlicheGeste/qrgen` an und richtet GitHub Pages auf `main /docs` ein.

Zieladresse: `https://freundlichegeste.github.io/qrgen/`

## Aufbau

- `work/web-qrg/site/` – Quellcode der Website (HTML, CSS, JavaScript)
- `work/web-qrg/site/assets/js/payload.js` – Inhaltstypen, Eingabeprüfung und QR-Inhalte
- `work/web-qrg/site/assets/js/render.js` – QR-Darstellung als SVG und Canvas sowie PNG-, SVG- und PDF-Export
- `work/web-qrg/site/assets/js/app.js` – Oberfläche, Vorlagen, Logo, lokale Speicherung
- `info/Beschreibung.md` – vollständige Beschreibung und Bedienung
