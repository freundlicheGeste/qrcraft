# QRCraft (qrc)

QRCraft ist ein kostenloser QR-Code-Generator für den Browser, der statische QR-Codes mit Logo, Farben, Farbverläufen und eigenen Formen erstellt. Er richtet sich an alle, die ohne Anmeldung und ohne Server schnell einen individuellen QR-Code für Web, Druck oder Visitenkarten brauchen. Die Seite bietet typabhängige Eingabefelder für vierzehn Inhaltstypen, eine Live-Vorschau und den Export als PNG, SVG oder PDF. Alle Berechnungen laufen vollständig im Browser, und Inhalte, Logo sowie Einstellungen werden nicht an einen Server übertragen. Gespeichert werden die Einstellungen ausschließlich lokal im Browser, damit sie beim nächsten Besuch erhalten bleiben.

## Funktionen

- **Inhaltstypen** – URL, Text, E-Mail, Telefon, SMS, WLAN, vCard, MeCard, Ort, Event, Facebook, X beziehungsweise Twitter, YouTube und Bitcoin, jeweils mit passenden Eingabefeldern und Eingabeprüfung.
- **Farben** – Einzelfarbe oder linearer beziehungsweise radialer Farbverlauf für den Vordergrund, eigene Farbe für die Eckelemente und freie Hintergrundfarbe.
- **Formen** – Körperform (Quadrate, abgerundet, Punkte, Rauten), Eckrahmen (Quadrate, abgerundet, Kreis) und Eckpunkt (Quadrate, abgerundet, Kreis, Raute).
- **Vorlagen** – acht Design-Vorlagen (Standard, Klassisch, Modern, Rund, Verlauf, Natur, Kräftig, Edel), die Farben und Formen gemeinsam setzen.
- **Logo** – Upload per Dateiauswahl oder Drag and Drop (PNG, JPG, GIF oder SVG, maximal 2 MB), Logogröße von 12 bis 32 Prozent und optionales Freistellen des Hintergrunds hinter dem Logo. Beim Hinzufügen wird eine niedrige Fehlerkorrektur automatisch auf H erhöht.
- **Fehlerkorrektur** – Stufen L, M, Q und H (7 bis 30 Prozent). Bei niedriger Stufe mit Logo erscheint ein Hinweis.
- **Kontrastanzeige** – bewertet das Verhältnis zwischen Vordergrund-, Eck- und Hintergrundfarbe und warnt bei zu geringem Kontrast oder hellem Code auf dunklem Grund.
- **Live-Vorschau** – zeigt den QR-Code als SVG mit Version, Modulanzahl und Bytegröße des Inhalts. Bei ungültigen Eingaben erscheint eine verständliche Meldung und die Download-Schaltflächen bleiben gesperrt.
- **Export** – PNG und SVG in 256, 512, 1024 oder 2048 Pixeln mit vollständigem Design und Logo. PDF als klassischer, einfarbiger Vektor-QR-Code ohne Logo und Farbverlauf.

## Bedienung

1. Inhaltstyp auswählen und die Felder unter „Inhalt“ ausfüllen.
2. Unter „Farben & Stil“ eine Vorlage wählen oder Farben, Verlauf, Formen und Fehlerkorrektur einzeln einstellen.
3. Unter „Logo“ optional ein Bild hinzufügen sowie Größe und Hintergrund festlegen.
4. In der Vorschau den Kontrast prüfen, die Exportgröße wählen und als PNG, SVG oder PDF herunterladen.

## Voraussetzungen

- Aktueller Browser mit JavaScript, SVG und Canvas.
- Keine Installation und kein Server erforderlich.

## Berechtigungen

Keine besonderen Berechtigungen nötig.

## Technik

- Reine statische Website aus HTML, CSS und JavaScript, ohne Framework und ohne externe Abhängigkeiten zur Laufzeit.
- QR-Matrix mit der eingebundenen Bibliothek qrcode-generator (MIT-Lizenz) in UTF-8. Die Module, Eckelemente, Farbverläufe und Logos werden als SVG und auf Canvas gezeichnet.
- PDF-Export durch einen eigenen Aufbau einer einseitigen Vektorgrafik ohne zusätzliche Bibliothek.
- Eingaben und Design bleiben lokal im Browser gespeichert.

## Hinweise

- Statische QR-Codes enthalten ihre Daten direkt und können nachträglich nicht geändert werden. Vor dem Druck mit einer Scanner-App prüfen.
- Ein Logo verdeckt einen Teil des Codes. Dafür eignet sich die Fehlerkorrektur Q oder H.

## Start & Bau

- Bauen: `work/web-qrc/build-web.sh`
- Ergebnis: `outputs/website/` mit `index.html` und den Dateien unter `assets/`

Für die Vorschau baut `preview-web.sh` die Seite und öffnet `docs/index.html` im Standardbrowser. `deploy-web.sh` veröffentlicht den vorhandenen `docs/`-Stand. Alternativ baut `QRCraft aktualisieren.command` im Projektordner die Seite und veröffentlicht sie in einem Schritt.
