## ADDED Requirements

### Requirement: Dateizeiten der Ausgabe
Der Build SHALL die Änderungszeit der HTML-Seite eines Beitrags auf das Datum aus dessen Frontmatter setzen und die der Bildvarianten auf die Aufnahmezeit aus dem EXIF des Originals, ersatzweise auf das Datum des Beitrags. Die Dateizeit aller anderen Ausgaben SHALL der Zeitpunkt ihrer letzten inhaltlichen Änderung sein, denn eine unveränderte Datei wird nicht neu geschrieben.

#### Scenario: Beitragsseite
- **WHEN** ein Beitrag das Datum `2026-12-05` trägt und gebaut wird
- **THEN** hat `<out>/2026/12/<name>/index.html` die Änderungszeit 5. Dezember 2026, 00:00 Uhr in Europe/Berlin

#### Scenario: Bild mit Aufnahmezeit
- **WHEN** das Original eines Bildes im EXIF `DateTimeOriginal` `2026:12:05 18:48:36` trägt
- **THEN** haben seine Varianten unter `200x/`, `700x/` und `1000x/` diese Zeit (Europe/Berlin, falls das EXIF keinen Zeitversatz nennt)

#### Scenario: Bild ohne EXIF-Zeit
- **WHEN** ein Bild kein lesbares Aufnahmedatum hat
- **THEN** haben seine Varianten die Zeit des Beitrags

#### Scenario: Unveränderte Seite
- **WHEN** ein weiterer Build keine Änderung am Inhalt der Startseite bringt
- **THEN** behält `index.html` ihre Dateizeit

#### Scenario: Neuer Beitrag
- **WHEN** ein neuer Beitrag die Startseite ändert
- **THEN** bekommt `index.html` die Zeit dieses Builds, und die Beitragsseite des neuen Beitrags das Datum aus ihrem Frontmatter
