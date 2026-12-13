## MODIFIED Requirements

### Requirement: Live-URLs sind maßgeblich
Die Menge der Post-URLs SHALL alle 194 URLs enthalten, unter denen die Posts auf https://flauschiversum.de/ vor dem Neubau erreichbar waren. Dazu trägt jeder dieser Posts seine Live-URL als `permalink`. Haben zwei Posts dieselbe URL, warnt der Build; der zuerst geladene (nach Verzeichnisname) behält die URL, der andere wird übersprungen.

#### Scenario: Abweichender Slug
- **WHEN** der Post „Gib´s mir!… - Audrey II“ vom Mai 2014 veröffentlicht wird
- **THEN** ist er unter `/2014/05/gibs-mir-audrey-ii/` erreichbar (nicht unter `/2014/05/gib-s-mir-audrey-ii/`)

#### Scenario: Doppelte URL
- **WHEN** zwei Posts denselben `permalink` haben
- **THEN** warnt der Build mit beiden Post-Verzeichnissen, nur einer der beiden Posts wird veröffentlicht, und der Build läuft weiter

### Requirement: Reservierte Pfade
Einzelseiten und Posts SHALL keine URL verwenden, die mit den Pfaden `/themen/`, `/suche/`, `/beitraege/`, `/tag/` oder `/pagefind/` übereinstimmt oder darunter liegt. Ein Post mit reserviertem Pfad wird mit Warnung übersprungen, eine Einzelseite ebenso; der Build läuft weiter.

#### Scenario: Einzelseite mit reserviertem Titel
- **WHEN** eine Einzelseite den Titel „Themen“ hat
- **THEN** warnt der Build mit Datei und kollidierender URL `/themen/`, die Seite entfällt, und der Build läuft weiter
