## 1. Stylesheet

- [ ] 1.1 In `style/page.css` die Regel `main.page img:not([class]) { max-width: 100%; height: auto; }` mit kurzem Kommentar ergänzen; prüfen: Build erfolgreich, About-Seite bei 360 px und 1280 px im Browser angesehen, kein Bild ragt hinaus, `img.author`, Beitragsbilder und Karten unverändert

## 2. Tests

- [ ] 2.1 Playwright-Test für die About-Seite (360 px: kein waagerechtes Scrollen und Bild im Textbereich; 1280 px: Bild in natürlicher Breite) in `tests/browser/layout.mjs`; prüfen: Test grün, bestehende Browser-Tests grün, `cargo test --release -- --include-ignored` grün

## Workflow follow-up

- Nach Freigabe `/opsx:archive about-bilder-schmale-displays` und danach den Git-Tag `changes/<Archivordner-Name>` setzen.
