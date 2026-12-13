# content-format Specification

## Purpose

Beschreibt, wie Inhalte des Flauschiversums als Dateien vorliegen (Posts, Seiten, Bilder), damit die vorhandenen 194 Posts und 3 Seiten ohne inhaltliche Änderung weiter verarbeitet werden können.

## Requirements

### Requirement: Post als Verzeichnis
Ein Post SHALL ein Verzeichnis unter `content/posts/` sein, das genau eine Datei `index.md` und die zugehörigen Mediendateien enthält. Der Verzeichnisname bestimmt die URL nur bei Posts ohne `permalink`.

#### Scenario: Post wird erkannt
- **WHEN** `content/posts/alraune/index.md` existiert
- **THEN** wird daraus ein Post erzeugt, und die Mediendateien in `content/posts/alraune/` gehören zu diesem Post

#### Scenario: Verzeichnisname ist unerheblich
- **WHEN** das Verzeichnis `content/posts/wollfass/` einen Post mit `permalink: /2013/07/das-wollfass/` enthält
- **THEN** richtet sich die URL nach `permalink` und nicht nach `wollfass`

### Requirement: Markdown-Inhalt
Der Text nach dem Frontmatter SHALL als Markdown interpretiert werden. Eingebettetes HTML (z.B. `<br/>`, `<br></br>`) SHALL unverändert übernommen werden. Die Dateien sind UTF-8-kodiert.

#### Scenario: Eingebettetes HTML
- **WHEN** eine Seite `Nadja Bender<br/>` enthält
- **THEN** erscheint im erzeugten HTML ein Zeilenumbruch an dieser Stelle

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

### Requirement: Bildreferenzen im Markdown
Bilder, Animationen und Videos SHALL im Markdown eines Posts mit `![Alt-Text](Dateiname)` und einem relativen Dateinamen aus dem Post-Verzeichnis eingebunden werden. Der Alt-Text ist die Beschreibung. Verweist eine relative Referenz auf eine Datei, die nicht als Medium des Posts existiert, gibt der Build eine Warnung mit Post und Dateinamen aus.

#### Scenario: Bild einbinden
- **WHEN** ein Post `![Alraune oben](DSCF0527.jpg)` enthält
- **THEN** wird das Bild `DSCF0527.jpg` des Posts mit der Beschreibung „Alraune oben“ angezeigt

#### Scenario: Video einbinden
- **WHEN** ein Post `![Karteikartenfresser in Aktion](VID_20130115_184912.mp4)` enthält
- **THEN** wird an dieser Stelle das Video mit der Beschreibung „Karteikartenfresser in Aktion“ angezeigt

#### Scenario: Tippfehler im Dateinamen
- **WHEN** ein Post `![Foto](DSCF0572.jpg)` enthält, die Datei aber nicht existiert
- **THEN** meldet der Build eine Warnung mit Post und `DSCF0572.jpg`

### Requirement: Bildgruppen
Bilder in direkt aufeinanderfolgenden Zeilen ohne Leerzeile dazwischen (ein Markdown-Absatz) SHALL eine zusammengehörige Bildgruppe bilden. Eine Leerzeile beendet die Gruppe.

#### Scenario: Vier Bilder hintereinander
- **WHEN** vier Zeilen `![…](…)` ohne Leerzeile aufeinander folgen
- **THEN** bilden sie eine Bildgruppe mit vier Bildern

#### Scenario: Durch Text getrennt
- **WHEN** zwischen zwei Bildzeilen ein Textabsatz steht
- **THEN** gehören die beiden Bilder zu verschiedenen Gruppen

### Requirement: Einzelseiten
Eine Einzelseite SHALL eine Markdown-Datei unter `content/pages/` mit einem Frontmatter-Feld `title` sein. Der Dateiname hat keinen Einfluss auf die URL. Bilder auf Seiten werden mit absoluten Pfaden auf statische Dateien eingebunden (z.B. `/images/Ermeline.jpg`).

#### Scenario: Seite mit statischem Bild
- **WHEN** `content/pages/autoren.md` den Titel „About“ hat und `![Ermeline](/images/Ermeline.jpg)` enthält
- **THEN** wird eine Seite „About“ erzeugt, die das statische Bild `/images/Ermeline.jpg` zeigt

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

### Requirement: Animationen und Videos eines Posts
Als Animationen SHALL animierte `.gif`-Dateien gelten, als Videos Dateien mit den Endungen `.mp4` und `.webm` (unabhängig von Groß-/Kleinschreibung) im Post-Verzeichnis. Sie werden unverändert veröffentlicht. Ist eine solche Datei größer als 20 MB, gibt der Build eine Warnung aus.

#### Scenario: Großes Video
- **WHEN** ein Post ein Video mit 35 MB enthält
- **THEN** wird es veröffentlicht, und der Build warnt mit Dateiname und Größe

### Requirement: Begrüßungstext der Startseite
Der Begrüßungstext der Startseite SHALL in `content/start.md` als Markdown stehen (ohne Frontmatter oder mit `title`, der ignoriert wird). Fehlt die Datei, zeigt die Startseite die Beiträge ohne Begrüßung und der Build meldet eine Warnung.

#### Scenario: Text ändern
- **WHEN** der Inhalt von `content/start.md` geändert und neu gebaut wird
- **THEN** zeigt die Startseite den neuen Text

#### Scenario: Datei fehlt
- **WHEN** `content/start.md` nicht existiert
- **THEN** zeigt die Startseite keinen Begrüßungstext, und der Build meldet eine Warnung mit dem Pfad

### Requirement: Liste der Weiterleitungen
Alte Adressen, die nicht mehr eigene Seiten sind, SHALL in `content/redirects.yaml` als Zuordnung `<alter Pfad>: <neuer Pfad>` stehen (Pfade mit führendem und abschließendem `/`). Es gibt keine weiteren Seitenarten für Weiterleitungen.

#### Scenario: Eintrag
- **WHEN** `content/redirects.yaml` die Zeile `/kategorie/naehen/: /tag/naehen/` enthält
- **THEN** leitet die alte Adresse auf die neue weiter (Spec `url-scheme`)

### Requirement: Frontmatter eines Posts
Die `index.md` eines Posts SHALL mit einem YAML-Frontmatter beginnen. Pflichtfelder sind `title` und `date` (`YYYY-MM-DD` oder `YYYY-MM-DD HH:MM:SS`, Ortszeit Europe/Berlin). Optional sind `permalink`, `author`, `image`, `excerpt` und `tags` (Liste von Schlagworten). Ein Feld `category` gibt es nicht mehr; Themen werden ausschließlich über Schlagworte geführt. Probleme in einem Post sind Warnungen mit Datei und Feld, nie ein Grund, die Seite nicht zu veröffentlichen: Im Zweifel wird veröffentlicht, so viel wie möglich vom Post bleibt erhalten. Ein ungültiger `permalink` fällt auf die Standard-URL zurück, ein unbekanntes Schlagwort entfällt, ein nicht vorhandenes `image` entfällt (Post ohne Vorschaubild), ein fehlender `title` wird durch den Verzeichnisnamen ersetzt. Ohne gültiges `date` oder ohne lesbares Frontmatter lässt sich der Post nicht einordnen; er wird dann mit Warnung übersprungen und alle anderen Posts werden veröffentlicht.

#### Scenario: Datum mit Uhrzeit
- **WHEN** das Frontmatter `date: 2014-01-04 19:10:28` enthält
- **THEN** gilt der Post als am 4. Januar 2014 um 19:10:28 Uhr deutscher Zeit veröffentlicht

#### Scenario: Datum ohne Uhrzeit
- **WHEN** das Frontmatter `date: 2020-10-31` enthält
- **THEN** gilt der Post als am 31. Oktober 2020 um 0:00 Uhr deutscher Zeit veröffentlicht

#### Scenario: Fehlender Titel
- **WHEN** eine `index.md` kein Feld `title` hat
- **THEN** warnt der Build mit Pfad der Datei und Feld `title`, der Post erscheint mit dem Verzeichnisnamen als Titel, und der Build läuft weiter

#### Scenario: Vorschaubild existiert nicht
- **WHEN** `image` einen Dateinamen nennt, der im Post-Verzeichnis nicht als Bild existiert
- **THEN** gibt der Build eine Warnung mit Post und Dateinamen aus, der Post erscheint ohne Vorschaubild, und der Build läuft weiter (auch `deploy`)

#### Scenario: Post ohne Schlagworte
- **WHEN** eine `index.md` kein Feld `tags` hat
- **THEN** ist der Post gültig und bleibt in der chronologischen Liste und in der Suche, steht aber auf keiner Themenseite

#### Scenario: Schlagworte als Liste
- **WHEN** das Frontmatter `tags: [Katzen, Hüte]` oder dieselbe Liste in YAML-Listenschreibweise enthält
- **THEN** trägt der Post die Schlagworte „Katzen“ und „Hüte“

### Requirement: Liste der Schlagworte
Erlaubte Schlagworte SHALL in `content/tags.yaml` stehen (je Eintrag `name`). Schlagworte werden über ihren Namen ohne Beachtung von Groß-/Kleinschreibung zugeordnet.

#### Scenario: Schlagwort in anderer Schreibweise
- **WHEN** `content/tags.yaml` das Schlagwort „Hüte“ enthält und ein Post `tags: [hüte]` angibt
- **THEN** trägt der Post das Schlagwort „Hüte“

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
