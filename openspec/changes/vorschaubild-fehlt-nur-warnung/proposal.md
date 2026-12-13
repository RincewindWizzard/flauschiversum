## Why

Am 13.12. scheiterte das Produktiv-Deployment, obwohl nur ein einziges Foto fehlte: Der Publisher hatte `IMG_20160410_105223.jpg` aus dem Beitrag „Was man neben einer Challenge noch tut“ entfernt, im Frontmatter stand aber weiter `image: "IMG_20160410_105223.jpg"`. Die Spec `content-format` („Vorschaubild existiert nicht“) lässt den Build dann abbrechen (`src/content.rs`, der Post wird verworfen und der ganze Build gilt als fehlgeschlagen), und `flauschiversum deploy` überträgt bei Fehlern nichts. Ein veralteter Verweis auf ein Vorschaubild hält so die ganze Seite auf dem alten Stand, obwohl er nur ein Zierbild betrifft und der Publisher solche Verweise beim Löschen eines Fotos leicht hinterlässt.

## What Changes

- Nennt `image` eine Datei, die im Post-Verzeichnis nicht als Bild existiert, ist das nur noch eine **Warnung** (mit Post und Dateinamen). Der Post wird normal gebaut, ohne Vorschaubild.
- Alle anderen Frontmatter-Fehler (fehlender Titel oder Datum, ungültiges Datum, unbekanntes Schlagwort, …) bleiben Fehler und brechen den Build ab.
- Die Warnung erscheint wie andere Warnungen in der Ausgabe von `build`, `check` und `deploy`; sie bricht nichts ab.

## Capabilities

### New Capabilities

(keine)

### Modified Capabilities

- `content-format`: Anforderung „Frontmatter eines Posts“ und Szenario „Vorschaubild existiert nicht“.

## Impact

- `src/content.rs` (Prüfung von `image`: Warnung statt Fehler, `image` wird verworfen), Tests dazu in `src/content.rs`/`src/site.rs`; ein Schnappschuss ändert sich nicht.
- Der Inhaltsfehler vom 13.12. selbst ist bereits behoben (Verweis aus dem Beitrag entfernt).
- Keine Änderung an Vorlagen, Stylesheet, Deployment oder Workflows.
