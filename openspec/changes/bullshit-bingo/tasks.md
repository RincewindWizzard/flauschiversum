## 1. Seite, Menü, Pfad

- [ ] 1.1 `src/config.rs`: `bingo` in `RESERVED_PATHS`; `templates/bingo.html` mit `<div class="bingo-feld">` und `<noscript>`-Hinweis; Seite `/bingo/` in `src/render.rs`/`src/site.rs` erzeugen, Skript-URL mit Hash; prüfen: `cargo build` ohne Warnungen
- [ ] 1.2 `templates/layout.html`: „Bingo“ als erster Punkt der Hauptnavigation; prüfen: erscheint auf allen Seiten vor „Beiträge“

## 2. Bibliothek `assets/js/bingo.js`

- [ ] 2.1 Initialisierung aller `.bingo-feld`-Elemente; Titel, Rastergröße, Begriffsliste (hinzufügen, entfernen, mehrzeilig einfügen)
- [ ] 2.2 Zufällige Befüllung mit `crypto.getRandomValues`, „Neu mischen“, Sperre und Meldung bei zu wenigen Begriffen
- [ ] 2.3 Speichern und Laden über `localStorage` (Fehler abfangen, Meldung)
- [ ] 2.4 PDF-Erzeugung im Browser und Download (A4, Titel, Raster, WinAnsi, Warnung vor nicht darstellbaren Zeichen)

## 3. Gestaltung

- [ ] 3.1 Stylesheet: Raster, Liste, Schaltflächen, Hell/Dunkel, 360 px ohne waagerechtes Scrollen

## 4. Tests und Spec

- [ ] 4.1 Rust-Tests und Snapshot (Seite, Menü, Skript nur auf `/bingo/`, reservierter Pfad); prüfen: `cargo test --release -- --include-ignored` grün
- [ ] 4.2 Browser-Tests in `tests/browser/` (Befüllen, Mischen, Speichern/Laden, PDF-Kopf, schmales Display); prüfen: alle grün
- [ ] 4.3 Delta-Specs gegen die Umsetzung prüfen

## Workflow follow-up

- Nach Freigabe `/opsx:archive bullshit-bingo` und danach den Git-Tag `changes/<Archivordner-Name>` setzen.
