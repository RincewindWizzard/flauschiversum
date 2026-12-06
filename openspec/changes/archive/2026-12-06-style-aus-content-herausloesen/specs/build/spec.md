## MODIFIED Requirements

### Requirement: Stylesheet erzeugen
Der Build SHALL `style/main.css` samt seinen `@import`-Dateien zu einer einzigen, minimierten CSS-Datei `<out>/style.css` zusammenführen.

#### Scenario: Gestaltung geändert
- **WHEN** in `style/theme.css` eine Farbe geändert und neu gebaut wird
- **THEN** enthält `<out>/style.css` die neue Farbe

#### Scenario: Live-Server
- **WHEN** `flauschiversum serve` läuft und eine Datei unter `style/` geändert wird
- **THEN** baut der Server neu, und die Vorschau zeigt den neuen Stil

### Requirement: Stylesheet ohne Präprozessor
Die Stylesheet-Quellen SHALL Standard-CSS sein, ohne LESS, Sass oder einen anderen Präprozessor. Der Build fasst sie nur zusammen (`@import`) und minimiert sie. Ein separates Werkzeug wie Node.js ist dafür nicht nötig.

#### Scenario: Farbe zentral ändern
- **WHEN** in `style/theme.css` der Wert von `--theme-green` geändert wird
- **THEN** übernehmen alle Stellen, die `var(--theme-green)` oder daraus abgeleitete Farben (relative Farbsyntax) verwenden, nach dem Build die neue Farbe
