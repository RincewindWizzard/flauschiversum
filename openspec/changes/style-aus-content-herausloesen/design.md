# Design

## Context

`load` in `src/content.rs` setzt `Site::style_dir` auf `content/style`; `bundle_css` (`src/site.rs`) bündelt `main.css` mit `@import` (lightningcss). Der Stil wird nirgends sonst über seinen Pfad angesprochen: weder Templates noch die Browser-Tests (`tests/browser/`) noch die Deploy-Logik verweisen auf `content/style`. Drei Tests in `src/site.rs` lesen die echten Stildateien (Fixture-Site, Farben nur in `theme.css`, Kontrast). `flauschiversum serve` beobachtet nur `content/` und `assets/` und baut dort neu.

## Goals / Non-Goals

**Goals:**
- Der Stil liegt außerhalb von `content/` wie die Templates; die erzeugte Seite ändert sich nicht.

**Non-Goals:**
- Keine Änderung an den CSS-Dateien, an `@import`-Struktur oder an der Adresse `/style.css`.
- `content/static/` (Favicons, Schriften, Bilder) bleibt unter `content/`.

## Decisions

**Zielverzeichnis `style/` im Wurzelverzeichnis.** Parallel zu `templates/`, kürzester Pfad, gleiche Konvention. Alternative: `assets/style/` – `assets/` enthält vom Generator ausgelieferte Skripte und die in das Programm eingebundene Badge (`include_bytes!`), also anders gelagerte Dinge; und ein Stil unter `assets/` würde in den Hash des Programm-Caches (`forgejo-ci-schneller`) fallen, obwohl er nicht einkompiliert wird.

**Verschieben mit `git mv`.** Der Dateiverlauf bleibt nachvollziehbar. Die Tests, die Dateien kopieren oder lesen, folgen dem Pfad; die Fixture-Site legt den Stil unter `style/` im temporären Wurzelverzeichnis an.

**Live-Server beobachtet `style/`.** Die Liste der beobachteten Verzeichnisse (`["content", "assets"]`) wird um `"style"` erweitert. Ohne das bliebe eine Stiländerung im Live-Server unbemerkt. Das Verzeichnis existiert im Repository immer; fehlt es, bricht `serve` mit der bestehenden Meldung („style/ kann nicht beobachtet werden“) ab.

**CI-Pfadliste im Change `forgejo-ci-schneller`.** Dort gilt `content/style/` als Sonderfall unter Code. Mit dem neuen Pfad gilt `style/` wie jeder unbekannte Pfad als Code (Positivliste für Inhalt); die Aufzählung in Spec, Design und Tasks wird nachgezogen.

## Risks / Trade-offs

- [Ein Skript oder eine Notiz außerhalb des Repositorys verweist auf `content/style/`] → Im Repository selbst sind alle Stellen angepasst; die Suche nach `content/style` findet außer im Archiv und in Verlaufstexten nichts mehr.
- [Archivierte Changes nennen `content/style/`] → Sie bleiben unverändert (Verlauf); die Hauptspecs führen den neuen Pfad.
- [Bestehende lokale Klone haben ein leeres `content/style/`] → Git entfernt das leere Verzeichnis beim Wechsel; ein übrig gebliebener leerer Ordner stört nicht.
