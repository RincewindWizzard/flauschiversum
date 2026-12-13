## MODIFIED Requirements

### Requirement: Prüfung vor der Veröffentlichung
Vor der Veröffentlichung SHALL die Pipeline die Inhalte prüfen und die Tests ausführen. Schlägt eine Prüfung fehl (Fehler, nicht Warnung), wird nichts veröffentlicht, und die zuletzt veröffentlichte Staging-Seite bleibt unverändert.

#### Scenario: Fehler im Frontmatter
- **WHEN** ein Post auf dem gepushten Branch ein unbekanntes Schlagwort trägt
- **THEN** meldet der Lauf die Warnung des Builds und veröffentlicht trotzdem

#### Scenario: Fehlschlagender Test
- **WHEN** ein Test fehlschlägt
- **THEN** wird nicht veröffentlicht
