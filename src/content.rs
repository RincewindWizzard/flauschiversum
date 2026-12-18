//! Laden und Prüfen der Inhalte unter `content/`.

use crate::config::{BINGO_MAX_ZEICHEN, BINGO_MIN_BEGRIFFE, MEDIA_WARN_BYTES, RESERVED_PATHS, TIME_ZONE};
use crate::diag::Diagnostics;
use crate::urls;
use jiff::Zoned;
use jiff::civil::DateTime;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MediaKind {
    /// Wird in drei Größen umgerechnet.
    Image,
    /// Animiertes GIF, wird unverändert ausgeliefert.
    Animation,
    /// Video, wird unverändert ausgeliefert.
    Video,
    /// Beliebige andere Datei (z. B. `.blend`, `.pdf`), wird unverändert ausgeliefert und nur verlinkt.
    File,
}

#[derive(Debug, Clone)]
pub struct Media {
    pub file_name: String,
    pub path: PathBuf,
    pub kind: MediaKind,
}

#[derive(Debug, Clone)]
pub struct Post {
    /// Relativer Pfad der `index.md` (für Meldungen).
    pub source: String,
    pub title: String,
    pub date: Zoned,
    /// URL-Pfad mit `/` am Anfang und Ende (unkodiert).
    pub url: String,
    pub author: Option<String>,
    pub image: Option<String>,
    pub excerpt: Option<String>,
    pub markdown: String,
    pub media: Vec<Media>,
    /// Schlagworte in der Schreibweise aus `tags.yaml`, in der Reihenfolge des Posts.
    pub tags: Vec<String>,
}

/// Erlaubte Schlagworte.
#[derive(Debug, Clone, Default)]
pub struct Vocabulary {
    pub tags: Vec<String>,
}

#[derive(serde::Deserialize)]
struct TagEntry {
    name: String,
}

#[derive(Debug, Clone)]
pub struct Page {
    pub source: String,
    pub title: String,
    pub url: String,
    pub markdown: String,
}

#[derive(Debug, Clone)]
pub struct StaticFile {
    /// URL-Pfad (unkodiert), z.B. `/fonts/Lobster.otf`.
    pub url: String,
    pub path: PathBuf,
}

#[derive(Debug)]
pub struct Site {
    /// Veröffentlichte Posts, neueste zuerst.
    pub posts: Vec<Post>,
    /// Anzahl geplanter (noch nicht veröffentlichter) Posts.
    pub scheduled: usize,
    pub pages: Vec<Page>,
    pub static_files: Vec<StaticFile>,
    pub style_dir: PathBuf,
    pub tags: Vec<String>,
    /// Weiterleitungen alter Adressen (aus `content/redirects.yaml`): (alte Adresse, neue Adresse), sortiert.
    pub redirects: Vec<(String, String)>,
    /// Begrüßungstext der Startseite (Markdown aus `content/start.md`), falls vorhanden.
    pub start: Option<String>,
    /// Begriffe für den Modus „Bullshit-Bingo“ (aus `content/bingo.yaml`), ohne leere und doppelte Einträge.
    pub bingo: Vec<String>,
}

/// Ordnet eine Datei anhand ihrer Endung (und bei GIF ihres Inhalts) ein.
pub fn classify(path: &Path) -> Option<MediaKind> {
    let name = path.file_name()?.to_str()?;
    // Versteckte Dateien (`.DS_Store` o. Ä.) und Dateien ohne Endung bleiben draußen
    if name.starts_with('.') {
        return None;
    }
    let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
    match ext.as_str() {
        "jpg" | "jpeg" | "png" | "webp" => Some(MediaKind::Image),
        "gif" => {
            let data = fs::read(path).ok()?;
            Some(if gif_frame_count(&data) > 1 { MediaKind::Animation } else { MediaKind::Image })
        }
        "mp4" | "webm" => Some(MediaKind::Video),
        _ => Some(MediaKind::File),
    }
}

/// Zählt die Einzelbilder eines GIF (bricht nach 2 ab).
pub fn gif_frame_count(data: &[u8]) -> usize {
    if data.len() < 13 || !data.starts_with(b"GIF") {
        return 0;
    }
    let mut i = 13;
    let flags = data[10];
    if flags & 0x80 != 0 {
        i += 3 * (1 << ((flags & 0x07) + 1));
    }
    let mut frames = 0;
    let skip_sub_blocks = |mut i: usize| -> usize {
        while i < data.len() {
            let len = data[i] as usize;
            i += 1;
            if len == 0 {
                break;
            }
            i += len;
        }
        i
    };
    while i < data.len() {
        match data[i] {
            0x2C => {
                frames += 1;
                if frames > 1 {
                    return frames;
                }
                if i + 10 > data.len() {
                    break;
                }
                let lflags = data[i + 9];
                i += 10;
                if lflags & 0x80 != 0 {
                    i += 3 * (1 << ((lflags & 0x07) + 1));
                }
                i += 1; // LZW-Mindestcodegröße
                i = skip_sub_blocks(i);
            }
            0x21 => i = skip_sub_blocks(i + 2),
            _ => break,
        }
    }
    frames
}

/// Parst `YYYY-MM-DD` oder `YYYY-MM-DD HH:MM:SS` als Ortszeit in Europe/Berlin.
pub fn parse_date(value: &str) -> Option<Zoned> {
    let value = value.trim();
    let civil: DateTime = if value.len() == 10 {
        let date: jiff::civil::Date = value.parse().ok()?;
        date.to_datetime(jiff::civil::Time::midnight())
    } else if value.len() == 19 && value.as_bytes()[10] == b' ' {
        value.replacen(' ', "T", 1).parse().ok()?
    } else {
        return None;
    };
    civil.in_tz(TIME_ZONE).ok()
}

/// Wandelt einen YAML-Wert in Text (Zahlen und Wahrheitswerte eingeschlossen).
fn yaml_text(value: &serde_yaml_ng::Value) -> Option<String> {
    use serde_yaml_ng::Value;
    match value {
        Value::String(s) => Some(s.trim().to_string()),
        Value::Number(n) => Some(n.to_string()),
        Value::Bool(b) => Some(b.to_string()),
        _ => None,
    }
}

/// Trennt Frontmatter und Markdown.
fn split_frontmatter(text: &str) -> Option<(&str, &str)> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
    let rest = text.strip_prefix("---\n").or_else(|| text.strip_prefix("---\r\n"))?;
    let mut offset = 0;
    for line in rest.split_inclusive('\n') {
        if line.trim_end() == "---" {
            return Some((&rest[..offset], &rest[offset + line.len()..]));
        }
        offset += line.len();
    }
    None
}

struct Frontmatter {
    fields: HashMap<String, String>,
    /// Schlagworte wie angegeben (Liste oder kommagetrennter Text).
    tags: Vec<String>,
    markdown: String,
}

/// Liest `tags` als YAML-Liste oder als kommagetrennten Text.
fn yaml_tags(value: &serde_yaml_ng::Value) -> Vec<String> {
    use serde_yaml_ng::Value;
    let raw: Vec<String> = match value {
        Value::Sequence(items) => items.iter().filter_map(yaml_text).collect(),
        Value::String(s) => s.split(',').map(str::to_string).collect(),
        _ => Vec::new(),
    };
    raw.into_iter().map(|t| t.trim().to_string()).filter(|t| !t.is_empty()).collect()
}

/// Levenshtein-Abstand (für „Meintest du …“).
fn edit_distance(a: &str, b: &str) -> usize {
    let (a, b): (Vec<char>, Vec<char>) = (a.chars().collect(), b.chars().collect());
    let mut prev: Vec<usize> = (0..=b.len()).collect();
    for (i, ca) in a.iter().enumerate() {
        let mut cur = vec![i + 1];
        for (j, cb) in b.iter().enumerate() {
            cur.push((prev[j] + usize::from(ca != cb)).min(prev[j + 1] + 1).min(cur[j] + 1));
        }
        prev = cur;
    }
    prev[b.len()]
}

/// Nächstliegender erlaubter Wert, wenn er nahe genug an der Eingabe liegt.
fn closest<'a>(value: &str, allowed: impl Iterator<Item = &'a str>) -> Option<&'a str> {
    let value = value.to_lowercase();
    allowed
        .map(|a| (edit_distance(&value, &a.to_lowercase()), a))
        .filter(|(d, a)| *d <= 2.max(a.chars().count() / 4))
        .min_by_key(|(d, _)| *d)
        .map(|(_, a)| a)
}

/// Lädt `content/redirects.yaml`: Zuordnung alter Adressen zu neuen (beide mit `/` am Anfang und Ende).
fn load_redirects(root: &Path, diag: &Diagnostics) -> Vec<(String, String)> {
    let source = "content/redirects.yaml";
    let Ok(text) = fs::read_to_string(root.join(source)) else { return Vec::new() };
    let map: std::collections::BTreeMap<String, String> = match serde_yaml_ng::from_str(&text) {
        Ok(m) => m,
        Err(e) => {
            diag.warning(source, format!("Datei ist ungültig und wird ignoriert (erwartet `/alte-adresse/: /neue-adresse/`): {e}"));
            return Vec::new();
        }
    };
    let valid = |p: &str| p.starts_with('/') && p.ends_with('/') && !p.contains(' ') && !p.contains("//");
    let mut out = Vec::new();
    for (from, to) in map {
        // Ziel darf die Startseite `/` sein, die alte Adresse nicht (sie würde die Startseite selbst ersetzen)
        if !valid(&from) || from == "/" || !valid(&to) {
            diag.warning(source, format!("Weiterleitung `{from}` → `{to}` wird ignoriert: Adressen müssen mit `/` beginnen und enden (die alte Adresse darf nicht `/` sein)"));
        } else if from == to {
            diag.warning(source, format!("Weiterleitung `{from}` zeigt auf sich selbst und wird ignoriert"));
        } else {
            out.push((from, to));
        }
    }
    out
}

/// Lädt `content/bingo.yaml`: Begriffe für das Bullshit-Bingo. Probleme sind nur Warnungen (die Seite wird immer veröffentlicht).
fn load_bingo(root: &Path, diag: &Diagnostics) -> Vec<String> {
    let source = "content/bingo.yaml";
    let Ok(text) = fs::read_to_string(root.join(source)) else {
        diag.warning(source, "Datei fehlt; der Modus „Bullshit-Bingo“ hat keine Begriffe");
        return Vec::new();
    };
    let list: Vec<String> = match serde_yaml_ng::from_str(&text) {
        Ok(l) => l,
        Err(e) => {
            diag.warning(source, format!("Datei ist ungültig und wird ignoriert (erwartet eine Liste von Texten): {e}"));
            return Vec::new();
        }
    };
    let mut out: Vec<String> = Vec::new();
    for raw in list {
        let mut t = raw.split_whitespace().collect::<Vec<_>>().join(" ");
        if t.is_empty() {
            diag.warning(source, "Ein leerer Eintrag wird ignoriert");
            continue;
        }
        if t.chars().count() > BINGO_MAX_ZEICHEN {
            diag.warning(source, format!("Begriff `{t}` ist länger als {BINGO_MAX_ZEICHEN} Zeichen und wird gekürzt"));
            t = t.chars().take(BINGO_MAX_ZEICHEN).collect();
        }
        if out.contains(&t) {
            diag.warning(source, format!("Begriff `{t}` kommt doppelt vor und wird nur einmal angeboten"));
            continue;
        }
        out.push(t);
    }
    if out.len() < BINGO_MIN_BEGRIFFE {
        diag.warning(source, format!("Nur {} Begriffe; für ein 5×5-Bingo sind mindestens {BINGO_MIN_BEGRIFFE} nötig", out.len()));
    }
    out
}

/// Lädt `tags.yaml` und prüft sie. Fehlende Dateien gelten als leere Listen.
pub fn load_vocabulary(root: &Path, diag: &Diagnostics) -> Vocabulary {
    let content = root.join("content");
    let mut vocab = Vocabulary::default();

    let tag_source = "content/tags.yaml";
    if let Ok(text) = fs::read_to_string(content.join("tags.yaml")) {
        match serde_yaml_ng::from_str::<Vec<TagEntry>>(&text) {
            Ok(list) => {
                for t in list {
                    let name = t.name.trim().to_string();
                    if name.is_empty() {
                        diag.error(tag_source, "Ein Eintrag hat keinen `name`");
                    } else if let Some(other) = vocab.tags.iter().find(|o| o.to_lowercase() == name.to_lowercase()) {
                        diag.error(tag_source, format!("Schlagwort `{name}` kommt doppelt vor (schon als `{other}`)"));
                    } else {
                        vocab.tags.push(name);
                    }
                }
            }
            Err(e) => diag.error(tag_source, format!("Datei ist ungültig (erwartet eine Liste mit `name`): {e}")),
        }
    }
    vocab
}

/// Prüft die `tags` eines Posts gegen die erlaubten Schlagworte.
fn resolve_tags(source: &str, tags: Vec<String>, vocab: &Vocabulary, diag: &Diagnostics) -> Vec<String> {
    let mut resolved: Vec<String> = Vec::new();
    for t in tags {
        match vocab.tags.iter().find(|v| v.to_lowercase() == t.to_lowercase()) {
            Some(v) if resolved.contains(v) => diag.warning(source, format!("Schlagwort `{v}` steht mehrfach in `tags`")),
            Some(v) => resolved.push(v.clone()),
            None => {
                let hint = closest(&t, vocab.tags.iter().map(String::as_str))
                    .map(|s| format!(" Meintest du `{s}`?"))
                    .unwrap_or_else(|| " Neue Schlagworte erst in `content/tags.yaml` eintragen.".to_string());
                diag.warning(source, format!("Feld `tags`: `{t}` ist kein bekanntes Schlagwort und wird weggelassen.{hint}"));
            }
        }
    }
    resolved
}

fn read_frontmatter(path: &Path, source: &str, diag: &Diagnostics) -> Option<Frontmatter> {
    let text = match fs::read_to_string(path) {
        Ok(t) => t,
        Err(e) => {
            diag.warning(source, format!("Datei kann nicht gelesen werden, wird übersprungen: {e}"));
            return None;
        }
    };
    let Some((yaml, markdown)) = split_frontmatter(&text) else {
        diag.warning(source, "Frontmatter fehlt (Datei muss mit `---` beginnen und den Block mit `---` schließen); wird übersprungen");
        return None;
    };
    let mapping: serde_yaml_ng::Mapping = match serde_yaml_ng::from_str(yaml) {
        Ok(m) => m,
        Err(e) => {
            diag.warning(source, format!("Frontmatter ist kein gültiges YAML, wird übersprungen: {e}"));
            return None;
        }
    };
    let mut fields = HashMap::new();
    let mut tags = Vec::new();
    for (key, value) in mapping {
        if key.as_str() == Some("tags") {
            tags = yaml_tags(&value);
        } else if let (Some(k), Some(v)) = (key.as_str(), yaml_text(&value)) {
            fields.insert(k.to_string(), v);
        }
    }
    Some(Frontmatter { fields, tags, markdown: markdown.to_string() })
}

fn rel(root: &Path, path: &Path) -> String {
    path.strip_prefix(root).unwrap_or(path).to_string_lossy().replace('\\', "/")
}

fn load_post(root: &Path, dir: &Path, vocab: &Vocabulary, diag: &Diagnostics) -> Option<Post> {
    let index = dir.join("index.md");
    let source = rel(root, &index);
    let fm = read_frontmatter(&index, &source, diag)?;
    if fm.fields.contains_key("category") {
        diag.warning(&source, "Feld `category` wird nicht mehr verwendet (es gibt keine Kategorien mehr); bitte als Schlagwort in `tags` führen");
    }
    let f = |k: &str| fm.fields.get(k).filter(|v| !v.is_empty()).cloned();

    let dir_name = dir.file_name()?.to_string_lossy().into_owned();
    let title = f("title").unwrap_or_else(|| {
        diag.warning(&source, format!("Pflichtfeld `title` fehlt; der Beitrag erscheint mit dem Verzeichnisnamen `{dir_name}` als Titel"));
        dir_name.clone()
    });
    let date = match f("date") {
        None => {
            diag.warning(&source, "Pflichtfeld `date` fehlt; Beitrag wird übersprungen");
            None
        }
        Some(raw) => {
            let parsed = parse_date(&raw);
            if parsed.is_none() {
                diag.warning(
                    &source,
                    format!("Feld `date` hat ein ungültiges Format: `{raw}` (erwartet `YYYY-MM-DD` oder `YYYY-MM-DD HH:MM:SS`); Beitrag wird übersprungen"),
                );
            }
            parsed
        }
    };
    let date = date?;

    let url = match f("permalink") {
        Some(p) if p.starts_with('/') && p.ends_with('/') && !p.contains("//") => p,
        Some(p) => {
            diag.warning(&source, format!("Feld `permalink` muss mit `/` beginnen und enden: `{p}`; es wird die Standard-URL verwendet"));
            urls::default_post_url(&date, &dir_name)
        }
        None => urls::default_post_url(&date, &dir_name),
    };

    let mut media = Vec::new();
    let mut entries: Vec<_> = fs::read_dir(dir).ok()?.filter_map(Result::ok).map(|e| e.path()).collect();
    entries.sort();
    for path in entries {
        if !path.is_file() || path.file_name().is_some_and(|n| n == "index.md") {
            continue;
        }
        let Some(kind) = classify(&path) else { continue };
        let file_name = path.file_name()?.to_string_lossy().into_owned();
        if kind != MediaKind::Image {
            let size = fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
            if size > MEDIA_WARN_BYTES {
                diag.warning(
                    rel(root, &path),
                    format!("{} ist {:.1} MB groß (Grenze für Warnungen: 20 MB)", file_name, size as f64 / 1_048_576.0),
                );
            }
        }
        media.push(Media { file_name, path, kind });
    }

    let image = f("image").filter(|img| {
        let ok = media.iter().any(|m| &m.file_name == img && m.kind == MediaKind::Image);
        if !ok {
            diag.warning(&source, format!("Feld `image`: Bild `{img}` existiert nicht im Post-Verzeichnis; der Beitrag erscheint ohne Vorschaubild"));
        }
        ok
    });

    let tags = resolve_tags(&source, fm.tags.clone(), vocab, diag);

    Some(Post {
        source,
        title,
        date,
        url,
        author: f("author"),
        image,
        excerpt: f("excerpt"),
        markdown: fm.markdown,
        media,
        tags,
    })
}

fn load_page(root: &Path, path: &Path, diag: &Diagnostics) -> Option<Page> {
    let source = rel(root, path);
    let fm = read_frontmatter(path, &source, diag)?;
    let Some(title) = fm.fields.get("title").filter(|t| !t.is_empty()).cloned() else {
        diag.warning(&source, "Pflichtfeld `title` fehlt; Seite wird übersprungen");
        return None;
    };
    Some(Page { source, url: urls::page_url(&title), title, markdown: fm.markdown })
}

/// Lädt alle Inhalte aus `<root>/content`. `now` bestimmt, welche Posts veröffentlicht sind.
pub fn load(root: &Path, now: &Zoned, diag: &Diagnostics) -> Site {
    let content = root.join("content");
    let vocab = load_vocabulary(root, diag);
    let mut all_posts = Vec::new();
    if let Ok(dirs) = fs::read_dir(content.join("posts")) {
        let mut dirs: Vec<_> = dirs.filter_map(Result::ok).map(|e| e.path()).filter(|p| p.is_dir()).collect();
        dirs.sort();
        for dir in dirs {
            if dir.join("index.md").is_file()
                && let Some(post) = load_post(root, &dir, &vocab, diag) {
                    all_posts.push(post);
                }
        }
    } else {
        diag.error(rel(root, &content.join("posts")), "Verzeichnis fehlt");
    }

    let mut pages = Vec::new();
    if let Ok(files) = fs::read_dir(content.join("pages")) {
        let mut files: Vec<_> = files.filter_map(Result::ok).map(|e| e.path()).collect();
        files.sort();
        for path in files.into_iter().filter(|p| p.extension().is_some_and(|e| e == "md")) {
            if let Some(page) = load_page(root, &path, diag) {
                pages.push(page);
            }
        }
    }

    // Doppelte URLs: der zuerst geladene Inhalt behält die URL, der andere wird übersprungen
    let mut seen: HashMap<String, String> = HashMap::new();
    let mut claim = |url: &str, source: &str| -> bool {
        match seen.get(url) {
            Some(other) => {
                diag.warning(source, format!("URL `{url}` wird schon von `{other}` verwendet; dieser Inhalt wird übersprungen"));
                false
            }
            None => {
                seen.insert(url.to_string(), source.to_string());
                true
            }
        }
    };
    all_posts.retain(|p| claim(&p.url, &p.source));
    pages.retain(|p| claim(&p.url, &p.source));

    for tag in &vocab.tags {
        let n = all_posts.iter().filter(|p| p.tags.contains(tag)).count();
        if n < 2 {
            diag.warning("content/tags.yaml", format!("Schlagwort `{tag}` hat nur {n} Beitrag (mindestens 2 sind sinnvoll)"));
        }
    }

    let reserved = |url: &str, source: &str| -> bool {
        let first = url.trim_start_matches('/').split('/').next().unwrap_or("");
        if RESERVED_PATHS.contains(&first) {
            diag.warning(source, format!("URL `{url}` ist für die Seiten des Generators reserviert (`/{first}/`); dieser Inhalt wird übersprungen (bitte anderen `permalink` oder Titel wählen)"));
            return true;
        }
        false
    };
    all_posts.retain(|p| !reserved(&p.url, &p.source));
    pages.retain(|p| !reserved(&p.url, &p.source));

    let total = all_posts.len();
    all_posts.retain(|p| p.date <= *now);
    let scheduled = total - all_posts.len();
    all_posts.sort_by(|a, b| b.date.cmp(&a.date).then_with(|| a.url.cmp(&b.url)));

    let static_root = content.join("static");
    let mut static_files: Vec<StaticFile> = walkdir::WalkDir::new(&static_root)
        .into_iter()
        .filter_map(Result::ok)
        .filter(|e| e.file_type().is_file())
        .map(|e| StaticFile { url: format!("/{}", rel(&static_root, e.path())), path: e.path().to_path_buf() })
        .collect();
    static_files.sort_by(|a, b| a.url.cmp(&b.url));

    let start = match fs::read_to_string(content.join("start.md")) {
        Ok(text) => {
            let body = match split_frontmatter(&text) {
                Some((_, markdown)) if text.starts_with("---") => markdown.to_string(),
                _ => text,
            };
            Some(body).filter(|b| !b.trim().is_empty())
        }
        Err(_) => {
            diag.warning("content/start.md", "Datei fehlt; die Startseite zeigt keinen Begrüßungstext");
            None
        }
    };

    let redirects = load_redirects(root, diag);
    let bingo = load_bingo(root, diag);

    Site {
        start,
        bingo,
        redirects,
        posts: all_posts,
        scheduled,
        pages,
        static_files,
        style_dir: root.join("style"),
        tags: vocab.tags,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_both_date_formats_in_berlin_time() {
        let d = parse_date("2014-01-04 19:10:28").unwrap();
        assert_eq!(d.to_string(), "2014-01-04T19:10:28+01:00[Europe/Berlin]");
        let d = parse_date("2020-10-31").unwrap();
        assert_eq!(d.to_string(), "2020-10-31T00:00:00+01:00[Europe/Berlin]");
        let d = parse_date("2019-07-01 12:00:00 ").unwrap();
        assert_eq!(d.offset().seconds(), 7200);
        assert!(parse_date("31.10.2020").is_none());
        assert!(parse_date("2020-13-01").is_none());
    }

    #[test]
    fn splits_frontmatter() {
        let (y, m) = split_frontmatter("---\ntitle: x\n---\n\nText\n").unwrap();
        assert_eq!(y, "title: x\n");
        assert_eq!(m, "\nText\n");
        assert!(split_frontmatter("title: x\n").is_none());
    }

    #[test]
    fn classifies_extensions() {
        let dir = tempfile::tempdir().unwrap();
        let p = |n: &str| dir.path().join(n);
        for n in ["a.jpg", "b.JPG", "c.jpeg", "d.PNG", "e.webp", "f.mp4", "g.WebM", "h.xcf", "i.xmp", "j.html"] {
            fs::write(p(n), b"x").unwrap();
        }
        assert_eq!(classify(&p("a.jpg")), Some(MediaKind::Image));
        assert_eq!(classify(&p("b.JPG")), Some(MediaKind::Image));
        assert_eq!(classify(&p("c.jpeg")), Some(MediaKind::Image));
        assert_eq!(classify(&p("d.PNG")), Some(MediaKind::Image));
        assert_eq!(classify(&p("e.webp")), Some(MediaKind::Image));
        assert_eq!(classify(&p("f.mp4")), Some(MediaKind::Video));
        assert_eq!(classify(&p("g.WebM")), Some(MediaKind::Video));
        assert_eq!(classify(&p("h.xcf")), Some(MediaKind::File));
        assert_eq!(classify(&p("i.blend")), Some(MediaKind::File));
        assert_eq!(classify(&p("j.pdf")), Some(MediaKind::File));
        assert_eq!(classify(&p("LIESMICH")), Some(MediaKind::File));
        assert_eq!(classify(&p(".DS_Store")), None);
    }

    fn write_post(root: &Path, dir: &str, frontmatter: &str) {
        let d = root.join("content/posts").join(dir);
        fs::create_dir_all(&d).unwrap();
        fs::write(d.join("index.md"), format!("---\n{frontmatter}---\nText\n")).unwrap();
        let start = root.join("content/start.md");
        if !start.exists() {
            fs::write(start, "Hallo!\n").unwrap();
        }
        let bingo = root.join("content/bingo.yaml");
        if !bingo.exists() {
            let list: String = (1..=25).map(|i| format!("- Begriff {i}\n")).collect();
            fs::write(bingo, list).unwrap();
        }
    }

    fn now() -> Zoned {
        "2026-10-10T12:00[Europe/Berlin]".parse().unwrap()
    }

    #[test]
    fn scheduled_posts_are_not_published() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "alt", "title: Alt\ndate: 2020-01-01\n");
        write_post(root.path(), "morgen", "title: Morgen\ndate: 2026-10-11\n");
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert!(!diag.has_errors());
        assert_eq!(site.posts.len(), 1);
        assert_eq!(site.posts[0].title, "Alt");
        assert_eq!(site.scheduled, 1);
    }

    #[test]
    fn reports_missing_title_with_path() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "ohne-titel", "date: 2020-01-01\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        let all = diag.all();
        assert_eq!(all.len(), 1);
        assert_eq!(all[0].file, "content/posts/ohne-titel/index.md");
        assert!(all[0].message.contains("`title`"));
    }

    #[test]
    fn reports_invalid_date_with_expected_format() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "x", "title: X\ndate: 31.10.2020\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        let msg = &diag.all()[0].message;
        assert!(msg.contains("`date`") && msg.contains("YYYY-MM-DD"), "{msg}");
    }

    #[test]
    fn reports_missing_image_and_duplicate_urls() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\nimage: fehlt.jpg\n");
        write_post(root.path(), "b", "title: B\ndate: 2020-01-01\npermalink: /x/\n");
        write_post(root.path(), "c", "title: C\ndate: 2020-01-01\npermalink: /x/\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        let msgs: Vec<_> = diag.all().into_iter().map(|d| format!("{}: {}", d.file, d.message)).collect();
        assert!(msgs.iter().any(|m| m.contains("a/index.md") && m.contains("fehlt.jpg")), "{msgs:?}");
        assert!(msgs.iter().any(|m| m.contains("c/index.md") && m.contains("b/index.md")), "{msgs:?}");
    }

    #[test]
    fn url_from_permalink_or_directory() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "kuerbis", "title: Kürbis\ndate: 2020-10-31\npermalink: /2020/10/kurbis/\n");
        write_post(root.path(), "grüne-mütze", "title: Grüne Mütze\ndate: 2026-01-05\n");
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        let urls: Vec<_> = site.posts.iter().map(|p| p.url.as_str()).collect();
        assert_eq!(urls, ["/2026/01/gruene-muetze/", "/2020/10/kurbis/"]);
    }

    #[test]
    fn content_problems_are_warnings_and_everything_else_is_published() {
        let root = tempfile::tempdir().unwrap();
        write_vocab(root.path());
        write_post(root.path(), "bild", "title: Bild\ndate: 2020-01-01\nimage: fehlt.jpg\n");
        write_post(root.path(), "tag", "title: Tag\ndate: 2020-01-02\ntags: [Katzen, Gibtsnicht]\n");
        write_post(root.path(), "link", "title: Link\ndate: 2020-01-03\npermalink: kaputt\n");
        write_post(root.path(), "ohne-titel", "date: 2020-01-04\n");
        write_post(root.path(), "ohne-datum", "title: Ohne Datum\n");
        write_post(root.path(), "reserviert", "title: Res\ndate: 2020-01-05\npermalink: /themen/x/\n");
        write_post(root.path(), "eins", "title: Eins\ndate: 2020-01-06\npermalink: /x/\n");
        write_post(root.path(), "zwei", "title: Zwei\ndate: 2020-01-07\npermalink: /x/\n");
        let kaputt = root.path().join("content/posts/kaputt");
        fs::create_dir_all(&kaputt).unwrap();
        fs::write(kaputt.join("index.md"), "kein Frontmatter\n").unwrap();
        fs::create_dir_all(root.path().join("content/pages")).unwrap();
        fs::write(root.path().join("content/pages/leer.md"), "---\nfoo: bar\n---\nx\n").unwrap();
        fs::write(root.path().join("content/redirects.yaml"), "/a/: /a/\nnicht gut: /b/\n").unwrap();

        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert!(!diag.has_errors(), "{:?}", messages(&diag));
        let by = |t: &str| site.posts.iter().find(|p| p.title == t);
        assert_eq!(by("Bild").unwrap().image, None);
        assert_eq!(by("Tag").unwrap().tags, ["Katzen"]);
        assert_eq!(by("Link").unwrap().url, "/2020/01/link/");
        assert!(by("ohne-titel").is_some(), "Verzeichnisname als Titel");
        assert!(by("Ohne Datum").is_none());
        assert!(by("Res").is_none());
        assert_eq!(site.posts.iter().filter(|p| p.url == "/x/").count(), 1);
        assert!(site.pages.is_empty());
        assert!(site.redirects.is_empty());
        let m = messages(&diag).join("\n");
        for needle in ["fehlt.jpg", "Gibtsnicht", "permalink", "`title`", "`date`", "reserviert", "wird schon von", "kein", "leer.md", "sich selbst", "nicht gut"] {
            assert!(m.contains(needle), "{needle} fehlt in {m}");
        }
    }

    #[test]
    fn broken_tags_yaml_is_still_an_error() {
        let root = tempfile::tempdir().unwrap();
        fs::create_dir_all(root.path().join("content")).unwrap();
        fs::write(root.path().join("content/tags.yaml"), "- {name\n").unwrap();
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        assert!(diag.has_errors());
    }

    #[test]
    fn bingo_list_warns_but_never_fails() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\n");
        let bingo = root.path().join("content/bingo.yaml");
        let lang = "x".repeat(200);
        fs::write(&bingo, format!("- Eins\n- Eins\n- \"  \"\n- Zwei   mit  Lücken\n- {lang}\n")).unwrap();
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert!(!diag.has_errors(), "{:?}", messages(&diag));
        assert_eq!(site.bingo.len(), 3);
        assert_eq!(site.bingo[1], "Zwei mit Lücken");
        assert_eq!(site.bingo[2].chars().count(), 150);
        let m = messages(&diag).join("\n");
        for needle in ["doppelt", "leerer Eintrag", "länger als 150", "mindestens 25"] {
            assert!(m.contains(needle), "{needle} fehlt in {m}");
        }
        // Datei fehlt oder kaputt: Warnung, keine Begriffe, kein Fehler
        fs::remove_file(&bingo).unwrap();
        let diag = Diagnostics::default();
        assert!(load(root.path(), &now(), &diag).bingo.is_empty());
        assert!(!diag.has_errors() && messages(&diag).join("\n").contains("bingo.yaml: Datei fehlt"));
        fs::write(&bingo, "kein: gültig\n").unwrap();
        let diag = Diagnostics::default();
        assert!(load(root.path(), &now(), &diag).bingo.is_empty());
        assert!(!diag.has_errors());
    }

    #[test]
    fn bingo_path_is_reserved() {
        let root = tempfile::tempdir().unwrap();
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\npermalink: /bingo/mein/\n");
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert!(site.posts.is_empty());
        assert!(messages(&diag).join("\n").contains("reserviert"));
    }

    fn write_vocab(root: &Path) {
        let c = root.join("content");
        fs::create_dir_all(&c).unwrap();
        fs::write(c.join("tags.yaml"), "- name: Katzen\n- name: Hüte\n- name: Taschen\n").unwrap();
    }

    fn messages(diag: &Diagnostics) -> Vec<String> {
        diag.all().into_iter().map(|d| format!("{}: {}", d.file, d.message)).collect()
    }

    #[test]
    fn reads_tags_as_list_or_text() {
        let root = tempfile::tempdir().unwrap();
        write_vocab(root.path());
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\ntags: [katzen, Hüte]\n");
        write_post(root.path(), "b", "title: B\ndate: 2020-01-02\ntags:\n  - Katzen\n  - Hüte\n");
        write_post(root.path(), "c", "title: C\ndate: 2020-01-03\ntags: Katzen, Taschen\n");
        write_post(root.path(), "d", "title: D\ndate: 2020-01-04\n");
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert!(!diag.has_errors(), "{:?}", messages(&diag));
        let by = |t: &str| site.posts.iter().find(|p| p.title == t).unwrap();
        assert_eq!(by("A").tags, ["Katzen", "Hüte"]);
        assert_eq!(by("B").tags, ["Katzen", "Hüte"]);
        assert_eq!(by("C").tags, ["Katzen", "Taschen"]);
        assert!(by("D").tags.is_empty(), "Schlagworte sind optional");
    }

    #[test]
    fn old_category_field_is_ignored_with_a_warning() {
        let root = tempfile::tempdir().unwrap();
        write_vocab(root.path());
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\ncategory: wolle\ntags: [Katzen]\n");
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert!(!diag.has_errors());
        assert_eq!(site.posts.len(), 1);
        let m = messages(&diag).join("\n");
        assert!(m.contains("content/posts/a/index.md") && m.contains("`category`") && m.contains("tags"), "{m}");
    }

    #[test]
    fn unknown_tag_suggests_and_duplicates_warn() {
        let root = tempfile::tempdir().unwrap();
        write_vocab(root.path());
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\ntags: [Katze, Xyz, Hüte, hüte]\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        let m = messages(&diag).join("\n");
        assert!(m.contains("`Katze`") && m.contains("Meintest du `Katzen`?"), "{m}");
        assert!(m.contains("`Xyz`") && m.contains("content/tags.yaml"), "{m}");
        assert!(m.contains("Warnung") || diag.count(crate::diag::Level::Warning) > 0);
    }

    #[test]
    fn vocabulary_problems_are_reported() {
        let root = tempfile::tempdir().unwrap();
        let c = root.path().join("content");
        fs::create_dir_all(&c).unwrap();
        fs::write(c.join("tags.yaml"), "- name: Katzen\n- name: katzen\n").unwrap();
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\ntags: [Katzen]\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        let m = messages(&diag).join("\n");
        assert!(m.contains("content/tags.yaml: Schlagwort `katzen` kommt doppelt vor (schon als `Katzen`)"), "{m}");
        assert!(m.contains("Schlagwort `Katzen` hat nur 1 Beitrag"), "{m}");
    }

    #[test]
    fn reserved_paths_are_rejected() {
        let root = tempfile::tempdir().unwrap();
        let pages = root.path().join("content/pages");
        fs::create_dir_all(&pages).unwrap();
        fs::write(pages.join("themen.md"), "---\ntitle: Themen\n---\nText\n").unwrap();
        write_post(root.path(), "a", "title: A\ndate: 2020-01-01\npermalink: /tag/katzen/\n");
        write_post(root.path(), "b", "title: B\ndate: 2020-01-01\npermalink: /2020/01/b/\n");
        let diag = Diagnostics::default();
        load(root.path(), &now(), &diag);
        let m = messages(&diag);
        assert_eq!(m.len(), 2, "{m:?}");
        assert!(m.iter().any(|x| x.contains("content/pages/themen.md") && x.contains("`/themen/`")), "{m:?}");
        assert!(m.iter().any(|x| x.contains("content/posts/a/index.md") && x.contains("`/tag/katzen/`")), "{m:?}");
    }

    #[test]
    fn counts_gif_frames() {
        // Minimales GIF mit einem bzw. zwei Einzelbildern
        let header = b"GIF89a\x01\x00\x01\x00\x00\x00\x00";
        let frame = b"\x2C\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00";
        let mut one = header.to_vec();
        one.extend_from_slice(frame);
        one.push(0x3B);
        let mut two = header.to_vec();
        two.extend_from_slice(frame);
        two.extend_from_slice(frame);
        two.push(0x3B);
        assert_eq!(gif_frame_count(&one), 1);
        assert_eq!(gif_frame_count(&two), 2);
    }
    #[test]
    fn start_text_is_loaded_with_or_without_frontmatter() {
        let root = tempfile::tempdir().unwrap();
        write_vocab(root.path());
        let diag = Diagnostics::default();
        assert!(load(root.path(), &now(), &diag).start.is_none());
        let m = messages(&diag);
        assert!(m.iter().any(|m| m.contains("content/start.md") && m.contains("fehlt")), "{m:?}");

        fs::write(root.path().join("content/start.md"), "Willkommen im Flauschiversum!\n").unwrap();
        let diag = Diagnostics::default();
        let site = load(root.path(), &now(), &diag);
        assert_eq!(site.start.as_deref(), Some("Willkommen im Flauschiversum!\n"));
        assert!(!messages(&diag).iter().any(|m| m.contains("start.md")));

        fs::write(root.path().join("content/start.md"), "---\ntitle: Start\n---\nHallo!\n").unwrap();
        let site = load(root.path(), &now(), &Diagnostics::default());
        assert_eq!(site.start.as_deref(), Some("Hallo!\n"));
    }

}
