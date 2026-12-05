# Proposal

## Why

Der Forgejo-Lauf `production-test-38` (Job `test`, Workflow `.forgejo/workflows/production.yml`) brauchte rund 17 Minuten, davon 15 Minuten 24 Sekunden für das Kompilieren der Testbibliotheken, obwohl nur Blog-Inhalt geändert werden sollte. Im Log steht „No cache found“, die Rust-Toolchain wurde neu geladen (17 s), und weil der Job fehlschlug, lief der Speicherschritt von `rust-cache` nicht (`Skipping … due to success() || CACHE_ON_FAILURE`): Die 15 Minuten Arbeit gingen verloren. Der Job `deploy` baut danach in einem eigenen Container das Release-Programm noch einmal von Grund auf. Ein Push mit einem neuen Beitrag soll nicht erst ein Programm und Tests neu bauen müssen.

## What Changes

- Der Forgejo-Workflow erkennt, ob ein Push nur Blog-Inhalt oder Dokumentation ändert. Dann entfallen `cargo test` und der Test des Git-Hooks; der Build der Seite beim Deployen prüft den Inhalt weiterhin (Fehler brechen das Deployment ab).
- Das gebaute Release-Programm (`flauschiversum`) wird zwischen Läufen zwischengespeichert, mit einem Schlüssel aus den Dateien, die in das Programm eingehen (`src/`, `templates/`, `assets/`, `Cargo.toml`, `Cargo.lock`). Bei unveränderten Quellen wird weder die Toolchain installiert noch kompiliert; der Lauf startet das gespeicherte Programm.
- Der Cargo-Cache wird auch bei fehlgeschlagenen Läufen gespeichert (`CACHE_ON_FAILURE`), gemeinsam für beide Jobs genutzt und nur auf `main` geschrieben.
- Die Rust-Toolchain wird in `rust-toolchain.toml` festgelegt, damit Cache-Schlüssel nicht bei jedem neuen Rust-Release verfallen und die Toolchain nicht bei jedem Lauf geladen wird.
- Im CI entfallen Debug-Informationen und inkrementelles Kompilieren (`CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_INCREMENTAL=0`); das verkürzt das Kompilieren der Tests und verkleinert den Cache.
- Die Prüfung, ob ein Push Code betrifft, steht in einem getesteten Skript (`scripts/ci-code-changed.sh`); im Zweifel (unbekannter Vorgänger, Fehler) laufen alle Tests.

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `production-deployment`: neue Anforderungen an den Forgejo-Workflow: Tests nur bei Änderungen an Programm oder Prüfungen, Programm aus dem Cache, Caches überstehen Fehlschläge.

## Impact

- `.forgejo/workflows/production.yml` (neuer Job `changes`, Gating, Cache für das Programm, Cache-Einstellungen).
- `scripts/ci-code-changed.sh` und `scripts/test-ci-changed.sh` (neu), `rust-toolchain.toml` (neu).
- `README.md` (Abschnitt zum CI-Ablauf).
- Der Runner muss einen Cache-Server bereitstellen (Forgejo-Runner-Konfiguration `cache`); das wird im Lauf geprüft, nicht im Repository geändert.
- Nicht betroffen: `.github/workflows/` (GitHub), der Server-Hook `deploy-commit` (hat bereits einen dauerhaften Cache), das Programm selbst.
