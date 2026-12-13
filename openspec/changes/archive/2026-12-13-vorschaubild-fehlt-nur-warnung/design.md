## Context

`Diagnostics::error` lässt den Build scheitern (`has_errors`), `deploy` überträgt dann nichts. Viele Stellen in `src/content.rs`, `src/site.rs`, `src/media/mod.rs` nutzen `error` für Probleme einzelner Inhalte; einer davon (fehlendes Vorschaubild) hat am 13.12. das Deployment verhindert.

## Goals / Non-Goals

**Goals:** Ein Problem in einem einzelnen (auch alten) Inhalt hält nie die Seite zurück; es bleibt als Warnung sichtbar. Vom Inhalt bleibt erhalten, was geht.
**Non-Goals:** Konfigurationsfehler der ganzen Seite lockern; den Publisher ändern; ein Ersatzbild wählen.

## Decisions

1. **Regel:** Betrifft ein Problem einen einzelnen Inhalt → `diag.warning` mit Datei, Feld und Folge (z. B. „Beitrag erscheint ohne Vorschaubild“, „Beitrag wird übersprungen“). Betrifft es die Seite insgesamt → bleibt `diag.error`.
2. **Rückfälle statt Überspringen**, wo ein sinnvoller Ersatz existiert: `image` → `None`; unbekanntes Schlagwort → entfernt (mit Vorschlag in der Warnung); ungültiger `permalink` → `urls::default_post_url`; fehlender `title` → Verzeichnisname. Ungewählt: automatisch ein anderes Bild als Vorschaubild wählen (ungefragt).
3. **Überspringen**, wo kein Ersatz möglich ist: kein/ungültiges `date`, unlesbares/ungültiges Frontmatter, Einzelseite ohne Titel, doppelte URL (der zuerst geladene behält sie), reservierter Pfad. Das ist nur dieser eine Inhalt.
4. **Weiterleitungen und Medien:** ungültiger/belegter/zielloser Eintrag wird ignoriert; ein Medium, das sich nicht verarbeiten lässt, entfällt (Warnung).
5. **Bleiben Fehler:** `content/tags.yaml` ungültig/Duplikate/leere Namen, unbrauchbare Schlagwort-Adressen (`topics.rs`), fehlendes `content/posts/`, ungültige Basis-URL.
6. **Tests:** pro Rückfall/Überspringen ein Test (Warnung vorhanden, kein Fehler, übrige Posts gebaut); Fehlerfälle der Seite brechen weiter ab.

## Risks / Trade-offs

- [Tippfehler fällt nicht mehr hart auf] → jede Warnung steht in `build`, `check` und `deploy`; ein späteres `--strict` für `check` wäre möglich (nicht Teil dieser Änderung).
- [Ein übersprungener Post verschwindet still von der Seite] → die Warnung nennt ihn klar; nur bei nicht einordenbaren Posts (kein Datum, kaputtes Frontmatter).
