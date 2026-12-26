use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

pub const SERVICE_VERSION: &str = env!("CARGO_PKG_VERSION");
pub const DEFAULT_PORT: u16 = 47123;
pub const RECORD_SCHEMA_VERSION: u32 = 1;

static JOB_SEQ: AtomicU64 = AtomicU64::new(1);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Readiness {
    MissingDownloader,
    MissingFfmpeg,
    CacheFolderUnavailable,
    Ready,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
pub enum Quality {
    #[serde(rename = "best")]
    #[default]
    Best,
    #[serde(rename = "1080p")]
    P1080,
    #[serde(rename = "720p")]
    P720,
    #[serde(rename = "480p")]
    P480,
    #[serde(rename = "audio")]
    Audio,
}

impl Quality {
    pub fn target_height(self) -> Option<u32> {
        match self {
            Self::P1080 => Some(1080),
            Self::P720 => Some(720),
            Self::P480 => Some(480),
            Self::Best | Self::Audio => None,
        }
    }

    pub fn display_label(self) -> &'static str {
        match self {
            Self::Best => "Best",
            Self::P1080 => "1080P",
            Self::P720 => "720P",
            Self::P480 => "480P",
            Self::Audio => "Audio",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Container {
    #[default]
    Auto,
    Mp4,
    Mkv,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Scope {
    #[default]
    CurrentPart,
    AllParts,
    Collection,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum JobState {
    Queued,
    Downloading,
    Merging,
    Completed,
    Failed,
}

impl JobState {
    pub fn is_active(self) -> bool {
        matches!(self, Self::Queued | Self::Downloading | Self::Merging)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum QualityNoteCode {
    BelowCeilingNoLogin,
    BelowCeilingUnavailable,
    BestWithoutLogin,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LoginMode {
    #[default]
    None,
    Browser,
    CookiesFile,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorCode {
    Unauthorized,
    MissingDownloader,
    MissingFfmpeg,
    CacheFolderUnavailable,
    InvalidRequest,
    InvalidWatchIdentity,
    CookieSourceError,
    LoginRequired,
    DownloaderFailed,
    MergeFailed,
    EntryNotFound,
    JobNotFound,
    FileActionFailed,
    InternalError,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ErrorPayload {
    pub code: ErrorCode,
    pub detail: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ErrorEnvelope {
    pub error: ErrorPayload,
}

#[derive(Debug, Clone)]
pub struct ApiError {
    pub status: u16,
    pub payload: ErrorPayload,
}

impl ApiError {
    pub fn new(status: u16, code: ErrorCode, detail: impl Into<Option<String>>) -> Self {
        Self {
            status,
            payload: ErrorPayload {
                code,
                detail: detail.into(),
            },
        }
    }

    pub fn unauthorized() -> Self {
        Self::new(401, ErrorCode::Unauthorized, None)
    }

    pub fn invalid_request(detail: impl Into<String>) -> Self {
        Self::new(400, ErrorCode::InvalidRequest, Some(detail.into()))
    }

    pub fn invalid_watch_identity(detail: impl Into<String>) -> Self {
        Self::new(400, ErrorCode::InvalidWatchIdentity, Some(detail.into()))
    }

    pub fn cookie_source_error(detail: impl Into<String>) -> Self {
        Self::new(400, ErrorCode::CookieSourceError, Some(detail.into()))
    }

    pub fn entry_not_found() -> Self {
        Self::new(404, ErrorCode::EntryNotFound, None)
    }

    pub fn job_not_found() -> Self {
        Self::new(404, ErrorCode::JobNotFound, None)
    }

    pub fn missing_downloader() -> Self {
        Self::new(503, ErrorCode::MissingDownloader, None)
    }

    pub fn missing_ffmpeg() -> Self {
        Self::new(503, ErrorCode::MissingFfmpeg, None)
    }

    pub fn cache_folder_unavailable(detail: impl Into<String>) -> Self {
        Self::new(503, ErrorCode::CacheFolderUnavailable, Some(detail.into()))
    }

    pub fn file_action_failed(detail: impl Into<String>) -> Self {
        Self::new(500, ErrorCode::FileActionFailed, Some(detail.into()))
    }

    pub fn internal(detail: impl Into<String>) -> Self {
        Self::new(500, ErrorCode::InternalError, Some(detail.into()))
    }

    pub fn envelope(&self) -> ErrorEnvelope {
        ErrorEnvelope {
            error: self.payload.clone(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum WatchKind {
    Archive,
    Bangumi,
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct WatchIdentity {
    pub watch_id: String,
    pub page: Option<u32>,
    pub kind: WatchKind,
}

fn normalize_archive_page(page: Option<u32>) -> Result<Option<u32>, ApiError> {
    match page {
        Some(0) => Err(ApiError::invalid_watch_identity("archive page must be >= 1")),
        Some(p) => Ok(Some(p)),
        None => Ok(Some(1)),
    }
}

impl WatchIdentity {
    /// Validates and normalizes a Bilibili watch identity.
    ///
    /// Accepts `BV[0-9A-Za-z]+`, `av[0-9]+`, or `(ep|ss|md)[0-9]+` (normalizing
    /// `av`/`ep`/`ss`/`md` prefixes to lowercase). Archive identities normalize
    /// omitted `page` to `Some(1)` and reject `Some(0)`. Bangumi identities
    /// require `page` to be `None`.
    pub fn parse(raw_id: &str, page: Option<u32>) -> Result<Self, ApiError> {
        if raw_id.is_empty() || raw_id.len() > 64 || !raw_id.is_ascii() {
            return Err(ApiError::invalid_watch_identity(
                "watchId must be a valid Bilibili BV, av, ep, ss, or md identifier",
            ));
        }

        if let Some(rest) = raw_id.strip_prefix("BV") {
            if rest.is_empty() || !rest.bytes().all(|b| b.is_ascii_alphanumeric()) {
                return Err(ApiError::invalid_watch_identity("invalid BV watchId"));
            }
            return Ok(Self {
                watch_id: raw_id.to_string(),
                page: normalize_archive_page(page)?,
                kind: WatchKind::Archive,
            });
        }

        if raw_id.len() < 3 {
            return Err(ApiError::invalid_watch_identity("invalid watchId"));
        }

        let (prefix, rest) = raw_id.split_at(2);
        let lower_prefix = prefix.to_ascii_lowercase();
        let digits_only = !rest.is_empty() && rest.bytes().all(|b| b.is_ascii_digit());
        if !digits_only {
            return Err(ApiError::invalid_watch_identity("invalid watchId"));
        }

        match lower_prefix.as_str() {
            "av" => Ok(Self {
                watch_id: format!("av{rest}"),
                page: normalize_archive_page(page)?,
                kind: WatchKind::Archive,
            }),
            "ep" | "ss" | "md" => {
                if page.is_some() {
                    return Err(ApiError::invalid_watch_identity(
                        "bangumi watchId must not specify a page",
                    ));
                }
                Ok(Self {
                    watch_id: format!("{lower_prefix}{rest}"),
                    page: None,
                    kind: WatchKind::Bangumi,
                })
            }
            _ => Err(ApiError::invalid_watch_identity("unsupported watchId prefix")),
        }
    }

    pub fn source_url(&self) -> String {
        match self.kind {
            WatchKind::Archive => match self.page {
                Some(p) if p > 1 => format!("https://www.bilibili.com/video/{}?p={p}", self.watch_id),
                _ => format!("https://www.bilibili.com/video/{}", self.watch_id),
            },
            WatchKind::Bangumi => {
                if self.watch_id.starts_with("md") {
                    format!("https://www.bilibili.com/bangumi/media/{}", self.watch_id)
                } else {
                    format!("https://www.bilibili.com/bangumi/play/{}", self.watch_id)
                }
            }
        }
    }

    pub fn download_url(&self) -> String {
        match (self.kind, self.page) {
            (WatchKind::Archive, Some(p)) => {
                format!("https://www.bilibili.com/video/{}?p={p}", self.watch_id)
            }
            _ => self.source_url(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolInfo {
    pub name: String,
    pub available: bool,
    pub version: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolsStatus {
    pub downloader: ToolInfo,
    pub ffmpeg: ToolInfo,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginConfig {
    #[serde(default)]
    pub mode: LoginMode,
    #[serde(default)]
    pub browser: Option<String>,
    #[serde(default)]
    pub cookies_file: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginStatus {
    pub mode: LoginMode,
    pub browser: Option<String>,
    pub cookies_file: Option<String>,
    pub error: Option<ErrorPayload>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatusResponse {
    pub service_version: String,
    pub readiness: Readiness,
    pub tools: ToolsStatus,
    pub cache_dir: String,
    pub cache_dir_available: bool,
    pub login: LoginStatus,
    pub concurrency: u8,
    pub active_jobs: usize,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigPatch {
    pub cache_dir: Option<String>,
    pub login: Option<LoginConfig>,
    pub concurrency: Option<u8>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateJobItem {
    pub watch_id: String,
    #[serde(default)]
    pub page: Option<u32>,
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub uploader: Option<String>,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateJobsRequest {
    pub items: Vec<CreateJobItem>,
    #[serde(default)]
    pub scope: Scope,
    #[serde(default)]
    pub quality: Quality,
    #[serde(default)]
    pub container: Container,
    #[serde(default = "default_true")]
    pub subtitles: bool,
    #[serde(default = "default_true")]
    pub cover: bool,
    #[serde(default)]
    pub recache: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JobRecord {
    pub id: String,
    pub watch_id: String,
    pub page: Option<u32>,
    pub title: String,
    pub uploader: Option<String>,
    pub scope: Scope,
    pub requested_quality: Quality,
    pub container: Container,
    pub subtitles: bool,
    pub cover: bool,
    pub state: JobState,
    pub progress: Option<f64>,
    pub speed: Option<String>,
    pub eta: Option<u64>,
    pub entry_id: Option<String>,
    pub actual_quality: Option<String>,
    pub quality_note: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub quality_note_code: Option<QualityNoteCode>,
    pub error: Option<ErrorPayload>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Companions {
    #[serde(default)]
    pub subtitles: Vec<String>,
    #[serde(default)]
    pub cover: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CacheRecord {
    pub schema_version: u32,
    pub watch_id: String,
    pub page: Option<u32>,
    pub title: String,
    pub uploader: Option<String>,
    pub source_url: String,
    pub requested_quality: Quality,
    pub actual_quality: String,
    pub quality_note: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub quality_note_code: Option<QualityNoteCode>,
    pub resolution: Option<String>,
    pub codecs: Option<String>,
    pub container: String,
    pub duration_seconds: Option<f64>,
    pub completed_at: String,
    pub service_version: String,
    pub downloader_version: Option<String>,
    #[serde(default)]
    pub companions: Companions,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CacheEntry {
    pub id: String,
    pub recognized: bool,
    pub watch_id: Option<String>,
    pub page: Option<u32>,
    pub title: String,
    pub uploader: Option<String>,
    pub source_url: Option<String>,
    pub requested_quality: Option<Quality>,
    pub actual_quality: Option<String>,
    pub quality_note: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub quality_note_code: Option<QualityNoteCode>,
    pub resolution: Option<String>,
    pub codecs: Option<String>,
    pub container: Option<String>,
    pub duration_seconds: Option<f64>,
    pub file_size_bytes: u64,
    pub completed_at: String,
    pub media_filename: String,
    pub record_filename: Option<String>,
    pub media_path: String,
    pub companions: Companions,
}

impl CacheEntry {
    /// Iterates over the media file, optional `.bibilili.json` record, and companion filenames.
    pub fn associated_filenames(&self) -> impl Iterator<Item = &str> {
        std::iter::once(self.media_filename.as_str())
            .chain(self.record_filename.as_deref())
            .chain(self.companions.subtitles.iter().map(String::as_str))
            .chain(self.companions.cover.as_deref())
    }
}

/// Generates a unique job ID matching `^[A-Za-z0-9._-]+$`.
pub fn next_job_id() -> String {
    let ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();
    let seq = JOB_SEQ.fetch_add(1, Ordering::Relaxed);
    format!("job-{ms}-{seq}")
}

/// Checks whether an API path ID (job ID or entry ID) uses only safe URL characters.
pub fn is_valid_id(id: &str) -> bool {
    !id.is_empty()
        && id != "."
        && id != ".."
        && id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'_' | b'-'))
}

/// Computes a deterministic, URL-safe entry ID (`^[0-9a-f]{64}$`) for a media filename.
pub fn entry_id_for_filename(media_filename: &str) -> String {
    sha256_hex(media_filename.as_bytes())
}

/// Returns the current UTC timestamp in RFC 3339 format (`YYYY-MM-DDTHH:MM:SSZ`).
pub fn now_rfc3339() -> String {
    system_time_to_rfc3339(SystemTime::now())
}

/// Formats a `SystemTime` as RFC 3339 UTC (`YYYY-MM-DDTHH:MM:SSZ`).
pub fn system_time_to_rfc3339(time: SystemTime) -> String {
    let secs = time
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let hour = rem / 3600;
    let minute = (rem % 3600) / 60;
    let second = rem % 60;

    // Howard Hinnant's civil-from-days conversion.
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + if m <= 2 { 1 } else { 0 };

    format!("{year:04}-{m:02}-{d:02}T{hour:02}:{minute:02}:{second:02}Z")
}

/// Constant-time equality check for authentication tokens.
pub fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

/// Generates a lowercase hex token of `num_bytes` random bytes.
pub fn generate_hex_token(num_bytes: usize) -> std::io::Result<String> {
    let mut bytes = vec![0u8; num_bytes];
    fill_random_bytes(&mut bytes)?;
    Ok(hex_encode(&bytes))
}

#[cfg(unix)]
fn fill_random_bytes(buf: &mut [u8]) -> std::io::Result<()> {
    use std::io::Read;
    let mut file = std::fs::File::open("/dev/urandom")?;
    file.read_exact(buf)
}

#[cfg(not(unix))]
fn fill_random_bytes(buf: &mut [u8]) -> std::io::Result<()> {
    use std::collections::hash_map::RandomState;
    use std::hash::{BuildHasher, Hasher};

    let mut offset = 0;
    let mut counter = 0u64;
    while offset < buf.len() {
        let mut seed = Vec::with_capacity(48);
        let state = RandomState::new();
        let mut hasher = state.build_hasher();
        hasher.write_u64(counter);
        seed.extend_from_slice(&hasher.finish().to_le_bytes());
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_nanos();
        seed.extend_from_slice(&nanos.to_le_bytes());
        seed.extend_from_slice(&std::process::id().to_le_bytes());
        seed.extend_from_slice(&counter.to_le_bytes());
        let digest = sha256_bytes(&seed);
        let take = (buf.len() - offset).min(digest.len());
        buf[offset..offset + take].copy_from_slice(&digest[..take]);
        offset += take;
        counter = counter.wrapping_add(1);
    }
    Ok(())
}

pub fn hex_encode(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        out.push(HEX[(b >> 4) as usize] as char);
        out.push(HEX[(b & 0x0f) as usize] as char);
    }
    out
}

/// Computes SHA-256 digest and returns lowercase hex string.
pub fn sha256_hex(data: &[u8]) -> String {
    hex_encode(&sha256_bytes(data))
}

/// Pure stdlib SHA-256 (FIPS 180-4) implementation.
pub fn sha256_bytes(data: &[u8]) -> [u8; 32] {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
        0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
        0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
        0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
        0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
        0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
        0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
        0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
        0xc67178f2,
    ];

    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
        0x5be0cd19,
    ];

    let bit_len = (data.len() as u64).wrapping_mul(8);
    let mut padded = Vec::with_capacity((data.len() + 9 + 63) & !63);
    padded.extend_from_slice(data);
    padded.push(0x80);
    while (padded.len() % 64) != 56 {
        padded.push(0);
    }
    padded.extend_from_slice(&bit_len.to_be_bytes());

    #[allow(clippy::chunks_exact_to_as_chunks)]
    for chunk in padded.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[i * 4],
                chunk[i * 4 + 1],
                chunk[i * 4 + 2],
                chunk[i * 4 + 3],
            ]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }

        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }

        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    let mut out = [0u8; 32];
    for (i, word) in h.iter().enumerate() {
        out[i * 4..i * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn watch_identity_accepts_valid_archive_and_bangumi() {
        let bv = WatchIdentity::parse("BV1xx411c7mD", None).unwrap();
        assert_eq!(bv.watch_id, "BV1xx411c7mD");
        assert_eq!(bv.page, Some(1));
        assert_eq!(bv.source_url(), "https://www.bilibili.com/video/BV1xx411c7mD");
        assert_eq!(
            bv.download_url(),
            "https://www.bilibili.com/video/BV1xx411c7mD?p=1"
        );

        let av = WatchIdentity::parse("AV170001", Some(3)).unwrap();
        assert_eq!(av.watch_id, "av170001");
        assert_eq!(av.page, Some(3));
        assert_eq!(av.source_url(), "https://www.bilibili.com/video/av170001?p=3");

        let ep = WatchIdentity::parse("EP12345", None).unwrap();
        assert_eq!(ep.watch_id, "ep12345");
        assert_eq!(ep.page, None);
        assert_eq!(
            ep.source_url(),
            "https://www.bilibili.com/bangumi/play/ep12345"
        );

        let ss = WatchIdentity::parse("ss678", None).unwrap();
        assert_eq!(ss.watch_id, "ss678");
        assert_eq!(ss.source_url(), "https://www.bilibili.com/bangumi/play/ss678");

        let md = WatchIdentity::parse("MD999", None).unwrap();
        assert_eq!(md.watch_id, "md999");
        assert_eq!(
            md.source_url(),
            "https://www.bilibili.com/bangumi/media/md999"
        );
    }

    #[test]
    fn watch_identity_rejects_urls_flags_and_invalid_pages() {
        for bad in [
            "",
            "https://www.bilibili.com/video/BV1xx411c7mD",
            "bv1xx411c7mD",
            "--exec=touch /tmp/pwn",
            "-o",
            "BV1xx/../../etc/passwd",
            "BV1xx?p=1",
            "av123abc",
            "ep",
            "ep123/4",
            "xyz123",
            " BV1xx411c7mD",
        ] {
            let err = WatchIdentity::parse(bad, None).unwrap_err();
            assert_eq!(err.payload.code, ErrorCode::InvalidWatchIdentity, "input: {bad}");
        }

        assert_eq!(
            WatchIdentity::parse("BV1xx411c7mD", Some(0)).unwrap_err().payload.code,
            ErrorCode::InvalidWatchIdentity
        );
        assert_eq!(
            WatchIdentity::parse("ep12345", Some(1)).unwrap_err().payload.code,
            ErrorCode::InvalidWatchIdentity
        );
    }

    #[test]
    fn sha256_matches_standard_vector() {
        assert_eq!(
            sha256_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn rfc3339_formats_epoch_and_known_date() {
        assert_eq!(system_time_to_rfc3339(UNIX_EPOCH), "1970-01-01T00:00:00Z");
        let ts = UNIX_EPOCH + std::time::Duration::from_secs(1_700_000_000);
        assert_eq!(system_time_to_rfc3339(ts), "2023-11-14T22:13:20Z");
    }

    #[test]
    fn quality_serializes_exact_enum_values() {
        assert_eq!(serde_json::to_string(&Quality::Best).unwrap(), "\"best\"");
        assert_eq!(serde_json::to_string(&Quality::P1080).unwrap(), "\"1080p\"");
        assert_eq!(serde_json::to_string(&Quality::P720).unwrap(), "\"720p\"");
        assert_eq!(serde_json::to_string(&Quality::P480).unwrap(), "\"480p\"");
        assert_eq!(serde_json::to_string(&Quality::Audio).unwrap(), "\"audio\"");
    }

    #[test]
    fn quality_note_code_serializes_and_defaults_backward_compatibly() {
        assert_eq!(
            serde_json::to_string(&QualityNoteCode::BelowCeilingNoLogin).unwrap(),
            "\"below_ceiling_no_login\""
        );
        assert_eq!(
            serde_json::to_string(&QualityNoteCode::BelowCeilingUnavailable).unwrap(),
            "\"below_ceiling_unavailable\""
        );
        assert_eq!(
            serde_json::to_string(&QualityNoteCode::BestWithoutLogin).unwrap(),
            "\"best_without_login\""
        );

        let legacy_record = r#"{
            "schemaVersion": 1,
            "watchId": "BV1xx411c7mD",
            "page": 1,
            "title": "Legacy",
            "uploader": null,
            "sourceUrl": "https://www.bilibili.com/video/BV1xx411c7mD",
            "requestedQuality": "best",
            "actualQuality": "720P",
            "qualityNote": "legacy note",
            "resolution": null,
            "codecs": null,
            "container": "mp4",
            "durationSeconds": null,
            "completedAt": "2026-12-19T10:00:00Z",
            "serviceVersion": "0.1.0",
            "downloaderVersion": null
        }"#;
        let parsed: CacheRecord = serde_json::from_str(legacy_record).unwrap();
        assert_eq!(parsed.quality_note_code, None);
        let reencoded = serde_json::to_value(&parsed).unwrap();
        assert!(reencoded.get("qualityNoteCode").is_none());

        let mut coded = parsed;
        coded.quality_note_code = Some(QualityNoteCode::BestWithoutLogin);
        let coded_json = serde_json::to_value(&coded).unwrap();
        assert_eq!(coded_json["qualityNoteCode"], "best_without_login");
    }
}
