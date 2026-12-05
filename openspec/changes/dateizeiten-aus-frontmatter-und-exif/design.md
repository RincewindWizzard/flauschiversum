# Design

## Context

`flauschiversum deploy` packt die zu übertragenden Dateien in ein tar (oder lädt sie per SFTP) und setzte dabei `mtime = 0` (`src/deploy.rs`). Auf dem Server (nginx) ergibt das `Last-Modified: 1970` und einen `ETag` aus Größe und Zeit (`"52a4-0"`), also nur noch aus der Größe. Es gibt kein `Cache-Control`; Browser dürfen eine Seite bei sehr altem `Last-Modified` lange ohne Nachfrage frisch halten. Beobachtet: Die Startseite zeigte den neuen Beitrag „TARDIS-Barett“ in einem Browser nicht, obwohl der Server ihn auslieferte.

Der Build (`output::write`) schreibt eine Datei nur, wenn ihr Hash vom Manifest abweicht oder sie fehlt; sonst bleibt die Datei mit ihrer Zeit unangetastet. `media::build_one` liest jedes Originalbild ohnehin vollständig ein (`fs::read`).

## Goals / Non-Goals

**Goals:**
- Dateizeiten, die etwas bedeuten und beim Ausliefern als `Last-Modified` und im `ETag` ankommen.
- Beitragsseite = Datum aus dem Frontmatter, Bild = EXIF-Aufnahmezeit, sonst Datum des Beitrags.

**Non-Goals:**
- Kein `Cache-Control` im Programm: Die Header setzt der Webserver; die Empfehlung steht in der README.
- Keine Änderung am Manifest, an den Hashes und an der Übertragung nur des Geänderten.
- Keine Zeiten für Weiterleitungsseiten, Feeds, Sitemap und `robots.txt` über das hinaus, was der Build ohnehin schreibt.

## Decisions

**Zeiten als eigene Tabelle in `Outputs`.** `Outputs::set_time(url, zeit)` merkt sich die gewünschte Zeit pro Ausgabe; `into_parts()` liefert Inhalte und Zeiten, `output::write_with_times` setzt sie. `write` und `into_map` bleiben für bestehende Aufrufer. Alternative: Zeit in `Content` einbauen – würde jede Stelle verändern, die `Content` zusammensetzt.

**Zeit auch bei unveränderten Dateien setzen.** Stimmt der Inhalt, wird die Datei nicht neu geschrieben, die gewünschte Zeit aber geprüft und nachgezogen (auf die Sekunde genau, ein tar-Header kennt nichts Feineres). So bekommen schon gebaute Dateien beim ersten Lauf nach dem Umstieg die richtige Zeit. Das Setzen geschieht nach dem Schreiben mit `File::set_modified`; kein neuer Crate.

**Alle anderen Dateien: Zeit der letzten inhaltlichen Änderung.** Entscheidung des Nutzers (Alternative war: Datum des neuesten enthaltenen Beitrags). Das ist das natürliche Verhalten des Dateisystems, weil der Build unveränderte Dateien nicht anfasst. Folge: Auf einem frischen `dist/` (CI) tragen alle Dateien die Zeit dieses Builds; `deploy` überträgt aber nur, was sich laut Manifest geändert hat, daher bleibt auf dem Server die Zeit der letzten echten Änderung.

**EXIF aus dem Original, ersatzweise das Beitragsdatum.** `exif_time` liest mit `kamadak-exif` (JPEG, PNG, WebP) `DateTimeOriginal`, `DateTimeDigitized`, `DateTime` in dieser Reihenfolge. Den Zeitversatz nennt `OffsetTime…`; fehlt er, gilt `Europe/Berlin` (`config::TIME_ZONE`). Ungültiges (`0000:00:00 …`, Text) gilt als nicht vorhanden. Animationen, Videos und Bilder ohne lesbare Zeit bekommen das Datum des Beitrags. Der Zeitstempel kommt aus dem Original, nicht aus den verkleinerten Varianten, denn deren EXIF wird neu geschrieben (nur Rechteangaben). `kamadak-exif` rückt von den Entwicklungs- zu den normalen Abhängigkeiten.

**`deploy` übernimmt die Zeit aus der Datei.** Im tar-Header steht die Änderungszeit der Datei in `dist/` (bei Fehlern 0); bei SFTP übernimmt `put -p` sie. Die Attrappe von `sftp` in den Tests versteht `put -p` und kopiert mit `cp -p`. Der Server übernimmt die Zeit beim Entpacken (`tar` setzt sie standardmäßig).

**Bereits ausgelieferte Dateien bleiben bei 1970, bis sie sich ändern.** Die Übertragung vergleicht Hashes, nicht Zeiten; ein einmaliges `deploy --full` setzt alle Zeiten neu. Das ist ein bewusster Schritt (große Übertragung) und steht in der README.

## Risks / Trade-offs

- [Die Zeit eines Beitrags ist sein Datum, nicht der Zeitpunkt der letzten Änderung] → Bearbeitet man einen Beitrag so, dass die Dateigröße gleich bleibt, ändern sich weder `ETag` noch `Last-Modified`; ein Browser bekommt auf eine bedingte Anfrage ein `304` und zeigt die alte Fassung. Eine geänderte Größe ändert den `ETag` und damit die Seite. In der README vermerkt; wer das nicht will, bräuchte einen Hash als `ETag`.
- [Browser, die eine Seite bereits mit `Last-Modified: 1970` im Cache haben, fragen womöglich lange nicht beim Server nach] → Der Fix wirkt erst, wenn sie die Seite wieder beim Server prüfen; `Cache-Control: no-cache` (nginx, nicht im Repository) beschleunigt das nach der ersten Prüfung.
- [`--full` überträgt die ganze Seite einmal] → Nur einmal nach dem Umstieg nötig.
- [Eine EXIF-Zeit in der Zukunft (falsche Kamerauhr) wird Dateizeit] → harmlos, `Last-Modified` in der Zukunft wird von Browsern als „jetzt“ behandelt; nicht abgefangen.
- [Das Setzen der Zeit schlägt fehl (z. B. kein Schreibrecht)] → Der Build bricht mit Pfad und Ursache ab.
