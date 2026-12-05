## ADDED Requirements

### Requirement: Tests nur bei Änderungen an Programm oder Prüfungen
Der Forgejo-Workflow `.forgejo/workflows/production.yml` SHALL `cargo test` und den Test des Git-Hooks nur ausführen, wenn der Push Dateien außerhalb von Blog-Inhalt und Dokumentation ändert. Lässt sich die Änderung nicht bestimmen, SHALL der Workflow die Tests ausführen. Der Build beim Deployen SHALL den Inhalt weiterhin prüfen.

#### Scenario: Neuer Beitrag
- **WHEN** ein Push nur Dateien unter `content/posts/` ändert
- **THEN** laufen weder `cargo test` noch der Hook-Test, und die Seite wird gebaut, geprüft und deployed

#### Scenario: Änderung am Stil oder am Programm
- **WHEN** ein Push `content/style/`, `content/static/`, `src/`, `templates/`, `scripts/` oder `Cargo.lock` ändert
- **THEN** laufen die Tests wie bisher, und bei einem Fehler wird nichts deployed

#### Scenario: Fehler im Inhalt
- **WHEN** ein Push nur Inhalt ändert und ein Beitrag ein unbekanntes Schlagwort trägt
- **THEN** bricht der Build beim Deployen mit der Meldung des Programms ab, und auf dem Server ändert sich nichts

#### Scenario: Änderung nicht bestimmbar
- **WHEN** der Vorgänger-Commit des Pushs nicht abrufbar ist, der Lauf von Hand gestartet wurde oder die Prüfung fehlschlägt
- **THEN** laufen die Tests

### Requirement: Was als Inhalt gilt
Als Blog-Inhalt oder Dokumentation SHALL ausschließlich gelten: `content/posts/`, `content/pages/`, `content/start.md`, `content/tags.yaml`, `content/redirects.yaml`, `openspec/` und Markdown-Dateien im Wurzelverzeichnis. Jede andere Datei SHALL als Code gelten, weil Tests sie lesen (`content/style/`, `content/static/`) oder sie ins Programm eingeht.

#### Scenario: Unbekannter Pfad
- **WHEN** ein Push eine Datei ändert, die in keiner dieser Gruppen steht
- **THEN** gilt der Push als Codeänderung, und die Tests laufen

#### Scenario: Gemischter Push
- **WHEN** ein Push einen Beitrag und `src/site.rs` ändert
- **THEN** gilt der Push als Codeänderung

### Requirement: Programm aus dem Cache
Der Forgejo-Workflow SHALL das gebaute Release-Programm zwischen Läufen zwischenspeichern, mit einem Schlüssel aus dem Inhalt von `src/`, `templates/`, `assets/`, `Cargo.toml` und `Cargo.lock`. Bei einem Treffer SHALL der Lauf weder die Rust-Toolchain installieren noch das Programm kompilieren, sondern das gespeicherte Programm ausführen. Ein fehlender Cache verlangsamt den Lauf, macht ihn aber nicht fehlerhaft.

#### Scenario: Nur Inhalt geändert
- **WHEN** zwischen zwei Läufen nur Blog-Inhalt geändert wurde
- **THEN** startet das Deployment das gespeicherte Programm, ohne zu kompilieren

#### Scenario: Quellcode geändert
- **WHEN** eine Datei in `src/` oder `templates/` geändert wurde
- **THEN** wird das Programm neu gebaut und unter dem neuen Schlüssel gespeichert

#### Scenario: Cache fehlt
- **WHEN** kein gespeichertes Programm vorhanden ist
- **THEN** wird das Programm gebaut und das Deployment läuft trotzdem

### Requirement: Caches überstehen Fehlschläge und Toolchain-Wechsel
Der Forgejo-Workflow SHALL den Cargo-Cache auch dann speichern, wenn ein Schritt des Jobs fehlschlägt, damit lange Kompilierarbeit nicht verloren geht. Die Rust-Toolchain SHALL in `rust-toolchain.toml` festgelegt sein, sodass ein neues Rust-Release die Cache-Schlüssel nicht verwirft. Beide Jobs SHALL sich einen Cargo-Cache teilen, und nur Läufe auf `main` SHALL ihn schreiben.

#### Scenario: Fehlschlagender Test
- **WHEN** ein Test fehlschlägt, nachdem die Abhängigkeiten kompiliert wurden
- **THEN** ist der Cargo-Cache gespeichert, und der nächste Lauf kompiliert die Abhängigkeiten nicht erneut

#### Scenario: Neues Rust-Release
- **WHEN** eine neue stabile Rust-Version erscheint, `rust-toolchain.toml` aber unverändert bleibt
- **THEN** nutzt der nächste Lauf weiter die festgelegte Version und den vorhandenen Cache
