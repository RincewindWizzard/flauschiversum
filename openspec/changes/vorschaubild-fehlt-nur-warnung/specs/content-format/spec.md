## MODIFIED Requirements

### Requirement: Frontmatter eines Posts
Die `index.md` eines Posts SHALL mit einem YAML-Frontmatter beginnen. Pflichtfelder sind `title` und `date` (`YYYY-MM-DD` oder `YYYY-MM-DD HH:MM:SS`, Ortszeit Europe/Berlin). Optional sind `permalink`, `author`, `image`, `excerpt` und `tags` (Liste von Schlagworten). Ein Feld `category` gibt es nicht mehr; Themen werden ausschließlich über Schlagworte geführt. Fehlt ein Pflichtfeld oder ist ein Feld ungültig, bricht der Build mit Datei und Feld ab. Eine Ausnahme ist `image`: Nennt es eine Datei, die im Post-Verzeichnis nicht als Bild existiert, ist das nur eine Warnung, der Post erscheint ohne Vorschaubild.

#### Scenario: Datum mit Uhrzeit
- **WHEN** das Frontmatter `date: 2014-01-04 19:10:28` enthält
- **THEN** gilt der Post als am 4. Januar 2014 um 19:10:28 Uhr deutscher Zeit veröffentlicht

#### Scenario: Datum ohne Uhrzeit
- **WHEN** das Frontmatter `date: 2020-10-31` enthält
- **THEN** gilt der Post als am 31. Oktober 2020 um 0:00 Uhr deutscher Zeit veröffentlicht

#### Scenario: Fehlender Titel
- **WHEN** eine `index.md` kein Feld `title` hat
- **THEN** bricht der Build ab und nennt den Pfad der Datei und das fehlende Feld `title`

#### Scenario: Vorschaubild existiert nicht
- **WHEN** `image` einen Dateinamen nennt, der im Post-Verzeichnis nicht als Bild existiert
- **THEN** gibt der Build eine Warnung mit Post und Dateinamen aus, der Post erscheint ohne Vorschaubild, und der Build läuft weiter (auch `deploy`)

#### Scenario: Post ohne Schlagworte
- **WHEN** eine `index.md` kein Feld `tags` hat
- **THEN** ist der Post gültig und bleibt in der chronologischen Liste und in der Suche, steht aber auf keiner Themenseite

#### Scenario: Schlagworte als Liste
- **WHEN** das Frontmatter `tags: [Katzen, Hüte]` oder dieselbe Liste in YAML-Listenschreibweise enthält
- **THEN** trägt der Post die Schlagworte „Katzen“ und „Hüte“
