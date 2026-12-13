## 1. Prüfung lockern

- [ ] 1.1 In `src/content.rs` die Prüfung von `image`: Warnung (Post, Dateiname, Folge) statt Fehler, `image` entfällt, der Post wird weiter gebaut; prüfen: `cargo build` ohne Warnungen des Compilers
- [ ] 1.2 Tests: Post mit fehlendem Vorschaubild baut mit Warnung und ohne Bild in Beitragsseite und Liste; vorhandener Test, der den Fehler erwartet, angepasst; ein anderer Frontmatter-Fehler (fehlender Titel) bricht weiter ab; prüfen: `cargo test --release` grün
- [ ] 1.3 Mit dem früheren Fehlerfall gegenprobieren (Verweis auf ein nicht vorhandenes Bild): `flauschiversum check` zeigt die Warnung und endet mit Erfolg

## Workflow follow-up

- Nach Freigabe `/opsx:archive vorschaubild-fehlt-nur-warnung` und danach den Git-Tag `changes/<Archivordner-Name>` setzen.
