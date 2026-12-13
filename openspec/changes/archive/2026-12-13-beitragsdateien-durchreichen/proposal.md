## Why

Im Beitrag „kammgewebte-regenboegen“ verlinkt der Text `[hier](2026-11-25_Webkamm.blend)` eine Blender-Datei aus dem Post-Verzeichnis. Der Build kennt dort nur Bilder, GIFs, `.mp4` und `.webm`; alles andere wird ignoriert (Spec `content-format`: „Begleitdateien … werden nicht veröffentlicht“). Die Datei ginge also nicht live, der Link führte ins Leere. Das Blog soll beliebige Dateien eines Beitrags (3D-Druckvorlagen, PDFs, Archive …) anbieten können, ohne dass dafür jedes Format einzeln freigeschaltet werden muss.

## What Changes

- Alle Dateien im Post-Verzeichnis, die nicht schon durch eine andere Regel Teil des Blogs sind (Bilder, Animationen, Videos, `index.md`), werden **unverändert veröffentlicht** und sind unter `<Post-URL><Dateiname>` erreichbar, sodass relative Links im Markdown (`[hier](Datei.blend)`) funktionieren.
- Ausgenommen sind versteckte Dateien (Name beginnt mit `.`, z. B. `.DS_Store`) und Unterverzeichnisse.
- **BREAKING (nur Inhalt):** Begleitdateien wie `.xcf`, `.xmp` oder `.html`, die bisher ignoriert wurden, werden jetzt ebenfalls veröffentlicht, wenn sie im Post-Verzeichnis liegen.
- Dateien über 20 MB lösen wie bei Videos eine Warnung aus (kein Abbruch).
- Ein relativer Link auf eine Datei, die es nicht gibt, bleibt eine Warnung wie bisher.

## Capabilities

### New Capabilities

(keine)

### Modified Capabilities

- `content-format`: „Bilder eines Posts“ (Begleitdateien) und ein neuer Abschnitt für Beitragsdateien; Szenario „Nicht unterstützte Datei“.

## Impact

- `src/content.rs` (`classify`, neue `MediaKind::File`), `src/media/mod.rs` (Datei unverändert in die Ausgabe), `src/markdown.rs`/`src/site.rs` nur, falls Linkprüfung oder Medienlisten die neue Art kennen müssen; Tests dazu.
- Keine Änderung an Vorlagen, Stylesheet, Deployment. Der Server bekommt die Dateien über die normale Übertragung (Spec `production-deployment`).
