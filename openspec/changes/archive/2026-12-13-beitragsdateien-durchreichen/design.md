## Context

`content::classify` ordnet Dateien über die Endung einer `MediaKind` zu (Image, Animation, Video); alles andere ergibt `None` und wird übersprungen. Videos und Animationen werden in `media::process` unverändert nach `urls::original_path(post_url, file_name)` ausgegeben, also unter der Post-URL mit dem Dateinamen. Relative Links im Markdown zeigen daher auf denselben Ort, sobald die Datei eine Ausgabe hat.

## Goals / Non-Goals

**Goals:** Jede Datei im Post-Verzeichnis, die keine andere Regel betrifft, wird unverändert veröffentlicht; Links darauf funktionieren nach dem Deployment.
**Non-Goals:** Vorschau, Galerie oder Dateiliste im Beitrag; Dateien in Unterverzeichnissen; Typprüfung („ist wirklich binär“); Dateien außerhalb von Post-Verzeichnissen (dafür gibt es `content/static/`).

## Decisions

1. **Alles andere durchreichen, statt „nur Binärdateien“ zu erkennen.** Eine Binär-/Text-Erkennung wäre unzuverlässig (`.svg`, `.stl` als Text, `.pdf` mit Textkopf). Regel: jede reguläre Datei außer `index.md`, ohne führenden Punkt, ohne bereits klassifizierte Medien. Alternative Endungsliste: verworfen, weil bei jedem neuen Format ein Codeänderung nötig wäre.
2. **Neue Art `MediaKind::File`.** `classify` liefert für unbekannte Endungen `File` statt `None`. Verarbeitet wird sie wie ein Video: unverändert nach `original_path`, mit Dateizeit des Posts; keine Varianten, kein Vorschaubild, kein Eintrag in Galerie/Medienliste (`has_media` bleibt davon unberührt).
3. **Name im Markdown als Bild:** `![..](Datei.blend)` auf eine `File` zeigt keine Figure, sondern bleibt wie bisher unbekanntes Medium (Warnung); als Link `[..](Datei.blend)` funktioniert es einfach. Bild-Markup auf Nicht-Bilder ist kein Ziel.
4. **Warnung ab 20 MB**, gleiche Grenze wie bei Videos (`MEDIA_WARN_BYTES`); kein Abbruch.
5. **Versteckte Dateien und Unterverzeichnisse bleiben draußen** (`.DS_Store`, Sicherungen); Verzeichnisse werden schon heute nicht betrachtet.
6. **Verträglichkeit:** Die vorhandenen Beiträge enthalten Begleitdateien (`.xcf`, `.xmp` …). Vor der Umsetzung prüfen, welche Dateien dadurch erstmals live gehen; diese Liste in den Aufgaben prüfen, damit nichts Privates veröffentlicht wird.

## Risks / Trade-offs

- [Unbeabsichtigtes wird veröffentlicht, etwa Bearbeitungsreste (`.xcf`) oder Rohdateien] → Aufgabe 1.1 listet vorab alle Dateien, die neu live gingen; Unerwünschtes wird aus dem Post-Verzeichnis entfernt oder die Regel um Ausnahmen ergänzt (Entscheidung bei der Freigabe).
- [Größere Ausgabe und längere Übertragung] → Dateien über 20 MB werden gewarnt; die Übertragung überträgt nur Geändertes.
