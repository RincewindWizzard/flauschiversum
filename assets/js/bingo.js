// Bingo-Bibliothek: baut in jedem <div class="bingo-feld"> einen Bingo-Editor auf (ohne Server, ohne Fremdbibliotheken).
// Zwei Modi („Selbst gemacht“ mit bis zu 50 eigenen Begriffen, „Bullshit-Bingo“ mit der Liste von Ermeline), Raster 4×4 oder 5×5,
// zufällige Befüllung, Abhaken, Speichern im localStorage und PDF-Download mit eigenem kleinem PDF-Schreiber.
(() => {
  'use strict';

  const MAX_EINTRAEGE = 50;
  const MAX_ZEICHEN = 150;
  const MAX_TITEL = 60;
  const GROESSEN = [4, 5];
  const KEY = 'flauschiversum.bingo';

  // ---------- Reine Funktionen (auch für Tests über window.FlauschiBingo) ----------

  /** Zufallszahl 0 ≤ x < n ohne Modulo-Verzerrung (crypto, Rückfall Math.random). */
  function zufall(n) {
    const c = globalThis.crypto;
    if (c && c.getRandomValues) {
      const limit = Math.floor(0x100000000 / n) * n;
      const buf = new Uint32Array(1);
      do c.getRandomValues(buf); while (buf[0] >= limit);
      return buf[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  /** Fisher-Yates-Mischung (Kopie). */
  function mischen(liste) {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = zufall(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const eindeutig = (liste) => [...new Set(liste)];

  /**
   * Zieht `n` Begriffe: zuerst die festen (bei zu vielen zufällig n davon), der Rest zufällig aus `rest`.
   * Liefert null, wenn insgesamt weniger als n Begriffe da sind. Das Ergebnis ist gemischt.
   */
  function ziehen(fest, rest, n) {
    const f = eindeutig(fest);
    const r = eindeutig(rest).filter((t) => !f.includes(t));
    if (f.length + r.length < n) return null;
    if (f.length >= n) return { felder: mischen(mischen(f).slice(0, n)), zuViel: f.length > n };
    const gezogen = mischen(r).slice(0, n - f.length);
    return { felder: mischen(f.concat(gezogen)), zuViel: false };
  }

  /** Ist eine Reihe, Spalte oder Diagonale vollständig abgehakt? `abgehakt` ist eine Menge von Positionen. */
  function bingoVorhanden(abgehakt, n) {
    const hat = (r, c) => abgehakt.has(r * n + c);
    for (let i = 0; i < n; i++) {
      let reihe = true;
      let spalte = true;
      for (let j = 0; j < n; j++) {
        reihe = reihe && hat(i, j);
        spalte = spalte && hat(j, i);
      }
      if (reihe || spalte) return true;
    }
    let d1 = true;
    let d2 = true;
    for (let i = 0; i < n; i++) {
      d1 = d1 && hat(i, i);
      d2 = d2 && hat(i, n - 1 - i);
    }
    return d1 || d2;
  }

  const kuerzen = (text, max) => Array.from(String(text)).slice(0, max).join('');
  const bereinigen = (text) => String(text).replace(/\s+/g, ' ').trim();

  // ---------- PDF ----------

  // Zeichen außerhalb von ASCII/Latin-1, die WinAnsi (cp1252) kennt
  const CP1252 = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
    '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };

  /** WinAnsi-Byte eines Zeichens oder null, wenn es das PDF nicht darstellen kann. */
  function winAnsi(ch) {
    const c = ch.codePointAt(0);
    if (c >= 0x20 && c <= 0x7e) return c;
    if (c >= 0xa0 && c <= 0xff) return c;
    return CP1252[ch] ?? null;
  }

  function nichtDarstellbar(text) {
    return eindeutig(Array.from(text).filter((ch) => winAnsi(ch) === null));
  }

  // Breiten der eingebauten Schriften (1/1000 em) für Zeichen 32–126, nur für Umbruch und Größenwahl
  const W_TIMES = [250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444,
    921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500,
    333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541];
  const W_TIMES_BOLD = [250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500,
    930, 722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778, 611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500,
    333, 500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500, 556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520];

  /** Breite eines Textes in Punkt bei Schriftgröße `size`; Akzentbuchstaben zählen wie ihr Grundbuchstabe. */
  function textBreite(text, size, fett) {
    const tab = fett ? W_TIMES_BOLD : W_TIMES;
    let sum = 0;
    for (const ch of text) {
      const c = ch.codePointAt(0);
      let w;
      if (c >= 32 && c <= 126) w = tab[c - 32];
      else if (ch === 'ß') w = fett ? 556 : 500;
      else {
        const basis = ch.normalize('NFD').codePointAt(0);
        w = basis >= 32 && basis <= 126 ? tab[basis - 32] : 600;
      }
      sum += w;
    }
    return (sum * size) / 1000;
  }

  /** Bricht `text` auf Zeilen der Breite `breite` um; zu lange Wörter werden zeichenweise getrennt. */
  function umbrechen(text, size, breite) {
    const zeilen = [];
    let zeile = '';
    for (const wort of text.split(' ')) {
      let w = wort;
      while (textBreite(w, size) > breite && Array.from(w).length > 1) {
        // Wort passt nicht in eine Zeile: so viele Zeichen wie möglich abtrennen
        if (zeile) {
          zeilen.push(zeile);
          zeile = '';
        }
        let teil = '';
        for (const ch of w) {
          if (teil && textBreite(teil + ch, size) > breite) break;
          teil += ch;
        }
        zeilen.push(teil);
        w = w.slice(teil.length);
      }
      const probe = zeile ? `${zeile} ${w}` : w;
      if (zeile && textBreite(probe, size) > breite) {
        zeilen.push(zeile);
        zeile = w;
      } else zeile = probe;
    }
    if (zeile) zeilen.push(zeile);
    return zeilen;
  }

  /** Größte Schriftgröße (≤ max, ≥ min), bei der der Text in das Feld passt, und die Zeilen dazu. */
  function einpassen(text, breite, hoehe, max = 15, min = 5) {
    for (let size = max; size >= min; size -= 0.5) {
      const zeilen = umbrechen(text, size, breite);
      if (zeilen.length * size * 1.18 <= hoehe) return { size, zeilen };
    }
    return { size: min, zeilen: umbrechen(text, min, breite) };
  }

  const pdfText = (text) =>
    Array.from(text)
      .map((ch) => {
        const b = winAnsi(ch) ?? 0x3f; // nicht darstellbar → „?“
        const s = String.fromCharCode(b);
        return s === '(' || s === ')' || s === '\\' ? `\\${s}` : s;
      })
      .join('');

  const FARBEN = {
    akzent: '0.427 0.310 0.878',
    band: '0.914 0.894 0.980',
    tinte: '0.114 0.098 0.188',
    rahmen: '0.561 0.537 0.671',
    gedaempft: '0.341 0.322 0.439',
  };

  /** Erzeugt die PDF-Datei (Uint8Array). `bilder` = { logo, titel }: je { jpeg: Uint8Array, breite, hoehe } (Pixel). */
  function erzeugePdf({ titel, felder, groesse }, bilder) {
    const chunks = [];
    const offsets = [];
    let len = 0;
    const add = (s) => {
      const b = typeof s === 'string' ? Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff) : s;
      chunks.push(b);
      len += b.length;
    };
    const obj = (n, body, stream) => {
      offsets[n] = len;
      add(`${n} 0 obj\n${body}\n`);
      if (stream) {
        add('stream\n');
        add(stream);
        add('\nendstream\n');
      }
      add('endobj\n');
    };

    const B = 595.28;
    const H = 841.89;
    const rand = 40;
    const bandH = 96;
    const o = [];
    const q = (s) => o.push(s);
    const f2 = (x) => (Math.round(x * 100) / 100).toString();

    // Kopfband
    q(`${FARBEN.band} rg 0 ${f2(H - bandH)} ${f2(B)} ${bandH} re f`);
    q(`${FARBEN.akzent} rg 0 ${f2(H - bandH - 3)} ${f2(B)} 3 re f`);
    const logoH = 64;
    const logoB = (bilder.logo.breite / bilder.logo.hoehe) * logoH;
    const logoY = H - bandH + (bandH - logoH) / 2;
    q(`q ${f2(logoB)} 0 0 ${logoH} ${f2(rand)} ${f2(logoY)} cm /Logo Do Q`);
    const titelH = 48;
    const titelB = (bilder.titel.breite / bilder.titel.hoehe) * titelH;
    const titelX = rand + logoB + 16;
    q(`q ${f2(titelB)} 0 0 ${titelH} ${f2(titelX)} ${f2(H - bandH + (bandH - titelH) / 2)} cm /Titel Do Q`);

    // Untertitel (Titel des Bingos)
    let y = H - bandH - 3;
    const sub = bereinigen(titel || '');
    if (sub) {
      const size = 20;
      const w = textBreite(sub, size, true);
      q(`BT /F2 ${size} Tf ${FARBEN.tinte} rg ${f2((B - w) / 2)} ${f2(y - 34)} Td (${pdfText(sub)}) Tj ET`);
      y -= 52;
    } else y -= 24;

    // Raster, quadratisch, so groß wie möglich
    const platz = Math.min(B - 2 * rand, y - 50);
    const zelle = platz / groesse;
    const gx = (B - platz) / 2;
    const gy = y - platz;
    q(`${FARBEN.rahmen} RG 1.2 w`);
    for (let r = 0; r < groesse; r++) {
      for (let c = 0; c < groesse; c++) {
        const x = gx + c * zelle;
        const yy = gy + (groesse - 1 - r) * zelle;
        q(`1 1 1 rg ${f2(x)} ${f2(yy)} ${f2(zelle)} ${f2(zelle)} re B`);
        const pad = zelle * 0.07;
        const { size, zeilen } = einpassen(felder[r * groesse + c], zelle - 2 * pad, zelle - 2 * pad);
        const lead = size * 1.18;
        let ty = yy + zelle / 2 + (zeilen.length * lead) / 2 - size * 0.86;
        for (const z of zeilen) {
          const w = textBreite(z, size);
          q(`BT /F1 ${size} Tf ${FARBEN.tinte} rg ${f2(x + (zelle - w) / 2)} ${f2(ty)} Td (${pdfText(z)}) Tj ET`);
          ty -= lead;
        }
      }
    }
    const fuss = 'flauschiversum.de/bingo';
    q(`BT /F1 9 Tf ${FARBEN.gedaempft} rg ${f2((B - textBreite(fuss, 9)) / 2)} 28 Td (${fuss}) Tj ET`);
    const inhalt = Uint8Array.from(o.join('\n'), (c) => c.charCodeAt(0) & 0xff); // WinAnsi: ein Byte je Zeichen, kein UTF-8

    add('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f2(B)} ${f2(H)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /XObject << /Logo 7 0 R /Titel 8 0 R >> >> >>`);
    obj(4, `<< /Length ${inhalt.length} >>`, inhalt);
    obj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
    obj(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
    for (const [n, b] of [[7, bilder.logo], [8, bilder.titel]]) {
      obj(n, `<< /Type /XObject /Subtype /Image /Width ${b.breite} /Height ${b.hoehe} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.jpeg.length} >>`, b.jpeg);
    }
    const xref = len;
    let tab = `xref\n0 9\n0000000000 65535 f \n`;
    for (let n = 1; n <= 8; n++) tab += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
    add(tab);
    add(`trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(len);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }

  /** Zeichnet Flauschi (normal) und den Titel in Lobster auf je ein Canvas und liefert sie als JPEG. */
  async function ladeKopfbilder() {
    const hintergrund = '#e9e4fa';
    const zuJpeg = (canvas) => {
      const bin = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
      return { jpeg: Uint8Array.from(bin, (c) => c.charCodeAt(0)), breite: canvas.width, hoehe: canvas.height };
    };
    // Logo
    const img = new Image();
    img.src = '/images/flauschi_normal.svg';
    try {
      await img.decode();
    } catch {
      /* Bild nicht ladbar: leeres Logo */
    }
    const lh = 400;
    const lw = Math.round(lh * ((img.naturalWidth || 45) / (img.naturalHeight || 40)));
    const lc = document.createElement('canvas');
    lc.width = lw;
    lc.height = lh;
    const lctx = lc.getContext('2d');
    lctx.fillStyle = hintergrund;
    lctx.fillRect(0, 0, lw, lh);
    if (img.complete && img.naturalWidth) lctx.drawImage(img, 0, 0, lw, lh);
    // Titel
    const fontSize = 220;
    try {
      await document.fonts.load(`${fontSize}px Lobster`);
    } catch {
      /* Schrift nicht ladbar: Rückfall auf cursive */
    }
    const tc = document.createElement('canvas');
    const tctx = tc.getContext('2d');
    const schrift = `${fontSize}px Lobster, cursive`;
    tctx.font = schrift;
    const text = 'Flauschiversum-BINGO';
    tc.width = Math.ceil(tctx.measureText(text).width) + 40;
    tc.height = Math.round(fontSize * 1.4);
    tctx.fillStyle = hintergrund;
    tctx.fillRect(0, 0, tc.width, tc.height);
    tctx.font = schrift;
    tctx.fillStyle = '#6d4fe0';
    tctx.textBaseline = 'alphabetic';
    tctx.fillText(text, 20, fontSize * 1.05);
    return { logo: zuJpeg(lc), titel: zuJpeg(tc) };
  }

  // ---------- Zustand und Speicher ----------

  const leererZustand = () => ({ titel: '', groesse: 5, modus: 'eigen', eigene: [], auswahl: [], felder: [], abgehakt: [] });

  function ladeZustand(begriffe) {
    let roh;
    try {
      roh = localStorage.getItem(KEY);
    } catch {
      return { zustand: leererZustand(), speicher: false };
    }
    const z = leererZustand();
    if (!roh) return { zustand: z, speicher: true };
    try {
      const d = JSON.parse(roh);
      z.titel = kuerzen(typeof d.titel === 'string' ? d.titel : '', MAX_TITEL);
      z.groesse = GROESSEN.includes(d.groesse) ? d.groesse : 5;
      z.modus = d.modus === 'bullshit' ? 'bullshit' : 'eigen';
      z.eigene = (Array.isArray(d.eigene) ? d.eigene : [])
        .filter((e) => e && typeof e.text === 'string')
        .slice(0, MAX_EINTRAEGE)
        .map((e) => ({ text: kuerzen(e.text, MAX_ZEICHEN), fest: !!e.fest }));
      z.auswahl = (Array.isArray(d.auswahl) ? d.auswahl : []).filter((t) => begriffe.includes(t));
      const n2 = z.groesse * z.groesse;
      if (Array.isArray(d.felder) && d.felder.length === n2 && d.felder.every((t) => typeof t === 'string')) {
        z.felder = d.felder;
        z.abgehakt = (Array.isArray(d.abgehakt) ? d.abgehakt : []).filter((i) => Number.isInteger(i) && i >= 0 && i < n2);
      }
    } catch {
      /* ungültiger Stand: leer starten */
    }
    return { zustand: z, speicher: true };
  }

  // ---------- Oberfläche ----------

  function el(tag, attrs = {}, ...kinder) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    for (const k of kinder) if (k) e.append(k);
    return e;
  }

  function starte(wurzel) {
    let begriffe = [];
    try {
      const daten = document.getElementById('bingo-begriffe');
      if (daten) begriffe = JSON.parse(daten.textContent).filter((t) => typeof t === 'string');
    } catch {
      /* keine Begriffe */
    }
    const { zustand: z, speicher: speicherOk } = ladeZustand(begriffe);
    let speicherFehler = !speicherOk;
    let hinweise = []; // Meldungen zur letzten Aktion
    const id = (s) => `bingo-${s}-${Math.random().toString(36).slice(2, 7)}`;

    const speichern = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(z));
        speicherFehler = false;
        return true;
      } catch {
        speicherFehler = true;
        return false;
      }
    };

    const n2 = () => z.groesse * z.groesse;
    const quelle = () => {
      if (z.modus === 'bullshit') return { fest: z.auswahl, rest: begriffe };
      const texte = z.eigene.map((e) => bereinigen(e.text)).filter(Boolean);
      return { fest: z.eigene.filter((e) => e.fest).map((e) => bereinigen(e.text)).filter(Boolean), rest: texte };
    };
    const verfuegbar = () => eindeutig(quelle().rest.concat(quelle().fest)).length;

    // --- Aufbau ---
    const titelFeld = el('input', { type: 'text', id: id('titel'), maxlength: MAX_TITEL, autocomplete: 'off', placeholder: 'z. B. Montagsmeeting' });
    titelFeld.value = z.titel;
    titelFeld.addEventListener('input', () => (z.titel = titelFeld.value));

    const groessenRadios = GROESSEN.map((g) => {
      const r = el('input', { type: 'radio', name: id('groesse'), value: g });
      r.checked = z.groesse === g;
      r.addEventListener('change', () => groesseWechseln(g));
      return { g, label: el('label', { class: 'bingo-radio' }, r, ` ${g}×${g}`), r };
    });
    const modusRadios = [['eigen', 'Selbst gemacht'], ['bullshit', 'Bullshit-Bingo']].map(([m, text]) => {
      const r = el('input', { type: 'radio', name: id('modus'), value: m });
      r.checked = z.modus === m;
      r.addEventListener('change', () => {
        z.modus = m;
        z.felder = [];
        z.abgehakt = [];
        hinweise = [];
        zeichne();
      });
      return { m, label: el('label', { class: 'bingo-radio' }, r, ` ${text}`), r };
    });

    const kopf = el('div', { class: 'bingo-kopf' },
      el('div', { class: 'bingo-zeile' }, el('label', { for: titelFeld.id, text: 'Titel (optional)' }), titelFeld),
      el('fieldset', { class: 'bingo-gruppe' }, el('legend', { text: 'Modus' }), ...modusRadios.map((x) => x.label)),
      el('fieldset', { class: 'bingo-gruppe' }, el('legend', { text: 'Feldgröße' }), ...groessenRadios.map((x) => x.label)));

    const eigenBox = el('section', { class: 'bingo-quelle bingo-eigen', 'aria-label': 'Eigene Begriffe' });
    const bullshitBox = el('section', { class: 'bingo-quelle bingo-bullshit', 'aria-label': 'Begriffe zur Auswahl' });

    const btn = (text, klasse, fn) => {
      const b = el('button', { type: 'button', class: `bingo-knopf ${klasse || ''}`, text });
      b.addEventListener('click', fn);
      return b;
    };
    const mischKnopf = btn('Neu mischen', 'primaer', () => neuMischen());
    const speicherKnopf = btn('Speichern', '', () => {
      hinweise = [];
      if (speichern()) hinweise.push('Gespeichert, nur in diesem Browser.');
      status();
    });
    const resetKnopf = btn('Alle Haken zurücksetzen', '', () => {
      z.abgehakt = [];
      speichernWennHaken();
      zeichneRaster();
      status();
    });
    const pdfKnopf = btn('Als PDF herunterladen', '', () => pdfLaden());
    const aktionen = el('div', { class: 'bingo-aktionen' }, mischKnopf, speicherKnopf, resetKnopf, pdfKnopf);

    const meldung = el('p', { class: 'bingo-meldung', role: 'status', 'aria-live': 'polite' });
    const raster = el('div', { class: 'bingo-raster', role: 'group', 'aria-label': 'Bingo-Feld' });
    const bingoBox = el('p', { class: 'bingo-treffer', role: 'status', hidden: true },
      el('img', { src: '/images/flauschi_surprised.svg', alt: '', width: 45, height: 40 }), el('span', { text: 'Bingo!' }));

    wurzel.append(kopf, eigenBox, bullshitBox, aktionen, meldung, bingoBox, raster);

    // --- Listen ---
    function zeichneEigen() {
      eigenBox.hidden = z.modus !== 'eigen';
      eigenBox.replaceChildren();
      if (eigenBox.hidden) return;
      const liste = el('ol', { class: 'bingo-liste' });
      z.eigene.forEach((e, i) => {
        const feld = el('input', { type: 'text', class: 'bingo-eintrag', maxlength: MAX_ZEICHEN, 'aria-label': `Begriff ${i + 1}`, autocomplete: 'off' });
        feld.value = e.text;
        const zaehler = el('span', { class: 'bingo-zaehler', text: `noch ${MAX_ZEICHEN - Array.from(e.text).length}` });
        feld.addEventListener('input', () => {
          e.text = feld.value;
          zaehler.textContent = `noch ${MAX_ZEICHEN - Array.from(feld.value).length}`;
          status();
        });
        const fest = el('input', { type: 'checkbox', 'aria-label': `Begriff ${i + 1} auf jeden Fall dabei` });
        fest.checked = e.fest;
        fest.addEventListener('change', () => {
          e.fest = fest.checked;
          status();
        });
        const weg = btn('Löschen', 'klein', () => {
          z.eigene.splice(i, 1);
          hinweise = [];
          zeichneEigen();
          status();
        });
        weg.setAttribute('aria-label', `Begriff ${i + 1} löschen`);
        liste.append(el('li', {}, el('label', { class: 'bingo-fest' }, fest, ' dabei'), feld, zaehler, weg));
      });
      const neu = btn('Begriff hinzufügen', 'klein', () => {
        if (z.eigene.length >= MAX_EINTRAEGE) {
          hinweise = [`Die Liste fasst höchstens ${MAX_EINTRAEGE} Einträge.`];
          return status();
        }
        z.eigene.push({ text: '', fest: false });
        hinweise = [];
        zeichneEigen();
        const felder = eigenBox.querySelectorAll('.bingo-eintrag');
        felder[felder.length - 1]?.focus();
        status();
      });
      const einfuegen = el('textarea', { rows: 4, 'aria-label': 'Mehrere Begriffe einfügen, einer pro Zeile', placeholder: 'Mehrere Begriffe einfügen, einer pro Zeile' });
      const uebernehmen = btn('Zeilen übernehmen', 'klein', () => {
        const zeilen = einfuegen.value.split(/\r?\n/).map(bereinigen).filter(Boolean);
        hinweise = [];
        let frei = MAX_EINTRAEGE - z.eigene.length;
        let uebernommen = 0;
        for (const zl of zeilen) {
          if (frei <= 0) break;
          let t = zl;
          if (Array.from(t).length > MAX_ZEICHEN) {
            hinweise.push(`„${kuerzen(t, 30)}…“ wurde auf ${MAX_ZEICHEN} Zeichen gekürzt.`);
            t = kuerzen(t, MAX_ZEICHEN);
          }
          z.eigene.push({ text: t, fest: false });
          frei--;
          uebernommen++;
        }
        if (uebernommen < zeilen.length) hinweise.push(`${zeilen.length - uebernommen} Zeilen hatten nicht mehr Platz (höchstens ${MAX_EINTRAEGE} Einträge).`);
        einfuegen.value = '';
        zeichneEigen();
        status();
      });
      eigenBox.append(
        el('h2', { class: 'bingo-ueberschrift', text: 'Deine Begriffe' }),
        el('p', { class: 'bingo-hilfe', text: `Mindestens ${n2()} Begriffe, höchstens ${MAX_EINTRAEGE}. Mit „dabei“ markierte Begriffe sind sicher im Bingo, der Rest wird zufällig gezogen.` }),
        liste,
        el('div', { class: 'bingo-zeile' }, neu),
        einfuegen,
        uebernehmen);
    }

    function zeichneBullshit() {
      bullshitBox.hidden = z.modus !== 'bullshit';
      bullshitBox.replaceChildren();
      if (bullshitBox.hidden) return;
      if (!begriffe.length) {
        bullshitBox.append(el('p', { class: 'bingo-hilfe', text: 'Hier gibt es noch keine Begriffe.' }));
        return;
      }
      const liste = el('ul', { class: 'bingo-auswahl' });
      for (const t of begriffe) {
        const c = el('input', { type: 'checkbox' });
        c.checked = z.auswahl.includes(t);
        c.addEventListener('change', () => {
          z.auswahl = c.checked ? z.auswahl.concat(t) : z.auswahl.filter((x) => x !== t);
          status();
        });
        liste.append(el('li', {}, el('label', {}, c, ` ${t}`)));
      }
      bullshitBox.append(
        el('h2', { class: 'bingo-ueberschrift', text: 'Welche Begriffe sollen ins Bingo?' }),
        el('p', { class: 'bingo-hilfe', text: 'Wähle aus, was auf jeden Fall dabei sein soll. Die übrigen Felder werden zufällig aus dem Rest gezogen.' }),
        liste);
    }

    // --- Raster ---
    function zeichneRaster() {
      raster.replaceChildren();
      raster.style.setProperty('--bingo-n', String(z.groesse));
      raster.hidden = z.felder.length !== n2();
      if (raster.hidden) return;
      z.felder.forEach((text, i) => {
        const an = z.abgehakt.includes(i);
        const b = el('button', { type: 'button', class: 'bingo-zelle', 'aria-pressed': an ? 'true' : 'false' }, el('span', { class: 'bingo-text', text }));
        b.addEventListener('click', () => {
          const j = z.abgehakt.indexOf(i);
          if (j >= 0) z.abgehakt.splice(j, 1);
          else z.abgehakt.push(i);
          b.setAttribute('aria-pressed', j >= 0 ? 'false' : 'true');
          speichernWennHaken();
          status();
        });
        raster.append(b);
      });
    }

    // Haken werden sofort gespeichert (mit dem aktuellen Raster, damit beides zusammengehört)
    function speichernWennHaken() {
      speichern();
    }

    // --- Aktionen ---
    function ziehe() {
      const { fest, rest } = quelle();
      const erg = ziehen(fest, rest, n2());
      if (!erg) return false;
      z.felder = erg.felder;
      z.abgehakt = [];
      hinweise = erg.zuViel ? [`Nur ${n2()} Begriffe haben Platz; es wurde zufällig aus deiner Auswahl gezogen.`] : [];
      return true;
    }

    function neuMischen() {
      if (!ziehe()) return status();
      zeichneRaster();
      status();
    }

    function groesseWechseln(g) {
      const alt = z.felder.slice();
      z.groesse = g;
      z.abgehakt = [];
      const n = g * g;
      if (alt.length) {
        if (alt.length >= n) z.felder = alt.slice(0, n);
        else {
          // Mehr Felder: die vorhandenen behalten und mit Zufallsbegriffen ergänzen
          const { fest, rest } = quelle();
          const mehr = ziehen([], eindeutig(fest.concat(rest)).filter((t) => !alt.includes(t)), n - alt.length);
          z.felder = mehr ? mischen(alt.concat(mehr.felder)) : [];
          if (!mehr) ziehe();
        }
      }
      hinweise = [];
      zeichne();
    }

    async function pdfLaden() {
      if (z.felder.length !== n2()) return;
      const alle = eindeutig(z.felder.concat([z.titel]));
      const schlecht = alle.filter((t) => nichtDarstellbar(t).length);
      if (schlecht.length) {
        hinweise = [`Das PDF kann nicht alle Zeichen darstellen (sie werden zu „?“): ${schlecht.map((t) => `„${kuerzen(t, 30)}“`).join(', ')}.`];
        status();
      }
      pdfKnopf.disabled = true;
      try {
        const bilder = await ladeKopfbilder();
        const daten = erzeugePdf({ titel: z.titel, felder: z.felder, groesse: z.groesse }, bilder);
        const url = URL.createObjectURL(new Blob([daten], { type: 'application/pdf' }));
        const a = el('a', { href: url, download: 'bingo.pdf' });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (e) {
        hinweise.push('Das PDF konnte nicht erzeugt werden.');
      }
      status();
    }

    // --- Statusanzeige ---
    function status() {
      const n = n2();
      const verf = verfuegbar();
      const texte = hinweise.slice();
      let bereit = true;
      if (z.modus === 'eigen') {
        if (verf < n) {
          texte.unshift(`${n - verf} ${n - verf === 1 ? 'Eintrag fehlt' : 'Einträge fehlen'} (für ${z.groesse}×${z.groesse} brauchst du mindestens ${n}).`);
          bereit = false;
        }
        const fest = quelle().fest.length;
        if (fest > n && !hinweise.length) texte.push(`${fest} Begriffe sind markiert, aber nur ${n} haben Platz; es wird zufällig daraus gezogen.`);
      } else if (begriffe.length < n) {
        texte.unshift(`${n - begriffe.length} ${n - begriffe.length === 1 ? 'Begriff fehlt' : 'Begriffe fehlen'} in der Liste (für ${z.groesse}×${z.groesse} brauchst du mindestens ${n}).`);
        bereit = false;
      } else if (z.auswahl.length > n && !hinweise.length) {
        texte.push(`${z.auswahl.length} Begriffe sind ausgewählt, aber nur ${n} haben Platz; es wird zufällig daraus gezogen.`);
      }
      if (speicherFehler) texte.push('Dein Browser erlaubt kein Speichern; das Bingo funktioniert trotzdem, wird aber nicht gemerkt.');
      meldung.textContent = texte.join(' ');
      mischKnopf.disabled = !bereit;
      pdfKnopf.disabled = z.felder.length !== n;
      resetKnopf.disabled = !z.abgehakt.length;
      bingoBox.hidden = !(z.felder.length === n && bingoVorhanden(new Set(z.abgehakt), z.groesse));
    }

    function zeichne() {
      for (const r of groessenRadios) r.r.checked = z.groesse === r.g;
      for (const r of modusRadios) r.r.checked = z.modus === r.m;
      zeichneEigen();
      zeichneBullshit();
      zeichneRaster();
      status();
    }

    zeichne();
  }

  window.FlauschiBingo = { ziehen, mischen, bingoVorhanden, umbrechen, einpassen, erzeugePdf, nichtDarstellbar, textBreite, MAX_EINTRAEGE, MAX_ZEICHEN };
  document.querySelectorAll('.bingo-feld').forEach(starte);
})();
