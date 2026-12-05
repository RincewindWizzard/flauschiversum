## MODIFIED Requirements

### Requirement: Statische Dateien und Stylesheet-Quellen
Dateien unter `content/static/` SHALL unverändert veröffentlicht werden. Die Gestaltung SHALL als normales CSS im Verzeichnis `style/` im Wurzelverzeichnis des Repositorys liegen, außerhalb von `content/` und neben `templates/`, mit dem Einstieg `style/main.css`. `@import` wird beim Build aufgelöst.

#### Scenario: Schrift als statische Datei
- **WHEN** `content/static/fonts/Lobster.otf` existiert
- **THEN** wird die Datei unverändert veröffentlicht

#### Scenario: Stylesheet aus mehreren Dateien
- **WHEN** `style/main.css` `@import "theme.css";` enthält
- **THEN** enthält `/style.css` den Inhalt von `theme.css` an dieser Stelle

#### Scenario: Stil gehört nicht zum Inhalt
- **WHEN** das Repository nach Stylesheet-Dateien unter `content/` durchsucht wird
- **THEN** findet sich dort keine; `content/` enthält nur Beiträge, Seiten, Startseitentext, Schlagworte, Weiterleitungen und statische Dateien
