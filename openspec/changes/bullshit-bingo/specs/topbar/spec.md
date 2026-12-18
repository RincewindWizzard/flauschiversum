## MODIFIED Requirements

### Requirement: Topbar auf jeder Seite
Jede Seite SHALL oben eine Topbar zeigen. Links steht der Titel „Flauschiversum“ in Lobster als Link auf `/`. Rechtsbündig stehen in dieser Reihenfolge die Links „Bingo“, „Beiträge“, „Themen“ und „Tipps und Tricks“ und danach das Suchfeld und der Hell/Dunkel-Umschalter. Alle Elemente der Topbar (Maskottchen, Titel, Menüs, Suchfeld samt Lupe) sind vertikal auf einer Linie zentriert. Auf Beitragsseiten wächst oder verdeckt die Topbar den Inhalt nicht, und sie bleibt beim Scrollen oben stehen.

#### Scenario: Aufbau am Desktop
- **WHEN** eine beliebige Seite bei 1280 px Breite geöffnet wird
- **THEN** steht links „Flauschiversum“, rechts „Bingo“, „Beiträge“, „Themen“, „Tipps und Tricks“ und das Suchfeld

#### Scenario: Vertikal zentriert
- **WHEN** eine beliebige Seite bei 1280 px Breite geöffnet wird
- **THEN** liegen die Mittelpunkte von Maskottchen, Titel, Links, Suchfeld und Umschalter auf derselben Linie (Abweichung höchstens 2 px)

#### Scenario: Titel führt zur Startseite
- **WHEN** auf einer Beitragsseite „Flauschiversum“ angeklickt wird
- **THEN** öffnet sich die Startseite `/`

#### Scenario: Leiste bleibt oben
- **WHEN** auf einer langen Seite gescrollt wird
- **THEN** bleibt die Topbar am oberen Rand sichtbar
