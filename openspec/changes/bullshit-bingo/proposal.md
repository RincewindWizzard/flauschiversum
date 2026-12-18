## Why

Das Flauschiversum soll ein kleines Mitmach-Werkzeug bekommen: ein Bullshit-Bingo, das Besucherinnen und Besucher selbst anlegen und als PDF zum Ausdrucken herunterladen können. Weil die Seite statisch ausgeliefert wird, gibt es keinen Server, der etwas speichern könnte; alles muss im Browser passieren, ohne Persistenz auf dem Server und ohne teilbare Links.

## What Changes

- **Neue Seite `/bingo/`** (vom Generator erzeugt, kein Beitrag): ein Bingo-Editor im Browser.
- **Neuer Menüpunkt „Bingo“** als **letzter** Punkt der Navigation, nach „Tipps und Tricks“ (am Handy ganz unten im Hamburger-Menü). Der Text lautet nur „Bingo“.
- **JavaScript-Bibliothek `assets/js/bingo.js`**, im Seitenkopf eingebunden: Sie findet jedes `<div class="bingo-feld">` und baut darin dynamisch, ohne Neuladen vom Server, den Editor und das Spielfeld auf.
- **Wählbare Feldgröße 4×4 oder 5×5.** Ein Wechsel verwirft keine Einträge oder Auswahlen. Kein Feld bleibt frei.
- **Zwei Modi**, zwischen denen man wählt:
  1. **„Selbst gemacht“:** Die Nutzerin pflegt eine Liste eigener Begriffe (mindestens so viele wie Felder, höchstens 50), einzeln editierbar und löschbar. Einträge lassen sich als „dabei“ markieren und kommen dann sicher ins Bingo; der Rest wird zufällig aus der Liste gezogen. Mit 40 Einträgen entstehen so immer wieder neue Varianten.
  2. **„Bullshit-Bingo“:** Ermeline stellt eine Begriffsliste bereit (`content/bingo.yaml`); die Nutzerin wählt daraus aus, was ins Bingo soll. Fehlen Auswahlen oder wurde nichts gewählt, wird der Rest zufällig aus der übrigen Liste aufgefüllt.
- **Abhaken am Bildschirm:** Felder lassen sich per Klick abhaken und wieder zurücknehmen; die Seite meldet „Bingo!“ (mit dem überraschten Flauschi) bei voller Reihe, Spalte oder Diagonale; Haken werden sofort gespeichert. Sie liegen nur im Browser und stehen nicht im PDF.
- Jedes **„Neu mischen“** ordnet neu an und zieht zufällige Felder neu; nichts ist vorbefüllt.
- **Speichern im Browser (`localStorage`)**, pro Person und Gerät; kein Server, keine Links zum Teilen.
- **PDF-Download** des aktuellen Spielfelds zum Ausdrucken, vollständig im Browser mit eigenem kleinem PDF-Schreiber erzeugt (keine Bibliothek von Drittanbietern), im Design der Webseite: Flauschi (normal), Titel „Flauschiversum-BINGO“ in Lobster, Farben des hellen Schemas.
- **Länge der Einträge** der Nutzer höchstens 150 Zeichen; Ermelines Begriffe in `content/bingo.yaml` sind unbeschränkt (Länge und Anzahl).
- Ohne JavaScript zeigt die Seite einen Hinweis; der Rest der Seite bleibt nutzbar.

## Capabilities

### New Capabilities

- `bullshit-bingo`: Seite `/bingo/`, JavaScript-Bibliothek, Größen, zwei Modi, zufällige Befüllung, lokale Speicherung, PDF-Export.

### Modified Capabilities

- `content-format`: neue Anforderung „Begriffe des Bullshit-Bingos“ (`content/bingo.yaml`).
- `topbar`: Der Link „Bingo“ steht als letzter in der Navigation (Desktop und Hamburger-Menü).
- `url-scheme`: `/bingo/` ist ein reservierter Pfad.
- `site-layout`: Ausnahme von „Inhalte ohne JavaScript nutzbar“ für die Bingo-Funktion.

## Impact

- `content/bingo.yaml` (neu, von Ermeline gepflegt, Laden in `src/content.rs`), `assets/js/bingo.js` (neu), Stylesheet (`style/…`, neue Regeln für Raster und Druck), `templates/bingo.html` (neu), `templates/layout.html` (Menüpunkt), `src/config.rs` (`RESERVED_PATHS`), `src/render.rs`/`src/site.rs` (Seite erzeugen, Skript-URL mit Hash), Tests (Rust-Snapshots, Browser-Tests mit Playwright für Mischen, Speichern, PDF).
- Keine neuen Abhängigkeiten, keine Serveränderung, keine Persistenz auf dem Server.
