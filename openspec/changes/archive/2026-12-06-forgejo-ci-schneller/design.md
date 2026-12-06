# Design

## Context

`.forgejo/workflows/production.yml` hat zwei Jobs: `test` (`cargo test --locked`, `scripts/test-git-hook.sh`) und `deploy` (`cargo run --release --locked -- deploy`, Smoke-Test). Beide laufen in je einem frischen Container (`catthehacker/ubuntu:act-26.04`, Label `docker`) und holen sich Toolchain und Cache selbst. Beobachtet im Log von `production-test-38`:

- `rustup` lädt bei jedem Lauf die stabile Toolchain (rund 17 s).
- `rust-cache` meldet „Cache Provider: github“ und „No cache found“; sein Speicherschritt wird nach einem Fehlschlag übersprungen, wenn `CACHE_ON_FAILURE` fehlt.
- Das Testprofil (`[profile.dev]` mit `opt-level = 1`, Abhängigkeiten mit `opt-level = 3`, mit Debug-Informationen) kompiliert ohne Cache 15 Minuten 24 Sekunden. Der Job `deploy` kompiliert zusätzlich das Release-Programm.
- Das Programm bindet nur `src/`, `templates/` (Askama) und `assets/badge.png` (`include_bytes!`) ein; es gibt kein `build.rs`. Blog-Inhalt unter `content/` liest es erst zur Laufzeit.
- Einige Tests lesen echte Dateien aus dem Stil-Verzeichnis (CSS-Regeln, Farbvariablen nur in `theme.css`, Kontrast; heute `content/style/`, künftig `style/`, siehe Change `style-aus-content-herausloesen`) und aus `content/static/` (Favicons); die übrigen Inhalts-Tests arbeiten mit temporären Verzeichnissen. Der Test gegen den echten Inhalt (`full_site_keeps_all_live_urls`) ist `#[ignore]` und läuft im CI nicht.
- Inhaltsfehler (unbekanntes Schlagwort, ungültige Weiterleitung) bricht der Build beim Deployen (`check`-Teil von `generate`).
- Der Server-Hook `scripts/server/deploy-commit` hat schon einen dauerhaften `target`-Cache und ist nicht Teil dieser Änderung.

## Goals / Non-Goals

**Goals:**
- Ein Push mit nur Blog-Inhalt: keine Tests, keine Kompilierung, keine Toolchain-Installation; der Lauf besteht im Wesentlichen aus Checkout, Bau der Seite, Deployment und Smoke-Test.
- Ein Push mit Code: Kompilierarbeit wird zwischen Läufen wiederverwendet, auch nach Fehlschlägen.

**Non-Goals:**
- Keine Änderung am Programm, an den Tests oder am Server-Hook.
- Keine Änderung an den GitHub-Workflows (`.github/workflows/`); sie können später dieselbe Prüfung übernehmen.
- Kein eigenes Runner-Image und keine Runner-Konfiguration im Repository.

## Decisions

**Eigener Job `changes` mit einem getesteten Skript.** `scripts/ci-code-changed.sh <vorher> <nachher>` gibt `true` oder `false` aus. Es holt den Vorgänger mit `git fetch --filter=blob:none` (nur Commits und Verzeichnisbäume, keine Fotos) und vergleicht die Dateinamen mit einer Positivliste für Inhalt: `content/posts/`, `content/pages/`, `content/start.md`, `content/tags.yaml`, `content/redirects.yaml`, `openspec/`, `*.md` im Wurzelverzeichnis. Alles andere gilt als Code, auch unbekannte Pfade. Bei jedem Fehler, bei manuellem Start und bei einem Vorgänger aus lauter Nullen (erster Push) lautet das Ergebnis `true`. Alternative: `paths`/`paths-ignore` des Workflows – blendet nur ganze Workflows aus; hier soll der Deploy trotzdem laufen. Alternative: Forgejo-API für den Vergleich – braucht Token und Netz zum eigenen Server; `git` genügt.

**Positivliste für Inhalt statt Negativliste für Code.** `content/static/` liegt unter `content/`, wird aber von Tests gelesen (der Stil liegt nach dem Change `style-aus-content-herausloesen` ohnehin außerhalb von `content/` und gilt damit als Code); neue Ordner sollen im Zweifel Tests auslösen. Preis: Neue Inhaltspfade müssen in die Liste aufgenommen werden.

**Gating mit Schritt-`if` statt Job-`if`.** Der Job `test` läuft immer; nur seine Schritte hängen an `changes.code == 'true'` (bei reinem Inhalt bleibt ein Schritt mit einer Hinweiszeile, der Job gilt als erfolgreich). `deploy` hängt mit `needs: [changes, test]` an beiden und läuft, wenn `test` erfolgreich war; ein fehlschlagender `test` blockiert `deploy` wie bisher. Ursprünglich war der ganze Job `test` per `if` übersprungen und `deploy` lief mit `if: ${{ !failure() && !cancelled() }}`; der erste Lauf mit reinem Inhalt (Aufgabe 5.3) zeigte, dass Forgejo `deploy` dann mit überspringt, ein neuer Beitrag also nie live ging.

**Programm als eigener Cache-Eintrag.** `actions/cache` speichert `target/release/flauschiversum` unter dem Schlüssel `bin-<hashFiles(Cargo.toml, Cargo.lock, src/**, templates/**, assets/**)>`. Bei einem Treffer entfallen Toolchain-Installation, `rust-cache` und Build; das Deployment ruft `./target/release/flauschiversum deploy` statt `cargo run`. Bei einem Fehlschlag wird auf Cargo gebaut und dann gespeichert. Alternative: nur `rust-cache` – spart die Abhängigkeiten, kompiliert aber `flauschiversum` selbst und braucht die Toolchain. Annahme: Das Programm hängt zur Laufzeit nur von der C-Bibliothek des Images ab (WebP, Pagefind sind statisch eingebunden); wird beim Umsetzen mit `ldd` geprüft.

**`rust-cache` richtig einstellen.** `CACHE_ON_FAILURE=true` (sonst geht die Arbeit eines fehlgeschlagenen Laufs verloren) und `save-if: github.ref == 'refs/heads/main'`. Jeder Job behält seinen eigenen Cache (der Schlüssel enthält den Jobnamen): Testprofil und Release-Profil kompilieren die Abhängigkeiten verschieden, ein gemeinsamer Eintrag brächte nur die Registry und würde bei jedem Wechsel überschrieben.

**Weniger Kompilierarbeit im CI.** `CARGO_PROFILE_DEV_DEBUG=0` und `CARGO_INCREMENTAL=0` als Umgebungsvariablen im Workflow. Die Optimierungsstufen (`opt-level`) bleiben, weil Bildverarbeitung in Tests sonst sehr langsam wird. Der Nutzen ist nicht gemessen und wird im ersten Lauf verglichen (Baseline: 15 min 24 s Kompilierung ohne Cache).

**Rust-Version im Workflow festlegen.** `env.RUST_VERSION` (zum Zeitpunkt des Logs 1.100.1) an einer Stelle; beide Jobs übergeben sie an `dtolnay/rust-toolchain@master` (`toolchain:`). Dadurch ändert sich der Cache-Schlüssel von `rust-cache` (er enthält die Compiler-Version) nur bei einer bewussten Anhebung. Preis: Die Version muss von Hand angehoben werden. Bewusst keine `rust-toolchain.toml`: Sie würde auch die Entwicklungsrechner auf diese Version zwingen. Annahme: Das Festlegen ist gewollt; sonst `stable` eintragen, dann verfallen die Schlüssel bei jedem Release.

**Annahme zu „Compiler“.** Gemeint sei das Programm `flauschiversum` (der Seitengenerator, der bisher bei jedem Lauf neu kompiliert wird), nicht der Rust-Compiler selbst; die Toolchain wird zusätzlich festgelegt und nur bei einem Cache-Fehlschlag installiert.

## Risks / Trade-offs

- [Der Forgejo-Cache funktioniert auf dem Runner nicht oder ist langsam (große Caches werden hoch- und heruntergeladen)] → Beim ersten Lauf in den Logs „Cache restored“/„Cache saved“ prüfen. Als Ausweichlösung bleibt ein dauerhaftes Volume im Runner (`container.valid_volumes`), das Toolchain und `target` ohne Hoch- und Herunterladen hält; das ist eine Runner-Einstellung und nicht Teil dieser Änderung.
- [Ein Inhaltspfad fehlt in der Positivliste] → Es laufen mehr Tests als nötig; nie weniger.
- [Ein Push mit mehreren Commits ändert Code, der letzte aber nur Inhalt] → Verglichen wird `vorher..nachher` des ganzen Pushs, nicht der letzte Commit.
- [Das gespeicherte Programm passt nicht zum Image (andere Bibliothek)] → Der Schlüssel enthält das Betriebssystem des Runners; bei einem Wechsel des Images den Schlüssel erweitern.
- [Inhaltsfehler werden erst im Deploy-Job gefunden] → Der Deploy bricht vor der Übertragung ab (Spec `production-deployment`, „Nur Produktionsbuilds“); die Meldung steht im Log.
- [Die festgelegte Toolchain veraltet] → Anheben ist ein eigener, getesteter Commit.
