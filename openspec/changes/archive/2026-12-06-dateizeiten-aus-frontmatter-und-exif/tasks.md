# Tasks

## 1. Ausgabe und Zeiten

- [x] 1.1 `Outputs::set_time`, `into_parts` und `output::write_with_times`: Zeit setzen, auch bei unveränderten Dateien, nur wenn sie abweicht — `output::tests` (drei Tests)
- [x] 1.2 `main.rs` schreibt mit den Zeiten (`write_with_times`)
- [x] 1.3 Beitragsseite bekommt das Datum aus dem Frontmatter (`site.rs`) — `site::tests::file_times_follow_post_date_and_exif`

## 2. Bilder

- [x] 2.1 `media::exif_time`: `DateTimeOriginal`, `DateTimeDigitized`, `DateTime`, Zeitversatz oder `Europe/Berlin`, Ungültiges gilt als nicht vorhanden — `media::tests::exif_time_*`, `offsets_are_parsed_strictly`
- [x] 2.2 Bildvarianten bekommen die EXIF-Zeit, sonst das Beitragsdatum; Animationen und Videos das Beitragsdatum — `site::tests::file_times_follow_post_date_and_exif`
- [x] 2.3 `kamadak-exif` unter `[dependencies]`

## 3. Übertragung

- [x] 3.1 `deploy`: tar-Header mit der Zeit der Datei statt 0
- [x] 3.2 `deploy` per SFTP mit `put -p`; Attrappe in den Tests angepasst
- [x] 3.3 Test: Zeiten kommen per tar und per SFTP auf dem Server an — `deploy::tests::file_times_are_transferred_by_tar_and_sftp`

## 4. Prüfung und Dokumentation

- [x] 4.1 `cargo test --locked` grün — 122 bestanden, 0 fehlgeschlagen, 1 ignoriert
- [x] 4.2 Echter Bau mit Beiträgen aus dem Repository (`sternmuetze`, `hakeltardis-handyhulle`): Beitragsseite 11.12.2016 12:25:10 (Frontmatter), Bilder 04.12.2016 21:30:35 und 21:29:17 (EXIF der Originale), Startseite und `style.css` die Zeit des Builds
- [x] 4.3 `README.md`: Abschnitt „Dateizeiten und Caching“ (inkl. ETag-Grenze, `deploy --full` einmal, Empfehlung `Cache-Control: no-cache`)
- [ ] 4.4 Einmal `flauschiversum deploy --full` gegen den echten Server, danach `curl -I` auf eine Beitragsseite: `last-modified` entspricht dem Datum des Beitrags — nur auf dem Server möglich, nicht geprüft
- [ ] 4.5 `Cache-Control: no-cache` für HTML in der nginx-Konfiguration des Servers eintragen — außerhalb des Repositorys, nicht geprüft

## Workflow follow-up

- Abhängigkeit beachten: ergänzt `build` und `production-deployment`; berührt `deploy` wie `forgejo-ci-schneller`, aber unabhängig.
- Change nach Review archivieren (`/opsx:archive`).
