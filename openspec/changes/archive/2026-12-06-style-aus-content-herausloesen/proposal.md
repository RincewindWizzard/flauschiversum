# Proposal

## Why

Das Stylesheet-Verzeichnis `content/style/` gehört nicht zum Blog-Inhalt: Es ist Gestaltung wie die Templates in `templates/`, wird aber zusammen mit Beiträgen und Seiten unter `content/` geführt. Das vermischt Inhalt und Gestaltung, zeigt sich aber auch praktisch: Für die schnelle CI-Pipeline (Change `forgejo-ci-schneller`) muss `content/style/` als Sonderfall („zählt als Code, weil Tests es lesen“) geführt werden. Liegt der Stil neben `templates/`, ist `content/` bis auf `content/static/` reiner Inhalt.

## What Changes

- Das Verzeichnis `content/style/` zieht nach `style/` im Wurzelverzeichnis (neben `templates/` und `assets/`); Einstieg bleibt `style/main.css`, `/style.css` im Ausgabeverzeichnis bleibt unverändert, ebenso die Adresse `/style.css?v=<Hash>`.
- Das Programm liest den Stil aus `style/` (`Site::style_dir`).
- `flauschiversum serve` beobachtet zusätzlich `style/`, sonst würde der Live-Server bei einer Stiländerung nicht mehr neu bauen.
- Tests, README und `openspec/config.yaml` verweisen auf den neuen Pfad.
- Spec-Deltas: `build`, `content-format` und `site-layout` nennen `style/` statt `content/style/`.
- Im Change `forgejo-ci-schneller` entfällt der Sonderfall `content/style/`: `style/` ist Code wie `templates/`.

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `build`: Stylesheet wird aus `style/` gebündelt; der Live-Server beobachtet `style/`.
- `content-format`: Stylesheet-Quellen liegen im Wurzelverzeichnis außerhalb von `content/`.
- `site-layout`: Variablen des Farbschemas stehen in `style/theme.css`.

## Impact

- `style/` (verschoben per `git mv`, Verlauf bleibt).
- `src/content.rs` (`style_dir`), `src/serve.rs` (Beobachtung), `src/site.rs` (Tests, Kommentar).
- `README.md`, `openspec/config.yaml`.
- Keine Änderung an der erzeugten Seite (byte-gleiches `style.css`) und an den Adressen.
- Nicht betroffen: `content/static/` (Favicons, Schriften und Bilder bleiben unter `content/`).
