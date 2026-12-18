## Why

Das Flauschiversum soll ein kleines Mitmach-Werkzeug bekommen: ein Bullshit-Bingo, das Besucherinnen und Besucher selbst anlegen und als PDF zum Ausdrucken herunterladen können. Weil die Seite statisch ausgeliefert wird, gibt es keinen Server, der etwas speichern könnte; alles muss im Browser passieren, ohne Persistenz auf dem Server und ohne teilbare Links.

## What Changes

- **Neue Seite `/bingo/`** (vom Generator erzeugt, kein Beitrag): ein Bingo-Editor im Browser.
- **Neuer Menüpunkt „Bingo“** als erster Punkt der Topbar-Navigation, vor „Beiträge“ („Nur Bingo“, nicht „Bullshit-Bingo“).
- **JavaScript-Bibliothek `assets/js/bingo.js`**, im Seitenkopf eingebunden: Sie findet jedes `<div class="bingo-feld">` und baut darin dynamisch, ohne Neuladen vom Server, den Editor und das Spielfeld auf.
- **Eingabe als Liste, nicht als Feld-für-Feld:** Nutzerinnen und Nutzer tragen mehrere Begriffe in eine Liste ein. Das Spielfeld wird daraus **zufällig befüllt**; jedes neue Spielfeld mischt neu (Schaltfläche „Neu mischen“).
- **Speichern im Browser (`localStorage`)**, pro Person und Gerät; kein Server, keine Links zum Teilen.
- **PDF-Download** des aktuellen Spielfelds zum Ausdrucken, vollständig im Browser erzeugt (keine Bibliothek von Drittanbietern).
- Ohne JavaScript zeigt die Seite einen Hinweis; der Rest der Seite bleibt nutzbar.

## Capabilities

### New Capabilities

- `bullshit-bingo`: Seite `/bingo/`, JavaScript-Bibliothek, Listeneingabe, zufällige Befüllung, lokale Speicherung, PDF-Export.

### Modified Capabilities

- `topbar`: Der Link „Bingo“ steht als erster in der Navigation.
- `url-scheme`: `/bingo/` ist ein reservierter Pfad.
- `site-layout`: Ausnahme von „Inhalte ohne JavaScript nutzbar“ für die Bingo-Funktion.

## Impact

- `assets/js/bingo.js` (neu), Stylesheet (`style/…`, neue Regeln für Raster und Druck), `templates/bingo.html` (neu), `templates/layout.html` (Menüpunkt), `src/config.rs` (`RESERVED_PATHS`), `src/render.rs`/`src/site.rs` (Seite erzeugen, Skript-URL mit Hash), Tests (Rust-Snapshots, Browser-Tests mit Playwright für Mischen, Speichern, PDF).
- Keine neuen Abhängigkeiten, keine Serveränderung, keine Persistenz auf dem Server.
