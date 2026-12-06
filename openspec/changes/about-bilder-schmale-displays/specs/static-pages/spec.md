## MODIFIED Requirements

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
