# QRGenerator (qrg)

QRGenerator ist ein kostenloser QR-Code-Generator für den Browser, der statische QR-Codes mit Logo, Farben, Farbverläufen und eigenen Formen erstellt. Er richtet sich an alle, die ohne Anmeldung und ohne Server schnell einen individuellen QR-Code für Web, Druck oder Visitenkarten brauchen. Die Seite bietet typabhängige Eingabefelder für vierzehn Inhaltstypen, eine Live-Vorschau und den Export als PNG, SVG oder PDF. Alle Berechnungen laufen vollständig im Browser; Inhalte, Logo und Einstellungen werden nicht an einen Server übertragen. Gespeichert werden die Einstellungen ausschließlich lokal im Browser, damit sie beim nächsten Besuch erhalten bleiben.

## Funktionen

- **Inhaltstypen** – URL, Text, E-Mail, Telefon, SMS, WLAN, vCard, MeCard, Ort, Event, Facebook, X beziehungsweise Twitter, YouTube und Bitcoin, jeweils mit passenden Eingabefeldern und Eingabeprüfung.
- **Farben** – Einzelfarbe oder linearer beziehungsweise radialer Farbverlauf für den Vordergrund, eigene Farbe für die Eckelemente und freie Hintergrundfarbe.
- **Formen** – Körperform (Quadrate, abgerundet, Punkte, Rauten), Eckrahmen (Quadrate, abgerundet, Kreis) und Eckpunkt (Quadrate, abgerundet, Kreis, Raute).
- **Vorlagen** – acht Design-Vorlagen (Standard, Klassisch, Modern, Rund, Verlauf, Natur, Kräftig, Edel), die Farben und Formen gemeinsam setzen.
- **Logo** – Upload per Dateiauswahl oder Drag and Drop (PNG, JPG, GIF oder SVG, maximal 2 MB), Logogröße von 12 bis 32 Prozent und optionales Freistellen des Hintergrunds hinter dem Logo; beim Hinzufügen wird eine niedrige Fehlerkorrektur automatisch auf H erhöht.
- **Fehlerkorrektur** – Stufen L, M, Q und H (7 bis 30 Prozent); bei niedriger Stufe mit Logo erscheint ein Hinweis.
- **Kontrastanzeige** – bewertet das Verhältnis zwischen Vordergrund-, Eck- und Hintergrundfarbe und warnt bei zu geringem Kontrast oder hellem Code auf dunklem Grund.
- **Live-Vorschau** – zeigt den QR-Code als SVG mit Version, Modulanzahl und Bytegröße des Inhalts; bei ungültigen Eingaben erscheint eine verständliche Meldung und die Download-Schaltflächen bleiben gesperrt.
- **Export** – PNG und SVG in 256, 512, 1024 oder 2048 Pixeln mit vollständigem Design und Logo; PDF als klassischer, einfarbiger Vektor-QR-Code ohne Logo und Farbverlauf.
- **Lokale Speicherung** – alle Eingaben, Design-Einstellungen und das Logo werden im localStorage des Browsers gesichert; „Alles zurücksetzen“ im Kopfbereich löscht sie.

## Bedienung

1. Inhaltstyp auswählen und die Felder unter „Inhalt“ ausfüllen.
2. Unter „Farben & Stil“ eine Vorlage wählen oder Farben, Verlauf, Formen und Fehlerkorrektur einzeln einstellen.
3. Unter „Logo“ optional ein Bild hinzufügen, Größe und Hintergrund festlegen.
4. In der Vorschau Kontrast prüfen, Exportgröße wählen und als PNG, SVG oder PDF herunterladen.

## Voraussetzungen

- Aktueller Browser mit JavaScript, SVG und Canvas (Firefox, Safari, Chrome oder Edge)
- Keine Installation und kein Server erforderlich; die Seite ist für GitHub Pages geeignet

## Berechtigungen

Keine besonderen Berechtigungen nötig.

## Technik

- Reine statische Website aus HTML, CSS und JavaScript, ohne Build-Werkzeuge und ohne externe Abhängigkeiten zur Laufzeit.
- QR-Matrix mit der eingebundenen Bibliothek qrcode-generator (MIT-Lizenz) in UTF-8; eigene Darstellung der Module, Eckelemente, Farbverläufe und Logos als SVG und auf Canvas.
- PDF-Export durch eigenen Aufbau einer einseitigen Vektorgrafik ohne zusätzliche Bibliothek.
- Bundle: `site/index.html`, `site/assets/css/style.css`, `site/assets/js/qrcode.js`, `site/assets/js/payload.js`, `site/assets/js/render.js`, `site/assets/js/app.js`.
- Lokale Speicherung unter dem localStorage-Schlüssel `qrg-state-v1`.

## Hinweise

- Statische QR-Codes enthalten ihre Daten direkt und können nachträglich nicht geändert werden; vor dem Druck mit einer Scanner-App prüfen.
- Ein Logo verdeckt einen Teil des Codes; dafür eignet sich die Fehlerkorrektur Q oder H.
- Der PDF-Export enthält keinen Farbverlauf, kein Logo und keine eigenen Formen; dafür PNG oder SVG verwenden.
- Die Seite lädt keine externen Schriftarten, Skripte oder Analyse-Werkzeuge.

## Start & Bau

```bash
cd work/web-qrg
./build-web.sh
open "../../outputs/website/index.html"
```

Ergebnis: `outputs/website/` mit `index.html` und den Dateien unter `assets/`.
