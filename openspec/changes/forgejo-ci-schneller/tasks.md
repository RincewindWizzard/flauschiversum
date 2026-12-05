# Tasks

## 1. Erkennen, ob ein Push Code betrifft

- [ ] 1.1 `scripts/ci-code-changed.sh <vorher> <nachher>`: holt den Vorgänger ohne Blobs, vergleicht Dateinamen mit der Positivliste für Inhalt und gibt `true` oder `false` aus; bei Fehler, Nullen als Vorgänger oder unbekanntem Commit `true`
- [ ] 1.2 `scripts/test-ci-changed.sh`: Fälle mit einem lokalen Testrepository: nur `content/posts/`, Beitrag und `src/`, `content/style/`, `content/static/`, unbekannter Pfad, nur Markdown im Wurzelverzeichnis, Umbenennung aus dem Inhalt heraus, mehrere Commits, Vorgänger unbekannt, Nullen; mehrfach ausführen und Ergebnis jedes Mal gleich
- [ ] 1.3 `scripts/test-ci-changed.sh` in den Job `test` aufnehmen

## 2. Workflow `.forgejo/workflows/production.yml`

- [ ] 2.1 Job `changes` (Checkout ohne Historie, Skript mit `github.event.before` und `github.sha`; bei `workflow_dispatch` `true`)
- [ ] 2.2 Job `test` nur bei `needs.changes.outputs.code == 'true'`; Job `deploy` mit `needs: [changes, test]` und `if: ${{ !failure() && !cancelled() }}`
- [ ] 2.3 Cache für `target/release/flauschiversum` mit Schlüssel aus `hashFiles` über `Cargo.toml`, `Cargo.lock`, `src/**`, `templates/**`, `assets/**`; bei Treffer Toolchain-Installation, `rust-cache` und Build überspringen, `./target/release/flauschiversum deploy` statt `cargo run`
- [ ] 2.4 Mit `ldd` prüfen, dass das Programm nur Systembibliotheken des Images braucht

## 3. Weniger Kompilierarbeit, mehr Cache

- [ ] 3.1 `rust-cache`: `CACHE_ON_FAILURE=true`, gemeinsamer `shared-key`, `save-if` nur auf `main`
- [ ] 3.2 `CARGO_PROFILE_DEV_DEBUG=0` und `CARGO_INCREMENTAL=0` im Workflow
- [ ] 3.3 `rust-toolchain.toml` mit fester Version (Profil `minimal`); Toolchain im Workflow über `rustup show` installieren

## 4. Dokumentation und Absicherung

- [ ] 4.1 `README.md`: Abschnitt zum Ablauf im Forgejo-CI (Inhalt oder Code, Cache, Toolchain anheben, Positivliste erweitern)
- [ ] 4.2 Spec-Delta mit dem Workflow abgleichen (Pfadliste, Schlüssel, Verhalten bei Fehlern)

## 5. Prüfung im Forgejo-Runner (nur dort möglich)

- [ ] 5.1 Erster Lauf nach dem Merge (kalter Cache): Dauer von `test` und `deploy` notieren; in den Logs „Cache saved“ für Cargo und Programm prüfen
- [ ] 5.2 Zweiter Lauf mit einer Codeänderung: Abhängigkeiten werden nicht neu kompiliert; Dauer gegen die Baseline (Test-Kompilierung 15 min 24 s) vergleichen
- [ ] 5.3 Push mit nur einem neuen Beitrag: `test` übersprungen, kein Kompilieren, keine Toolchain-Installation, Deployment und Smoke-Test grün; Dauer notieren
- [ ] 5.4 Push mit einem Inhaltsfehler (unbekanntes Schlagwort): Deployment bricht vor der Übertragung ab
- [ ] 5.5 Push mit Änderung an `content/style/`: Tests laufen

## Workflow follow-up

- Abhängigkeit beachten: ergänzt die Spec `production-deployment`; der Test-Fix in `scripts/test-git-hook.sh` (Commit davor) macht den Hook-Test stabil.
- Change nach Review archivieren (`/opsx:archive`).
