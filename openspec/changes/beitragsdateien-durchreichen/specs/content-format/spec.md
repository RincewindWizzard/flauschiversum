## MODIFIED Requirements

### Requirement: Bilder eines Posts
Als Bilder eines Posts SHALL alle Dateien mit den Endungen `.jpg`, `.jpeg`, `.png` und `.webp` (unabhängig von Groß-/Kleinschreibung) sowie nicht animierte `.gif` im Post-Verzeichnis gelten. Dateinamen können Umlaute und Leerzeichen enthalten. Alle anderen Dateien eines Post-Verzeichnisses regelt die Anforderung „Beitragsdateien“.

#### Scenario: Bild mit Leerzeichen im Namen
- **WHEN** `content/posts/winter-is-coming/Schwacher Moment.jpg` existiert
- **THEN** wird es als Bild dieses Posts veröffentlicht

#### Scenario: JPEG mit langer Endung
- **WHEN** `content/posts/fur-blumenkinder/20170212_141939.jpeg` existiert
- **THEN** wird es als Bild dieses Posts veröffentlicht

#### Scenario: Nicht unterstützte Datei
- **WHEN** ein Post-Verzeichnis eine `.xcf`-Datei enthält
- **THEN** wird sie nicht als Bild verarbeitet, aber als Beitragsdatei unverändert veröffentlicht

## ADDED Requirements

### Requirement: Beitragsdateien
Jede Datei im Post-Verzeichnis, die nicht schon als Bild, Animation oder Video gilt, SHALL unverändert veröffentlicht werden und unter `<Post-URL><Dateiname>` erreichbar sein, sodass relative Links im Markdown funktionieren. `index.md`, Dateien mit einem Namen ab `.` und Unterverzeichnisse sind ausgenommen. Ab 20 MB warnt der Build.

#### Scenario: Blender-Datei verlinkt
- **WHEN** das Post-Verzeichnis `2026-11-25_Webkamm.blend` enthält und der Text `[hier](2026-11-25_Webkamm.blend)` verlinkt
- **THEN** liegt die Datei unverändert unter `<Post-URL>2026-11-25_Webkamm.blend`, und der Link im HTML zeigt darauf

#### Scenario: Versteckte Datei
- **WHEN** das Post-Verzeichnis `.DS_Store` enthält
- **THEN** wird sie nicht veröffentlicht

#### Scenario: Große Beitragsdatei
- **WHEN** ein Post eine Datei mit 35 MB enthält
- **THEN** wird sie veröffentlicht, und der Build warnt mit Dateiname und Größe
