# Tasks

## 1. Erkennen, ob ein Push Code betrifft

- [x] 1.1 `scripts/ci-code-changed.sh <vorher> <nachher>`: holt den Vorgänger ohne Blobs, vergleicht Dateinamen mit der Positivliste für Inhalt und gibt `true` oder `false` aus; bei Fehler, Nullen als Vorgänger oder unbekanntem Commit `true` — `scripts/ci-code-changed.sh`; mit `-z` und `quotePath` für Umlaute, `--no-renames`, Fehler enden immer in `true`
- [x] 1.2 `scripts/test-ci-changed.sh`: Fälle mit einem lokalen Testrepository: nur `content/posts/`, Beitrag und `src/`, `style/`, `content/static/`, unbekannter Pfad, nur Markdown im Wurzelverzeichnis, Umbenennung aus dem Inhalt heraus, mehrere Commits, Vorgänger unbekannt, Nullen; mehrfach ausführen und Ergebnis jedes Mal gleich — `scripts/test-ci-changed.sh`: 26 Prüfungen (nur Beitrag, Beitrag mit Umlauten, Seiten/Startseitentext/Schlagworte/Weiterleitungen, README, OpenSpec, gelöschter Beitrag, Beitrag und Code, `style/`, `content/static/`, `scripts/`, `Cargo.lock`, unbekannter Pfad, `docs/*.md`, Workflow, Verschieben aus dem Inhalt, mehrere Commits, leere Änderung, unbekannter und leerer Vorgänger, flacher Klon mit Nachholen); fünf Läufe in Folge grün
- [x] 1.3 `scripts/test-ci-changed.sh` in den Job `test` aufnehmen — Schritt „Erkennung von Inhalts-Pushs prüfen“ im Job `test`

## 2. Workflow `.forgejo/workflows/production.yml`

- [x] 2.1 Job `changes` (Checkout ohne Historie, Skript mit `github.event.before` und `github.sha`; bei `workflow_dispatch` `true`) — Job `changes` (Sparse-Checkout nur `scripts/`, `github.event.before` und `github.sha`; leerer Vorgänger bei `workflow_dispatch` ergibt `true`)
- [x] 2.2 Job `test` läuft immer, seine Schritte nur bei `needs.changes.outputs.code == 'true'` (Job-`if` ließ Forgejo `deploy` mit überspringen, nachgebessert nach Lauf 5.3); Job `deploy` mit `needs: [changes, test]` — `test` mit `if: needs.changes.outputs.code == 'true'`; `deploy` mit `needs: [changes, test]` und `if: !failure() && !cancelled()`
- [x] 2.3 Cache für `target/release/flauschiversum` mit Schlüssel aus `hashFiles` über `Cargo.toml`, `Cargo.lock`, `src/**`, `templates/**`, `assets/**`; bei Treffer Toolchain-Installation, `rust-cache` und Build überspringen, `./target/release/flauschiversum deploy` statt `cargo run` — Cache für `target/release/flauschiversum` mit `hashFiles('Cargo.toml', 'Cargo.lock', 'src/**', 'templates/**', 'assets/**')`; bei Treffer entfallen Rust, `rust-cache` und `cargo build`; `./target/release/flauschiversum deploy`
- [x] 2.4 Mit `ldd` prüfen, dass das Programm nur Systembibliotheken des Images braucht — `ldd` am Debug-Programm: nur `libgcc_s`, `libm`, `libc`; das Release-Programm wurde hier nicht gebaut

## 3. Weniger Kompilierarbeit, mehr Cache

- [x] 3.1 `rust-cache`: `CACHE_ON_FAILURE=true`, gemeinsamer `shared-key`, `save-if` nur auf `main` — `CACHE_ON_FAILURE`, `save-if` nur auf `main`; je Job ein eigener Cargo-Cache (kein gemeinsamer `shared-key`, siehe Design)
- [x] 3.2 `CARGO_PROFILE_DEV_DEBUG=0` und `CARGO_INCREMENTAL=0` im Workflow — `CARGO_PROFILE_DEV_DEBUG: '0'`, `CARGO_INCREMENTAL: '0'` im Workflow; Wirkung nicht gemessen
- [x] 3.3 Rust-Version an einer Stelle im Workflow (`RUST_VERSION`), von beiden Jobs an `dtolnay/rust-toolchain` übergeben

## 4. Dokumentation und Absicherung

- [x] 4.1 `README.md`: Abschnitt zum Ablauf im Forgejo-CI (Inhalt oder Code, Cache, Toolchain anheben, Positivliste erweitern) — Abschnitt „Automatisch: Forgejo Actions“ und Zeile in der Verzeichnistabelle in der README
- [x] 4.2 Spec-Delta mit dem Workflow abgleichen (Pfadliste, Schlüssel, Verhalten bei Fehlern) — Spec-Delta, Design und Workflow abgeglichen (Rust-Version im Workflow statt `rust-toolchain.toml`, je Job eigener Cargo-Cache)

## 5. Prüfung im Forgejo-Runner (nur dort möglich)

- [ ] 5.1 Erster Lauf nach dem Merge (kalter Cache): Dauer von `test` und `deploy` notieren; in den Logs „Cache saved“ für Cargo und Programm prüfen
- [ ] 5.2 Zweiter Lauf mit einer Codeänderung: Abhängigkeiten werden nicht neu kompiliert; Dauer gegen die Baseline (Test-Kompilierung 15 min 24 s) vergleichen
- [ ] 5.3 Push mit nur einem neuen Beitrag: `test` übersprungen, kein Kompilieren, keine Toolchain-Installation, Deployment und Smoke-Test grün; Dauer notieren
- [ ] 5.4 Push mit einem Inhaltsfehler (unbekanntes Schlagwort): Deployment bricht vor der Übertragung ab
- [ ] 5.5 Push mit Änderung an `style/`: Tests laufen

Hinweis zur Prüfung des Workflows: Er ist als YAML gültig und wurde Zeile für Zeile gelesen; `actionlint` und ein Forgejo-Lauf standen hier nicht zur Verfügung.

## Workflow follow-up

- Abhängigkeit beachten: ergänzt die Spec `production-deployment`; der Test-Fix in `scripts/test-git-hook.sh` (Commit davor) macht den Hook-Test stabil.
- Change nach Review archivieren (`/opsx:archive`).
