use crate::config::ensure_cache_dir;
use crate::entries::scan_entries;
use crate::model::{
    entry_id_for_filename, ApiError, CacheRecord, Companions, WatchIdentity, RECORD_SCHEMA_VERSION,
};
use std::collections::HashSet;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

pub const INCOMING_DIR_NAME: &str = ".incoming";
pub const RECORD_SUFFIX: &str = ".bibilili.json";
pub const MEDIA_EXTENSIONS: &[&str] = &[
    "mp4", "mkv", "webm", "mov", "m4a", "mp3", "flac", "opus", "aac", "flv", "ts", "avi",
];
const MAX_TITLE_BYTES: usize = 120;

static TMP_SEQ: AtomicU64 = AtomicU64::new(1);

/// Sanitizes a video title for safe cross-platform filenames and truncates strictly
/// on UTF-8 character boundaries.
pub fn sanitize_title(raw: &str, max_bytes: usize) -> String {
    let mut cleaned = String::with_capacity(raw.len());
    let mut prev_space = false;

    for ch in raw.chars() {
        let forbidden = ch.is_control()
            || matches!(
                ch,
                '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|'
            );
        if forbidden || ch.is_whitespace() {
            if !prev_space && !cleaned.is_empty() {
                cleaned.push(' ');
                prev_space = true;
            }
        } else {
            cleaned.push(ch);
            prev_space = false;
        }
    }

    let trimmed = cleaned.trim_matches(|c: char| c.is_whitespace() || c == '.');
    let truncated = truncate_utf8_bytes(trimmed, max_bytes)
        .trim_matches(|c: char| c.is_whitespace() || c == '.');

    if truncated.is_empty() {
        "Untitled".to_string()
    } else {
        truncated.to_string()
    }
}

/// Truncates `s` to at most `max_bytes` bytes without splitting a UTF-8 code point.
pub fn truncate_utf8_bytes(s: &str, max_bytes: usize) -> &str {
    if s.len() <= max_bytes {
        return s;
    }
    let mut end = 0;
    for (idx, ch) in s.char_indices() {
        let next = idx + ch.len_utf8();
        if next > max_bytes {
            break;
        }
        end = next;
    }
    &s[..end]
}

/// Formats canonical cache basename without extension:
/// - Archive: `[Title] [BV1xx411c7mD] [P1] [1080P]`
/// - Bangumi: `[Title] [ep12345] [1080P]`
pub fn format_entry_basename(
    title: &str,
    identity: &WatchIdentity,
    actual_quality: &str,
) -> String {
    let safe_title = sanitize_title(title, MAX_TITLE_BYTES);
    let safe_quality = sanitize_title(actual_quality, 24);
    match identity.page {
        Some(page) => format!(
            "[{safe_title}] [{}] [P{page}] [{safe_quality}]",
            identity.watch_id
        ),
        None => format!("[{safe_title}] [{}] [{safe_quality}]", identity.watch_id),
    }
}

/// Checks that a filename is a safe direct child (no separators, traversal, or NUL).
pub fn is_safe_direct_filename(name: &str) -> bool {
    !name.is_empty()
        && name != "."
        && name != ".."
        && !name.contains('/')
        && !name.contains('\\')
        && !name.contains('\0')
}

/// Verifies that an existing `target` resolves strictly inside `cache_dir`.
pub fn verify_inside_cache_dir(cache_dir: &Path, target: &Path) -> Result<PathBuf, ApiError> {
    let canon_root = fs::canonicalize(cache_dir).map_err(|e| {
        ApiError::cache_folder_unavailable(format!("failed to resolve cacheDir: {e}"))
    })?;
    let canon_target = fs::canonicalize(target)
        .map_err(|_| ApiError::entry_not_found())?;

    if !canon_target.starts_with(&canon_root) || canon_target == canon_root {
        return Err(ApiError::invalid_request(
            "path resolves outside the cache folder",
        ));
    }
    Ok(canon_target)
}

/// Writes bytes atomically via a temporary sibling file and rename.
pub fn atomic_write_bytes(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let parent = path
        .parent()
        .ok_or_else(|| std::io::Error::new(std::io::ErrorKind::InvalidInput, "missing parent"))?;
    let seq = TMP_SEQ.fetch_add(1, Ordering::Relaxed);
    let tmp_name = format!(
        ".{}.tmp.{}.{seq}",
        path.file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("bibilili"),
        std::process::id()
    );
    let tmp_path = parent.join(tmp_name);

    let result = (|| -> std::io::Result<()> {
        let mut file = fs::File::create(&tmp_path)?;
        file.write_all(bytes)?;
        file.sync_all()?;
        fs::rename(&tmp_path, path)?;
        Ok(())
    })();

    if result.is_err() {
        let _ = fs::remove_file(&tmp_path);
    }
    result
}

pub fn incoming_root(cache_dir: &Path) -> PathBuf {
    cache_dir.join(INCOMING_DIR_NAME)
}

pub fn staging_dir_for_job(cache_dir: &Path, job_id: &str) -> Result<PathBuf, ApiError> {
    if !is_safe_direct_filename(job_id) || job_id.starts_with('.') {
        return Err(ApiError::invalid_request("invalid job id"));
    }
    Ok(incoming_root(cache_dir).join(job_id))
}

pub fn ensure_staging_dir(cache_dir: &Path, job_id: &str) -> Result<PathBuf, ApiError> {
    ensure_cache_dir(cache_dir)?;
    let dir = staging_dir_for_job(cache_dir, job_id)?;
    fs::create_dir_all(&dir)
        .map_err(|e| ApiError::cache_folder_unavailable(format!("failed to create staging dir: {e}")))?;
    Ok(dir)
}

pub fn remove_staging_dir(cache_dir: &Path, job_id: &str) {
    if let Ok(dir) = staging_dir_for_job(cache_dir, job_id) {
        let _ = fs::remove_dir_all(dir);
    }
}

/// Removes `.incoming/<id>` directories that do not belong to active jobs.
pub fn clear_temp(cache_dir: &Path, active_job_ids: &HashSet<String>) -> Result<usize, ApiError> {
    let root = incoming_root(cache_dir);
    if !root.exists() {
        return Ok(0);
    }
    let read_dir = fs::read_dir(&root)
        .map_err(|e| ApiError::cache_folder_unavailable(format!("failed to read .incoming: {e}")))?;

    let mut removed = 0usize;
    for item in read_dir {
        let entry = match item {
            Ok(e) => e,
            Err(_) => continue,
        };
        let name = entry.file_name().to_string_lossy().into_owned();
        if active_job_ids.contains(&name) {
            continue;
        }
        let path = entry.path();
        let res = if path.is_dir() {
            fs::remove_dir_all(&path)
        } else {
            fs::remove_file(&path)
        };
        if res.is_ok() {
            removed += 1;
        }
    }
    Ok(removed)
}

#[derive(Debug, Clone)]
pub struct StagedSubtitle {
    pub lang: String,
    pub ext: String,
    pub path: PathBuf,
}

#[derive(Debug, Clone)]
pub struct StagedFiles {
    pub media_path: PathBuf,
    pub media_ext: String,
    pub subtitles: Vec<StagedSubtitle>,
    pub cover_path: Option<PathBuf>,
}

#[derive(Debug, Clone)]
pub struct CommittedEntry {
    pub entry_id: String,
    pub media_filename: String,
    pub record_filename: String,
}

/// Atomically moves a completed staged entry (media + `.bibilili.json` + companions)
/// from `.incoming/<job-id>` into `cache_dir`.
///
/// When `recache` is true, any previous recognized entry matching `(watchId, page)` stays
/// intact until the new files are moved into place, and only stale files from the old entry
/// are deleted afterward.
pub fn commit_staged_entry(
    cache_dir: &Path,
    staging_dir: &Path,
    identity: &WatchIdentity,
    staged: &StagedFiles,
    mut record: CacheRecord,
    recache: bool,
) -> Result<CommittedEntry, ApiError> {
    ensure_cache_dir(cache_dir)?;

    let previous_entries = if recache {
        scan_entries(cache_dir)?
            .into_iter()
            .filter(|e| {
                e.recognized
                    && e.watch_id.as_deref() == Some(identity.watch_id.as_str())
                    && e.page == identity.page
            })
            .collect::<Vec<_>>()
    } else {
        Vec::new()
    };

    let mut replaceable_names: HashSet<String> = HashSet::new();
    for old in &previous_entries {
        replaceable_names.insert(old.media_filename.clone());
        if let Some(ref rf) = old.record_filename {
            replaceable_names.insert(rf.clone());
        }
        for sub in &old.companions.subtitles {
            replaceable_names.insert(sub.clone());
        }
        if let Some(ref cov) = old.companions.cover {
            replaceable_names.insert(cov.clone());
        }
    }

    let base_candidate = format_entry_basename(&record.title, identity, &record.actual_quality);
    let media_ext = staged.media_ext.trim_start_matches('.').to_ascii_lowercase();
    let basename = pick_available_basename(
        cache_dir,
        &base_candidate,
        &media_ext,
        &replaceable_names,
    );

    let media_filename = format!("{basename}.{media_ext}");
    let record_filename = format!("{basename}{RECORD_SUFFIX}");

    let mut final_subtitles: Vec<(PathBuf, String)> = Vec::new();
    let mut subtitle_names: Vec<String> = Vec::new();
    for sub in &staged.subtitles {
        let lang = sanitize_title(&sub.lang, 32).replace(' ', "_");
        let ext = sub.ext.trim_start_matches('.').to_ascii_lowercase();
        let filename = format!("{basename}.{lang}.{ext}");
        if !subtitle_names.contains(&filename) {
            subtitle_names.push(filename.clone());
            final_subtitles.push((sub.path.clone(), filename));
        }
    }

    let final_cover: Option<(PathBuf, String)> = staged
        .cover_path
        .as_ref()
        .map(|p| (p.clone(), format!("{basename}.cover.jpg")));

    record.schema_version = RECORD_SCHEMA_VERSION;
    record.companions = Companions {
        subtitles: subtitle_names,
        cover: final_cover.as_ref().map(|(_, name)| name.clone()),
    };

    let staged_record_path = staging_dir.join(&record_filename);
    let record_bytes = serde_json::to_vec_pretty(&record)
        .map_err(|e| ApiError::internal(format!("failed to serialize cache record: {e}")))?;
    atomic_write_bytes(&staged_record_path, &record_bytes)
        .map_err(|e| ApiError::internal(format!("failed to write staged cache record: {e}")))?;

    let mut committed_names: HashSet<String> = HashSet::new();

    // Move companions first, then media, then `.bibilili.json` so a recognized entry
    // appears only when all its files are present in `cache_dir`.
    for (src, dest_name) in &final_subtitles {
        move_file(src, &cache_dir.join(dest_name))?;
        committed_names.insert(dest_name.clone());
    }
    if let Some((src, dest_name)) = &final_cover {
        move_file(src, &cache_dir.join(dest_name))?;
        committed_names.insert(dest_name.clone());
    }

    move_file(&staged.media_path, &cache_dir.join(&media_filename))?;
    committed_names.insert(media_filename.clone());

    move_file(&staged_record_path, &cache_dir.join(&record_filename))?;
    committed_names.insert(record_filename.clone());

    // Only after the new entry is completely committed, remove stale files from replaced entries.
    if recache {
        for old_name in &replaceable_names {
            if !committed_names.contains(old_name) && is_safe_direct_filename(old_name) {
                let _ = fs::remove_file(cache_dir.join(old_name));
            }
        }
    }

    let _ = fs::remove_dir_all(staging_dir);

    Ok(CommittedEntry {
        entry_id: entry_id_for_filename(&media_filename),
        media_filename,
        record_filename,
    })
}

fn pick_available_basename(
    cache_dir: &Path,
    base: &str,
    media_ext: &str,
    replaceable: &HashSet<String>,
) -> String {
    for suffix_num in 1u32..=1000 {
        let candidate = if suffix_num == 1 {
            base.to_string()
        } else {
            format!("{base} ({suffix_num})")
        };
        let media = format!("{candidate}.{media_ext}");
        let record = format!("{candidate}{RECORD_SUFFIX}");

        let media_conflict =
            cache_dir.join(&media).exists() && !replaceable.contains(&media);
        let record_conflict =
            cache_dir.join(&record).exists() && !replaceable.contains(&record);
        if !media_conflict && !record_conflict {
            return candidate;
        }
    }
    format!("{base} ({})", crate::model::next_job_id())
}

fn move_file(src: &Path, dest: &Path) -> Result<(), ApiError> {
    if fs::rename(src, dest).is_ok() {
        return Ok(());
    }
    // Cross-device fallback (should not happen since `.incoming` lives inside `cache_dir`).
    let tmp_dest = dest.with_extension("bibilili-part");
    fs::copy(src, &tmp_dest)
        .map_err(|e| ApiError::internal(format!("failed to copy staged file: {e}")))?;
    fs::rename(&tmp_dest, dest)
        .map_err(|e| ApiError::internal(format!("failed to move staged file: {e}")))?;
    let _ = fs::remove_file(src);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{now_rfc3339, Quality, SERVICE_VERSION};

    #[test]
    fn sanitize_and_utf8_truncate_never_splits_multibyte_chars() {
        let cjk = "这是一个非常非常长的中文视频标题包含非法字符/\\:*?\"<>|和表情🎬🔥🎉测试截断边界";
        let out = sanitize_title(cjk, 30);
        assert!(out.len() <= 30);
        assert!(out.is_char_boundary(out.len()));
        assert!(!out.contains('/'));
        assert!(!out.contains(':'));
        assert!(!out.is_empty());

        let emoji = "🎬🎬🎬🎬🎬";
        assert_eq!(truncate_utf8_bytes(emoji, 9), "🎬🎬");
        assert_eq!(sanitize_title("///...   ", 30), "Untitled");
    }

    #[test]
    fn basename_format_includes_page_for_archive_and_omits_for_bangumi() {
        let bv = WatchIdentity::parse("BV1xx411c7mD", Some(1)).unwrap();
        assert_eq!(
            format_entry_basename("Hello: World?", &bv, "1080P"),
            "[Hello World] [BV1xx411c7mD] [P1] [1080P]"
        );

        let ep = WatchIdentity::parse("ep12345", None).unwrap();
        assert_eq!(
            format_entry_basename("Episode One", &ep, "720P"),
            "[Episode One] [ep12345] [720P]"
        );
    }

    #[test]
    fn commit_and_atomic_recache_replaces_old_entry_only_after_success() {
        let root = std::env::temp_dir().join(format!(
            "bibilili-stage-test-{}",
            crate::model::next_job_id()
        ));
        fs::create_dir_all(&root).unwrap();

        let id = WatchIdentity::parse("BV1xx411c7mD", Some(1)).unwrap();

        // Commit initial 720P entry.
        let stage1 = ensure_staging_dir(&root, "job-1").unwrap();
        let m1 = stage1.join("media.mp4");
        let s1 = stage1.join("media.zh-Hans.srt");
        let c1 = stage1.join("media.jpg");
        fs::write(&m1, b"video-720p").unwrap();
        fs::write(&s1, b"sub-720p").unwrap();
        fs::write(&c1, b"cover-720p").unwrap();

        let rec1 = CacheRecord {
            schema_version: 1,
            watch_id: id.watch_id.clone(),
            page: id.page,
            title: "Sample Video".into(),
            uploader: Some("Author".into()),
            source_url: id.source_url(),
            requested_quality: Quality::P720,
            actual_quality: "720P".into(),
            quality_note: None,
            resolution: Some("1280x720".into()),
            codecs: Some("avc1 + mp4a".into()),
            container: "mp4".into(),
            duration_seconds: Some(60.0),
            completed_at: now_rfc3339(),
            service_version: SERVICE_VERSION.into(),
            downloader_version: Some("2026.12.06".into()),
            companions: Companions::default(),
        };

        let first = commit_staged_entry(
            &root,
            &stage1,
            &id,
            &StagedFiles {
                media_path: m1,
                media_ext: "mp4".into(),
                subtitles: vec![StagedSubtitle {
                    lang: "zh-Hans".into(),
                    ext: "srt".into(),
                    path: s1,
                }],
                cover_path: Some(c1),
            },
            rec1,
            false,
        )
        .unwrap();

        assert_eq!(first.media_filename, "[Sample Video] [BV1xx411c7mD] [P1] [720P].mp4");
        assert!(root.join(&first.media_filename).exists());
        assert!(!stage1.exists());

        // Now stage a 1080P recache; while staged, old 720P remains intact.
        let stage2 = ensure_staging_dir(&root, "job-2").unwrap();
        let m2 = stage2.join("media.mkv");
        fs::write(&m2, b"video-1080p").unwrap();
        assert!(root.join(&first.media_filename).exists());

        let rec2 = CacheRecord {
            schema_version: 1,
            watch_id: id.watch_id.clone(),
            page: id.page,
            title: "Sample Video".into(),
            uploader: Some("Author".into()),
            source_url: id.source_url(),
            requested_quality: Quality::P1080,
            actual_quality: "1080P".into(),
            quality_note: None,
            resolution: Some("1920x1080".into()),
            codecs: Some("av01 + opus".into()),
            container: "mkv".into(),
            duration_seconds: Some(60.0),
            completed_at: now_rfc3339(),
            service_version: SERVICE_VERSION.into(),
            downloader_version: Some("2026.12.06".into()),
            companions: Companions::default(),
        };

        let second = commit_staged_entry(
            &root,
            &stage2,
            &id,
            &StagedFiles {
                media_path: m2,
                media_ext: "mkv".into(),
                subtitles: vec![],
                cover_path: None,
            },
            rec2,
            true,
        )
        .unwrap();

        assert_eq!(second.media_filename, "[Sample Video] [BV1xx411c7mD] [P1] [1080P].mkv");
        assert!(root.join(&second.media_filename).exists());
        assert!(root.join(&second.record_filename).exists());
        // Old 720P media, record, and companions were cleaned up after new entry succeeded.
        assert!(!root.join(&first.media_filename).exists());
        assert!(!root.join(&first.record_filename).exists());
        assert!(!root
            .join("[Sample Video] [BV1xx411c7mD] [P1] [720P].zh-Hans.srt")
            .exists());
        assert!(!root
            .join("[Sample Video] [BV1xx411c7mD] [P1] [720P].cover.jpg")
            .exists());

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn clear_temp_keeps_active_jobs_and_removes_stale() {
        let root = std::env::temp_dir().join(format!(
            "bibilili-temp-test-{}",
            crate::model::next_job_id()
        ));
        let active_dir = ensure_staging_dir(&root, "job-active").unwrap();
        let stale_dir = ensure_staging_dir(&root, "job-stale").unwrap();
        fs::write(active_dir.join("part"), b"1").unwrap();
        fs::write(stale_dir.join("part"), b"2").unwrap();

        let mut active = HashSet::new();
        active.insert("job-active".to_string());

        let removed = clear_temp(&root, &active).unwrap();
        assert_eq!(removed, 1);
        assert!(active_dir.exists());
        assert!(!stale_dir.exists());

        let _ = fs::remove_dir_all(&root);
    }
}
