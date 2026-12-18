## 1. Seite, Menü, Pfad, Begriffsliste

- [x] 1.1 `src/config.rs`: `bingo` in `RESERVED_PATHS`; `templates/bingo.html` mit `<div class="bingo-feld">` und `<noscript>`-Hinweis; Seite `/bingo/` erzeugen, Skript-URL mit Hash; prüfen: `cargo build` ohne Warnungen
- [x] 1.2 `templates/layout.html`: „Bingo“ als letzter Punkt der Hauptnavigation (Desktop und Hamburger); prüfen: erscheint auf allen Seiten nach „Tipps und Tricks“
- [x] 1.3 `content/bingo.yaml` (Starterliste von Ermeline/Platzhalter) und Laden in `src/content.rs`: leere/doppelte Einträge entfernen und melden, Warnung bei weniger als 25 Einträgen oder fehlender Datei (nie Fehler); Einbettung als JSON in `/bingo/`; keine Längen- oder Mengenbeschränkung für Ermelines Begriffe

## 2. Bibliothek `assets/js/bingo.js`

- [x] 2.1 Initialisierung aller `.bingo-feld`-Elemente; Titel, Größe 4×4/5×5, Moduswahl, Zustand je Modus getrennt
- [x] 2.2 Modus „Selbst gemacht“: Liste (höchstens 50 Einträge) mit Hinzufügen, Bearbeiten, Löschen, mehrzeiligem Einfügen, Markierung „dabei“; Meldungen bei Obergrenze und zu wenigen Einträgen, Sperre bei zu wenigen
- [x] 2.3 Modus „Bullshit-Bingo“: Auswahl aus der Ermeline-Liste, Auffüllen mit Zufall aus dem Rest, Meldung bei zu viel Auswahl
- [x] 2.4 Gemeinsame Ziehfunktion für beide Modi (feste Begriffe zuerst, Rest zufällig), Zufällige Befüllung mit `crypto.getRandomValues`, „Neu mischen“, Größenwechsel ohne Verlust, nie ein leeres Feld
- [x] 2.5 Abhaken: Felder als Knöpfe mit `aria-pressed`, Haken in `abgehakt[]`, Zurücksetzen bei Mischen/Größenwechsel/Schaltfläche, Erkennung von Reihe, Spalte und Diagonalen mit Meldung „Bingo!" samt überraschtem Flauschi; Haken nicht im PDF
- [x] 2.6 Speichern und Laden über `localStorage` (Fehler abfangen, Meldung, veraltete Auswahlen verwerfen; Haken sofort mitsamt Raster speichern)
- [x] 2.7 PDF-Erzeugung im Browser und Download: A4, Kopf im Seitendesign (Titel „Flauschiversum-BINGO“ in Lobster und Flauschi normal als Canvas-JPEG), Raster mit Times-Roman und Umbruch/Schrumpfen, Farben des hellen Schemas, Warnung vor nicht darstellbaren Zeichen
- [x] 2.8 Länge: höchstens 150 Zeichen je Begriff (Eingabe begrenzen, Zähler, Kürzen beim Einfügen mit Meldung), Titel höchstens 60

## 3. Gestaltung

- [x] 3.1 Stylesheet: Raster, Haken-Darstellung (Symbol, nicht nur Farbe), Listen, Schaltflächen, Hell/Dunkel, 360 px ohne waagerechtes Scrollen

## 4. Tests und Spec

- [x] 4.1 Rust-Tests und Snapshot (Seite, Menüreihenfolge, Skript nur auf `/bingo/`, reservierter Pfad, `bingo.yaml`); prüfen: `cargo test --release -- --include-ignored` grün
- [x] 4.2 Browser-Tests in `tests/browser/` (beide Modi, Größenwechsel, Bearbeiten/Löschen, Speichern/Laden, PDF-Kopf, schmales Display); prüfen: alle grün
- [x] 4.3 Delta-Specs gegen die Umsetzung prüfen

## Workflow follow-up

- Nach Freigabe `/opsx:archive bullshit-bingo` und danach den Git-Tag `changes/<Archivordner-Name>` setzen.
