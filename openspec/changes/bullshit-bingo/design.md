## Context

Die Seite wird statisch gebaut (Rust-Generator, Askama-Vorlagen); JavaScript liegt in `assets/js/` (`media.js`, `search.js`, `toc.js`, `topbar.js`) und wird mit Hash in der URL eingebunden (`src/site.rs`). Generatorseiten wie `/suche/` und `/themen/` haben eigene Vorlagen und stehen in `RESERVED_PATHS`. Die Topbar-Navigation steht in `templates/layout.html`. Spezifiziert ist: keine Drittanbieter-Ressourcen, kein jQuery, Inhalte auch ohne JavaScript nutzbar (Spec `site-layout`).

## Goals / Non-Goals

**Goals:** Bingo anlegen, zufällig befüllen, lokal speichern, als PDF herunterladen, alles im Browser; Einbindung über ein `div` mit Klasse `bingo-feld`.
**Non-Goals:** Server-Speicherung, Konten, teilbare Links/URLs mit Inhalt, mehrere gespeicherte Bingos mit Verwaltung, Mehrspielerfunktion, Abhaken am Bildschirm.

## Decisions

1. **Seite `/bingo/` vom Generator**, nicht als Markdown-Seite: Sie braucht ein Skript und eine eigene Vorlage (`templates/bingo.html`, erweitert `layout.html`). Der Pfad `bingo` kommt zu `RESERVED_PATHS`, damit kein Beitrag oder keine Einzelseite ihn belegt.
2. **Bibliothek `assets/js/bingo.js`**, in `layout.html` per `<script defer>` im Seitenkopf eingebunden, **nur auf `/bingo/`** (über denselben Block `scripts` wie die Suche), nicht auf jeder Seite. Beim Laden sucht sie `document.querySelectorAll(".bingo-feld")` und initialisiert jedes Element; das `div` bleibt leer bzw. enthält nur den Hinweis ohne JavaScript. Dadurch lässt sich das Bingo später auch in einem Beitrag per HTML einbetten. Keine Frameworks.
3. **Bedienung:** Titelfeld, Auswahl der Rastergröße (3×3, 4×4, 5×5; Standard 5×5), eine **Liste für Begriffe** (ein Eingabefeld pro Begriff mit „Hinzufügen“/„Entfernen“; zusätzlich Einfügen mehrerer Zeilen auf einmal), Schaltflächen „Neu mischen“, „Speichern“, „Als PDF herunterladen“. Das Spielfeld zeigt die gezogenen Begriffe als Raster.
4. **Zufällige Befüllung:** Fisher-Yates-Mischung der Begriffsliste mit `crypto.getRandomValues`; die ersten N×N Begriffe füllen das Raster. Sind es mehr Begriffe als Felder, erscheinen nur zufällig ausgewählte; sind es weniger als Felder, ist „Neu mischen“ und PDF gesperrt und eine Meldung nennt die fehlende Anzahl. Die Liste ist **nicht** vorbefüllt.
5. **Speichern (`localStorage`):** ein Schlüssel `flauschiversum.bingo` mit JSON `{titel, groesse, begriffe[], felder[]}`. Beim Laden wird er gelesen; fehlt er oder ist er ungültig, startet die Seite leer. Schreib- und Lesefehler (privater Modus) werden abgefangen und mit einer Meldung angezeigt. „Speichern“ sichert Liste, Titel und das aktuelle Raster; ohne Klick bleibt nichts bestehen. Es gibt nur ein gespeichertes Bingo je Browser. Es werden keine Daten gesendet, kein Cookie gesetzt.
6. **PDF im Browser, ohne Fremdbibliothek.** Empfehlung: ein kleiner eigener PDF-Schreiber in `bingo.js` (A4 hoch, Titel oben, Raster mit Rahmen, Begriffe zentriert und umgebrochen, Standardschrift Helvetica im WinAnsi-Zeichensatz, Download als Blob). Vorteil: keine Abhängigkeit, wenige KB, passt zu „keine Drittanbieter“. Grenze: Zeichen außerhalb von WinAnsi (z. B. Emoji, kyrillisch) werden durch `?` ersetzt und der Nutzer vorher gewarnt. Alternative: `jsPDF` unter `assets/vendor/` einchecken (MIT, ~300 KB; volle Unicode-Schrift nur mit eingebetteter Schrift); oder `window.print()` mit Druck-Stylesheet („Als PDF speichern“ im Druckdialog) — ohne eigenen Download.
7. **Menüpunkt:** In `layout.html` steht „Bingo“ als erster Eintrag der `topnav`-Liste, vor „Beiträge“. Auf schmalen Bildschirmen gilt dieselbe Reihenfolge.
8. **Ohne JavaScript:** Die Seite zeigt eine `<noscript>`-Meldung („Das Bingo braucht JavaScript“) mit Links zu Beiträgen und Themen; das ist die einzige Ausnahme von „Inhalte ohne JavaScript nutzbar“ und wird in `site-layout` vermerkt.
9. **Tests:** Rust: Seite `/bingo/` existiert, Menüpunkt steht an erster Stelle auf allen Seiten, Skript nur auf `/bingo/` eingebunden, `bingo` reserviert; Snapshot. Browser (Playwright, `tests/browser/`): Begriffe eintragen → Raster füllt sich, zwei Mal mischen ergibt verschiedene Anordnungen, Speichern und Neuladen stellt wieder her, PDF-Download liefert eine Datei mit `%PDF-`-Kopf und den Begriffen, 360-px-Breite ohne waagerechtes Scrollen.

## Risks / Trade-offs

- [Eigener PDF-Schreiber ist Wartungsaufwand und hat Zeichensatz-Grenzen] → klein halten, Warnung vor nicht darstellbaren Zeichen, Test gegen Umlaute/ß.
- [`localStorage` kann leer oder gesperrt sein] → Funktion bleibt ohne Speichern nutzbar, Meldung statt Fehler.
- [Zu wenige Begriffe für das Raster] → klare Meldung mit fehlender Anzahl, kein stilles Auffüllen mit Dubletten.
