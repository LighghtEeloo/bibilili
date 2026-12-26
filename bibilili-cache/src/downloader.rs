use crate::config::evaluate_login_status;
use crate::model::{
    ApiError, Container, ErrorCode, LoginConfig, LoginMode, Quality, QualityNoteCode, ToolInfo,
    WatchIdentity,
};
use crate::storage::{StagedFiles, StagedSubtitle, MEDIA_EXTENSIONS, RECORD_SUFFIX};
use serde::Deserialize;
use std::fs;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicU8, Ordering};
use std::sync::Mutex;

const PROGRESS_PREFIX: &str = "BIBILILI_PROGRESS|";
const POSTPROCESS_PREFIX: &str = "BIBILILI_POSTPROCESS|";
const BILIBILI_HTTP_CHUNK_SIZE: &str = "10M";

const SUBTITLE_EXTENSIONS: &[&str] = &["srt", "vtt", "ass", "ssa", "lrc"];
const IMAGE_EXTENSIONS: &[&str] = &["jpg", "jpeg", "png", "webp"];

const CONTROL_RUNNING: u8 = 0;
const CONTROL_CANCELED: u8 = 1;
const CONTROL_INTERRUPTED: u8 = 2;

/// Cancellation, shutdown-interrupt, and process-control handle shared with workers.
#[derive(Default)]
pub struct JobControl {
    state: AtomicU8,
    active_child: Mutex<Option<Child>>,
}

impl JobControl {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn is_canceled(&self) -> bool {
        self.state.load(Ordering::SeqCst) == CONTROL_CANCELED
    }

    pub fn is_interrupted(&self) -> bool {
        self.state.load(Ordering::SeqCst) == CONTROL_INTERRUPTED
    }

    pub fn is_stopped(&self) -> bool {
        self.state.load(Ordering::SeqCst) != CONTROL_RUNNING
    }

    /// Marks the job user-canceled (remove staged files) and kills any active child process.
    pub fn cancel(&self) {
        self.state.store(CONTROL_CANCELED, Ordering::SeqCst);
        self.kill_child();
    }

    /// Interrupts the job for graceful shutdown (keep staged files for restart resume)
    /// and kills any active child process.
    pub fn interrupt(&self) {
        let _ = self.state.compare_exchange(
            CONTROL_RUNNING,
            CONTROL_INTERRUPTED,
            Ordering::SeqCst,
            Ordering::SeqCst,
        );
        self.kill_child();
    }

    fn kill_child(&self) {
        if let Ok(mut guard) = self.active_child.lock() {
            if let Some(child) = guard.as_mut() {
                let _ = child.kill();
            }
        }
    }

    pub fn attach_child(&self, mut child: Child) -> bool {
        let mut guard = self.active_child.lock().unwrap();
        if self.is_stopped() {
            let _ = child.kill();
            let _ = child.wait();
            return false;
        }
        *guard = Some(child);
        true
    }

    pub fn take_child(&self) -> Option<Child> {
        self.active_child.lock().unwrap().take()
    }
}

#[derive(Debug, Clone)]
pub struct DownloadRequest {
    pub identity: WatchIdentity,
    pub quality: Quality,
    pub container: Container,
    pub subtitles: bool,
    pub cover: bool,
    pub login: LoginConfig,
    pub staging_dir: PathBuf,
    pub fallback_title: String,
    pub fallback_uploader: Option<String>,
}

#[derive(Debug, Clone, PartialEq)]
pub enum DownloadProgress {
    Downloading {
        percent: Option<f64>,
        speed: Option<String>,
        eta: Option<u64>,
    },
    Merging,
}

#[derive(Debug, Clone)]
pub struct DownloadArtifact {
    pub staged: StagedFiles,
    pub title: String,
    pub uploader: Option<String>,
    pub actual_quality: String,
    pub quality_note: Option<String>,
    pub quality_note_code: Option<QualityNoteCode>,
    pub resolution: Option<String>,
    pub codecs: Option<String>,
    pub container: String,
    pub duration_seconds: Option<f64>,
    pub downloader_version: Option<String>,
}

/// Pluggable downloader backend contract so future backends (such as BBDown)
/// can share the same job, staging, and HTTP lifecycle.
pub trait DownloaderBackend: Send + Sync {
    fn probe_downloader(&self) -> ToolInfo;
    fn probe_ffmpeg(&self) -> ToolInfo;
    fn download(
        &self,
        req: &DownloadRequest,
        control: &JobControl,
        on_progress: &mut dyn FnMut(DownloadProgress),
    ) -> Result<DownloadArtifact, ApiError>;
}

/// Production backend backed by `yt-dlp` and `ffmpeg` via direct argv execution.
#[derive(Debug, Clone)]
pub struct YtDlpBackend {
    pub ytdlp_bin: String,
    pub ffmpeg_bin: String,
}

impl Default for YtDlpBackend {
    fn default() -> Self {
        Self {
            ytdlp_bin: "yt-dlp".to_string(),
            ffmpeg_bin: "ffmpeg".to_string(),
        }
    }
}

impl YtDlpBackend {
    /// Builds direct argv for `yt-dlp` without invoking any shell.
    pub fn build_argv(&self, req: &DownloadRequest) -> Result<Vec<String>, ApiError> {
        let login_status = evaluate_login_status(&req.login);
        if let Some(err) = login_status.error {
            return Err(ApiError::new(400, err.code, err.detail));
        }

        let mut args = vec![
            "--no-playlist".to_string(),
            "--continue".to_string(),
            // Note: Bilibili CDNs reject full-file media requests without an HTTP
            // Range header (HTTP 403/567) on yt-dlp builds prior to PR #18203.
            "--http-chunk-size".to_string(),
            BILIBILI_HTTP_CHUNK_SIZE.to_string(),
            "--newline".to_string(),
            "--no-colors".to_string(),
            "--write-info-json".to_string(),
            "--progress-template".to_string(),
            format!(
                "download:{PROGRESS_PREFIX}%(progress._percent_str)s|%(progress._speed_str)s|%(progress.eta)s"
            ),
            "--progress-template".to_string(),
            format!(
                "postprocess:{POSTPROCESS_PREFIX}%(progress.postprocessor)s|%(progress.status)s"
            ),
            "-f".to_string(),
            format_selector(req.quality).to_string(),
        ];

        match (req.quality, req.container) {
            (Quality::Audio, Container::Auto) => {}
            (Quality::Audio, Container::Mp4) => extend_args(&mut args, &["--remux-video", "mp4"]),
            (Quality::Audio, Container::Mkv) => extend_args(&mut args, &["--remux-video", "mkv"]),
            (_, Container::Auto) => {
                // Automatic writes MP4 when codecs fit without re-encoding and MKV otherwise.
                extend_args(&mut args, &["--merge-output-format", "mp4/mkv"]);
            }
            (_, Container::Mp4) => {
                extend_args(
                    &mut args,
                    &["--merge-output-format", "mp4", "--remux-video", "mp4"],
                );
            }
            (_, Container::Mkv) => {
                extend_args(
                    &mut args,
                    &["--merge-output-format", "mkv", "--remux-video", "mkv"],
                );
            }
        }

        match req.login.mode {
            LoginMode::None => {}
            LoginMode::Browser => {
                if let Some(ref browser) = req.login.browser {
                    extend_args(&mut args, &["--cookies-from-browser", browser]);
                }
            }
            LoginMode::CookiesFile => {
                if let Some(ref path) = req.login.cookies_file {
                    extend_args(&mut args, &["--cookies", path]);
                }
            }
        }

        if req.subtitles {
            extend_args(
                &mut args,
                &[
                    "--write-subs",
                    "--sub-langs",
                    "all,-danmaku",
                    "--convert-subs",
                    "srt",
                ],
            );
        }

        if req.cover {
            extend_args(&mut args, &["--write-thumbnail", "--convert-thumbnails", "jpg"]);
        }

        let output_template = req.staging_dir.join("media.%(ext)s");
        let output_str = output_template.to_string_lossy().into_owned();
        let url = req.identity.download_url();
        // End option parsing before passing the canonical Bilibili URL.
        extend_args(&mut args, &["-o", &output_str, "--", &url]);

        Ok(args)
    }
}

fn extend_args(args: &mut Vec<String>, items: &[&str]) {
    args.extend(items.iter().map(|s| (*s).to_string()));
}

fn stopped_error() -> ApiError {
    ApiError::new(499, ErrorCode::DownloaderFailed, Some("stopped".into()))
}

impl DownloaderBackend for YtDlpBackend {
    fn probe_downloader(&self) -> ToolInfo {
        probe_tool(&self.ytdlp_bin, &["--version"], "yt-dlp", |line| {
            let trimmed = line.trim();
            if trimmed.is_empty() {
                None
            } else {
                Some(trimmed.to_string())
            }
        })
    }

    fn probe_ffmpeg(&self) -> ToolInfo {
        probe_tool(&self.ffmpeg_bin, &["-version"], "ffmpeg", parse_ffmpeg_version)
    }

    fn download(
        &self,
        req: &DownloadRequest,
        control: &JobControl,
        on_progress: &mut dyn FnMut(DownloadProgress),
    ) -> Result<DownloadArtifact, ApiError> {
        let dl_info = self.probe_downloader();
        if !dl_info.available {
            return Err(ApiError::missing_downloader());
        }
        let ff_info = self.probe_ffmpeg();
        if !ff_info.available {
            return Err(ApiError::missing_ffmpeg());
        }

        let args = self.build_argv(req)?;

        let mut child = Command::new(&self.ytdlp_bin)
            .args(&args)
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| {
                if e.kind() == std::io::ErrorKind::NotFound {
                    ApiError::missing_downloader()
                } else {
                    ApiError::new(
                        500,
                        ErrorCode::DownloaderFailed,
                        Some(format!("failed to start yt-dlp: {e}")),
                    )
                }
            })?;

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();

        if !control.attach_child(child) {
            return Err(stopped_error());
        }

        let stderr_handle = std::thread::spawn(move || {
            let mut collected = String::new();
            if let Some(err_pipe) = stderr {
                let reader = BufReader::new(err_pipe);
                for line in reader.lines().map_while(Result::ok) {
                    if collected.len() < 8192 {
                        if !collected.is_empty() {
                            collected.push('\n');
                        }
                        collected.push_str(&line);
                    }
                }
            }
            collected
        });

        let mut in_merging = false;
        if let Some(out_pipe) = stdout {
            let reader = BufReader::new(out_pipe);
            for line in reader.lines().map_while(Result::ok) {
                if control.is_stopped() {
                    break;
                }
                if let Some(event) = parse_progress_line(&line) {
                    in_merging = matches!(event, DownloadProgress::Merging);
                    on_progress(event);
                }
            }
        }

        let status = match control.take_child() {
            Some(mut c) => c.wait().map_err(|e| {
                ApiError::new(
                    500,
                    ErrorCode::DownloaderFailed,
                    Some(format!("failed waiting for yt-dlp: {e}")),
                )
            })?,
            None => return Err(stopped_error()),
        };

        let stderr_text = stderr_handle.join().unwrap_or_default();

        if control.is_stopped() {
            return Err(stopped_error());
        }

        if !status.success() {
            return Err(classify_ytdlp_error(&stderr_text, in_merging, req.login.mode));
        }

        let info = read_info_json(&req.staging_dir);
        let staged = collect_staged_files(&req.staging_dir, req.subtitles, req.cover)?;

        let title = info
            .as_ref()
            .and_then(|i| i.title.clone())
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| req.fallback_title.clone());
        let uploader = info
            .as_ref()
            .and_then(|i| i.uploader.clone().or_else(|| i.channel.clone()))
            .filter(|s| !s.trim().is_empty())
            .or_else(|| req.fallback_uploader.clone());

        let width = info.as_ref().and_then(|i| i.width);
        let height = info.as_ref().and_then(|i| i.height);
        let vcodec = info.as_ref().and_then(|i| clean_codec(i.vcodec.as_deref()));
        let acodec = info.as_ref().and_then(|i| clean_codec(i.acodec.as_deref()));
        let is_audio_only = req.quality == Quality::Audio || (vcodec.is_none() && height.is_none());

        let (actual_quality, quality_note, quality_note_code) =
            determine_actual_quality_and_note(req.quality, height, is_audio_only, req.login.mode);

        let resolution = match (width, height) {
            (Some(w), Some(h)) if w > 0 && h > 0 => Some(format!("{w}x{h}")),
            _ => None,
        };
        let codecs = match (vcodec, acodec) {
            (Some(v), Some(a)) => Some(format!("{v} + {a}")),
            (Some(v), None) => Some(v),
            (None, Some(a)) => Some(a),
            (None, None) => None,
        };

        let duration_seconds = info.as_ref().and_then(|i| i.duration);

        Ok(DownloadArtifact {
            container: staged.media_ext.clone(),
            staged,
            title,
            uploader,
            actual_quality,
            quality_note,
            quality_note_code,
            resolution,
            codecs,
            duration_seconds,
            downloader_version: dl_info.version,
        })
    }
}

pub fn format_selector(quality: Quality) -> &'static str {
    match quality {
        Quality::Best => "bv*+ba/b",
        Quality::P1080 => "bv*[height<=1080]+ba/b[height<=1080]",
        Quality::P720 => "bv*[height<=720]+ba/b[height<=720]",
        Quality::P480 => "bv*[height<=480]+ba/b[height<=480]",
        Quality::Audio => "ba/b",
    }
}

/// Parses structured progress or post-processing lines emitted by `yt-dlp`.
pub fn parse_progress_line(line: &str) -> Option<DownloadProgress> {
    let trimmed = line.trim();
    if let Some(rest) = trimmed.strip_prefix(PROGRESS_PREFIX) {
        let mut parts = rest.splitn(3, '|');
        let percent_raw = parts.next()?.trim();
        let speed_raw = parts.next().unwrap_or("").trim();
        let eta_raw = parts.next().unwrap_or("").trim();

        let percent = percent_raw
            .trim_end_matches('%')
            .trim()
            .parse::<f64>()
            .ok()
            .filter(|v| v.is_finite())
            .map(|v| v.clamp(0.0, 100.0));

        let speed = if speed_raw.is_empty()
            || speed_raw.eq_ignore_ascii_case("NA")
            || speed_raw.contains("Unknown")
        {
            None
        } else {
            Some(speed_raw.to_string())
        };

        let eta = eta_raw
            .parse::<f64>()
            .ok()
            .filter(|v| v.is_finite() && *v >= 0.0)
            .map(|v| v.round() as u64);

        return Some(DownloadProgress::Downloading {
            percent,
            speed,
            eta,
        });
    }

    if let Some(rest) = trimmed.strip_prefix(POSTPROCESS_PREFIX) {
        // Note: yt-dlp runs --convert-subs and --convert-thumbnails as `before_dl`
        // postprocessors; only media merge, remux, and fixup stages enter Merging.
        let processor = rest.split('|').next().unwrap_or("").trim();
        if is_merge_postprocessor(processor) {
            return Some(DownloadProgress::Merging);
        }
        return None;
    }

    if trimmed.starts_with("[Merger]")
        || trimmed.starts_with("[VideoRemuxer]")
        || trimmed.starts_with("[Fixup")
    {
        return Some(DownloadProgress::Merging);
    }

    None
}

fn is_merge_postprocessor(name: &str) -> bool {
    matches!(
        name,
        "Merger" | "VideoRemuxer" | "VideoConvertor" | "ExtractAudio" | "Concat"
    ) || name.starts_with("Fixup")
}

/// Splits `yt-dlp` stderr on newlines and carriage returns, joining bare
/// `ERROR:` / `WARNING:` prefixes onto the following segment.
fn split_stderr_lines(stderr: &str) -> Vec<String> {
    let mut lines = Vec::new();
    let mut pending_prefix: Option<String> = None;

    for raw_line in stderr.lines() {
        for segment in raw_line.split('\r') {
            let trimmed = segment.trim();
            if trimmed.is_empty() {
                continue;
            }
            if let Some(prefix) = pending_prefix.take() {
                lines.push(format!("{prefix} {trimmed}"));
            } else if trimmed.eq_ignore_ascii_case("error:")
                || trimmed.eq_ignore_ascii_case("warning:")
            {
                pending_prefix = Some(trimmed.to_string());
            } else {
                lines.push(trimmed.to_string());
            }
        }
    }

    if let Some(prefix) = pending_prefix {
        lines.push(prefix);
    }

    lines
}

/// Classifies `yt-dlp` / `ffmpeg` stderr text into a typed `ErrorCode`.
pub fn classify_ytdlp_error(stderr: &str, in_merging: bool, login_mode: LoginMode) -> ApiError {
    let effective = non_warning_stderr(stderr);
    let lower = effective.to_ascii_lowercase();
    let detail = sanitize_error_detail(stderr);

    if login_mode != LoginMode::None {
        let cookie_check_text = lower
            .lines()
            .map(|l| l.split("use --cookies").next().unwrap_or(l))
            .collect::<Vec<_>>()
            .join("\n");
        let raw_lower = stderr.to_ascii_lowercase();

        let has_cookie_warning = [
            "cannot decrypt v10 cookies",
            "cannot decrypt v11 cookies",
            "failed to decrypt cookie",
            "find-generic-password failed",
            "exception running find-generic-password",
            "cannot extract cookies from",
            "exception running kwallet-query",
        ]
        .iter()
        .any(|needle| raw_lower.contains(needle));

        let has_cookie_error = [
            "cookie",
            "keyring",
            "kwallet",
            "secretstorage",
            "dpapi",
            "failed to decrypt",
            "could not find chrome",
            "could not find firefox",
            "could not find safari",
            "could not copy chrome cookie",
            "could not find local state",
            "no encrypted key in local state",
        ]
        .iter()
        .any(|needle| cookie_check_text.contains(needle));

        if has_cookie_warning || has_cookie_error {
            return ApiError::new(422, ErrorCode::CookieSourceError, detail);
        }
    }

    let needs_login = [
        "use --cookies",
        "registered users",
        "premium member",
        "supporter-only",
        "login",
        "log in",
        "sign in",
        "401",
        "vip",
    ]
    .iter()
    .any(|needle| lower.contains(needle))
        || ["大会员", "登录", "充电"]
            .iter()
            .any(|needle| effective.contains(needle));

    if needs_login {
        return ApiError::new(422, ErrorCode::LoginRequired, detail);
    }

    let has_download_error =
        lower.contains("[download]") || lower.contains("unable to download");
    let has_merge_error = lower.contains("ffmpeg")
        || lower.contains("ffprobe")
        || lower.contains("postprocessing")
        || lower.contains("merger")
        || lower.contains("remux");

    if !has_download_error && (in_merging || has_merge_error) {
        return ApiError::new(500, ErrorCode::MergeFailed, detail);
    }

    ApiError::new(500, ErrorCode::DownloaderFailed, detail)
}

fn non_warning_stderr(stderr: &str) -> String {
    split_stderr_lines(stderr)
        .into_iter()
        .filter(|line| !line.to_ascii_lowercase().starts_with("warning:"))
        .collect::<Vec<_>>()
        .join("\n")
}

/// Derives canonical actual quality label, optional explanation, and optional
/// typed code when downloaded stream quality falls below the requested ceiling.
pub fn determine_actual_quality_and_note(
    requested: Quality,
    height: Option<u32>,
    is_audio_only: bool,
    login_mode: LoginMode,
) -> (String, Option<String>, Option<QualityNoteCode>) {
    if is_audio_only || requested == Quality::Audio {
        return ("Audio".to_string(), None, None);
    }

    let Some(h) = height.filter(|&h| h > 0) else {
        return (requested.display_label().to_string(), None, None);
    };

    let actual = if h >= 2160 {
        "4K".to_string()
    } else if h >= 1440 {
        "1440P".to_string()
    } else if h >= 1080 {
        "1080P".to_string()
    } else if h >= 720 {
        "720P".to_string()
    } else if h >= 480 {
        "480P".to_string()
    } else if h >= 360 {
        "360P".to_string()
    } else {
        format!("{h}P")
    };

    let (note, note_code) = match requested.target_height() {
        Some(target) if h < target => {
            if login_mode == LoginMode::None {
                (
                    Some(format!(
                        "Downloaded {actual} instead of {}; configure a Bilibili login source in Cache settings for higher streams.",
                        requested.display_label()
                    )),
                    Some(QualityNoteCode::BelowCeilingNoLogin),
                )
            } else {
                (
                    Some(format!(
                        "Downloaded {actual} instead of {}; higher streams were unavailable for this video.",
                        requested.display_label()
                    )),
                    Some(QualityNoteCode::BelowCeilingUnavailable),
                )
            }
        }
        None if requested == Quality::Best && h < 1080 && login_mode == LoginMode::None => (
            Some(format!(
                "Downloaded {actual} without Bilibili login; configure a browser profile or cookies file for 1080P and higher streams."
            )),
            Some(QualityNoteCode::BestWithoutLogin),
        ),
        _ => (None, None),
    };

    (actual, note, note_code)
}

fn sanitize_error_detail(stderr: &str) -> Option<String> {
    let lines: Vec<String> = split_stderr_lines(stderr)
        .into_iter()
        .filter(|l| {
            let lower = l.to_ascii_lowercase();
            !lower.contains("authorization:")
                && !lower.contains("cookie:")
                && !lower.contains("sessdata=")
                && !lower.contains("bili_jct=")
                && !lower.contains("dedeuserid=")
        })
        .collect();
    if lines.is_empty() {
        return None;
    }
    let joined = lines.join("\n");
    let truncated = crate::storage::truncate_utf8_bytes(&joined, 1024);
    Some(truncated.to_string())
}

fn clean_codec(raw: Option<&str>) -> Option<String> {
    let s = raw?.trim();
    if s.is_empty() || s.eq_ignore_ascii_case("none") {
        None
    } else {
        Some(s.to_string())
    }
}

#[derive(Debug, Deserialize)]
struct YtDlpInfoJson {
    title: Option<String>,
    uploader: Option<String>,
    channel: Option<String>,
    width: Option<u32>,
    height: Option<u32>,
    vcodec: Option<String>,
    acodec: Option<String>,
    duration: Option<f64>,
}

fn parse_info_file(path: &Path) -> Option<YtDlpInfoJson> {
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}

fn read_info_json(staging_dir: &Path) -> Option<YtDlpInfoJson> {
    let direct = staging_dir.join("media.info.json");
    if let Some(parsed) = parse_info_file(&direct) {
        return Some(parsed);
    }
    fs::read_dir(staging_dir)
        .ok()?
        .flatten()
        .find(|e| e.file_name().to_string_lossy().ends_with(".info.json"))
        .and_then(|e| parse_info_file(&e.path()))
}

fn collect_staged_files(
    staging_dir: &Path,
    want_subtitles: bool,
    want_cover: bool,
) -> Result<StagedFiles, ApiError> {
    let read_dir = fs::read_dir(staging_dir).map_err(|e| {
        ApiError::internal(format!("failed to read staging dir after download: {e}"))
    })?;

    let mut primary_media: Vec<(u64, String, PathBuf)> = Vec::new();
    let mut fallback_media: Vec<(u64, String, PathBuf)> = Vec::new();
    let mut subtitles: Vec<StagedSubtitle> = Vec::new();
    let mut cover_path: Option<PathBuf> = None;

    for entry in read_dir.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        if name.ends_with(".info.json")
            || name.ends_with(".part")
            || name.ends_with(".ytdl")
            || name.ends_with(RECORD_SUFFIX)
        {
            continue;
        }
        let Some((stem, ext)) = name.rsplit_once('.') else {
            continue;
        };
        let ext_lower = ext.to_ascii_lowercase();

        if want_subtitles && SUBTITLE_EXTENSIONS.contains(&ext_lower.as_str()) {
            let lang = stem
                .strip_prefix("media.")
                .filter(|s| !s.is_empty())
                .unwrap_or("und")
                .to_string();
            subtitles.push(StagedSubtitle {
                lang,
                ext: ext_lower,
                path,
            });
        } else if want_cover && IMAGE_EXTENSIONS.contains(&ext_lower.as_str()) {
            let is_jpg = ext_lower == "jpg" || ext_lower == "jpeg";
            if cover_path.is_none() || is_jpg {
                cover_path = Some(path);
            }
        } else if MEDIA_EXTENSIONS.contains(&ext_lower.as_str()) {
            let size = fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
            if stem == "media" {
                primary_media.push((size, ext_lower, path));
            } else {
                fallback_media.push((size, ext_lower, path));
            }
        }
    }

    let mut media_candidates = if primary_media.is_empty() {
        fallback_media
    } else {
        primary_media
    };
    media_candidates.sort_by_key(|a| std::cmp::Reverse(a.0));
    let (_, media_ext, media_path) = media_candidates.into_iter().next().ok_or_else(|| {
        ApiError::new(
            500,
            ErrorCode::DownloaderFailed,
            Some("downloader finished without producing a media file".into()),
        )
    })?;

    subtitles.sort_by(|a, b| a.lang.cmp(&b.lang));

    Ok(StagedFiles {
        media_path,
        media_ext,
        subtitles,
        cover_path,
    })
}

fn probe_tool(
    bin: &str,
    args: &[&str],
    display_name: &str,
    parse_version: fn(&str) -> Option<String>,
) -> ToolInfo {
    match Command::new(bin)
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .output()
    {
        Ok(out) if out.status.success() => {
            let stdout = String::from_utf8_lossy(&out.stdout);
            let first_line = stdout.lines().next().unwrap_or("");
            ToolInfo {
                name: display_name.to_string(),
                available: true,
                version: parse_version(first_line),
            }
        }
        _ => ToolInfo {
            name: display_name.to_string(),
            available: false,
            version: None,
        },
    }
}

pub fn parse_ffmpeg_version(first_line: &str) -> Option<String> {
    let trimmed = first_line.trim();
    if let Some(rest) = trimmed.strip_prefix("ffmpeg version ") {
        rest.split_whitespace().next().map(|s| s.to_string())
    } else if !trimmed.is_empty() {
        Some(trimmed.to_string())
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ytdlp_argv_builds_safe_args_for_quality_container_and_login() {
        let backend = YtDlpBackend::default();
        let req = DownloadRequest {
            identity: WatchIdentity::parse("BV1xx411c7mD", Some(2)).unwrap(),
            quality: Quality::P1080,
            container: Container::Auto,
            subtitles: true,
            cover: true,
            login: LoginConfig {
                mode: LoginMode::Browser,
                browser: Some("chrome:Default".into()),
                cookies_file: None,
            },
            staging_dir: PathBuf::from("/tmp/cache/.incoming/job-1"),
            fallback_title: "Test".into(),
            fallback_uploader: None,
        };

        let argv = backend.build_argv(&req).unwrap();
        assert!(argv.contains(&"--no-playlist".to_string()));
        assert!(argv.contains(&"--continue".to_string()));
        assert!(argv.windows(2).any(|w| w == ["--http-chunk-size", "10M"]));
        assert!(argv.windows(2).any(|w| {
            w == [
                "--progress-template",
                "postprocess:BIBILILI_POSTPROCESS|%(progress.postprocessor)s|%(progress.status)s",
            ]
        }));
        assert!(argv.windows(2).any(|w| w == ["-f", "bv*[height<=1080]+ba/b[height<=1080]"]));
        assert!(argv.windows(2).any(|w| w == ["--merge-output-format", "mp4/mkv"]));
        assert!(argv.windows(2).any(|w| w == ["--cookies-from-browser", "chrome:Default"]));
        assert!(argv.contains(&"--write-subs".to_string()));
        assert!(argv.contains(&"--write-thumbnail".to_string()));

        // `--` must immediately precede the canonical URL.
        let len = argv.len();
        assert_eq!(argv[len - 2], "--");
        assert_eq!(argv[len - 1], "https://www.bilibili.com/video/BV1xx411c7mD?p=2");
    }

    #[test]
    fn ytdlp_argv_supports_explicit_mp4_mkv_and_audio() {
        let backend = YtDlpBackend::default();
        let base = DownloadRequest {
            identity: WatchIdentity::parse("ep12345", None).unwrap(),
            quality: Quality::Best,
            container: Container::Mkv,
            subtitles: false,
            cover: false,
            login: LoginConfig::default(),
            staging_dir: PathBuf::from("/tmp/stage"),
            fallback_title: "Ep".into(),
            fallback_uploader: None,
        };
        let argv = backend.build_argv(&base).unwrap();
        assert!(argv.windows(2).any(|w| w == ["--merge-output-format", "mkv"]));
        assert!(argv.windows(2).any(|w| w == ["--remux-video", "mkv"]));
        assert!(!argv.contains(&"--write-subs".to_string()));
        assert!(!argv.contains(&"--write-thumbnail".to_string()));
        assert_eq!(
            argv.last().unwrap(),
            "https://www.bilibili.com/bangumi/play/ep12345"
        );

        let audio_req = DownloadRequest {
            quality: Quality::Audio,
            container: Container::Auto,
            ..base
        };
        let audio_argv = backend.build_argv(&audio_req).unwrap();
        assert!(audio_argv.windows(2).any(|w| w == ["-f", "ba/b"]));
        assert!(!audio_argv.contains(&"--merge-output-format".to_string()));
    }

    #[test]
    fn parses_progress_and_merging_lines() {
        assert_eq!(
            parse_progress_line("BIBILILI_PROGRESS| 45.2%| 6.10MiB/s|12"),
            Some(DownloadProgress::Downloading {
                percent: Some(45.2),
                speed: Some("6.10MiB/s".into()),
                eta: Some(12),
            })
        );
        assert_eq!(
            parse_progress_line("BIBILILI_PROGRESS|100%|NA|NA"),
            Some(DownloadProgress::Downloading {
                percent: Some(100.0),
                speed: None,
                eta: None,
            })
        );
        assert_eq!(
            parse_progress_line("BIBILILI_POSTPROCESS|Merger|started"),
            Some(DownloadProgress::Merging)
        );
        assert_eq!(
            parse_progress_line("BIBILILI_POSTPROCESS|VideoRemuxer|started"),
            Some(DownloadProgress::Merging)
        );
        assert_eq!(
            parse_progress_line("BIBILILI_POSTPROCESS|FixupM4a|started"),
            Some(DownloadProgress::Merging)
        );
        assert_eq!(
            parse_progress_line("BIBILILI_POSTPROCESS|ThumbnailsConvertor|started"),
            None
        );
        assert_eq!(
            parse_progress_line("BIBILILI_POSTPROCESS|SubtitlesConvertor|finished"),
            None
        );
        assert_eq!(
            parse_progress_line("BIBILILI_POSTPROCESS|MoveFilesAfterDownload|finished"),
            None
        );
        assert_eq!(
            parse_progress_line("[Merger] Merging formats into \"media.mp4\""),
            Some(DownloadProgress::Merging)
        );
        assert_eq!(parse_progress_line("[BiliBili] Extracting URL"), None);
    }

    #[test]
    fn classifies_errors_into_typed_codes() {
        // Exact BV1WjUszEEsU reproducer: subtitle login WARNING + CR-delimited download ERROR.
        let repro = concat!(
            "WARNING: [BiliBili] Subtitles are only available when logged in. ",
            "Use --cookies-from-browser or --cookies for the authentication. ",
            "See  https://github.com/yt-dlp/yt-dlp/wiki/FAQ#how-do-i-pass-cookies-to-yt-dlp  ",
            "for how to manually pass cookies\n",
            "ERROR: \r[download] Got error: HTTP Error 567: Unknown Status. Giving up after 10 retries\n",
            "ERROR: unable to download video data: HTTP Error 403: Forbidden",
        );
        for mode in [LoginMode::None, LoginMode::Browser] {
            let err = classify_ytdlp_error(repro, false, mode);
            assert_eq!(err.payload.code, ErrorCode::DownloaderFailed, "mode={mode:?}");
            let detail = err.payload.detail.unwrap();
            assert!(!detail.contains('\r'), "detail should not contain CR: {detail:?}");
            assert!(
                detail.contains("ERROR: [download] Got error: HTTP Error 567"),
                "unexpected detail: {detail}"
            );
        }

        // Real yt-dlp login/VIP/supporter errors include `_login_hint()` referencing cookies.
        for login_err in [
            "ERROR: [BiliBili] This video is only available for registered users. Use --cookies-from-browser or --cookies for the authentication. See  https://github.com/yt-dlp/yt-dlp/wiki/FAQ#how-do-i-pass-cookies-to-yt-dlp  for how to manually pass cookies",
            "ERROR: [BiliBili] This video is for premium members only. Use --cookies-from-browser or --cookies for the authentication. See  https://github.com/yt-dlp/yt-dlp/wiki/FAQ#how-do-i-pass-cookies-to-yt-dlp  for how to manually pass cookies",
            "ERROR: [BiliBili] This is a supporter-only video: 充电专属. Use --cookies-from-browser or --cookies for the authentication.",
            "ERROR: This video requires login (大会员)",
        ] {
            for mode in [LoginMode::None, LoginMode::Browser] {
                assert_eq!(
                    classify_ytdlp_error(login_err, false, mode).payload.code,
                    ErrorCode::LoginRequired,
                    "err={login_err}, mode={mode:?}"
                );
            }
        }

        // Cookie source failures apply only when a login source is configured.
        for cookie_err in [
            "ERROR: Failed to decrypt cookie from Chrome keyring",
            concat!(
                "WARNING: find-generic-password failed\n",
                "WARNING: cannot decrypt v10 cookies: no key found\n",
                "ERROR: [BiliBili] This video is only available for registered users. Use --cookies-from-browser or --cookies for the authentication.",
            ),
            "ERROR: [Errno 1] Operation not permitted: '/Users/demo/Library/Containers/com.apple.Safari/Data/Library/Cookies/Cookies.binarycookies'",
            "ERROR: Cookies file must be Netscape formatted, not JSON. See  https://github.com/yt-dlp/yt-dlp/wiki/FAQ#how-do-i-pass-cookies-to-yt-dlp",
        ] {
            assert_eq!(
                classify_ytdlp_error(cookie_err, false, LoginMode::Browser)
                    .payload
                    .code,
                ErrorCode::CookieSourceError,
                "browser err={cookie_err}"
            );
            assert_eq!(
                classify_ytdlp_error(cookie_err, false, LoginMode::CookiesFile)
                    .payload
                    .code,
                ErrorCode::CookieSourceError,
                "file err={cookie_err}"
            );
            assert_ne!(
                classify_ytdlp_error(cookie_err, false, LoginMode::None)
                    .payload
                    .code,
                ErrorCode::CookieSourceError,
                "none mode must never report cookie_source_error: {cookie_err}"
            );
        }

        // Warning-only stderr on non-zero exit does not misclassify as login or cookie failure.
        assert_eq!(
            classify_ytdlp_error(
                "WARNING: [BiliBili] Subtitles are only available when logged in. Use --cookies-from-browser or --cookies for the authentication.",
                false,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::DownloaderFailed
        );

        assert_eq!(
            classify_ytdlp_error(
                "ERROR: Postprocessing: ffmpeg exited with code 1",
                true,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::MergeFailed
        );
        assert_eq!(
            classify_ytdlp_error(
                "ERROR: Invalid data found when processing input",
                true,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::MergeFailed
        );
        assert_eq!(
            classify_ytdlp_error(
                "ERROR: [download] Got error: HTTP Error 567: Unknown Status. Giving up after 10 retries",
                false,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::DownloaderFailed
        );
        assert_eq!(
            classify_ytdlp_error(
                "WARNING: ffmpeg check\nERROR: [download] Got error: HTTP Error 567: Unknown Status. Giving up after 10 retries",
                true,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::DownloaderFailed
        );
        assert_eq!(
            classify_ytdlp_error(
                "ERROR: Unable to download webpage: HTTP Error 502",
                false,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::DownloaderFailed
        );
        assert_eq!(
            classify_ytdlp_error(
                "ERROR: unable to download video data: HTTP Error 403: Forbidden",
                true,
                LoginMode::None
            )
            .payload
            .code,
            ErrorCode::DownloaderFailed
        );
    }

    #[test]
    fn computes_quality_and_login_notes() {
        let (q, note, code) =
            determine_actual_quality_and_note(Quality::P1080, Some(480), false, LoginMode::None);
        assert_eq!(q, "480P");
        assert!(note.unwrap().contains("login"));
        assert_eq!(code, Some(QualityNoteCode::BelowCeilingNoLogin));

        let (q_unavail, note_unavail, code_unavail) =
            determine_actual_quality_and_note(Quality::P1080, Some(720), false, LoginMode::Browser);
        assert_eq!(q_unavail, "720P");
        assert!(note_unavail.unwrap().contains("unavailable"));
        assert_eq!(code_unavail, Some(QualityNoteCode::BelowCeilingUnavailable));

        let (q_best, note_best, code_best) =
            determine_actual_quality_and_note(Quality::Best, Some(720), false, LoginMode::None);
        assert_eq!(q_best, "720P");
        assert!(note_best.unwrap().contains("without Bilibili login"));
        assert_eq!(code_best, Some(QualityNoteCode::BestWithoutLogin));

        let (q2, note2, code2) =
            determine_actual_quality_and_note(Quality::P1080, Some(1080), false, LoginMode::None);
        assert_eq!(q2, "1080P");
        assert!(note2.is_none());
        assert_eq!(code2, None);

        let (q3, note3, code3) =
            determine_actual_quality_and_note(Quality::Audio, None, true, LoginMode::None);
        assert_eq!(q3, "Audio");
        assert!(note3.is_none());
        assert_eq!(code3, None);
    }

    #[test]
    fn parses_ffmpeg_version_header() {
        assert_eq!(
            parse_ffmpeg_version(
                "ffmpeg version 9.1 Copyright (c) 2000-2026 the FFmpeg developers"
            ),
            Some("9.1".into())
        );
    }
}
