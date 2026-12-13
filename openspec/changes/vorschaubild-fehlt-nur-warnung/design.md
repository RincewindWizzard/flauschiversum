## Context

In `src/content.rs` (Laden eines Posts) wird `image` mit den Medien des Post-Verzeichnisses abgeglichen; fehlt die Datei (oder ist sie kein Bild), ruft der Code `diag.error(..., "Feld `image`: Bild `…` existiert nicht im Post-Verzeichnis")` und `return None`. Damit entfällt der Post, und der Build meldet „Inhalte enthalten Fehler“, `deploy` bricht vor der Übertragung ab (Spec `production-deployment`). Dasselbe Muster gilt für echte Pflichtfehler, die so bleiben sollen.

## Goals / Non-Goals

**Goals:** Ein fehlendes Vorschaubild verhindert nie das Deployment; der Hinweis bleibt sichtbar.
**Non-Goals:** andere Fehler lockern; den Publisher ändern (er gehört nicht in dieses Repository); ein Ersatzbild suchen.

## Decisions

1. **Warnung statt Fehler.** An der Stelle oben `diag.warning(&source, …)` und `image = None` setzen, ohne den Post zu verwerfen. Der Wortlaut nennt Post, Dateinamen und die Folge („Beitrag erscheint ohne Vorschaubild“). Alternative: automatisch das erste Bild im Post als Vorschaubild nehmen — verworfen, weil das ungefragt ein anderes Bild wählt.
2. **Gilt für `build`, `check`, `serve` und `deploy** gleichermaßen (eine Prüfung); `check` zeigt die Warnung, ohne zu scheitern.
3. **Tests:** Ein Unit-Test mit einem Post, dessen `image` fehlt: kein Fehler, eine Warnung mit Dateinamen, Post vorhanden, Vorschaubild leer in Beitragsseite und Liste. Ein bestehender Test, der den Fehler erwartet, wird angepasst.

## Risks / Trade-offs

- [Tippfehler im Dateinamen fällt nicht mehr hart auf] → die Warnung steht in jeder Ausgabe; bei Bedarf könnte `check` später mit `--strict` Warnungen zu Fehlern machen (nicht Teil dieser Änderung).
