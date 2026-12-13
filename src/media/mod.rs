//! Medien eines Posts: Bildvarianten (mit Cache) und unverändert ausgelieferte Medien.

pub mod meta;
pub mod process;

use crate::config::{FULL_WIDTH, PREVIEW_WIDTH, RIGHTS_CREATOR, RIGHTS_WEB_STATEMENT, THUMB_WIDTH};
use crate::content::{MediaKind, Site};
use crate::diag::Diagnostics;
use crate::output::{Content, Outputs};
use crate::urls;
use anyhow::{Context, Result};
use process::{Badge, Format};
use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};

/// Version des Verfahrens. Erhöhen, wenn sich die Ausgabe bei gleichen Eingaben ändert.
const PIPELINE_VERSION: u32 = 1;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Size {
    pub width: u32,
    pub height: u32,
}

/// Was Templates und Markdown über ein Medium wissen müssen.
#[derive(Debug, Clone)]
pub struct MediaInfo {
    pub kind: MediaKind,
    /// Abmessungen von Full, Preview und Thumbnail (nur Bilder).
    pub full: Option<Size>,
    pub preview: Option<Size>,
    pub thumb: Option<Size>,
    /// Abmessungen des Originals (Animationen).
    pub original: Option<Size>,
    /// Dateigröße der Preview-Variante (für RSS-Enclosures).
    pub preview_len: u64,
}

/// Schlüssel: (Post-URL, Dateiname).
pub type MediaIndex = HashMap<(String, String), MediaInfo>;

#[derive(Default)]
pub struct Stats {
    pub processed: AtomicUsize,
    pub cached: AtomicUsize,
}

/// Metadaten einer Variante im Cache.
#[derive(Serialize, Deserialize)]
struct CacheMeta {
    size: Size,
    len: u64,
    oversized: bool,
}

fn key_for(orig: &blake3::Hash, badge: Option<&blake3::Hash>, width: u32, format: Format) -> String {
    let mut h = blake3::Hasher::new();
    h.update(orig.as_bytes());
    if let Some(b) = badge {
        h.update(b.as_bytes());
    }
    h.update(&width.to_le_bytes());
    h.update(&[process::QUALITY]);
    h.update(RIGHTS_CREATOR.as_bytes());
    h.update(RIGHTS_WEB_STATEMENT.as_bytes());
    h.update(&PIPELINE_VERSION.to_le_bytes());
    h.update(format!("{format:?}").as_bytes());
    h.finalize().to_hex()[..32].to_string()
}

fn write_atomic(path: &Path, data: &[u8]) -> Result<()> {
    let tmp = path.with_extension(format!("tmp{}", std::process::id()));
    fs::write(&tmp, data)?;
    fs::rename(&tmp, path)?;
    Ok(())
}

/// Liest die Abmessungen aus dem Kopf eines GIF.
fn gif_size(data: &[u8]) -> Option<Size> {
    (data.len() >= 10).then(|| Size {
        width: u16::from_le_bytes([data[6], data[7]]) as u32,
        height: u16::from_le_bytes([data[8], data[9]]) as u32,
    })
}

/// Aufnahmezeit aus dem EXIF eines Bildes: `DateTimeOriginal`, sonst `DateTimeDigitized`, sonst `DateTime`, mit dem
/// Zeitversatz des Bildes (`OffsetTime…`) oder, wenn der fehlt, in der Zeitzone des Blogs. `None` ohne lesbare Zeit.
pub fn exif_time(data: &[u8]) -> Option<std::time::SystemTime> {
    use exif::{In, Tag, Value};
    let exif = exif::Reader::new().read_from_container(&mut std::io::Cursor::new(data)).ok()?;
    let text = |tag: Tag| -> Option<String> {
        match &exif.get_field(tag, In::PRIMARY)?.value {
            Value::Ascii(parts) => parts.first().map(|p| String::from_utf8_lossy(p).trim_matches(|c: char| c == '\0' || c.is_whitespace()).to_string()),
            _ => None,
        }
    };
    let (taken, offset) = [
        (Tag::DateTimeOriginal, Tag::OffsetTimeOriginal),
        (Tag::DateTimeDigitized, Tag::OffsetTimeDigitized),
        (Tag::DateTime, Tag::OffsetTime),
    ]
    .into_iter()
    .find_map(|(t, o)| Some((text(t).filter(|s| !s.is_empty() && !s.starts_with("0000"))?, text(o))))?;
    let civil = jiff::civil::DateTime::strptime("%Y:%m:%d %H:%M:%S", &taken).ok()?;
    let zone = match offset.as_deref().and_then(parse_offset) {
        Some(secs) => jiff::tz::TimeZone::fixed(jiff::tz::Offset::from_seconds(secs).ok()?),
        None => jiff::tz::TimeZone::get(crate::config::TIME_ZONE).ok()?,
    };
    Some(std::time::SystemTime::from(civil.to_zoned(zone).ok()?.timestamp()))
}

/// `+01:00` oder `-0530` als Sekunden.
fn parse_offset(s: &str) -> Option<i32> {
    let (sign, rest) = match s.as_bytes().first()? {
        b'+' => (1, &s[1..]),
        b'-' => (-1, &s[1..]),
        _ => return None,
    };
    let digits: String = rest.chars().filter(char::is_ascii_digit).collect();
    if digits.len() != 4 {
        return None;
    }
    let (h, m): (i32, i32) = (digits[..2].parse().ok()?, digits[2..].parse().ok()?);
    (h <= 14 && m < 60).then_some(sign * (h * 3600 + m * 60))
}

/// Erzeugt alle Medien-Ausgaben der veröffentlichten Posts.
pub fn build(
    site: &Site,
    badge_png: &[u8],
    cache_dir: &Path,
    outputs: &Outputs,
    diag: &Diagnostics,
    stats: &Stats,
) -> Result<MediaIndex> {
    let badge = Badge::from_png(badge_png)?;
    let badge_hash = blake3::hash(badge_png);
    let dir = cache_dir.join(format!("v{PIPELINE_VERSION}"));
    fs::create_dir_all(&dir).with_context(|| format!("Cache-Verzeichnis {} kann nicht angelegt werden", dir.display()))?;

    let jobs: Vec<_> = site
        .posts
        .iter()
        .flat_map(|p| p.media.iter().map(move |m| (p, m)))
        .collect();

    let total = jobs.len();
    let finished = AtomicUsize::new(0);
    let results: Vec<_> = jobs
        .par_iter()
        .map(|(post, media)| {
            let source = format!("{}/{}", post.source.trim_end_matches("index.md").trim_end_matches('/'), media.file_name);
            let post_time = Some(std::time::SystemTime::from(post.date.timestamp()));
            let r = build_one(&post.url, &media.file_name, &media.path, media.kind, post_time, &badge, &badge_hash, &dir, outputs, stats);
            let done = finished.fetch_add(1, Ordering::Relaxed) + 1;
            crate::progress::count("Bilder und Medien", done, total, || {
                format!("· {} neu berechnet, {} aus dem Cache", stats.processed.load(Ordering::Relaxed), stats.cached.load(Ordering::Relaxed))
            });
            match r {
                Ok((info, oversized)) => {
                    if oversized {
                        diag.warning(&source, "Full-Variante ist größer als 1 MB (verlustfreies Format)");
                    }
                    Some(((post.url.clone(), media.file_name.clone()), info))
                }
                Err(e) => {
                    diag.warning(&source, format!("Medium kann nicht verarbeitet werden und entfällt: {e:#}"));
                    None
                }
            }
        })
        .collect();
    Ok(results.into_iter().flatten().collect())
}

#[allow(clippy::too_many_arguments)]
fn build_one(
    post_url: &str,
    file_name: &str,
    path: &Path,
    kind: MediaKind,
    post_time: Option<std::time::SystemTime>,
    badge: &Badge,
    badge_hash: &blake3::Hash,
    cache: &Path,
    outputs: &Outputs,
    stats: &Stats,
) -> Result<(MediaInfo, bool)> {
    if kind == MediaKind::File {
        let original_url = urls::original_path(post_url, file_name);
        outputs.insert(original_url.clone(), Content::File(path.to_path_buf()));
        if let Some(t) = post_time {
            outputs.set_time(&original_url, t);
        }
        let info = MediaInfo { kind, full: None, preview: None, thumb: None, original: None, preview_len: 0 };
        return Ok((info, false));
    }
    let data = fs::read(path)?;
    if kind != MediaKind::Image {
        let original_url = urls::original_path(post_url, file_name);
        outputs.insert(original_url.clone(), Content::File(path.to_path_buf()));
        if let Some(t) = post_time {
            outputs.set_time(&original_url, t);
        }
        let original = if kind == MediaKind::Animation { gif_size(&data) } else { None };
        let info = MediaInfo { kind, full: None, preview: None, thumb: None, original, preview_len: 0 };
        return Ok((info, false));
    }

    let format = Format::from_file_name(file_name).context("unbekanntes Bildformat")?;
    let ext = file_name.rsplit('.').next().unwrap_or("bin").to_ascii_lowercase();
    let orig_hash = blake3::hash(&data);
    let widths = [FULL_WIDTH, PREVIEW_WIDTH, THUMB_WIDTH];
    let keys = [
        key_for(&orig_hash, Some(badge_hash), FULL_WIDTH, format),
        key_for(&orig_hash, Some(badge_hash), PREVIEW_WIDTH, format),
        key_for(&orig_hash, None, THUMB_WIDTH, format),
    ];
    let files = keys.clone().map(|k| cache.join(format!("{k}.{ext}")));
    let metas = keys.clone().map(|k| cache.join(format!("{k}.json")));
    let mut cached: [Option<CacheMeta>; 3] = [0, 1, 2].map(|i| {
        files[i]
            .is_file()
            .then(|| fs::read(&metas[i]).ok().and_then(|m| serde_json::from_slice(&m).ok()))
            .flatten()
    });

    let need = [0, 1, 2].map(|i| cached[i].is_none());
    if need.iter().any(|n| *n) {
        let p = process::process(&data, format, badge, need)?;
        for (i, variant) in p.variants.into_iter().enumerate() {
            let Some(v) = variant else { continue };
            write_atomic(&files[i], &v.data)?;
            let m = CacheMeta { size: Size { width: v.width, height: v.height }, len: v.data.len() as u64, oversized: i == 0 && p.oversized };
            write_atomic(&metas[i], &serde_json::to_vec(&m)?)?;
            cached[i] = Some(m);
        }
        stats.processed.fetch_add(1, Ordering::Relaxed);
    } else {
        stats.cached.fetch_add(1, Ordering::Relaxed);
    }
    let [full, preview, thumb] = cached.map(|m| m.expect("Variante vorhanden"));

    // Aufnahmezeit aus dem EXIF des Originals, sonst das Datum des Beitrags
    let taken = exif_time(&data).or(post_time);
    for (file, width) in files.iter().zip(widths) {
        let variant_url = urls::variant_path(post_url, width, file_name);
        outputs.insert(variant_url.clone(), Content::File(file.clone()));
        if let Some(t) = taken {
            outputs.set_time(&variant_url, t);
        }
    }
    let info = MediaInfo {
        kind,
        full: Some(full.size),
        preview: Some(preview.size),
        thumb: Some(thumb.size),
        original: None,
        preview_len: preview.len,
    };
    Ok((info, full.oversized))
}

/// JPEG mit EXIF-Zeiten (nur für Tests): `DateTimeOriginal` und, wenn gegeben, `OffsetTimeOriginal`.
#[cfg(test)]
pub fn jpeg_with_exif_times(width: u16, height: u16, taken: Option<&str>, offset: Option<&str>) -> Vec<u8> {
    let mut pixels = Vec::new();
    for y in 0..height as u32 {
        for x in 0..width as u32 {
            pixels.extend_from_slice(&[(x % 256) as u8, (y % 256) as u8, 90]);
        }
    }
    let mut out = Vec::new();
    let mut enc = jpeg_encoder::Encoder::new(&mut out, 90);
    if taken.is_some() || offset.is_some() {
        enc.add_exif_metadata(&exif_tiff_times(taken, offset)).unwrap();
    }
    enc.encode(&pixels, width, height, jpeg_encoder::ColorType::Rgb).unwrap();
    out
}

/// TIFF (little endian) mit Exif-IFD, das `DateTimeOriginal` und/oder `OffsetTimeOriginal` enthält.
#[cfg(test)]
fn exif_tiff_times(taken: Option<&str>, offset: Option<&str>) -> Vec<u8> {
    let texts: Vec<(u16, Vec<u8>)> = [(0x9003u16, taken), (0x9011u16, offset)]
        .into_iter()
        .filter_map(|(tag, t)| t.map(|t| (tag, [t.as_bytes(), b"\0"].concat())))
        .collect();
    let exif_ifd_at = 8 + 2 + 12 + 4;
    let mut data_at = exif_ifd_at + 2 + 12 * texts.len() + 4;
    let mut out = b"II\x2A\x00\x08\x00\x00\x00".to_vec();
    out.extend_from_slice(&1u16.to_le_bytes());
    out.extend_from_slice(&0x8769u16.to_le_bytes()); // Zeiger auf das Exif-IFD
    out.extend_from_slice(&4u16.to_le_bytes());
    out.extend_from_slice(&1u32.to_le_bytes());
    out.extend_from_slice(&(exif_ifd_at as u32).to_le_bytes());
    out.extend_from_slice(&0u32.to_le_bytes());
    out.extend_from_slice(&(texts.len() as u16).to_le_bytes());
    for (tag, text) in &texts {
        out.extend_from_slice(&tag.to_le_bytes());
        out.extend_from_slice(&2u16.to_le_bytes()); // ASCII
        out.extend_from_slice(&(text.len() as u32).to_le_bytes());
        out.extend_from_slice(&(data_at as u32).to_le_bytes());
        data_at += text.len();
    }
    out.extend_from_slice(&0u32.to_le_bytes());
    for (_, text) in &texts {
        out.extend_from_slice(text);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn secs(t: Option<std::time::SystemTime>) -> Option<u64> {
        t.map(|t| t.duration_since(std::time::SystemTime::UNIX_EPOCH).unwrap().as_secs())
    }

    #[test]
    fn exif_time_uses_the_photo_offset_or_the_blog_zone() {
        // ohne Zeitversatz: Zeitzone des Blogs (Winter: +01:00, Sommer: +02:00)
        assert_eq!(secs(exif_time(&jpeg_with_exif_times(8, 8, Some("2026:12:05 18:48:36"), None))), Some(1_796_492_916));
        assert_eq!(secs(exif_time(&jpeg_with_exif_times(8, 8, Some("2026:07:01 12:00:00"), None))), Some(1_782_900_000));
        // mit Zeitversatz des Bildes
        assert_eq!(secs(exif_time(&jpeg_with_exif_times(8, 8, Some("2026:12:05 18:48:36"), Some("+02:00")))), Some(1_796_489_316));
        assert_eq!(secs(exif_time(&jpeg_with_exif_times(8, 8, Some("2026:12:05 18:48:36"), Some("-05:30")))), Some(1_796_516_316));
    }

    #[test]
    fn exif_time_is_none_without_a_readable_date() {
        assert_eq!(exif_time(&jpeg_with_exif_times(8, 8, None, None)), None);
        assert_eq!(exif_time(&jpeg_with_exif_times(8, 8, Some("0000:00:00 00:00:00"), None)), None);
        assert_eq!(exif_time(&jpeg_with_exif_times(8, 8, Some("kein Datum"), None)), None);
        assert_eq!(exif_time(b"kein Bild"), None);
    }

    #[test]
    fn offsets_are_parsed_strictly() {
        assert_eq!(parse_offset("+01:00"), Some(3600));
        assert_eq!(parse_offset("-0530"), Some(-19_800));
        assert_eq!(parse_offset("01:00"), None);
        assert_eq!(parse_offset("+25:00"), None);
        assert_eq!(parse_offset("+01:75"), None);
    }

    #[test]
    fn cache_key_depends_on_all_inputs() {
        let a = blake3::hash(b"a");
        let b = blake3::hash(b"b");
        let base = key_for(&a, Some(&a), 700, Format::Jpeg);
        assert_ne!(base, key_for(&b, Some(&a), 700, Format::Jpeg));
        assert_ne!(base, key_for(&a, Some(&b), 700, Format::Jpeg));
        assert_ne!(base, key_for(&a, Some(&a), 1000, Format::Jpeg));
        assert_ne!(base, key_for(&a, Some(&a), 700, Format::Png));
        // Thumbnail hängt nicht vom Badge ab
        assert_eq!(key_for(&a, None, 200, Format::Jpeg), key_for(&a, None, 200, Format::Jpeg));
    }

    fn site_with_image(root: &Path) -> Site {
        let dir = root.join("content/posts/test");
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("index.md"), "---\ntitle: Test\ndate: 2020-01-01\ncategory: wolle\n---\n").unwrap();
        fs::create_dir_all(root.join("content/static/images")).unwrap();
        fs::write(root.join("content/static/images/w.jpg"), b"x").unwrap();
        fs::write(root.join("content/categories.yaml"), "- id: wolle\n  name: Wolle\n  image: /images/w.jpg\n  motto: x\n").unwrap();
        let mut jpg = Vec::new();
        jpeg_encoder::Encoder::new(&mut jpg, 90)
            .encode(&vec![90u8; 800 * 600 * 3], 800, 600, jpeg_encoder::ColorType::Rgb)
            .unwrap();
        fs::write(dir.join("bild.jpg"), jpg).unwrap();
        let now: jiff::Zoned = "2026-01-01T00:00[Europe/Berlin]".parse().unwrap();
        crate::content::load(root, &now, &Diagnostics::default())
    }

    fn run(site: &Site, badge: &[u8], cache: &Path) -> (Stats, Vec<std::time::SystemTime>) {
        let stats = Stats::default();
        let outputs = Outputs::default();
        build(site, badge, cache, &outputs, &Diagnostics::default(), &stats).unwrap();
        let mut times = Vec::new();
        for (_, c) in outputs.into_map() {
            if let Content::File(p) = c {
                times.push(fs::metadata(p).unwrap().modified().unwrap());
            }
        }
        (stats, times)
    }

    #[test]
    fn second_run_uses_cache_only() {
        let root = tempfile::tempdir().unwrap();
        let site = site_with_image(root.path());
        let badge = include_bytes!("../../assets/badge.png");
        let cache = root.path().join(".cache");
        let (s1, _) = run(&site, badge, &cache);
        assert_eq!(s1.processed.load(Ordering::Relaxed), 1);
        let (s2, _) = run(&site, badge, &cache);
        assert_eq!(s2.processed.load(Ordering::Relaxed), 0);
        assert_eq!(s2.cached.load(Ordering::Relaxed), 1);
    }

    #[test]
    fn new_badge_invalidates_only_preview_and_full() {
        let root = tempfile::tempdir().unwrap();
        let site = site_with_image(root.path());
        let cache = root.path().join(".cache");
        let badge = include_bytes!("../../assets/badge.png");
        run(&site, badge, &cache);
        let files = |dir: &Path| {
            let mut v: Vec<_> = fs::read_dir(dir.join("v1")).unwrap().map(|e| e.unwrap().file_name()).collect();
            v.sort();
            v
        };
        let before = files(&cache);
        // Andere Badge-Vorlage: gleiche Grafik, aber anders kodiert
        let img = image::load_from_memory(badge).unwrap();
        let mut other = Vec::new();
        img.write_to(&mut std::io::Cursor::new(&mut other), image::ImageFormat::Png).unwrap();
        assert_ne!(&other[..], &badge[..]);
        run(&site, &other, &cache);
        let after = files(&cache);
        let new: Vec<_> = after.iter().filter(|f| !before.contains(f)).collect();
        // Full und Preview neu (je Bild + JSON), Thumbnail unverändert
        assert_eq!(new.len(), 4, "{new:?}");
    }
}
