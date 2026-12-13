## 1. Bestandsaufnahme

- [ ] 1.1 Alle Dateien in `content/posts/*/` auflisten, die nach der Änderung erstmals veröffentlicht würden (nach Endung gezählt, mit Größen); prüfen: Liste ist dem Nutzer gezeigt, Unerwünschtes entschieden

## 2. Umsetzung

- [ ] 2.1 `src/content.rs`: neue `MediaKind::File`; `classify` liefert sie für alle Dateien außer `index.md` und versteckten; Größenwarnung ab 20 MB wie bei Videos; prüfen: `cargo build` ohne Warnungen
- [ ] 2.2 `src/media/mod.rs`: `File` unverändert nach `original_path` ausgeben (mit Dateizeit des Posts); keine Varianten, kein Eintrag in Galerie/Medienliste; Kenntnis in `src/markdown.rs`/`src/site.rs` nur, wo sie eine Art erwarten
- [ ] 2.3 Tests: `classify` (Endungen `.blend`, `.xcf`, `.pdf` → `File`, `.DS_Store` → `None`); ganzer Build: `[hier](Datei.blend)` führt zu unverändert vorhandener Ausgabedatei unter der Post-URL, Link im HTML zeigt darauf; große Datei warnt; prüfen: `cargo test --release -- --include-ignored` grün
- [ ] 2.4 Gegenprobe am echten Beitrag „kammgewebte-regenboegen“: Ausgabe enthält `2026-11-25_Webkamm.blend`, Link im HTML stimmt

## 3. Spec

- [ ] 3.1 Delta-Spec `content-format` gegen die Umsetzung prüfen

## Workflow follow-up

- Nach Freigabe `/opsx:archive beitragsdateien-durchreichen` und danach den Git-Tag `changes/<Archivordner-Name>` setzen.
