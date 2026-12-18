## MODIFIED Requirements

### Requirement: Reservierte Pfade
Einzelseiten und Posts SHALL keine URL verwenden, die mit den Pfaden `/themen/`, `/suche/`, `/beitraege/`, `/tag/`, `/bingo/` oder `/pagefind/` übereinstimmt oder darunter liegt. Ein Post mit reserviertem Pfad wird mit Warnung übersprungen, eine Einzelseite ebenso; der Build läuft weiter.

#### Scenario: Einzelseite mit reserviertem Titel
- **WHEN** eine Einzelseite den Titel „Themen“ hat
- **THEN** warnt der Build mit Datei und kollidierender URL `/themen/`, die Seite entfällt, und der Build läuft weiter
