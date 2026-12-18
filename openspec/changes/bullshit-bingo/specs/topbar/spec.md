## MODIFIED Requirements

### Requirement: Topbar auf jeder Seite
Jede Seite SHALL oben eine Topbar zeigen. Links steht der Titel „Flauschiversum“ in Lobster als Link auf `/`. Rechtsbündig stehen in dieser Reihenfolge die Links „Beiträge“, „Themen“, „Tipps und Tricks“ und „Bingo“ und danach das Suchfeld und der Hell/Dunkel-Umschalter. Alle Elemente der Topbar (Maskottchen, Titel, Menüs, Suchfeld samt Lupe) sind vertikal auf einer Linie zentriert. Auf Beitragsseiten wächst oder verdeckt die Topbar den Inhalt nicht, und sie bleibt beim Scrollen oben stehen.

#### Scenario: Aufbau am Desktop
- **WHEN** eine beliebige Seite bei 1280 px Breite geöffnet wird
- **THEN** steht links „Flauschiversum“, rechts „Beiträge“, „Themen“, „Tipps und Tricks“, „Bingo“ und das Suchfeld

#### Scenario: Vertikal zentriert
- **WHEN** eine beliebige Seite bei 1280 px Breite geöffnet wird
- **THEN** liegen die Mittelpunkte von Maskottchen, Titel, Links, Suchfeld und Umschalter auf derselben Linie (Abweichung höchstens 2 px)

#### Scenario: Titel führt zur Startseite
- **WHEN** auf einer Beitragsseite „Flauschiversum“ angeklickt wird
- **THEN** öffnet sich die Startseite `/`

#### Scenario: Leiste bleibt oben
- **WHEN** auf einer langen Seite gescrollt wird
- **THEN** bleibt die Topbar am oberen Rand sichtbar

### Requirement: Topbar auf dem Handy
Auf Fenstern unter 48 em SHALL die Topbar den Titel, das Suchfeld bzw. einen Such-Knopf und einen Hamburger-Knopf (Symbol mit drei Strichen, zugänglicher Name „Menü“, mindestens 44 × 44 px) zeigen, Titel und Knopf in einer Zeile, das Suchfeld darunter. Der Knopf klappt eine Liste mit „Beiträge“, „Themen“, „Tipps und Tricks“ und „Bingo“ (als letzter Punkt) auf und beim zweiten Antippen wieder zu; die Liste ist ohne JavaScript über ein `details`-Element bedienbar.

#### Scenario: Menü am Handy
- **WHEN** eine Seite bei 360 px Breite geöffnet und der Menü-Knopf gedrückt wird
- **THEN** erscheinen „Beiträge“, „Themen“, „Tipps und Tricks“ und ganz unten „Bingo“ untereinander

#### Scenario: Hamburger-Knopf
- **WHEN** eine Seite bei 360 px Breite geöffnet wird
- **THEN** steht rechts neben dem Titel ein Knopf mit drei Strichen auf einer Linie mit dem Titel, und das Menü ist zugeklappt
