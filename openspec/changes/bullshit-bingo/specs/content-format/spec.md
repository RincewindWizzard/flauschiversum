## ADDED Requirements

### Requirement: Begriffe des Bullshit-Bingos
Die Begriffe des Modus „Bullshit-Bingo“ SHALL in `content/bingo.yaml` als Liste von Texten stehen, von Ermeline gepflegt, und werden beim Build in die Seite `/bingo/` eingebettet. Leere und doppelte Einträge werden ignoriert und gemeldet, Einträge über 150 Zeichen werden gemeldet und auf 150 Zeichen gekürzt. Fehlt die Datei oder hat sie weniger als 25 Begriffe, ist das eine Warnung, kein Fehler.

#### Scenario: Liste gepflegt
- **WHEN** `content/bingo.yaml` 40 Begriffe enthält
- **THEN** bietet `/bingo/` im Modus „Bullshit-Bingo“ diese 40 Begriffe zur Auswahl an

#### Scenario: Doppelter Eintrag
- **WHEN** ein Begriff in der Datei zweimal vorkommt
- **THEN** warnt der Build mit dem Begriff, und er erscheint nur einmal

#### Scenario: Zu langer Begriff
- **WHEN** ein Begriff in der Datei länger als 150 Zeichen ist
- **THEN** warnt der Build mit dem Begriff, und er erscheint auf 150 Zeichen gekürzt

#### Scenario: Zu wenige Begriffe
- **WHEN** die Datei 12 Begriffe enthält
- **THEN** warnt der Build, dass für 5×5 mindestens 25 nötig sind, und die Seite wird trotzdem veröffentlicht

#### Scenario: Datei fehlt
- **WHEN** `content/bingo.yaml` nicht existiert
- **THEN** warnt der Build, `/bingo/` wird trotzdem veröffentlicht, und der Modus „Bullshit-Bingo“ zeigt, dass noch keine Begriffe vorhanden sind
