## ADDED Requirements

### Requirement: Seite Bingo
Unter `/bingo/` SHALL eine vom Generator erzeugte Seite im gemeinsamen Rahmen stehen, die ein `<div class="bingo-feld">` enthält. Die Bibliothek `bingo.js` baut in jedem solchen Element den Bingo-Editor dynamisch im Browser auf, ohne Neuladen und ohne Anfrage an einen Server. Im Menü steht der Punkt „Bingo“ als letzter, nach „Tipps und Tricks“ (am Handy im Hamburger-Menü ganz unten).

#### Scenario: Seite öffnen
- **WHEN** `/bingo/` geöffnet wird
- **THEN** zeigt die Seite den Editor mit Titelfeld, Wahl der Feldgröße (4×4 oder 5×5), Wahl des Modus („Selbst gemacht“ oder „Bullshit-Bingo“) und den Schaltflächen „Neu mischen“, „Speichern“ und „Als PDF herunterladen“

#### Scenario: Ohne JavaScript
- **WHEN** `/bingo/` bei deaktiviertem JavaScript geöffnet wird
- **THEN** erscheint ein Hinweis, dass das Bingo JavaScript braucht, mit Links zu den Beiträgen und Themen

### Requirement: Feldgröße wählbar
Das Spielfeld SHALL wahlweise 4×4 (16 Felder) oder 5×5 (25 Felder) haben, Standard 5×5. Ein Wechsel der Größe SHALL keine bereits getätigten Einträge oder Auswahlen verwerfen. Das Raster ist nie teilweise gefüllt: Kein Feld bleibt frei.

#### Scenario: Größe wechseln
- **WHEN** 30 Einträge in der Liste stehen, 5×5 gewählt ist und auf 4×4 gewechselt wird
- **THEN** bleiben alle 30 Einträge in der Liste erhalten, und das Raster zeigt 16 Begriffe daraus

#### Scenario: Zurückwechseln
- **WHEN** von 4×4 wieder auf 5×5 gewechselt wird
- **THEN** sind weiterhin alle Einträge vorhanden, und das Raster zeigt 25 Begriffe

### Requirement: Länge der Einträge
Jeder eigene Begriff im Modus „Selbst gemacht“ SHALL höchstens 150 Zeichen lang sein. Für die Begriffe von Ermeline gibt es keine Längen- oder Mengenbeschränkung. Das Eingabefeld begrenzt die Länge und zeigt die verbleibenden Zeichen. Zu lange eingefügte Zeilen werden auf 150 Zeichen gekürzt und gemeldet. Der Titel des Bingos ist auf 60 Zeichen begrenzt.

#### Scenario: Eingabe an der Grenze
- **WHEN** ein Begriff mit 150 Zeichen eingegeben wird und ein weiteres Zeichen folgen soll
- **THEN** wird das Zeichen nicht übernommen, und die Anzeige zeigt 0 verbleibende Zeichen

#### Scenario: Zu lange Zeile eingefügt
- **WHEN** eine Zeile mit 200 Zeichen eingefügt wird
- **THEN** wird der Eintrag auf 150 Zeichen gekürzt, und eine Meldung nennt den gekürzten Eintrag

### Requirement: Modus „Selbst gemacht“
Im Modus „Selbst gemacht“ SHALL die Nutzerin oder der Nutzer eine anfangs leere Liste eigener Begriffe mit höchstens 50 Einträgen pflegen, mindestens aber so viele, wie das Raster Felder hat. Einträge lassen sich einzeln hinzufügen, bearbeiten und löschen. Jeder Eintrag lässt sich als „auf jeden Fall dabei“ markieren; die markierten Einträge kommen sicher ins Raster, die übrigen Felder werden zufällig aus den nicht markierten Einträgen gezogen, jeder Eintrag höchstens einmal.

#### Scenario: Mehr Einträge als Felder
- **WHEN** 40 Einträge in der Liste stehen, keiner markiert ist und 5×5 gilt
- **THEN** zeigt das Raster 25 zufällig gezogene Einträge, und ein neues Mischen ergibt eine andere Auswahl

#### Scenario: Markierte Einträge sind sicher dabei
- **WHEN** 40 Einträge in der Liste stehen, 8 davon markiert sind und 5×5 gilt
- **THEN** enthält das Raster diese 8 und 17 zufällige weitere, ohne Doppelte, und bei jedem Mischen stehen die 8 wieder darin

#### Scenario: Obergrenze
- **WHEN** 50 Einträge in der Liste stehen und ein weiterer hinzugefügt oder eingefügt werden soll
- **THEN** wird er nicht übernommen, und eine Meldung nennt die Grenze von 50 Einträgen

#### Scenario: Einfügen über die Grenze
- **WHEN** 45 Einträge vorhanden sind und 10 Zeilen auf einmal eingefügt werden
- **THEN** werden 5 übernommen, und eine Meldung sagt, dass 5 Zeilen nicht mehr Platz hatten

#### Scenario: Zu viele markiert
- **WHEN** 30 Einträge markiert sind und 5×5 gilt
- **THEN** enthält das Raster 25 davon, und eine Meldung sagt, dass nur 25 Platz haben

#### Scenario: Eintrag bearbeiten
- **WHEN** ein Eintrag der Liste geändert wird
- **THEN** zeigt das Raster nach dem nächsten Mischen den geänderten Text, und die übrigen Einträge bleiben unverändert

#### Scenario: Eintrag löschen
- **WHEN** ein Eintrag aus der Liste gelöscht wird
- **THEN** ist er in der Liste und nach dem nächsten Mischen im Raster nicht mehr enthalten

#### Scenario: Mehrere Zeilen einfügen
- **WHEN** drei Zeilen auf einmal in die Liste eingefügt werden
- **THEN** entstehen drei Einträge

#### Scenario: Zu wenige Einträge
- **WHEN** bei 5×5 nur 20 Einträge in der Liste stehen
- **THEN** zeigt die Seite die Meldung „5 Einträge fehlen“, und „Neu mischen“ und „Als PDF herunterladen“ sind gesperrt

#### Scenario: Neu mischen
- **WHEN** 30 Einträge in der Liste stehen und zweimal „Neu mischen“ gewählt wird
- **THEN** zeigt das Raster jedes Mal 25 verschiedene Einträge aus der Liste, und die Anordnungen unterscheiden sich

### Requirement: Modus „Bullshit-Bingo“
Im Modus „Bullshit-Bingo“ SHALL die Nutzerin oder der Nutzer aus einer von Ermeline gepflegten Begriffsliste (`content-format`) die gewünschten Begriffe auswählen. Das Raster enthält diese Begriffe; fehlende Felder werden zufällig aus den übrigen Begriffen aufgefüllt, jeder Begriff höchstens einmal.

#### Scenario: Auswahl
- **WHEN** im Modus „Bullshit-Bingo“ 10 Begriffe ausgewählt sind und 5×5 gilt
- **THEN** enthält das Raster diese 10 Begriffe und 15 zufällige weitere aus der Liste, ohne Doppelte

#### Scenario: Jedes Mischen neu
- **WHEN** „Neu mischen“ gewählt wird
- **THEN** werden die Begriffe neu angeordnet und die zufällig aufgefüllten Felder neu gezogen

#### Scenario: Keine Auswahl
- **WHEN** nichts ausgewählt ist
- **THEN** wird das Raster vollständig zufällig aus der Liste befüllt

#### Scenario: Zu viel ausgewählt
- **WHEN** 30 Begriffe ausgewählt sind und 5×5 gilt
- **THEN** enthält das Raster 25 davon, und eine Meldung sagt, dass nur 25 Platz haben

#### Scenario: Auswahl bleibt beim Wechsel
- **WHEN** zwischen 4×4 und 5×5 gewechselt wird
- **THEN** bleibt die Auswahl erhalten

### Requirement: Felder abhaken
Die Felder des Rasters SHALL auf dem Bildschirm abgehakt werden können: Ein Klick oder Tipp hakt ein Feld ab, ein weiterer nimmt den Haken zurück. Jedes Feld ist ein bedienbarer Knopf mit Zustand (auch per Tastatur), und abgehakte Felder sehen auch ohne Farbunterschied deutlich anders aus. „Neu mischen“, ein Größenwechsel und „Alle Haken zurücksetzen“ nehmen alle Haken zurück. Die Haken stehen nicht im PDF. Sie bleiben nur im Browser und werden nie gesendet.

#### Scenario: Abhaken und zurücknehmen
- **WHEN** ein Feld angeklickt und danach noch einmal angeklickt wird
- **THEN** ist es nach dem ersten Klick abgehakt und nach dem zweiten wieder nicht

#### Scenario: Tastatur
- **WHEN** ein Feld per Tab fokussiert und mit Leertaste oder Eingabetaste ausgelöst wird
- **THEN** wird es abgehakt, und der Zustand ist für Hilfstechniken erkennbar (`aria-pressed`)

#### Scenario: Neu mischen
- **WHEN** Felder abgehakt sind und „Neu mischen“ gewählt wird
- **THEN** sind danach keine Felder abgehakt

#### Scenario: Alle zurücksetzen
- **WHEN** „Alle Haken zurücksetzen“ gewählt wird
- **THEN** sind alle Felder unabgehakt, das Raster selbst bleibt unverändert

#### Scenario: PDF ohne Haken
- **WHEN** Felder abgehakt sind und das PDF heruntergeladen wird
- **THEN** zeigt das PDF alle Felder unabgehakt

### Requirement: Bingo erkennen
Sind alle Felder einer Reihe (horizontal), einer Spalte (vertikal) oder einer der beiden Diagonalen abgehakt, SHALL die Seite „Bingo!“ melden: gut sichtbar, als Statusmeldung für Hilfstechniken und mit dem überraschten Maskottchen Flauschi (`/images/flauschi_surprised.svg`, dekorativ, `alt=""`). Die Meldung erlischt, sobald keine Linie mehr vollständig ist. Es gibt kein freies Mittelfeld; jedes Feld muss abgehakt werden.

#### Scenario: Reihe voll
- **WHEN** alle Felder einer Reihe abgehakt sind
- **THEN** erscheint „Bingo!“ mit dem überraschten Flauschi

#### Scenario: Spalte voll
- **WHEN** alle Felder einer Spalte abgehakt sind
- **THEN** erscheint „Bingo!“ mit dem überraschten Flauschi

#### Scenario: Diagonale voll
- **WHEN** alle Felder einer der beiden Diagonalen abgehakt sind
- **THEN** erscheint „Bingo!“ mit dem überraschten Flauschi

#### Scenario: Mittelfeld zählt
- **WHEN** bei 5×5 alle Felder einer Reihe außer dem Mittelfeld abgehakt sind
- **THEN** erscheint keine Meldung

#### Scenario: Haken zurückgenommen
- **WHEN** nach „Bingo!“ ein Haken der vollständigen Linie zurückgenommen wird und keine andere Linie voll ist
- **THEN** verschwindet die Meldung

### Requirement: Modi bleiben getrennt
Die Einträge, Markierungen und die Auswahl beider Modi SHALL unabhängig voneinander erhalten bleiben: Ein Wechsel des Modus verwirft nichts, und jeder Modus hat sein eigenes Raster.

#### Scenario: Modus wechseln
- **WHEN** im Modus „Selbst gemacht“ Einträge stehen und zu „Bullshit-Bingo“ und zurück gewechselt wird
- **THEN** stehen die eigenen Einträge unverändert in der Liste

### Requirement: Speichern nur im Browser
Das Bingo SHALL nur im `localStorage` des Browsers gespeichert werden, nie auf dem Server und nie in einem Link. „Speichern“ sichert den gesamten Stand und stellt ihn beim nächsten Öffnen im selben Browser wieder her. Abgehakte Felder SHALL sofort gespeichert werden, ohne weiteren Klick; dabei wird das aktuelle Raster mitgesichert, damit die Haken zum selben Raster gehören. Ist der Speicher nicht nutzbar, bleibt das Bingo bedienbar, und eine Meldung weist darauf hin.

#### Scenario: Wiederherstellen
- **WHEN** ein Bingo gespeichert und die Seite neu geladen wird
- **THEN** stehen Titel, Modus, Größe, Einträge, Auswahl und Raster wie gespeichert da

#### Scenario: Haken sofort gespeichert
- **WHEN** Felder abgehakt werden, ohne „Speichern“ zu wählen, und die Seite neu geladen wird
- **THEN** stehen dasselbe Raster und dieselben Haken wieder da

#### Scenario: Ohne Speichern
- **WHEN** Einträge eingegeben werden, ohne zu speichern, und die Seite neu geladen wird
- **THEN** ist der Editor leer (solange nichts abgehakt wurde)

#### Scenario: Speicher gesperrt
- **WHEN** der Browser den Zugriff auf `localStorage` verweigert
- **THEN** funktionieren Mischen und PDF weiter, und eine Meldung sagt, dass nichts gespeichert werden kann

### Requirement: PDF-Download
„Als PDF herunterladen“ SHALL im Browser eine PDF-Datei `bingo.pdf` im Format A4 hoch erzeugen und zum Download anbieten, ohne Bibliotheken oder Dienste von Drittanbietern. Abgehakte Felder erscheinen im PDF unabgehakt. Umlaute und ß sind darstellbar; ein Zeichen, das das PDF nicht darstellen kann, wird vor dem Download gemeldet.

#### Scenario: Download
- **WHEN** ein gültiges Raster vorliegt und „Als PDF herunterladen“ gewählt wird
- **THEN** lädt der Browser eine Datei `bingo.pdf` herunter, die mit `%PDF-` beginnt und alle Begriffe des Rasters enthält

#### Scenario: Nicht darstellbares Zeichen
- **WHEN** ein Begriff ein Zeichen enthält, das das PDF nicht darstellt
- **THEN** warnt die Seite vor dem Download mit dem Begriff

### Requirement: PDF im Design der Webseite
Das PDF SHALL dem Design der Webseite im hellen Farbschema folgen: oben das Maskottchen Flauschi (`flauschi_normal.svg`) und der Titel „Flauschiversum-BINGO“ in der Lobster-Schrift der Seite, darunter, wenn angegeben, der Titel des Bingos, dann das quadratische Raster mit Rahmen um jedes Feld. Die Begriffe stehen zentriert, umgebrochen und gut lesbar.

#### Scenario: Kopf im Seitendesign
- **WHEN** das PDF geöffnet wird
- **THEN** stehen oben Flauschi (normal) und der Titel „Flauschiversum-BINGO“ in Lobster, in den Farben der Seite, und darunter das Raster auf einer A4-Seite

#### Scenario: Lange Begriffe
- **WHEN** ein Begriff mit 150 Zeichen im Raster steht
- **THEN** ist er im Feld vollständig lesbar, indem er umgebrochen und bei Bedarf in kleinerer Schrift gesetzt wird

### Requirement: Bedienung auf allen Bildschirmen
Der Editor und das Raster SHALL bei jeder Breite ab 360 px ohne waagerechtes Scrollen nutzbar sein und in Hell und Dunkel gut lesbar bleiben.

#### Scenario: Handy
- **WHEN** `/bingo/` bei 360 px Breite geöffnet wird
- **THEN** liegt der Editor vollständig im Sichtbereich, und die Seite lässt sich nicht waagerecht scrollen
