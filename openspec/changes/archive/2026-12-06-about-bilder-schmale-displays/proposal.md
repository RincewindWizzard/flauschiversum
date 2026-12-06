## Why

Auf https://flauschiversum.de/about/ ragen Bilder auf kleinen Displays seitlich aus dem Bildschirm heraus. Die Seite bindet ihr Bild unverändert als einfaches `<img>` ein (`![Ermeline](/images/Ermeline.jpg)`, Datei 750 × 564 px, Spec `static-pages`, Anforderung „Bilder auf Einzelseiten“). Bilder in Beiträgen sind davon nicht betroffen, weil sie als `figure.media` mit `max-width: 100%` ausgegeben werden (`style/media.css`); für ein einfaches `<img>` in `main.page` gibt es keine entsprechende Regel, und der globale Reset in `style/main.css` ändert daran nichts. Bei Bildschirmen schmaler als das Bild (plus Seitenrand) entsteht dadurch ein überstehendes Bild und waagerechtes Scrollen.

## What Changes

- Einfache Bilder (`<img>` ohne Klasse) im Textbereich von Einzelseiten (und damit auch von Beiträgen, falls dort rohes HTML ein solches Bild enthält) werden nie breiter als der Textbereich: `max-width: 100%` bei erhaltenem Seitenverhältnis (`height: auto`).
- Bilder mit eigener Klasse (z. B. `img.author`, Bilder in Karten, Karussell, `figure.media`) behalten ihr Aussehen.
- Es bleibt dabei, dass Bilder auf Einzelseiten unverändert eingebunden werden (kein Verkleinern der Datei, kein Wasserzeichen, keine Slideshow); nur die Darstellung passt sich der Breite an.

## Capabilities

### New Capabilities

(keine)

### Modified Capabilities

- `static-pages`: Anforderung „Bilder auf Einzelseiten“ um die Anpassung an schmale Bildschirme ergänzt.

## Impact

- `style/page.css` (Regel für `main.page img:not([class])`), keine Änderung an Vorlagen, Markdown oder HTML-Ausgabe.
- Neuer Playwright-Test: About-Seite bei 360 px Breite ohne waagerechtes Scrollen, Bild innerhalb des Textbereichs.
- Nicht Teil dieser Änderung: andere mögliche Überläufer auf kleinen Displays (breite Tabellen, lange Code-Zeilen, eingebettete Frames); der Test prüft die About-Seite gezielt, ein allgemeiner Überlauf-Test ist ein eigener Schritt, falls gewünscht.
