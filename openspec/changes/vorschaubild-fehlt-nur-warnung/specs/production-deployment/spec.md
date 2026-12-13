## MODIFIED Requirements

### Requirement: Deployment per Git-Hook
Für Umgebungen ohne GitHub Actions SHALL das Repository einen `post-receive`-Hook (`scripts/git-hooks/post-receive`) und ein Installationsskript (`scripts/install-git-hook.sh`) liefern. Bei einem Push auf den Hauptbranch des Repositorys (den Branch, auf den `HEAD` zeigt) lässt der Hook den gepushten Stand von einem eigenen Build-Benutzer bauen und mit `flauschiversum deploy` übertragen; Aufbau, Rechte und Einrichtung dieses Benutzers beschreibt die Spec `build-user`. Pushes auf andere Branches lösen nichts aus. Der Hook meldet Erfolg oder Fehler an den Pusher, das Protokoll liegt im Home des Build-Benutzers.

#### Scenario: Push auf master
- **WHEN** auf `master` (den Hauptbranch) des Git-Servers gepusht wird
- **THEN** wird die Seite gebaut und nach `/httpdocs/` übertragen, und der Pusher sieht das Ergebnis

#### Scenario: Push auf einen anderen Branch
- **WHEN** auf `dev` gepusht wird
- **THEN** passiert nichts

#### Scenario: Fehler im Build
- **WHEN** der Build mit einem schweren Fehler abbricht (zum Beispiel kaputte `content/tags.yaml`)
- **THEN** wird nichts übertragen, und der Pusher erhält die Fehlermeldung

### Requirement: Tests nur bei Änderungen an Programm oder Prüfungen
Der Forgejo-Workflow `.forgejo/workflows/production.yml` SHALL `cargo test` und den Test des Git-Hooks nur ausführen, wenn der Push Dateien außerhalb von Blog-Inhalt und Dokumentation ändert. Lässt sich die Änderung nicht bestimmen, SHALL der Workflow die Tests ausführen. Der Build beim Deployen SHALL den Inhalt weiterhin prüfen.

#### Scenario: Neuer Beitrag
- **WHEN** ein Push nur Dateien unter `content/posts/` ändert
- **THEN** laufen weder `cargo test` noch der Hook-Test, und die Seite wird gebaut, geprüft und deployed

#### Scenario: Änderung am Stil oder am Programm
- **WHEN** ein Push `style/`, `content/static/`, `src/`, `templates/`, `scripts/` oder `Cargo.lock` ändert
- **THEN** laufen die Tests wie bisher, und bei einem Fehler wird nichts deployed

#### Scenario: Fehler im Inhalt
- **WHEN** ein Push nur Inhalt ändert und ein Beitrag ein unbekanntes Schlagwort trägt
- **THEN** meldet der Build beim Deployen eine Warnung und die Seite wird trotzdem deployed

#### Scenario: Änderung nicht bestimmbar
- **WHEN** der Vorgänger-Commit des Pushs nicht abrufbar ist, der Lauf von Hand gestartet wurde oder die Prüfung fehlschlägt
- **THEN** laufen die Tests
