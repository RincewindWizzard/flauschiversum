# Proposal

## Why

Auf dem Server tragen alle ausgelieferten Dateien die Änderungszeit 1970, weil `flauschiversum deploy` beim Verpacken `mtime = 0` setzt (`src/deploy.rs`). nginx leitet daraus `Last-Modified: 1970` und einen `ETag` ab, der nur noch von der Dateigröße abhängt. Weil die Seite kein `Cache-Control` sendet, behalten Browser eine einmal geladene Seite sehr lange (heuristische Frische bei sehr altem `Last-Modified`): Nach der Veröffentlichung von „TARDIS-Barett“ zeigte ein Browser die alte Startseite weiter, obwohl der Server die neue ausliefert. Dateizeiten sollen etwas bedeuten.

## What Changes

- Die HTML-Seite eines Beitrags bekommt als Dateizeit das Datum (mit Uhrzeit, sonst Mitternacht in `Europe/Berlin`) aus dem Frontmatter.
- Die Varianten eines Bildes (200, 700, 1000 Pixel Breite) bekommen die Aufnahmezeit aus dem EXIF des Originals (`DateTimeOriginal`, sonst `DateTimeDigitized`, sonst `DateTime`; mit `OffsetTimeOriginal`, sonst `Europe/Berlin`). Ohne lesbare EXIF-Zeit gilt das Datum des Beitrags. Animationen und Videos bekommen das Datum des Beitrags.
- Alle anderen Dateien (Startseite, Listen, Themenseiten, Feeds, `style.css`, Skripte, Schriften) behalten die Zeit der letzten Änderung: Der Build schreibt eine Datei nur neu, wenn sich ihr Inhalt ändert, dann ist ihre Dateizeit der Zeitpunkt dieser Änderung.
- `flauschiversum deploy` überträgt die Dateizeiten, statt sie auf 0 zu setzen. Bereits ausgelieferte, unveränderte Dateien behalten ihre Zeit 1970, bis sie sich ändern oder einmal `deploy --full` läuft.
- Das Lesen des EXIF-Datums braucht die Bibliothek `kamadak-exif` als normale Abhängigkeit (bisher nur für Tests).

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `build`: neue Anforderung „Dateizeiten der Ausgabe“.
- `production-deployment`: neue Anforderung „Dateizeiten übertragen“.

## Impact

- `src/output.rs` (Zeiten pro Ausgabe, setzen nach dem Schreiben), `src/media/mod.rs` (EXIF-Zeit lesen), `src/site.rs` (Zeiten für Beitrags-HTML), `src/deploy.rs` (Zeit im tar-Header).
- `Cargo.toml`/`Cargo.lock`: `kamadak-exif` unter `[dependencies]`.
- `README.md`: Abschnitt zu Dateizeiten und Caching.
- Ungeändert: Inhalte der erzeugten Dateien, URLs, das Manifest (Hashes), die Übertragung nur des Geänderten.
- Nicht Teil der Änderung: `Cache-Control` im Webserver (nginx-Konfiguration, nicht im Repository) wird in der README empfohlen.
