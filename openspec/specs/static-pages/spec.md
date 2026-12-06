# static-pages Specification

## Purpose

Beschreibt die Einzelseiten außerhalb des Blog-Stroms (About, Impressum, Tipps und Tricks): wie sie dargestellt werden und worin sie sich von Posts unterscheiden.

## Requirements

### Requirement: Darstellung einer Einzelseite
Eine Einzelseite SHALL im gemeinsamen Rahmen (siehe `site-layout`) ihren Titel als Überschrift zeigen, darunter den aus Markdown erzeugten Inhalt. Datum, Autor, Vorschaubild und Kontaktlink wie bei Posts gibt es nicht.

#### Scenario: Impressum
- **WHEN** `/impressum/` geöffnet wird
- **THEN** zeigt die Seite die Überschrift „Impressum“ und den Inhalt aus `src/pages/impressum.md`

### Requirement: Bilder auf Einzelseiten
Bilder auf Einzelseiten SHALL unverändert mit ihrer angegebenen URL eingebunden werden: ohne Größenvarianten, ohne Wasserzeichen und ohne Slideshow. Die Darstellung SHALL sich der Breite anpassen: Ein einfaches Bild im Textbereich ist nie breiter als der Textbereich, behält sein Seitenverhältnis und wird nie über seine natürliche Größe hinaus vergrößert.

#### Scenario: Bild auf der About-Seite
- **WHEN** die About-Seite `![Ermeline](/images/Ermeline.jpg)` enthält
- **THEN** zeigt sie das Bild direkt von `/images/Ermeline.jpg`

#### Scenario: Schmales Display
- **WHEN** die About-Seite auf einem Bildschirm geöffnet wird, der schmaler ist als das Bild (z. B. 360 px)
- **THEN** liegt das Bild vollständig innerhalb des Textbereichs, die Seite lässt sich nicht waagerecht scrollen, und das Seitenverhältnis des Bildes ist unverändert

#### Scenario: Breites Display
- **WHEN** die About-Seite auf einem breiten Bildschirm (z. B. 1280 px) geöffnet wird
- **THEN** ist das Bild so breit wie das Original, höchstens aber so breit wie der Textbereich, und nie größer

### Requirement: Einzelseiten nicht im Blog-Strom
Einzelseiten SHALL weder auf den Indexseiten noch im RSS-Feed erscheinen. Erreichbar sind sie über die Hauptnavigation.

#### Scenario: Feed ohne Einzelseiten
- **WHEN** der RSS-Feed erzeugt wird
- **THEN** enthält er keinen Eintrag für „Impressum“, „About“ oder „Tipps und Tricks“
