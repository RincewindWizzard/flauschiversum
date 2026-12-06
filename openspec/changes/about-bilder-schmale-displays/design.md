## Context

`content/pages/autoren.md` (About, Titel „About“) enthält `![Ermeline](/images/Ermeline.jpg)`. Für Einzelseiten gibt der Generator Bilder unverändert aus (Spec `static-pages`, Anforderung „Bilder auf Einzelseiten“), also als `<img src="/images/Ermeline.jpg" alt="Ermeline">` ohne Größenangaben und ohne Umhüllung; die Datei ist 750 × 564 px groß. Der Textbereich `main.page` ist höchstens `--contentwidth` (38em) breit und hat 1em Innenabstand. `style/media.css` begrenzt nur `figure.media img` (`max-width: 100%; height: auto`); `style/main.css` setzt alle `img` nur auf `margin/padding/border: 0`. Auf Bildschirmen schmaler als etwa 750 px zuzüglich Seitenrand ist das Bild deshalb breiter als der Text und ragt hinaus. `img.author` (`style/autoren.css`) hat eine feste Höhe (`9em`) und floatet; Bilder in Übersichten und Karten haben eigene Regeln.

## Goals / Non-Goals

**Goals:** Kein Bild im Textbereich ragt über dessen Breite hinaus, auf jeder Bildschirmbreite; das Seitenverhältnis bleibt erhalten.
**Non-Goals:** Bilddateien verkleinern, Größenvarianten oder `srcset` für Einzelseiten (widerspräche der Spec „unverändert“), andere Überläufer (Tabellen, Code, Frames), das Aussehen von Beitragsbildern.

## Decisions

### 1. Regel auf `main.page`

In `style/page.css`:

```css
main.page img:not([class]) {
  max-width: 100%;
  height: auto;
}
```

`:not([class])` trifft die einfachen Markdown-Bilder, lässt aber `img.author` (feste Höhe, Float) und alle anderen Bilder mit Klasse unverändert; `figure.media img` hat bereits dieselbe Begrenzung. `height: auto` ist nötig, weil ein Bild mit `width`/`height`-Attributen sonst beim Verkleinern der Breite verzerrt würde. Die Regel gilt für Beiträge und Einzelseiten gleichermaßen (gemeinsamer Rahmen `main.page`), schützt also auch rohes HTML-`<img>` in Beiträgen.

*Alternative:* globale Regel `img { max-width: 100%; height: auto }` im Reset — verworfen, weil sie Bilder in Kopf, Karten, Favicon-Mascot und `img.author` mitverändern würde. *Alternative:* `object-fit`/feste Breite — verworfen, weil Seitenverhältnis und Originalgröße auf großen Bildschirmen erhalten bleiben sollen (das Bild wird nie größer als seine Dateigröße, `max-width` verkleinert nur).

### 2. Test

Playwright (`tests/browser/layout.mjs`): About-Seite (`/about/`) bei 360 px und bei 1280 px Breite öffnen. Auf 360 px gilt `scrollWidth <= clientWidth` (kein waagerechtes Scrollen), und das Bild liegt vollständig innerhalb des Textbereichs (`rechter Rand <= rechter Rand von main.page`); auf 1280 px ist das Bild so breit wie `min(Originalbreite, Breite des Textbereichs)` (der Textbereich ist mit rund 700 px schmaler als das 750 px breite Original, das Bild wird also auch auf dem Desktop auf die Textbreite verkleinert). Hell und dunkel sind unerheblich (keine Farbregel).

## Risks / Trade-offs

- [Bilder mit Klasse laufen weiter über] → in den vorhandenen Inhalten gibt es keine; ein künftiges Bild mit eigener Klasse braucht eine eigene Begrenzung (Hinweis im Kommentar der Regel).
- [Die Regel trifft Bilder, die bewusst schmaler als der Text sein sollen] → `max-width` verkleinert nur, nie vergrößert; kleine Bilder bleiben klein.
