use crate::config::{ensure_cache_dir, is_cache_dir_available};
use crate::model::{
    entry_id_for_filename, is_valid_id, system_time_to_rfc3339, ApiError, CacheEntry, CacheRecord,
    Companions, RECORD_SCHEMA_VERSION,
};
use crate::storage::{
    is_safe_direct_filename, verify_inside_cache_dir, MEDIA_EXTENSIONS, RECORD_SUFFIX,
};
use std::collections::HashSet;
use std::fs;
use std::path::Path;
use std::process::Command;

/// Scans `cache_dir` on demand and returns entries ordered newest first.
///
/// - Media + valid `.bibilili.json` -> `recognized: true`
/// - Media without record -> `recognized: false` (local-only)
/// - `.bibilili.json` without matching media -> ignored
pub fn scan_entries(cache_dir: &Path) -> Result<Vec<CacheEntry>, ApiError> {
    if !cache_dir.exists() {
        if is_cache_dir_available(cache_dir) {
            return Ok(Vec::new());
        }
        return Err(ApiError::cache_folder_unavailable(
            "cache folder does not exist",
        ));
    }

    let canon_root = fs::canonicalize(cache_dir).map_err(|e| {
        ApiError::cache_folder_unavailable(format!("failed to resolve cacheDir: {e}"))
    })?;
    let read_dir = fs::read_dir(cache_dir)
        .map_err(|e| ApiError::cache_folder_unavailable(format!("failed to read cacheDir: {e}")))?;

    let mut file_names: HashSet<String> = HashSet::new();
    let mut media_files: Vec<(String, String, String, fs::Metadata)> = Vec::new();

    for item in read_dir {
        let entry = match item {
            Ok(e) => e,
            Err(_) => continue,
        };
        let file_name = entry.file_name().to_string_lossy().into_owned();
        if file_name.starts_with('.') || !is_safe_direct_filename(&file_name) {
            continue;
        }
        let path = entry.path();
        let meta = match fs::metadata(&path) {
            Ok(m) if m.is_file() => m,
            _ => continue,
        };

        // Ensure symlinks do not escape cacheDir.
        let Ok(canon_target) = fs::canonicalize(&path) else {
            continue;
        };
        if !canon_target.starts_with(&canon_root) || canon_target == canon_root {
            continue;
        }

        file_names.insert(file_name.clone());

        if let Some((stem, ext_lower)) = split_media_filename(&file_name) {
            media_files.push((file_name, stem, ext_lower, meta));
        }
    }

    let mut entries = Vec::with_capacity(media_files.len());
    for (media_filename, stem, ext_lower, meta) in media_files {
        let record_name = format!("{stem}{RECORD_SUFFIX}");
        let parsed_record = if file_names.contains(&record_name) {
            read_valid_record(&cache_dir.join(&record_name))
        } else {
            None
        };

        let media_path = cache_dir
            .join(&media_filename)
            .to_string_lossy()
            .into_owned();
        let id = entry_id_for_filename(&media_filename);
        let file_size_bytes = meta.len();
        let mtime = meta
            .modified()
            .map(system_time_to_rfc3339)
            .unwrap_or_else(|_| crate::model::now_rfc3339());

        let entry = if let Some(rec) = parsed_record {
            let subtitles = rec
                .companions
                .subtitles
                .into_iter()
                .filter(|name| is_safe_direct_filename(name) && file_names.contains(name))
                .collect();
            let cover = rec
                .companions
                .cover
                .filter(|name| is_safe_direct_filename(name) && file_names.contains(name));

            CacheEntry {
                id,
                recognized: true,
                watch_id: Some(rec.watch_id),
                page: rec.page,
                title: rec.title,
                uploader: rec.uploader,
                source_url: Some(rec.source_url),
                requested_quality: Some(rec.requested_quality),
                actual_quality: Some(rec.actual_quality),
                quality_note: rec.quality_note,
                resolution: rec.resolution,
                codecs: rec.codecs,
                container: Some(rec.container),
                duration_seconds: rec.duration_seconds,
                file_size_bytes,
                completed_at: rec.completed_at,
                media_filename,
                record_filename: Some(record_name),
                media_path,
                companions: Companions { subtitles, cover },
            }
        } else {
            CacheEntry {
                id,
                recognized: false,
                watch_id: None,
                page: None,
                title: stem,
                uploader: None,
                source_url: None,
                requested_quality: None,
                actual_quality: None,
                quality_note: None,
                resolution: None,
                codecs: None,
                container: Some(ext_lower),
                duration_seconds: None,
                file_size_bytes,
                completed_at: mtime,
                media_filename,
                record_filename: None,
                media_path,
                companions: Companions::default(),
            }
        };

        entries.push(entry);
    }

    entries.sort_by(|a, b| {
        b.completed_at
            .cmp(&a.completed_at)
            .then_with(|| a.media_filename.cmp(&b.media_filename))
    });

    Ok(entries)
}

pub fn resolve_entry(cache_dir: &Path, entry_id: &str) -> Result<CacheEntry, ApiError> {
    if !is_valid_id(entry_id) {
        return Err(ApiError::entry_not_found());
    }

    scan_entries(cache_dir)?
        .into_iter()
        .find(|entry| entry.id == entry_id)
        .ok_or_else(ApiError::entry_not_found)
}

/// Opens a resolved cache entry media file in the system default player (no shell).
pub fn open_entry(cache_dir: &Path, entry_id: &str) -> Result<(), ApiError> {
    let entry = resolve_entry(cache_dir, entry_id)?;
    let target = verify_inside_cache_dir(cache_dir, &cache_dir.join(&entry.media_filename))?;
    spawn_open_path(&target)
}

/// Reveals a resolved cache entry media file in the OS file manager (no shell).
pub fn reveal_entry(cache_dir: &Path, entry_id: &str) -> Result<(), ApiError> {
    let entry = resolve_entry(cache_dir, entry_id)?;
    let target = verify_inside_cache_dir(cache_dir, &cache_dir.join(&entry.media_filename))?;
    spawn_reveal_file(cache_dir, &target)
}

/// Deletes a resolved cache entry's media file, `.bibilili.json`, and companion files.
pub fn delete_entry(cache_dir: &Path, entry_id: &str) -> Result<(), ApiError> {
    let entry = resolve_entry(cache_dir, entry_id)?;

    let mut targets = vec![entry.media_filename];
    if let Some(rec) = entry.record_filename {
        targets.push(rec);
    }
    targets.extend(entry.companions.subtitles);
    if let Some(cover) = entry.companions.cover {
        targets.push(cover);
    }

    for name in targets {
        if !is_safe_direct_filename(&name) {
            continue;
        }
        let path = cache_dir.join(&name);
        if !path.exists() {
            continue;
        }
        let verified = verify_inside_cache_dir(cache_dir, &path)?;
        fs::remove_file(&verified)
            .map_err(|e| ApiError::file_action_failed(format!("failed to delete file: {e}")))?;
    }

    Ok(())
}

/// Opens `cache_dir` in the OS file manager (no shell).
pub fn reveal_folder(cache_dir: &Path) -> Result<(), ApiError> {
    ensure_cache_dir(cache_dir)?;
    let canon = fs::canonicalize(cache_dir).map_err(|e| {
        ApiError::cache_folder_unavailable(format!("failed to resolve cacheDir: {e}"))
    })?;
    spawn_open_folder(&canon)
}

fn split_media_filename(name: &str) -> Option<(String, String)> {
    let (stem, ext) = name.rsplit_once('.')?;
    if stem.is_empty() {
        return None;
    }
    let ext_lower = ext.to_ascii_lowercase();
    if MEDIA_EXTENSIONS.contains(&ext_lower.as_str()) {
        Some((stem.to_string(), ext_lower))
    } else {
        None
    }
}

fn read_valid_record(path: &Path) -> Option<CacheRecord> {
    let raw = fs::read_to_string(path).ok()?;
    let rec: CacheRecord = serde_json::from_str(&raw).ok()?;
    if rec.schema_version != RECORD_SCHEMA_VERSION {
        return None;
    }
    Some(rec)
}

fn run_file_action(cmd: &mut Command, label: &str) -> Result<(), ApiError> {
    match cmd.status() {
        Ok(s) if s.success() => Ok(()),
        Ok(s) => Err(ApiError::file_action_failed(format!(
            "{label} exited with status {s}"
        ))),
        Err(e) => Err(ApiError::file_action_failed(format!(
            "failed to launch {label}: {e}"
        ))),
    }
}

fn spawn_open_path(path: &Path) -> Result<(), ApiError> {
    #[cfg(target_os = "macos")]
    return run_file_action(Command::new("open").arg(path), "open command");

    #[cfg(target_os = "linux")]
    return run_file_action(Command::new("xdg-open").arg(path), "open command");

    #[cfg(target_os = "windows")]
    return run_file_action(
        Command::new("rundll32")
            .arg("url.dll,FileProtocolHandler")
            .arg(path),
        "open command",
    );

    #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
    {
        let _ = path;
        Err(ApiError::file_action_failed("unsupported platform"))
    }
}

fn spawn_reveal_file(cache_dir: &Path, file_path: &Path) -> Result<(), ApiError> {
    #[cfg(target_os = "macos")]
    {
        let _ = cache_dir;
        run_file_action(Command::new("open").arg("-R").arg(file_path), "reveal command")
    }

    #[cfg(target_os = "linux")]
    {
        let _ = file_path;
        run_file_action(Command::new("xdg-open").arg(cache_dir), "reveal command")
    }

    #[cfg(target_os = "windows")]
    {
        let _ = cache_dir;
        run_file_action(
            Command::new("explorer").arg(format!("/select,{}", file_path.display())),
            "reveal command",
        )
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
    {
        let _ = (cache_dir, file_path);
        Err(ApiError::file_action_failed("unsupported platform"))
    }
}

fn spawn_open_folder(folder_path: &Path) -> Result<(), ApiError> {
    #[cfg(target_os = "macos")]
    return run_file_action(Command::new("open").arg(folder_path), "folder reveal");

    #[cfg(target_os = "linux")]
    return run_file_action(Command::new("xdg-open").arg(folder_path), "folder reveal");

    #[cfg(target_os = "windows")]
    return run_file_action(Command::new("explorer").arg(folder_path), "folder reveal");

    #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
    {
        let _ = folder_path;
        Err(ApiError::file_action_failed("unsupported platform"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{Quality, SERVICE_VERSION};

    #[test]
    fn scan_handles_recognized_local_only_and_orphan_records() {
        let root = std::env::temp_dir().join(format!(
            "bibilili-scan-test-{}",
            crate::model::next_job_id()
        ));
        fs::create_dir_all(&root).unwrap();

        // 1. Recognized entry with companion subtitle & cover.
        let base = "[Recognized] [BV1xx411c7mD] [P1] [1080P]";
        fs::write(root.join(format!("{base}.mp4")), b"12345").unwrap();
        fs::write(root.join(format!("{base}.zh.srt")), b"sub").unwrap();
        fs::write(root.join(format!("{base}.cover.jpg")), b"img").unwrap();
        let rec = CacheRecord {
            schema_version: 1,
            watch_id: "BV1xx411c7mD".into(),
            page: Some(1),
            title: "Recognized".into(),
            uploader: Some("Up".into()),
            source_url: "https://www.bilibili.com/video/BV1xx411c7mD".into(),
            requested_quality: Quality::Best,
            actual_quality: "1080P".into(),
            quality_note: None,
            resolution: Some("1920x1080".into()),
            codecs: Some("avc1 + mp4a".into()),
            container: "mp4".into(),
            duration_seconds: Some(120.0),
            completed_at: "2026-12-19T10:00:00Z".into(),
            service_version: SERVICE_VERSION.into(),
            downloader_version: Some("2026.12.06".into()),
            companions: Companions {
                subtitles: vec![
                    format!("{base}.zh.srt"),
                    "../escape.srt".into(), // Must be ignored!
                ],
                cover: Some(format!("{base}.cover.jpg")),
            },
        };
        fs::write(
            root.join(format!("{base}.bibilili.json")),
            serde_json::to_vec(&rec).unwrap(),
        )
        .unwrap();

        // 2. Local-only media file (no .bibilili.json).
        fs::write(root.join("my_local_clip.mkv"), b"abcdef").unwrap();

        // 3. Orphan .bibilili.json with no media file -> must be ignored.
        fs::write(
            root.join("[Orphan] [BV1aa1111111] [P1] [720P].bibilili.json"),
            serde_json::to_vec(&rec).unwrap(),
        )
        .unwrap();

        // 4. Hidden .incoming directory -> must be ignored.
        fs::create_dir_all(root.join(".incoming/job-1")).unwrap();
        fs::write(root.join(".incoming/job-1/media.mp4"), b"tmp").unwrap();

        let entries = scan_entries(&root).unwrap();
        assert_eq!(entries.len(), 2);

        let recognized = entries.iter().find(|e| e.recognized).unwrap();
        assert_eq!(recognized.watch_id.as_deref(), Some("BV1xx411c7mD"));
        assert_eq!(recognized.page, Some(1));
        assert_eq!(recognized.file_size_bytes, 5);
        assert_eq!(recognized.companions.subtitles, vec![format!("{base}.zh.srt")]);
        assert_eq!(
            recognized.companions.cover.as_deref(),
            Some(format!("{base}.cover.jpg").as_str())
        );

        let local = entries.iter().find(|e| !e.recognized).unwrap();
        assert_eq!(local.watch_id, None);
        assert_eq!(local.page, None);
        assert_eq!(local.title, "my_local_clip");
        assert_eq!(local.container.as_deref(), Some("mkv"));
        assert_eq!(local.file_size_bytes, 6);

        // Deleting recognized entry removes media, record, and companions.
        delete_entry(&root, &recognized.id).unwrap();
        assert!(!root.join(format!("{base}.mp4")).exists());
        assert!(!root.join(format!("{base}.bibilili.json")).exists());
        assert!(!root.join(format!("{base}.zh.srt")).exists());
        assert!(!root.join(format!("{base}.cover.jpg")).exists());
        assert!(root.join("my_local_clip.mkv").exists());

        let _ = fs::remove_dir_all(&root);
    }
}
