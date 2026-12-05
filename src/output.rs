//! Sammeln der Ausgabedateien und Schreiben ins Ausgabeverzeichnis.

use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::SystemTime;

/// Inhalt einer Ausgabedatei.
#[derive(Debug, Clone)]
pub enum Content {
    Bytes(Vec<u8>),
    /// Kopie einer vorhandenen Datei (Original, Cache, statische Datei).
    File(PathBuf),
}

/// Alle Ausgaben eines Builds, geordnet nach URL-Pfad (unkodiert, mit `/` am Anfang).
#[derive(Default)]
pub struct Outputs {
    files: Mutex<BTreeMap<String, Content>>,
    /// Gewünschte Dateizeiten einzelner Ausgaben (Beiträge, Bilder); alle anderen behalten die Zeit ihrer letzten Änderung.
    times: Mutex<BTreeMap<String, SystemTime>>,
}

impl Outputs {
    /// Fügt eine Ausgabe hinzu. Ein Pfad, der auf `/` endet, wird zu `index.html`.
    pub fn insert(&self, url_path: impl Into<String>, content: Content) {
        let mut path = url_path.into();
        if path.ends_with('/') {
            path.push_str("index.html");
        }
        self.files.lock().unwrap().insert(path, content);
    }

    /// Legt die Dateizeit einer Ausgabe fest. Ein Pfad, der auf `/` endet, steht für `index.html`.
    pub fn set_time(&self, url_path: &str, time: SystemTime) {
        let mut path = url_path.to_string();
        if path.ends_with('/') {
            path.push_str("index.html");
        }
        self.times.lock().unwrap().insert(path, time);
    }

    pub fn contains(&self, url_path: &str) -> bool {
        let files = self.files.lock().unwrap();
        if url_path.ends_with('/') {
            files.contains_key(&format!("{url_path}index.html"))
        } else {
            files.contains_key(url_path)
        }
    }

    /// Kopie aller HTML-Ausgaben, die als Bytes vorliegen (für die Linkprüfung).
    pub fn snapshot_html(&self) -> Vec<(String, String)> {
        self.files
            .lock()
            .unwrap()
            .iter()
            .filter(|(p, _)| p.ends_with(".html"))
            .filter_map(|(p, c)| match c {
                Content::Bytes(b) => Some((p.clone(), String::from_utf8_lossy(b).into_owned())),
                Content::File(_) => None,
            })
            .collect()
    }

    /// Bytes einer Ausgabe (nur für Tests).
    #[cfg(test)]
    pub fn snapshot_bytes(&self, url_path: &str) -> Vec<u8> {
        match self.files.lock().unwrap().get(url_path) {
            Some(Content::Bytes(b)) => b.clone(),
            _ => panic!("keine Bytes-Ausgabe: {url_path}"),
        }
    }

    #[cfg_attr(not(test), allow(dead_code))]
    pub fn into_map(self) -> BTreeMap<String, Content> {
        self.files.into_inner().unwrap()
    }

    /// Ausgaben und die festgelegten Dateizeiten.
    pub fn into_parts(self) -> (BTreeMap<String, Content>, BTreeMap<String, SystemTime>) {
        (self.files.into_inner().unwrap(), self.times.into_inner().unwrap())
    }

    pub fn len(&self) -> usize {
        self.files.lock().unwrap().len()
    }
}

/// Name der Markierungsdatei im Ausgabeverzeichnis.
pub const MANIFEST: &str = ".flauschiversum-manifest";

#[derive(serde::Serialize, serde::Deserialize, Clone, PartialEq, Eq)]
pub struct Entry {
    pub hash: String,
    pub len: u64,
}

/// Liest das Manifest eines Ausgabeverzeichnisses (URL-Pfad → Hash und Länge).
pub fn read_manifest(dir: &std::path::Path) -> anyhow::Result<BTreeMap<String, Entry>> {
    use anyhow::Context;
    let path = dir.join(MANIFEST);
    let bytes = std::fs::read(&path).with_context(|| format!("{} lesen", path.display()))?;
    serde_json::from_slice(&bytes).with_context(|| format!("{} ist kein gültiges Manifest", path.display()))
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct WriteStats {
    pub new: usize,
    pub changed: usize,
    pub unchanged: usize,
    pub deleted: usize,
}

fn target(out: &std::path::Path, url_path: &str) -> std::path::PathBuf {
    out.join(url_path.trim_start_matches('/'))
}

fn write_atomic(dest: &std::path::Path, content: &Content) -> anyhow::Result<()> {
    use anyhow::Context;
    let dir = dest.parent().expect("Datei liegt in einem Verzeichnis");
    std::fs::create_dir_all(dir).with_context(|| format!("{} anlegen", dir.display()))?;
    let name = dest.file_name().unwrap().to_string_lossy();
    let tmp = dir.join(format!(".{name}.tmp-{}", std::process::id()));
    match content {
        Content::Bytes(b) => std::fs::write(&tmp, b),
        Content::File(src) => std::fs::copy(src, &tmp).map(|_| ()),
    }
    .with_context(|| format!("{} schreiben", dest.display()))?;
    std::fs::rename(&tmp, dest).with_context(|| format!("{} schreiben", dest.display()))?;
    Ok(())
}

/// Setzt die Änderungszeit von `dest`, wenn sie (auf die Sekunde genau) abweicht.
fn set_time(dest: &std::path::Path, time: SystemTime) -> anyhow::Result<()> {
    use anyhow::Context;
    let secs = |t: SystemTime| t.duration_since(SystemTime::UNIX_EPOCH).map(|d| d.as_secs()).ok();
    let current = std::fs::metadata(dest).and_then(|m| m.modified()).ok();
    if current.and_then(secs) == secs(time) && secs(time).is_some() {
        return Ok(());
    }
    // Auf ganze Sekunden runden: Das tar-Format der Übertragung kennt nichts Feineres
    let Some(whole) = secs(time) else { return Ok(()) };
    let time = SystemTime::UNIX_EPOCH + std::time::Duration::from_secs(whole);
    let file = std::fs::OpenOptions::new().write(true).open(dest).with_context(|| format!("{} öffnen", dest.display()))?;
    file.set_modified(time).with_context(|| format!("Dateizeit von {} setzen", dest.display()))
}

/// Schreibt alle Ausgaben nach `out`: nur Geändertes, Verwaistes wird gelöscht.
#[cfg_attr(not(test), allow(dead_code))]
pub fn write(out: &std::path::Path, files: BTreeMap<String, Content>) -> anyhow::Result<WriteStats> {
    write_with_times(out, files, &BTreeMap::new())
}

/// Wie [`write`], setzt aber für die Pfade in `times` die Dateizeit. Das geschieht auch bei unveränderten Dateien, damit
/// bereits geschriebene Dateien die Zeit nachträglich bekommen; alle anderen behalten die Zeit ihrer letzten Änderung.
pub fn write_with_times(
    out: &std::path::Path,
    files: BTreeMap<String, Content>,
    times: &BTreeMap<String, SystemTime>,
) -> anyhow::Result<WriteStats> {
    use rayon::prelude::*;
    use std::sync::atomic::{AtomicUsize, Ordering};
    let manifest_path = out.join(MANIFEST);
    let old: BTreeMap<String, Entry> = if manifest_path.is_file() {
        serde_json::from_slice(&std::fs::read(&manifest_path)?).unwrap_or_default()
    } else if out.is_dir() && std::fs::read_dir(out)?.next().is_some() {
        anyhow::bail!(
            "{} ist nicht leer und enthält keine Markierung `{MANIFEST}` eines früheren Builds – es wird nichts gelöscht oder überschrieben",
            out.display()
        );
    } else {
        BTreeMap::new()
    };
    std::fs::create_dir_all(out)?;

    let (new, changed, unchanged) = (AtomicUsize::new(0), AtomicUsize::new(0), AtomicUsize::new(0));
    let entries: Vec<(String, Entry)> = files
        .par_iter()
        .map(|(path, content)| -> anyhow::Result<(String, Entry)> {
            let entry = match content {
                Content::Bytes(b) => Entry { hash: blake3::hash(b).to_hex().to_string(), len: b.len() as u64 },
                Content::File(src) => {
                    let mut h = blake3::Hasher::new();
                    h.update_mmap(src).map_err(|e| anyhow::anyhow!("{}: {e}", src.display()))?;
                    Entry { hash: h.finalize().to_hex().to_string(), len: std::fs::metadata(src)?.len() }
                }
            };
            let dest = target(out, path);
            let on_disk = std::fs::metadata(&dest).ok().map(|m| m.len());
            match old.get(path) {
                Some(prev) if *prev == entry && on_disk == Some(entry.len) => {
                    unchanged.fetch_add(1, Ordering::Relaxed);
                }
                _ => {
                    write_atomic(&dest, content)?;
                    if on_disk.is_some() { &changed } else { &new }.fetch_add(1, Ordering::Relaxed);
                }
            }
            if let Some(time) = times.get(path) {
                set_time(&dest, *time)?;
            }
            Ok((path.clone(), entry))
        })
        .collect::<anyhow::Result<_>>()?;
    let manifest: BTreeMap<String, Entry> = entries.into_iter().collect();

    // Verwaiste Dateien und leere Verzeichnisse entfernen
    let mut deleted = 0;
    let mut dirs = Vec::new();
    for e in walkdir::WalkDir::new(out).min_depth(1).into_iter().filter_map(Result::ok) {
        let rel = format!("/{}", e.path().strip_prefix(out).unwrap().to_string_lossy().replace('\\', "/"));
        if e.file_type().is_dir() {
            dirs.push(e.path().to_path_buf());
        } else if rel != format!("/{MANIFEST}") && !manifest.contains_key(&rel) {
            std::fs::remove_file(e.path())?;
            deleted += 1;
        }
    }
    dirs.sort_by_key(|d| std::cmp::Reverse(d.components().count()));
    for d in dirs {
        let _ = std::fs::remove_dir(&d); // schlägt fehl, wenn nicht leer – gewollt
    }

    if manifest != old {
        write_atomic(&manifest_path, &Content::Bytes(serde_json::to_vec_pretty(&manifest)?))?;
    }
    Ok(WriteStats {
        new: new.into_inner(),
        changed: changed.into_inner(),
        unchanged: unchanged.into_inner(),
        deleted,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    fn secs(path: &std::path::Path) -> u64 {
        std::fs::metadata(path).unwrap().modified().unwrap().duration_since(SystemTime::UNIX_EPOCH).unwrap().as_secs()
    }
    fn at(secs: u64) -> SystemTime {
        SystemTime::UNIX_EPOCH + Duration::from_secs(secs)
    }
    fn files(pairs: &[(&str, &str)]) -> BTreeMap<String, Content> {
        pairs.iter().map(|(p, c)| (p.to_string(), Content::Bytes(c.as_bytes().to_vec()))).collect()
    }

    #[test]
    fn times_are_set_for_new_and_for_unchanged_files() {
        let out = tempfile::tempdir().unwrap();
        let times = BTreeMap::from([("/a/index.html".to_string(), at(1_796_492_916))]);
        let stats = write_with_times(out.path(), files(&[("/a/index.html", "A"), ("/b.css", "B")]), &times).unwrap();
        assert_eq!((stats.new, stats.unchanged), (2, 0));
        assert_eq!(secs(&out.path().join("a/index.html")), 1_796_492_916);
        assert!(secs(&out.path().join("b.css")) > 1_700_000_000, "Datei ohne festgelegte Zeit trägt die Schreibzeit");

        // Dieselben Inhalte, aber eine andere gewünschte Zeit: nichts wird neu geschrieben, die Zeit wird nachgezogen
        let times = BTreeMap::from([("/a/index.html".to_string(), at(1_600_000_000))]);
        let stats = write_with_times(out.path(), files(&[("/a/index.html", "A"), ("/b.css", "B")]), &times).unwrap();
        assert_eq!((stats.new, stats.changed, stats.unchanged), (0, 0, 2));
        assert_eq!(secs(&out.path().join("a/index.html")), 1_600_000_000);
    }

    #[test]
    fn untouched_files_keep_their_time_and_changed_files_get_a_new_one() {
        let out = tempfile::tempdir().unwrap();
        write(out.path(), files(&[("/index.html", "alt"), ("/style.css", "css")])).unwrap();
        // Zeit der Startseite künstlich in die Vergangenheit legen
        let old = out.path().join("index.html");
        std::fs::OpenOptions::new().write(true).open(&old).unwrap().set_modified(at(1_000_000_000)).unwrap();
        let css = out.path().join("style.css");
        std::fs::OpenOptions::new().write(true).open(&css).unwrap().set_modified(at(1_000_000_000)).unwrap();

        // style.css bleibt, index.html ändert sich
        let stats = write(out.path(), files(&[("/index.html", "neu"), ("/style.css", "css")])).unwrap();
        assert_eq!((stats.changed, stats.unchanged), (1, 1));
        assert_eq!(secs(&css), 1_000_000_000, "unveränderte Datei behält ihre Zeit");
        assert!(secs(&old) > 1_700_000_000, "geänderte Datei bekommt die Zeit der Änderung, nicht 1970");
    }

    #[test]
    fn a_path_ending_in_slash_stands_for_index_html() {
        let outputs = Outputs::default();
        outputs.insert("/a/", Content::Bytes(b"x".to_vec()));
        outputs.set_time("/a/", at(5));
        let (files, times) = outputs.into_parts();
        assert!(files.contains_key("/a/index.html"));
        assert_eq!(times.get("/a/index.html"), Some(&at(5)));
    }
}
