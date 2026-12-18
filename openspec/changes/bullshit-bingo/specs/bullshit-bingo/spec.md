## ADDED Requirements

### Requirement: Seite Bingo
Unter `/bingo/` SHALL eine vom Generator erzeugte Seite im gemeinsamen Rahmen stehen, die ein `<div class="bingo-feld">` enthält. Die Bibliothek `bingo.js` baut in jedem solchen Element den Bingo-Editor dynamisch im Browser auf, ohne Neuladen und ohne Anfrage an einen Server.

#### Scenario: Seite öffnen
- **WHEN** `/bingo/` geöffnet wird
- **THEN** zeigt die Seite den Editor mit Titelfeld, Rastergröße, leerer Begriffsliste und Schaltflächen „Neu mischen“, „Speichern“ und „Als PDF herunterladen“

#### Scenario: Ohne JavaScript
- **WHEN** `/bingo/` bei deaktiviertem JavaScript geöffnet wird
- **THEN** erscheint ein Hinweis, dass das Bingo JavaScript braucht, mit Links zu den Beiträgen und Themen

### Requirement: Begriffe als Liste
Das Bingo SHALL über eine Liste von Begriffen angelegt werden, nicht Feld für Feld. Begriffe lassen sich einzeln hinzufügen und entfernen, mehrere Zeilen lassen sich auf einmal einfügen. Die Liste ist anfangs leer.

#### Scenario: Mehrere Zeilen einfügen
- **WHEN** drei Zeilen auf einmal in die Liste eingefügt werden
- **THEN** entstehen drei Begriffe

#### Scenario: Begriff entfernen
- **WHEN** ein Begriff aus der Liste entfernt wird
- **THEN** ist er in der Liste und nach dem nächsten Mischen im Raster nicht mehr enthalten

### Requirement: Zufällige Befüllung
Das Raster (3×3, 4×4 oder 5×5, Standard 5×5) SHALL zufällig aus den Begriffen der Liste befüllt werden, jeder Begriff höchstens einmal. Bei jedem neuen Mischen entsteht eine neue Anordnung. Gibt es mehr Begriffe als Felder, erscheint eine Zufallsauswahl. Gibt es weniger Begriffe als Felder, sind Mischen und PDF gesperrt, und eine Meldung nennt die fehlende Anzahl.

#### Scenario: Neu mischen
- **WHEN** 30 Begriffe in der Liste stehen und zweimal „Neu mischen“ gewählt wird
- **THEN** zeigt das Raster jedes Mal 25 verschiedene Begriffe aus der Liste, und die Anordnungen unterscheiden sich

#### Scenario: Zu wenige Begriffe
- **WHEN** bei 5×5 nur 20 Begriffe in der Liste stehen
- **THEN** zeigt die Seite eine Meldung „5 Begriffe fehlen“, und „Neu mischen“ und „Als PDF herunterladen“ sind gesperrt

### Requirement: Speichern nur im Browser
Das Bingo SHALL nur im `localStorage` des Browsers gespeichert werden, nie auf dem Server. „Speichern“ sichert Titel, Rastergröße, Begriffsliste und das aktuelle Raster. Beim nächsten Öffnen der Seite im selben Browser wird dieser Stand wiederhergestellt. Es gibt keinen Link, der ein Bingo transportiert, und die Seite sendet keine Daten. Ist der Speicher nicht nutzbar, bleibt das Bingo bedienbar, und eine Meldung weist darauf hin.

#### Scenario: Wiederherstellen
- **WHEN** ein Bingo gespeichert, die Seite neu geladen wird
- **THEN** stehen Titel, Begriffsliste und Raster wie gespeichert da

#### Scenario: Ohne Speichern
- **WHEN** Begriffe eingegeben werden, ohne zu speichern, und die Seite neu geladen wird
- **THEN** ist der Editor leer

#### Scenario: Speicher gesperrt
- **WHEN** der Browser den Zugriff auf `localStorage` verweigert
- **THEN** funktionieren Mischen und PDF weiter, und eine Meldung sagt, dass nichts gespeichert werden kann

### Requirement: PDF-Download
„Als PDF herunterladen“ SHALL im Browser eine PDF-Datei im Format A4 erzeugen und zum Download anbieten. Sie enthält den Titel und das Raster mit allen Begriffen, gut lesbar und für den Druck geeignet (Rahmen um jedes Feld, Begriffe zentriert und umgebrochen). Es werden keine Bibliotheken oder Dienste von Drittanbietern verwendet. Umlaute und ß sind darstellbar; ein Zeichen, das das PDF nicht darstellen kann, wird vor dem Download gemeldet.

#### Scenario: Download
- **WHEN** ein gültiges Raster vorliegt und „Als PDF herunterladen“ gewählt wird
- **THEN** lädt der Browser eine Datei `bingo.pdf` herunter, die mit `%PDF-` beginnt und Titel und alle Begriffe des Rasters enthält

#### Scenario: Nicht darstellbares Zeichen
- **WHEN** ein Begriff ein Zeichen enthält, das das PDF nicht darstellt
- **THEN** warnt die Seite vor dem Download mit dem Begriff

### Requirement: Bedienung auf allen Bildschirmen
Der Editor und das Raster SHALL bei jeder Breite ab 360 px ohne waagerechtes Scrollen nutzbar sein und in Hell und Dunkel gut lesbar bleiben.

#### Scenario: Handy
- **WHEN** `/bingo/` bei 360 px Breite geöffnet wird
- **THEN** liegt der Editor vollständig im Sichtbereich, und die Seite lässt sich nicht waagerecht scrollen
