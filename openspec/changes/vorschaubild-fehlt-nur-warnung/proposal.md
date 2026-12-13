## Why

Am 13.12. scheiterte das Produktiv-Deployment, obwohl nur ein einziges Foto fehlte: Der Publisher hatte `IMG_20160410_105223.jpg` aus dem Beitrag „Was man neben einer Challenge noch tut“ entfernt, im Frontmatter stand aber weiter `image: "IMG_20160410_105223.jpg"`. Der Build brach ab, und `flauschiversum deploy` überträgt bei Fehlern nichts: Die ganze Seite blieb auf dem alten Stand. Grundsatz des Blogs: **Im Zweifel wird immer publiziert.** Fehler in alten Beiträgen von vor Jahren sind kein Buildhindernis; sie sollen als Warnung sichtbar sein, aber nichts aufhalten.

## What Changes

- Probleme in einzelnen Inhalten werden **Warnungen** (mit Datei, Feld und Folge) statt Fehler, und der Build läuft weiter. Dabei bleibt so viel wie möglich erhalten:
  - `image` nennt eine fehlende Datei → Post ohne Vorschaubild.
  - Unbekanntes Schlagwort → Schlagwort entfällt, Post bleibt.
  - Ungültiger `permalink` → Standard-URL.
  - Fehlender `title` → Verzeichnisname als Titel.
  - Fehlendes/ungültiges `date`, unlesbares oder ungültiges Frontmatter, Einzelseite ohne Titel → dieser eine Inhalt wird übersprungen, alles andere erscheint.
  - Doppelte oder reservierte URL → der zweite Post bzw. die betroffene Seite wird übersprungen.
  - Medium nicht verarbeitbar → das Medium entfällt.
  - Fehlerhafte Einträge in `redirects.yaml` (Format, Selbstverweis, belegte Adresse, fehlendes Ziel) → Eintrag wird ignoriert.
- **Weiter Fehler** (Build bricht ab) bleiben nur Probleme, die die ganze Seite betreffen: kaputte `content/tags.yaml`, nicht verwendbare Schlagwort-Adressen, fehlendes `content/posts/`, ungültige Basis-URL und Ähnliches.
- Warnungen erscheinen in `build`, `check`, `serve` und `deploy`, nichts davon bricht ab.

## Capabilities

### New Capabilities

(keine)

### Modified Capabilities

- `content-format`: „Frontmatter eines Posts“.
- `build`: „Inhalte prüfen“, „Weiterleitungen prüfen und erzeugen“, „Schlagworte prüfen“.
- `url-scheme`: „Live-URLs sind maßgeblich“ (doppelte URL), „Reservierte Pfade“.
- `production-deployment`, `staging-deployment`: Szenarien, die einen Abbruch durch Inhaltsfehler beschreiben.

## Impact

- `src/content.rs`, `src/site.rs`, `src/media/mod.rs` (Fehler → Warnung mit Rückfall), Tests dazu; vorhandene Tests, die Fehler erwarten, werden angepasst.
- Keine Änderung an Vorlagen, Stylesheet, Workflows. Der Inhaltsfehler vom 13.12. ist bereits behoben (Verweis entfernt).
