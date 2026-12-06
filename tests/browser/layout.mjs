// Browser-Tests für Seitenaufbau (Topbar, Karten), Footer, Autor, Suchfeld, Typografie und Farben.
// Voraussetzung: `flauschiversum serve --port 8099` läuft im Repository,
// Playwright ist installiert (`npm i playwright-core`), Chromium vorhanden.
// Aufruf: node tests/browser/layout.mjs [Pfad-zu-chromium]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = process.env.BASE ?? 'http://localhost:8099';
const executablePath = process.argv[2] ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const POST = '/2020/10/kurbis/';
const browser = await chromium.launch({ executablePath });
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FEHLER', name, e.message.split('\n')[0]]); }
};
const open = async (path, width, height = 900, extra = {}) => {
  const page = await browser.newPage({ viewport: { width, height }, ...extra });
  await page.goto(BASE + path);
  return page;
};
const box = async (page, sel) => page.locator(sel).first().boundingBox();
const visibleCount = (page, sel) => page.locator(`${sel}:visible`).count();

await test('1440 px: Beitragsseite einspaltig, Text mittig, keine Seitenspalten', async () => {
  const page = await open(POST, 1440);
  const content = await box(page, 'main.page');
  const fs = await page.locator('main.page').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  assert.ok(content.width / fs <= 40, `Lesetext höchstens etwa 40 em (${content.width / fs} em)`);
  assert.ok(Math.abs(content.x + content.width / 2 - 720) < 30, 'Text mittig');
  assert.equal(await visibleCount(page, 'aside:not(.related)'), 0, 'keine Seitenspalten');
  assert.equal(await visibleCount(page, 'input[type=search]'), 1, 'ein Suchfeld');
  await page.close();
});

await test('1440 px: Startseite mit Cloud-Karte rechts, 360 px darunter, ohne waagerechtes Scrollen', async () => {
  const page = await open('/', 1440);
  const [content, aside] = [await box(page, 'main#home'), await box(page, 'aside.cloud-card')];
  assert.ok(content.x + content.width <= aside.x + 1, 'Karte rechts neben den Beiträgen');
  await page.close();
  const small = await open('/', 360, 740, { hasTouch: true, isMobile: true });
  const [c2, a2, footer] = [await box(small, 'main#home'), await box(small, 'aside.cloud-card'), await box(small, '#blogfooter')];
  assert.ok(c2.y + c2.height <= a2.y + 1 && a2.y + a2.height <= footer.y + 1, 'Reihenfolge Beiträge, Karte, Footer');
  const [sw, cw] = await small.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  assert.ok(sw <= cw, `scrollWidth ${sw} > clientWidth ${cw}`);
  await small.close();
});

await test('Suche und Themenübersicht: einspaltig ohne Karten, Topbar vorhanden', async () => {
  for (const path of ['/suche/?q=katze', '/themen/']) {
    const page = await open(path, 1440);
    assert.equal(await visibleCount(page, 'aside'), 0, path);
    assert.equal(await visibleCount(page, '.topbar .topnav'), 1, path);
    await page.close();
  }
});

await test('Tag-Cloud: Größe nach Häufigkeit, Link führt auf die Schlagwortseite', async () => {
  const page = await open('/', 1440);
  const size = async (name) => page.locator('.cloud a', { hasText: new RegExp(`^${name}\\s*\\d+$`) }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const base = await page.locator('.cloud').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  assert.ok((await size('Hüte')) > (await size('Weihnachten')), 'häufiger = größer');
  const all = await page.locator('.cloud a').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
  assert.ok(Math.min(...all) / base >= 0.89 && Math.max(...all) / base <= 1.11, `Größen zwischen 0,9 und 1,1 em (${Math.min(...all) / base}–${Math.max(...all) / base})`);
  const names = (await page.locator('.cloud a').evaluateAll((els) => els.map((e) => e.childNodes[0].textContent.trim())));
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'de')), 'alphabetisch');
  assert.ok(await page.locator('.cloud a .count').first().isVisible(), 'Zahl der Beiträge sichtbar');
  const colors = await page.locator('.cloud a').evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).color))]);
  assert.equal(colors.length, 1, `einheitliche Textfarbe in der Cloud: ${colors}`);
  await page.locator('.cloud a', { hasText: /^Hüte\s*\d+$/ }).click();
  await page.waitForURL('**/tag/huete/');
  await page.close();
});

await test('Autor am Ende: nach dem Text, vor älterem Beitrag, nicht im Kopf', async () => {
  const page = await open(POST, 1280);
  assert.equal(await page.locator('.post-header .author').count(), 0);
  const author = await box(page, 'main.page p.author');
  const last = await box(page, 'main.page > :nth-last-child(2)');
  const postNav = await box(page, 'nav.post-nav');
  assert.ok(author.y >= last.y, 'nach dem letzten Absatz');
  assert.ok(author.y < postNav.y, 'vor den Links zum älteren Beitrag');
  assert.equal(await page.locator('main.page p.author a').getAttribute('href'), '/about/');
  await page.close();
});

for (const [width, label] of [[1280, 'Desktop'], [360, 'Handy']]) {
  await test(`Footer ${label}: letztes Element, alle Links sichtbar, Klickflächen`, async () => {
    const page = await open(POST, width, 800, width < 500 ? { hasTouch: true, isMobile: true } : {});
    const footer = page.locator('#blogfooter');
    const fb = await footer.boundingBox();
    const docH = await page.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(Math.abs(fb.y + fb.height - docH) < 60, 'Footer steht am Seitenende');
    for (const name of ['About me', 'Impressum']) {
      assert.ok(await footer.getByRole('link', { name, exact: true }).isVisible(), name);
    }
    for (const [name, href] of [['Instagram', 'https://www.instagram.com/ermelinewollknoll/'], ['Mastodon', 'https://chaos.social/@ErmelineWollknoll']]) {
      const link = footer.getByRole('link', { name });
      assert.ok(await link.isVisible(), name);
      assert.equal(await link.getAttribute('href'), href);
      const b = await link.boundingBox();
      assert.ok(b.width >= 44 && b.height >= 44, `Klickfläche ${name}: ${b.width}×${b.height}`);
    }
    const mailLink = footer.getByRole('link', { name: 'E-Mail schreiben' });
    assert.ok(await mailLink.isVisible());
    assert.equal(await mailLink.getAttribute('href'), 'mailto:ermeline@flauschiversum.de?subject=Flauschiversum');
    assert.equal(await mailLink.getAttribute('title'), 'ermeline@flauschiversum.de');
    assert.ok(!(await footer.textContent()).includes('@'), 'Adresse nicht als Text');
    const mb = await mailLink.boundingBox();
    assert.ok(mb.width >= 44 && mb.height >= 44, `Klickfläche E-Mail: ${mb.width}×${mb.height}`);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    assert.ok(sw <= cw, 'kein waagerechtes Scrollen');
    if (width > 500) await footer.screenshot({ path: '/tmp/flausch-footer.png' });
    await page.close();
  });
}

await test('Footer wie die Segelgruppe: dunkles Band, links Icons mit Copyright darunter, rechts Links untereinander', async () => {
  const page = await open(POST, 1280, 800);
  const f = page.locator('#blogfooter');
  const band = await f.boundingBox();
  assert.ok(band.width >= 1279, `Band über die volle Breite (${band.width} px)`);
  const bg = await f.evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.notEqual(bg, 'rgba(0, 0, 0, 0)');
  const [r, g, b] = bg.match(/\d+/g).map(Number);
  assert.ok(r + g + b < 3 * 110, `dunkler Hintergrund ${bg}`);
  const links = await f.locator('.footer-links a').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.height]; }));
  assert.equal(links.length, 2);
  assert.ok(links.every((l) => Math.abs(l[0] - links[0][0]) < 1), 'Links stehen in einer Spalte');
  assert.ok(links[0][1] < links[1][1], 'untereinander');
  const icons = await f.locator('.socials a').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y]; }));
  assert.equal(icons.length, 4);
  assert.ok(icons.every((i) => Math.abs(i[1] - icons[0][1]) < 1) && icons[0][0] < icons[3][0], 'Icons in einer Zeile');
  const [socials, copyright, linkBox] = [await f.locator('.socials').boundingBox(), await f.locator('.copyright').boundingBox(), await f.locator('.footer-links').boundingBox()];
  assert.ok(copyright.y >= socials.y + socials.height - 1, 'Copyright unter den Icons');
  assert.ok(Math.abs(copyright.x - socials.x) < 12, 'Copyright linksbündig unter den Icons');
  assert.ok(linkBox.x > socials.x + socials.width - 1 && linkBox.x > 640, 'Links rechts neben dem linken Block');
  const iconH = await f.locator('.socials .icon').first().evaluate((el) => [el.getBoundingClientRect().height, parseFloat(getComputedStyle(el.closest('#blogfooter')).fontSize)]);
  assert.ok(Math.abs(iconH[0] - 3 * iconH[1]) < 2, `Icons 3 em hoch (${iconH})`);
  assert.equal(await f.evaluate((el) => getComputedStyle(el).color), 'rgb(175, 175, 175)', 'Schriftfarbe #afafaf');
  assert.equal(await f.locator('.footer-links a').first().evaluate((el) => getComputedStyle(el).textDecorationLine), 'none');
  assert.ok(await f.locator('.footer-links a').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)) >= 20, 'große Links');
  await f.screenshot({ path: '/tmp/flausch-footer-kompakt.png' });
  await page.close();
});

await test('Footer am Handy: Icons, Links, zuletzt das Copyright', async () => {
  const page = await open(POST, 360, 740, { hasTouch: true, isMobile: true });
  const f = page.locator('#blogfooter');
  const [socials, links, copyright] = [await f.locator('.socials').boundingBox(), await f.locator('.footer-links').boundingBox(), await f.locator('.copyright').boundingBox()];
  assert.ok(socials.y + socials.height <= links.y + 1, 'Icons über den Links');
  assert.ok(links.y + links.height <= copyright.y + 1, 'Copyright unter den Links');
  const docH = await page.evaluate(() => document.documentElement.scrollHeight);
  const ft = await f.boundingBox();
  assert.ok(copyright.y + copyright.height <= ft.y + ft.height + 1 && ft.y + ft.height >= docH - 2, 'Copyright ist das letzte Element der Seite');
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  assert.ok(sw <= cw, 'kein waagerechtes Scrollen');
  await f.screenshot({ path: '/tmp/flausch-footer-handy.png' });
  await page.close();
});

await test('Footer: Tastatur erreicht die Icons, Fokus ist sichtbar', async () => {
  const page = await open(POST, 1280);
  await page.getByRole('link', { name: 'Instagram' }).focus();
  await page.keyboard.press('Tab');
  const active = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  assert.equal(active, 'Mastodon');
  const outline = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return [s.outlineStyle, parseFloat(s.outlineWidth)]; });
  assert.ok(outline[0] !== 'none' && outline[1] > 0, `Fokusrahmen ${outline}`);
  await page.close();
});

for (const [width, label] of [[1280, 'Desktop'], [360, 'Handy']]) {
  await test(`RSS-Icon ${label}: sichtbar nach Mastodon, Klickfläche, Tastatur, öffnet den Feed`, async () => {
    const page = await open(POST, width, 800, width < 500 ? { hasTouch: true, isMobile: true } : {});
    const footer = page.locator('#blogfooter');
    const rss = footer.getByRole('link', { name: 'RSS-Feed abonnieren' });
    assert.ok(await rss.isVisible());
    assert.equal(await rss.getAttribute('href'), '/rss.xml');
    assert.equal(await rss.getAttribute('type'), 'application/rss+xml');
    const [m, r] = [await footer.getByRole('link', { name: 'Mastodon' }).boundingBox(), await rss.boundingBox()];
    assert.ok(r.x > m.x, 'RSS steht nach Mastodon');
    assert.ok(r.width >= 44 && r.height >= 44, `Klickfläche ${r.width}×${r.height}`);
    // Tastatur: von Mastodon ein Tab weiter, Fokusrahmen sichtbar
    await footer.getByRole('link', { name: 'Mastodon' }).focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'RSS-Feed abonnieren');
    const outline = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return [s.outlineStyle, parseFloat(s.outlineWidth)]; });
    assert.ok(outline[0] !== 'none' && outline[1] > 0, `Fokusrahmen ${outline}`);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    assert.ok(sw <= cw, 'kein waagerechtes Scrollen');
    const res = await page.request.get(BASE + '/rss.xml');
    assert.equal(res.status(), 200);
    assert.match(await res.text(), /<rss[ >]/);
    assert.equal(await footer.getByRole('link', { name: 'Abonnieren', exact: true }).count(), 0, 'kein Textlink „Abonnieren“, das RSS-Icon genügt');
    if (width > 500) await footer.screenshot({ path: '/tmp/flausch-footer-rss.png' });
    else await footer.screenshot({ path: '/tmp/flausch-footer-rss-handy.png' });
    await page.close();
  });
}

await test('Footer: Mastodon-Link trägt rel=me, externe Links rel=noopener', async () => {
  const page = await open('/', 1280);
  assert.match(await page.getByRole('link', { name: 'Mastodon' }).getAttribute('rel'), /\bme\b.*\bnoopener\b/);
  assert.match(await page.getByRole('link', { name: 'Instagram' }).getAttribute('rel'), /noopener/);
  await page.close();
});

for (const path of ['/', POST, '/tag/filzen/', '/impressum/', '/suche/?q=katze']) {
  await test(`Keine Anfragen an fremde Server: ${path}`, async () => {
    const page = await browser.newPage();
    const hosts = new Set();
    page.on('request', (r) => hosts.add(new URL(r.url()).host));
    await page.goto(BASE + path);
    await page.waitForTimeout(800);
    assert.deepEqual([...hosts], [new URL(BASE).host]);
    await page.close();
  });
}

await test('Alle mailto-Links haben „Flauschiversum“ im Betreff', async () => {
  for (const path of [POST, '/impressum/', '/']) {
    const page = await open(path, 1280);
    const hrefs = await page.locator('a[href^="mailto:"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    assert.ok(hrefs.length >= 1, path);
    for (const h of hrefs) assert.match(decodeURIComponent(h.split('subject=')[1] ?? ''), /Flauschiversum/, `${path}: ${h}`);
    await page.close();
  }
});

// ---------- Karten, Suchfeld, Typografie, Farben ----------
const cardStyle = (page, sel) =>
  page.locator(sel).first().evaluate((el) => {
    const s = getComputedStyle(el);
    const alpha = (c) => (c.startsWith('rgba') ? parseFloat(c.split(',')[3]) : c === 'rgba(0, 0, 0, 0)' ? 0 : 1);
    return { alpha: alpha(s.backgroundColor), radius: parseFloat(s.borderTopLeftRadius), pad: parseFloat(s.paddingLeft) };
  });

await test('Karten: Cloud und Archiv liegen auf hellen, abgerundeten Karten', async () => {
  const home = await open('/', 1440);
  const c = await cardStyle(home, 'aside.cloud-card');
  assert.ok(c.alpha > 0 && c.radius >= 8 && c.pad >= 8, `Cloud: ${JSON.stringify(c)}`);
  await home.close();
  const arch = await open('/beitraege/', 1440);
  const a = await cardStyle(arch, 'aside.archive');
  assert.ok(a.alpha > 0 && a.radius >= 8 && a.pad >= 8, `Archiv: ${JSON.stringify(a)}`);
  await arch.close();
});

const searchBoxChecks = async (page, root) => {
  const input = await page.locator(`${root} input[type=search]`).first().boundingBox();
  const button = await page.locator(`${root} .searchbox button`).first().boundingBox();
  assert.ok(button.x >= input.x && button.x + button.width <= input.x + input.width + 1, `Lupe liegt im Feld (${root})`);
  assert.ok(button.y >= input.y && button.y + button.height <= input.y + input.height + 1, `Lupe liegt vertikal im Feld (${root})`);
  assert.ok(input.height < 70, `Feld ist einzeilig (${root})`);
  // konzentrisch: gleicher Abstand der Lupe oben, unten und rechts, Rundung folgt dem Feld
  const gapTop = button.y - input.y, gapBottom = input.y + input.height - (button.y + button.height), gapRight = input.x + input.width - (button.x + button.width);
  assert.ok(Math.abs(gapTop - gapBottom) < 1.5 && Math.abs(gapTop - gapRight) < 1.5, `Lupe konzentrisch (${root}): oben ${gapTop}, unten ${gapBottom}, rechts ${gapRight}`);
  assert.ok(Math.abs(button.width - button.height) < 1.5, `Lupe ist rund (${root})`);
  assert.equal(await page.locator(`${root} .searchbox button`).first().getAttribute('aria-label'), 'Suchen');
};

await test('Suchfeld: Lupe im Feld in der Topbar am Desktop und am Handy, eine Zeile', async () => {
  const page = await open(POST, 1440);
  await searchBoxChecks(page, '.topsearch');
  await page.close();
  const small = await open(POST, 360, 740, { hasTouch: true, isMobile: true });
  await searchBoxChecks(small, '.topsearch');
  await small.close();
  const search = await open('/suche/', 1440);
  await searchBoxChecks(search, '#search-form');
  await search.close();
});

await test('Suchfeld: Lupe und Enter öffnen /suche/?q=', async () => {
  const page = await open(POST, 1440);
  await page.locator('.topsearch input[type=search]').fill('Katze');
  await page.locator('.topsearch .searchbox button').click();
  await page.waitForURL('**/suche/?q=Katze');
  await page.close();
  const p2 = await open('/', 1440);
  await p2.locator('.topsearch input[type=search]').fill('Filz');
  await p2.keyboard.press('Enter');
  await p2.waitForURL('**/suche/?q=Filz');
  await p2.close();
});

await test('Typografie: Navigation und Footer in Textschrift, Logo und Titel in Lobster', async () => {
  const page = await open('/', 1440);
  const font = (sel) => page.locator(sel).first().evaluate((el) => { const s = getComputedStyle(el); return [s.fontFamily, parseFloat(s.fontSize), s.fontWeight]; });
  for (const sel of ['.topnav > ul > li > a', '#blogfooter .footer-links a', '.cloud-card .cloud a']) {
    const [family, size] = await font(sel);
    assert.ok(!/lobster/i.test(family), `${sel}: ${family}`);
    assert.ok(size >= 0.9 * 16, `${sel}: ${size}px`);
  }
  for (const sel of ['.brand-name', '.cloud-card .side-title']) assert.match((await font(sel))[0], /lobster/i, sel);
  assert.ok(Number((await font('.topnav > ul > li > a'))[2]) >= 600, 'Menüs halbfett');
  await page.close();
});

// Kontrast nach WCAG
const contrast = (page, sel, bgSel) =>
  page.evaluate(([sel, bgSel]) => {
    const parse = (c) => c.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if ((c[3] ?? 1) > 0.9) return c.slice(0, 3); } return [255, 255, 255]; };
    const el = document.querySelector(sel);
    const fg = parse(getComputedStyle(el).color).slice(0, 3);
    const bg = bgSel ? bgOf(document.querySelector(bgSel)) : bgOf(el);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  }, [sel, bgSel]);

await test('Farben: Hintergrund Lavendelweiß (Flauschi-Nebel), Kontrast von Text, Links, Knopf und Tag mindestens 4,5 : 1', async () => {
  const page = await open(POST, 1440);
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(246, 243, 252)');
  for (const [sel, name] of [['main.page p', 'Text'], ['main.page a', 'Link im Text'], ['.topnav a', 'Navigation'], ['.searchbox button', 'Lupe'], ['.post-header a.tag', 'Schlagwort-Tag'], ['#blogfooter .footer-links a', 'Footer'], ['#blogfooter .copyright', 'Copyright']]) {
    const c = await contrast(page, sel);
    assert.ok(c >= 4.5, `${name}: Kontrast ${c.toFixed(2)}`);
  }
  await page.close();
  const home = await open('/', 1440);
  const cc = await contrast(home, '.cloud a');
  assert.ok(cc >= 4.5, `Cloud: Kontrast ${cc.toFixed(2)}`);
  await home.close();
  const css = await (await fetch(BASE + '/style.css')).text();
  for (const neon of ['#bdf239', '#82e536', '#eefc3c']) assert.ok(!css.toLowerCase().includes(neon), `Neongrün ${neon} im Stylesheet`);
});

await test('Beitragsseite: Datum unter dem Titel lesbar, Hinweis „Schreibe Ihr eine Nachricht“ am Ende', async () => {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(BASE + POST);
    const [title, date, main, contact, author, related] = [await box(page, '.post-header h1'), await box(page, '.post-header .post-date time'), await box(page, 'main.page'), await box(page, 'main.page p.contact'), await box(page, 'main.page p.author'), await box(page, 'aside.related')];
    assert.ok(title.y + title.height <= date.y + 1 && date.y + date.height <= main.y + 1, `${scheme}: Datum zwischen Titel und Text`);
    assert.equal((await page.locator('.post-header .post-date').textContent()).trim(), '31. Oktober 2020');
    assert.match(await page.locator('.post-header time').getAttribute('datetime'), /^2020-10-31/);
    const fs = await page.evaluate(() => [parseFloat(getComputedStyle(document.querySelector('.post-header .post-date')).fontSize), parseFloat(getComputedStyle(document.querySelector('main.page p:not(.author):not(.contact)')).fontSize)]);
    assert.ok(fs[0] >= fs[1] - 0.5, `${scheme}: Datum mindestens Fließtextgröße (${fs})`);
    const c = await contrast(page, '.post-header .post-date');
    assert.ok(c >= 4.5, `${scheme}: Kontrast Datum ${c.toFixed(2)}`);
    assert.equal(await page.locator('.post-header').getByText('Nachricht').count(), 0, 'Hinweis nicht im Kopf');
    assert.ok(contact.y >= author.y + author.height - 1, 'Hinweis nach der Autorenzeile');
    if (related) assert.ok(contact.y + contact.height <= related.y + 1, 'Hinweis vor den ähnlichen Beiträgen');
    const href = await page.locator('main.page p.contact a.mailto').getAttribute('href');
    assert.match(decodeURIComponent(href), /^mailto:ermeline@flauschiversum\.de\?subject=\[Flauschiversum\] /);
    await ctx.close();
  }
});

await test('Einzelseite: Inhaltsverzeichnis rechts neben dem Text, Anker unter der Topbar, aktueller Abschnitt wechselt', async () => {
  const page = await open('/tipps-und-tricks/', 1440);
  const [main, toc] = [await box(page, 'main.page'), await box(page, 'aside.toc')];
  assert.ok(toc.x >= main.x + main.width - 1, 'Verzeichnis rechts neben dem Text');
  assert.equal(await page.locator('main aside, main .toc').count(), 0, 'Verzeichnis liegt nicht im main');
  const links = await page.locator('aside.toc a').evaluateAll((els) => els.map((e) => [e.textContent, e.getAttribute('href')]));
  const heads = await page.locator('main.page h1, main.page h2, main.page h3').evaluateAll((els) => els.map((e) => [e.textContent, '#' + e.id]));
  assert.ok(links.length >= 2);
  assert.deepEqual(links, heads, 'Verzeichnis = Überschriften in Textreihenfolge');
  assert.equal(await page.locator('aside.toc a[aria-current="true"]').count(), 1);
  assert.equal(await page.locator('aside.toc').evaluate((el) => getComputedStyle(el).position), 'sticky');
  // Klick: Überschrift steht unter der Topbar, nicht darunter verdeckt
  await page.locator('aside.toc a').nth(1).click();
  await page.waitForTimeout(500);
  const [bar, head] = [await box(page, '.topbar'), await page.locator(`[id="${links[1][1].slice(1)}"]`).boundingBox()];
  assert.ok(head.y >= bar.y + bar.height - 1, `Überschrift unter der Topbar (${head.y} / ${bar.height})`);
  assert.equal(await page.locator('aside.toc a[aria-current="true"]').getAttribute('href'), links[1][1], 'aktueller Abschnitt');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.close();
});

await test('Einzelseite am Handy: Verzeichnis über dem Text, zugeklappt und aufklappbar; Seiten ohne Überschriften haben keins', async () => {
  const page = await open('/tipps-und-tricks/', 360, 800, { hasTouch: true, isMobile: true });
  const [toc, main] = [await box(page, 'aside.toc'), await box(page, 'main.page')];
  assert.ok(toc.y + toc.height <= main.y + 1, 'Verzeichnis über dem Text');
  assert.equal(await page.locator('aside.toc a').first().isVisible(), false, 'zunächst zugeklappt');
  await page.locator('aside.toc summary').click();
  assert.ok(await page.locator('aside.toc a').first().isVisible(), 'aufgeklappt');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'kein waagerechtes Scrollen');
  await page.close();
  const post = await open(POST, 1280);
  assert.equal(await post.locator('aside.toc').count(), 0, 'Beitrag ohne Verzeichnis');
  await post.close();
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const nojs = await ctx.newPage();
  await nojs.goto(BASE + '/tipps-und-tricks/');
  assert.ok(await nojs.locator('aside.toc a').first().isVisible(), 'ohne JavaScript alle Links sichtbar');
  await ctx.close();
});

for (const scheme of ['light', 'dark']) {
  await test(`Einzelseite: Kontrast im Verzeichnis (${scheme})`, async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(BASE + '/tipps-und-tricks/');
    for (const sel of ['aside.toc li:nth-child(2) > a', 'aside.toc a[aria-current="true"]', 'aside.toc .side-title']) {
      const c = await contrast(page, sel);
      assert.ok(c >= 4.5, `${scheme} ${sel}: ${c.toFixed(2)}`);
    }
    await ctx.close();
  });
}

await test('Favicon: drei Icons verlinkt und mit passendem Medientyp ausgeliefert', async () => {
  const page = await open('/', 1280);
  const hrefs = await page.locator('head link[rel~="icon"], head link[rel="apple-touch-icon"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  assert.deepEqual(hrefs, ['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png']);
  await page.close();
  for (const [path, type] of [['/favicon.ico', /image\/(x-icon|vnd\.microsoft\.icon)/], ['/favicon.svg', /image\/svg\+xml/], ['/apple-touch-icon.png', /image\/png/]]) {
    const r = await fetch(BASE + path);
    assert.equal(r.status, 200, path);
    assert.match(r.headers.get('content-type') ?? '', type, path);
  }
});

await test('Beitragstext: zwischen Absätzen liegt mindestens eine Zeilenhöhe Abstand (hell und dunkel), Klassen-Absätze und Übersichten unverändert', async () => {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(BASE + '/2019/02/kloppeltardis/');
    const gaps = await page.locator('main.page').evaluate((main) => {
      const out = [];
      for (const p of main.querySelectorAll(':scope > p:not([class])')) {
        const next = p.nextElementSibling;
        if (next && next.matches('p:not([class])')) {
          const lh = parseFloat(getComputedStyle(p).lineHeight) || 1.5 * parseFloat(getComputedStyle(p).fontSize);
          out.push({ gap: next.getBoundingClientRect().top - p.getBoundingClientRect().bottom, lh });
        }
      }
      return out;
    });
    assert.ok(gaps.length > 0, `${scheme}: Beitrag mit aufeinanderfolgenden Absätzen erwartet`);
    for (const { gap, lh } of gaps) assert.ok(gap >= lh, `${scheme}: Abstand ${gap} px kleiner als Zeilenhöhe ${lh} px`);
    const contact = await page.locator('p.contact').evaluate((el) => getComputedStyle(el).marginBottom);
    assert.equal(contact, '0px', `${scheme}: Kontaktzeile behält ihren Rand`);
    await ctx.close();
  }
  const page = await open('/', 1280);
  const m = await page.locator('main#home p').first().evaluate((el) => getComputedStyle(el).marginBottom).catch(() => '0px');
  assert.equal(m, '0px', 'Startseite unverändert');
  await page.close();
});

await test('Autorzeile „Von …“: rechtsbündig mit Abstand zum Text (hell und dunkel)', async () => {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(BASE + '/2014/01/alraune/');
    const author = page.locator('main.page p.author');
    assert.equal(await author.count(), 1, `${scheme}: genau eine Autorzeile`);
    assert.equal(await author.evaluate((el) => getComputedStyle(el).textAlign), 'right', `${scheme}: rechtsbündig`);
    const { gap, lh, right, mainRight } = await author.evaluate((el) => {
      const prev = el.previousElementSibling;
      const cs = getComputedStyle(el);
      const r = document.createRange();
      r.selectNodeContents(el);
      return {
        gap: el.getBoundingClientRect().top - prev.getBoundingClientRect().bottom,
        lh: parseFloat(cs.lineHeight) || 1.5 * parseFloat(cs.fontSize),
        right: r.getBoundingClientRect().right,
        mainRight: el.getBoundingClientRect().right,
      };
    });
    assert.ok(gap > lh, `${scheme}: Abstand ${gap} px nicht größer als Zeilenhöhe ${lh} px`);
    assert.ok(mainRight - right < 2, `${scheme}: Text endet am rechten Rand (${mainRight - right} px Lücke)`);
    await ctx.close();
  }
});

await test('About-Seite: Bild ragt auf schmalen Displays nicht heraus und wird nie größer als Original und Textbereich', async () => {
  const small = await open('/about/', 360, 740, { hasTouch: true, isMobile: true });
  const [sw, cw] = await small.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  assert.ok(sw <= cw, `360 px: scrollWidth ${sw} > clientWidth ${cw}`);
  const img = small.locator('main.page img[alt="Ermeline"]');
  await img.evaluate((el) => el.decode());
  const [ib, mb] = [await img.boundingBox(), await box(small, 'main.page')];
  assert.ok(ib.x >= mb.x - 1 && ib.x + ib.width <= mb.x + mb.width + 1, 'Bild liegt im Textbereich');
  const ratio = await img.evaluate((el) => el.naturalWidth / el.naturalHeight);
  assert.ok(Math.abs(ib.width / ib.height - ratio) < 0.01, 'Seitenverhältnis unverändert');
  await small.close();
  const wide = await open('/about/', 1280);
  const w = wide.locator('main.page img[alt="Ermeline"]');
  await w.evaluate((el) => el.decode());
  const [bw, nw, inner] = await w.evaluate((el) => {
    const m = getComputedStyle(el.closest('main'));
    return [el.getBoundingClientRect().width, el.naturalWidth, el.closest('main').clientWidth - parseFloat(m.paddingLeft) - parseFloat(m.paddingRight)];
  });
  assert.ok(Math.abs(bw - Math.min(nw, inner)) < 1, `1280 px: Bild ${bw} px statt min(natürlich ${nw}, Textbreite ${inner})`);
  await wide.close();
});

await browser.close();
for (const r of results) console.log(r.join(' – '));
process.exit(results.every((r) => r[0] === 'ok') ? 0 : 1);
