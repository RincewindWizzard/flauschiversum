## 1. Beiträge und Seiten (`src/content.rs`)

- [x] 1.1 `image` fehlt → Warnung, `image = None`; unbekanntes Schlagwort → Warnung, Schlagwort entfällt; ungültiger `permalink` → Warnung, Standard-URL; fehlender `title` → Warnung, Verzeichnisname
- [x] 1.2 Kein/ungültiges `date`, unlesbare/ungültige/fehlende Frontmatter, Einzelseite ohne Titel → Warnung „wird übersprungen“
- [x] 1.3 Doppelte URL und reservierter Pfad → Warnung, betroffener Inhalt wird übersprungen (nicht mehr Fehler)
- [x] 1.4 Fehlerhafte `redirects.yaml`-Einträge (Format, Selbstverweis) → Warnung, Eintrag ignoriert

## 2. Weiterleitungen und Medien

- [x] 2.1 `src/site.rs`: Weiterleitung mit belegter Adresse oder fehlendem Ziel → Warnung, Eintrag ignoriert
- [x] 2.2 `src/media/mod.rs`: nicht verarbeitbares Medium → Warnung, Medium entfällt, Seite wird trotzdem gebaut

## 3. Tests

- [x] 3.1 Tests je Rückfall/Überspringen (Warnung statt Fehler, andere Posts gebaut); vorhandene Tests, die Fehler erwarten, angepasst; echte Seitenfehler (`tags.yaml` kaputt) brechen weiter ab; prüfen: `cargo test --release -- --include-ignored` grün
- [x] 3.2 Gegenprobe mit dem Fall vom 13.12. (Verweis auf nicht vorhandenes Bild): `flauschiversum check` zeigt Warnung, Exit-Code 0

## 4. Schnellerer Checkout im Workflow

- [x] 4.1 `.forgejo/workflows/production.yml`: alle Checkouts mit `fetch-depth: 1` (nur der neueste Commit, keine Historie); der Zeitgewinn zeigt sich erst im nächsten Lauf

## Workflow follow-up

- Nach Freigabe `/opsx:archive vorschaubild-fehlt-nur-warnung` und danach den Git-Tag `changes/<Archivordner-Name>` setzen.
