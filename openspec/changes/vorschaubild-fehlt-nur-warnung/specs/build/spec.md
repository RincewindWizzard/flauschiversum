## MODIFIED Requirements

### Requirement: Inhalte prüfen
`flauschiversum check` SHALL alle Inhalte prüfen, ohne etwas zu schreiben: Frontmatter, doppelte URLs, Bildreferenzen und interne Links. Probleme in einzelnen Posts, Einzelseiten, Medien und Weiterleitungen sind Warnungen und beenden das Programm nicht: Im Zweifel wird veröffentlicht. Nur Fehler, die die ganze Seite unbrauchbar machen (zum Beispiel eine kaputte `content/tags.yaml` oder ein fehlendes Verzeichnis `content/posts/`), beenden das Programm mit einem Exit-Code ungleich 0. `build` führt dieselben Prüfungen aus.

#### Scenario: Kaputter interner Link
- **WHEN** ein Post auf `/2014/01/gibts-nicht/` verlinkt und diese URL nicht erzeugt wird
- **THEN** meldet `check` eine Warnung mit Post und Link

#### Scenario: Alles in Ordnung
- **WHEN** `check` auf den aktuellen Inhalten läuft
- **THEN** endet es mit Exit-Code 0

### Requirement: Weiterleitungen prüfen und erzeugen
Der Build SHALL die Datei `content/redirects.yaml` (Liste `von: nach`, jeweils interne Pfade mit führendem und abschließendem `/`) auswerten und für jeden Eintrag unter dem alten Pfad eine Weiterleitungsseite erzeugen. Verweist ein Eintrag auf sich selbst, hat ein Ziel, das nicht existiert, oder liegt die alte Adresse auf einer vorhandenen Seite, warnt der Build mit der Angabe des Eintrags und ignoriert ihn; die übrigen Weiterleitungen und die Seite werden normal erzeugt. Die Datei darf fehlen.

#### Scenario: Gültige Weiterleitung
- **WHEN** `content/redirects.yaml` den Eintrag `/kategorie/basteln/: /tag/basteln/` enthält
- **THEN** gibt es unter `/kategorie/basteln/` eine Weiterleitungsseite auf `/tag/basteln/`

#### Scenario: Ziel existiert nicht
- **WHEN** ein Eintrag auf `/tag/gibtsnicht/` verweist
- **THEN** warnt der Build mit dem Eintrag, ignoriert ihn und läuft weiter

#### Scenario: Alte Adresse belegt
- **WHEN** die alte Adresse eines Eintrags bereits eine Seite hat
- **THEN** warnt der Build mit der Adresse, ignoriert den Eintrag und läuft weiter

#### Scenario: Keine Datei
- **WHEN** `content/redirects.yaml` fehlt
- **THEN** baut der Build ohne Weiterleitungen und ohne Fehler

### Requirement: Schlagworte prüfen
Der Build SHALL jedes Schlagwort eines Posts gegen `content/tags.yaml` prüfen. Ein unbekanntes Schlagwort wird als Warnung mit Post, Wert und – wenn vorhanden – dem ähnlichsten erlaubten Schlagwort gemeldet und aus dem Post entfernt; der Post wird veröffentlicht. Doppelte Schlagworte in einem Post und Schlagworte, die weniger als zwei Posts tragen, werden als Warnung gemeldet. Hat ein Post noch ein Feld `category`, meldet der Build eine Warnung mit dem Hinweis, den Wert als Schlagwort zu führen; das Feld wird sonst ignoriert.

#### Scenario: Tippfehler im Schlagwort
- **WHEN** ein Post `tags: [Kazen]` angibt und „Katzen“ erlaubt ist
- **THEN** warnt der Build mit Post, „Kazen“ und dem Vorschlag „Katzen“, der Post erscheint ohne dieses Schlagwort, und der Build läuft weiter

#### Scenario: Altes Feld category
- **WHEN** ein Post noch `category: basteln` im Frontmatter hat
- **THEN** baut der Build weiter und meldet eine Warnung, die Post und Feld nennt und rät, „basteln“ in `tags` zu führen

#### Scenario: Schlagwort nur einmal benutzt
- **WHEN** ein erlaubtes Schlagwort nur von einem Post getragen wird
- **THEN** meldet der Build eine Warnung, und die Seite des Schlagworts wird trotzdem erzeugt
