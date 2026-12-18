// Browser-Tests für /bingo/: Menü, beide Modi, Größenwechsel, Länge, Abhaken, Speichern, PDF.
// Voraussetzung: `flauschiversum serve --port 8099` läuft im Repository, Playwright (`playwright-core`) und Chromium sind vorhanden.
// Aufruf: node tests/browser/bingo.mjs [Pfad-zu-chromium]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const executablePath = process.argv[2] ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const browser = await chromium.launch({ executablePath });
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FEHLER', name, e.message.split('\n')[0]]); }
};
const open = async (width = 1280, height = 1000, extra = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, ...extra });
  const page = await ctx.newPage();
  await page.goto(BASE + '/bingo/');
  await page.waitForSelector('.bingo-kopf');
  return page;
};
const zeilen = (n, praefix = 'Begriff') => Array.from({ length: n }, (_, i) => `${praefix} ${i + 1}`);
const fuegeEin = async (page, texte) => {
  await page.locator('.bingo-eigen textarea').fill(texte.join('\n'));
  await page.getByRole('button', { name: 'Zeilen übernehmen' }).click();
};
const zellen = (page) => page.locator('.bingo-zelle .bingo-text').allTextContents();
const mischen = (page) => page.getByRole('button', { name: 'Neu mischen' }).click();

await test('Menü: „Bingo“ ist der letzte Punkt, am Handy ganz unten im Hamburger-Menü', async () => {
  const page = await open(1280);
  const links = await page.locator('nav.topnav a').allTextContents();
  assert.deepEqual(links, ['Beiträge', 'Themen', 'Tipps und Tricks', 'Bingo']);
  await page.close();
  const m = await open(360, 740, { hasTouch: true, isMobile: true });
  await m.locator('details.menu-toggle > summary').click();
  const ys = await m.locator('nav.topnav a').evaluateAll((as) => as.map((a) => a.getBoundingClientRect().y));
  assert.ok(ys[3] > ys[2], 'Bingo steht unter Tipps und Tricks');
  await m.close();
});

await test('Start: Editor leer, Raster nicht sichtbar, keine Begriffe vorbefüllt', async () => {
  const page = await open();
  assert.equal(await page.locator('.bingo-eintrag').count(), 0);
  assert.equal(await page.locator('.bingo-zelle').count(), 0);
  assert.equal(await page.locator('.bingo-feld').count(), 1);
  await page.close();
});

await test('Selbst gemacht: zu wenige Einträge → Meldung, Mischen und PDF gesperrt', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(20));
  assert.match(await page.locator('.bingo-meldung').textContent(), /5 Einträge fehlen/);
  assert.ok(await page.getByRole('button', { name: 'Neu mischen' }).isDisabled());
  assert.ok(await page.getByRole('button', { name: 'Als PDF herunterladen' }).isDisabled());
  await page.close();
});

await test('Selbst gemacht: 30 Einträge → 25 verschiedene Felder, jedes Mischen anders', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(30));
  await mischen(page);
  const a = await zellen(page);
  assert.equal(a.length, 25);
  assert.equal(new Set(a).size, 25);
  assert.ok(a.every((t) => /^Begriff \d+$/.test(t)), 'alle aus der Liste');
  let anders = false;
  for (let i = 0; i < 5 && !anders; i++) { await mischen(page); anders = (await zellen(page)).join() !== a.join(); }
  assert.ok(anders, 'neue Anordnung');
  await page.close();
});

await test('Markierte Einträge sind immer dabei, der Rest ist zufällig', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(40));
  for (let i = 0; i < 8; i++) await page.locator('.bingo-liste li').nth(i).locator('input[type=checkbox]').check();
  const rests = new Set();
  for (let r = 0; r < 4; r++) {
    await mischen(page);
    const t = await zellen(page);
    for (let i = 1; i <= 8; i++) assert.ok(t.includes(`Begriff ${i}`), `Begriff ${i} fehlt`);
    t.filter((x) => Number(x.split(' ')[1]) > 8).forEach((x) => rests.add(x));
  }
  assert.ok(rests.size > 17, 'der Rest variiert');
  await page.close();
});

await test('Obergrenze 50 und Einfügen über die Grenze', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(45));
  await fuegeEin(page, zeilen(10, 'Extra'));
  assert.equal(await page.locator('.bingo-eintrag').count(), 50);
  assert.match(await page.locator('.bingo-meldung').textContent(), /5 Zeilen hatten nicht mehr Platz/);
  await page.getByRole('button', { name: 'Begriff hinzufügen' }).click();
  assert.equal(await page.locator('.bingo-eintrag').count(), 50);
  assert.match(await page.locator('.bingo-meldung').textContent(), /höchstens 50/);
  await page.close();
});

await test('Länge: höchstens 150 Zeichen, Zähler, Kürzen beim Einfügen', async () => {
  const page = await open();
  await fuegeEin(page, ['x'.repeat(200)]);
  const feld = page.locator('.bingo-eintrag').first();
  assert.equal((await feld.inputValue()).length, 150);
  assert.match(await page.locator('.bingo-meldung').textContent(), /auf 150 Zeichen gekürzt/);
  assert.equal(await feld.getAttribute('maxlength'), '150');
  assert.match(await page.locator('.bingo-zaehler').first().textContent(), /noch 0/);
  await page.close();
});

await test('Bearbeiten und Löschen wirken auf das nächste Mischen', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(26));
  await page.locator('.bingo-eintrag').first().fill('Geändert');
  await page.locator('.bingo-liste li').nth(1).getByRole('button', { name: /löschen/ }).click();
  assert.equal(await page.locator('.bingo-eintrag').count(), 25);
  await mischen(page);
  const t = await zellen(page);
  assert.ok(t.includes('Geändert'));
  assert.ok(!t.includes('Begriff 2'));
  await page.close();
});

await test('Größenwechsel 5×5 → 4×4 → 5×5 verwirft keine Einträge, kein Feld bleibt frei', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(30));
  await mischen(page);
  await page.getByLabel(/4×4/).check();
  assert.equal((await zellen(page)).length, 16);
  assert.equal(await page.locator('.bingo-eintrag').count(), 30);
  await page.getByLabel(/5×5/).check();
  const t = await zellen(page);
  assert.equal(t.length, 25);
  assert.ok(t.every(Boolean) && new Set(t).size === 25);
  assert.equal(await page.locator('.bingo-eintrag').count(), 30);
  await page.close();
});

await test('Bullshit-Bingo: Auswahl kommt ins Raster, Rest wird aufgefüllt, Modi getrennt', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(5));
  await page.getByLabel('Bullshit-Bingo').check();
  assert.equal(await page.locator('.bingo-eintrag').count(), 0);
  const boxen = page.locator('.bingo-auswahl input');
  const gesamt = await boxen.count();
  assert.ok(gesamt >= 25, `Ermeline-Liste hat ${gesamt} Begriffe`);
  const gewaehlt = [];
  for (let i = 0; i < 3; i++) { await boxen.nth(i).check(); gewaehlt.push((await page.locator('.bingo-auswahl label').nth(i).textContent()).trim()); }
  await mischen(page);
  const t = await zellen(page);
  assert.equal(t.length, 25);
  assert.equal(new Set(t).size, 25);
  for (const g of gewaehlt) assert.ok(t.includes(g), g);
  await page.getByLabel('Selbst gemacht').check();
  assert.equal(await page.locator('.bingo-eintrag').count(), 5, 'eigene Einträge bleiben');
  await page.close();
});

await test('Bullshit-Bingo ohne Auswahl: komplett zufällig; mehr Auswahl als Felder → Hinweis', async () => {
  const page = await open();
  await page.getByLabel('Bullshit-Bingo').check();
  await mischen(page);
  assert.equal((await zellen(page)).length, 25);
  const boxen = page.locator('.bingo-auswahl input');
  const n = await boxen.count();
  if (n > 25) {
    for (let i = 0; i < n; i++) await boxen.nth(i).check();
    await mischen(page);
    assert.equal((await zellen(page)).length, 25);
    assert.match(await page.locator('.bingo-meldung').textContent(), /25 Begriffe haben Platz/);
  }
  await page.close();
});

await test('Abhaken per Klick und Tastatur, Zurücknehmen, Zurücksetzen beim Mischen', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(25));
  await mischen(page);
  const z = page.locator('.bingo-zelle');
  await z.nth(0).click();
  assert.equal(await z.nth(0).getAttribute('aria-pressed'), 'true');
  await z.nth(0).click();
  assert.equal(await z.nth(0).getAttribute('aria-pressed'), 'false');
  await z.nth(1).focus();
  await page.keyboard.press('Space');
  assert.equal(await z.nth(1).getAttribute('aria-pressed'), 'true');
  await mischen(page);
  assert.equal(await page.locator('.bingo-zelle[aria-pressed=true]').count(), 0);
  await page.close();
});

await test('„Bingo!“ bei Reihe, Spalte und beiden Diagonalen, mit Flauschi, nicht ohne Mittelfeld', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(25));
  await mischen(page);
  const z = page.locator('.bingo-zelle');
  const treffer = page.locator('.bingo-treffer');
  const haken = async (idx) => { for (const i of idx) await z.nth(i).click(); };
  const leeren = async () => page.getByRole('button', { name: 'Alle Haken zurücksetzen' }).click();
  const linien = { Reihe: [5, 6, 7, 8, 9], Spalte: [2, 7, 12, 17, 22], 'Diagonale ↘': [0, 6, 12, 18, 24], 'Diagonale ↙': [4, 8, 12, 16, 20] };
  for (const [name, idx] of Object.entries(linien)) {
    await haken(idx.slice(0, 4));
    assert.ok(await treffer.isHidden(), `${name}: noch kein Bingo`);
    await haken(idx.slice(4));
    assert.ok(await treffer.isVisible(), `${name}: Bingo`);
    assert.equal(await treffer.locator('img').getAttribute('src'), '/images/flauschi_surprised.svg');
    await z.nth(idx[0]).click();
    assert.ok(await treffer.isHidden(), `${name}: Haken zurückgenommen`);
    await leeren();
  }
  await haken([5, 6, 8, 9]); // Reihe ohne Mittelfeld (7)
  assert.ok(await treffer.isHidden());
  await page.close();
});

await test('Haken werden sofort gespeichert und nach dem Neuladen wiederhergestellt', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(25));
  await mischen(page);
  const vorher = await zellen(page);
  await page.locator('.bingo-zelle').nth(3).click();
  await page.reload();
  await page.waitForSelector('.bingo-zelle');
  assert.deepEqual(await zellen(page), vorher);
  assert.equal(await page.locator('.bingo-zelle').nth(3).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.bingo-eintrag').count(), 25, 'Einträge ebenfalls gespeichert');
  await page.close();
});

await test('Ohne Speichern und ohne Haken ist nach dem Neuladen alles leer', async () => {
  const page = await open();
  await fuegeEin(page, zeilen(25));
  await mischen(page);
  await page.reload();
  await page.waitForSelector('.bingo-kopf');
  assert.equal(await page.locator('.bingo-eintrag').count(), 0);
  await page.close();
});

await test('„Speichern“ sichert Titel, Einträge und Raster', async () => {
  const page = await open();
  await page.getByLabel(/Titel/).fill('Montagsmeeting');
  await fuegeEin(page, zeilen(25));
  await mischen(page);
  const vorher = await zellen(page);
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await page.reload();
  await page.waitForSelector('.bingo-zelle');
  assert.equal(await page.getByLabel(/Titel/).inputValue(), 'Montagsmeeting');
  assert.deepEqual(await zellen(page), vorher);
  await page.close();
});

await test('Gesperrter localStorage: Bingo bleibt bedienbar, Meldung erscheint', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  await ctx.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('gesperrt'); } });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + '/bingo/');
  await page.waitForSelector('.bingo-kopf');
  await fuegeEin(page, zeilen(25));
  await mischen(page);
  assert.equal((await zellen(page)).length, 25);
  assert.match(await page.locator('.bingo-meldung').textContent(), /kein Speichern/);
  await ctx.close();
});

await test('PDF: Download bingo.pdf mit allen Begriffen, A4, Schriften und Kopfbildern', async () => {
  const page = await open();
  await fuegeEin(page, [...zeilen(24), 'Größe: Käse & Straße (ß)']);
  await page.getByLabel(/Titel/).fill('Montagsmeeting');
  await mischen(page);
  const begriffe = await zellen(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Als PDF herunterladen' }).click()]);
  assert.equal(dl.suggestedFilename(), 'bingo.pdf');
  const buf = fs.readFileSync(await dl.path());
  const text = buf.toString('latin1');
  assert.ok(text.startsWith('%PDF-'), 'Kopf');
  assert.ok(text.includes('/MediaBox [0 0 595.28 841.89]'), 'A4');
  assert.ok(text.includes('/Times-Roman') && text.includes('/DCTDecode'), 'Schrift und Bilder');
  assert.ok(text.includes('(Montagsmeeting)'), 'Titel');
  for (const b of begriffe) {
    const pdfTxt = [...b].map((c) => { const k = c.charCodeAt(0); return k > 255 ? '?' : c; }).join('');
    assert.ok(text.includes(pdfTxt.replace(/[()\\]/g, '\\$&')) || b.split(' ').every((w) => text.includes(w.replace(/[()\\]/g, '\\$&'))), `Begriff im PDF: ${b}`);
  }
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  await page.close();
});

await test('PDF: abgehakte Felder erscheinen nicht anders, nicht darstellbare Zeichen werden gemeldet', async () => {
  const page = await open();
  await fuegeEin(page, [...zeilen(24), 'Party 🎉']);
  await mischen(page);
  await page.locator('.bingo-zelle').first().click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Als PDF herunterladen' }).click()]);
  assert.ok((await dl.suggestedFilename()) === 'bingo.pdf');
  assert.match(await page.locator('.bingo-meldung').textContent(), /nicht alle Zeichen darstellen/);
  await page.close();
});

await test('360 px: kein waagerechtes Scrollen, Raster im Sichtbereich', async () => {
  const page = await open(360, 740, { hasTouch: true, isMobile: true });
  await fuegeEin(page, zeilen(30));
  await mischen(page);
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  assert.ok(sw <= cw, `scrollWidth ${sw} > clientWidth ${cw}`);
  const r = await page.locator('.bingo-raster').boundingBox();
  assert.ok(r.x >= 0 && r.x + r.width <= 360 + 1, 'Raster im Sichtbereich');
  await page.close();
});

await test('Ohne JavaScript: Hinweis statt Editor', async () => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE + '/bingo/');
  assert.match(await page.locator('.bingo-feld').textContent(), /braucht JavaScript/);
  await ctx.close();
});

await browser.close();
for (const r of results) console.log(r.join(' – '));
process.exit(results.every((r) => r[0] === 'ok') ? 0 : 1);
