# Tasks

## 1. Verschieben und Programm anpassen

- [x] 1.1 `content/style/` mit `git mv` nach `style/` verschieben — Verlauf bleibt, 19 CSS-Dateien
- [x] 1.2 `Site::style_dir` auf `root/style` setzen (`src/content.rs`)
- [x] 1.3 `flauschiversum serve` beobachtet zusätzlich `style/` (`src/serve.rs`)
- [x] 1.4 Tests in `src/site.rs` auf `style/` umstellen (Fixture-Site, Farben nur in `theme.css`, Kontrast, Kommentar)

## 2. Dokumentation und Specs

- [x] 2.1 `README.md` (Farben, Verzeichnistabelle) und `openspec/config.yaml` auf `style/`
- [x] 2.2 Spec-Deltas für `build`, `content-format` und `site-layout`
- [x] 2.3 Change `forgejo-ci-schneller` nachziehen (Sonderfall `content/style/` entfällt)

## 3. Prüfung

- [x] 3.1 `cargo test --locked` grün — 113 bestanden, 0 fehlgeschlagen, 1 ignoriert (der Test gegen den echten Inhalt ist `#[ignore]`)
- [x] 3.2 Der Stil ist inhaltlich unverändert — `git` führt alle 19 Dateien als Umbenennung ohne Änderung; die Seite selbst wurde vor und nach dem Verschieben nicht gebaut und verglichen
- [ ] 3.3 `flauschiversum serve`: Änderung an `style/theme.css` löst einen neuen Build aus (von Hand, kein automatischer Test; nicht geprüft)
- [x] 3.4 `git grep content/style` findet nur noch die Hauptspecs (`build`, `content-format`, `site-layout`, werden beim Archivieren durch die Deltas ersetzt), eine Erklärung im Design von `forgejo-ci-schneller` und archivierte Changes

## Workflow follow-up

- Abhängigkeit beachten: ändert die Pfade in `forgejo-ci-schneller` (Pfadliste); beide stehen im selben Pull Request.
- Change nach Review archivieren (`/opsx:archive`).
