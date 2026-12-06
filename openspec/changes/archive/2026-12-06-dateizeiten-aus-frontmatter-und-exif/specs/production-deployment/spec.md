## ADDED Requirements

### Requirement: Dateizeiten übertragen
Der Befehl `flauschiversum deploy` SHALL die Änderungszeit jeder übertragenen Datei unverändert auf den Server übernehmen und nicht auf einen festen Wert setzen. Dateien, die sich nicht geändert haben und deshalb nicht übertragen werden, behalten ihre Zeit auf dem Server; `--full` überträgt alle Dateien mit ihrer Zeit neu.

#### Scenario: Beitrag mit Datum
- **WHEN** ein Beitrag mit dem Datum 5. Dezember 2026 deployed wird
- **THEN** meldet der Server für seine Seite `Last-Modified` am 5. Dezember 2026 und nicht 1970

#### Scenario: Unveränderte Datei
- **WHEN** eine Datei auf dem Server mit dem Manifest übereinstimmt
- **THEN** wird sie nicht übertragen, und ihre Zeit auf dem Server bleibt, wie sie war

#### Scenario: Alle neu übertragen
- **WHEN** `flauschiversum deploy --full` ausgeführt wird
- **THEN** tragen alle Dateien auf dem Server die Zeit, die der Build gesetzt hat
