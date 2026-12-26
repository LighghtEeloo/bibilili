use crate::browsers::{yt_dlp_source, YtDlpSource};
use crate::model::{
    generate_hex_token, ApiError, ConfigPatch, ErrorCode, ErrorPayload, LoginConfig, LoginMode,
    LoginStatus, Readiness, ToolsStatus,
};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServiceConfig {
    pub cache_dir: String,
    #[serde(default)]
    pub login: LoginConfig,
    #[serde(default = "default_concurrency")]
    pub concurrency: u8,
}

fn default_concurrency() -> u8 {
    1
}

impl Default for ServiceConfig {
    fn default() -> Self {
        Self {
            cache_dir: default_cache_dir().to_string_lossy().into_owned(),
            login: LoginConfig::default(),
            concurrency: 1,
        }
    }
}

impl ServiceConfig {
    pub fn load(data_dir: &Path) -> Result<Self, ApiError> {
        let path = data_dir.join("config.json");
        if !path.exists() {
            return Ok(Self::default());
        }
        let raw = fs::read_to_string(&path)
            .map_err(|e| ApiError::internal(format!("failed to read config: {e}")))?;
        let mut cfg: Self = serde_json::from_str(&raw)
            .map_err(|e| ApiError::internal(format!("invalid persisted config: {e}")))?;
        if cfg.concurrency != 1 && cfg.concurrency != 2 {
            cfg.concurrency = 1;
        }
        if cfg.cache_dir.trim().is_empty() {
            cfg.cache_dir = default_cache_dir().to_string_lossy().into_owned();
        }
        Ok(cfg)
    }

    pub fn save(&self, data_dir: &Path) -> Result<(), ApiError> {
        ensure_data_dir(data_dir)?;
        let path = data_dir.join("config.json");
        let bytes = serde_json::to_vec_pretty(self)
            .map_err(|e| ApiError::internal(format!("failed to serialize config: {e}")))?;
        crate::storage::atomic_write_bytes(&path, &bytes)
            .map_err(|e| ApiError::internal(format!("failed to persist config: {e}")))
    }

    pub fn apply_patch(&mut self, patch: ConfigPatch) -> Result<(), ApiError> {
        if let Some(concurrency) = patch.concurrency {
            if concurrency != 1 && concurrency != 2 {
                return Err(ApiError::invalid_request("concurrency must be 1 or 2"));
            }
            self.concurrency = concurrency;
        }

        if let Some(raw_dir) = patch.cache_dir {
            let expanded = resolve_safe_absolute_path(
                raw_dir.trim(),
                "invalid cacheDir",
                "cacheDir must be an absolute path",
            )
            .map_err(ApiError::invalid_request)?;
            self.cache_dir = expanded.to_string_lossy().into_owned();
        }

        if let Some(login) = patch.login {
            let normalized = normalize_and_validate_login(login)?;
            self.login = normalized;
        }

        Ok(())
    }

    pub fn cache_dir_path(&self) -> PathBuf {
        PathBuf::from(&self.cache_dir)
    }
}

pub fn default_cache_dir() -> PathBuf {
    let sub = if cfg!(target_os = "macos") {
        "Movies"
    } else {
        "Videos"
    };
    match home_dir() {
        Some(home) => home.join(sub).join("Bibilili"),
        None => PathBuf::from("Bibilili"),
    }
}

#[cfg(any(target_os = "macos", target_os = "windows"))]
pub(crate) fn platform_app_dir() -> Result<PathBuf, &'static str> {
    #[cfg(target_os = "macos")]
    {
        home_dir()
            .map(|home| {
                home.join("Library")
                    .join("Application Support")
                    .join("BibililiCache")
            })
            .ok_or("HOME is not set")
    }

    #[cfg(target_os = "windows")]
    {
        std::env::var("LOCALAPPDATA")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .map(PathBuf::from)
            .or_else(|| home_dir().map(|h| h.join("AppData").join("Local")))
            .map(|base| base.join("BibililiCache"))
            .ok_or("LOCALAPPDATA and USERPROFILE are not set")
    }
}

pub fn default_data_dir() -> PathBuf {
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    {
        if let Ok(dir) = platform_app_dir() {
            return dir;
        }
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        if let Ok(xdg) = std::env::var("XDG_DATA_HOME") {
            if !xdg.trim().is_empty() {
                return PathBuf::from(xdg).join("bibilili-cache");
            }
        }
        if let Some(home) = home_dir() {
            return home.join(".local").join("share").join("bibilili-cache");
        }
    }

    PathBuf::from(".bibilili-cache")
}

pub(crate) fn home_dir() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        std::env::var_os("USERPROFILE").map(PathBuf::from)
    }
    #[cfg(not(target_os = "windows"))]
    {
        std::env::var_os("HOME").map(PathBuf::from)
    }
}

fn expand_tilde(path: &str) -> PathBuf {
    if let Some(rest) = path.strip_prefix("~/") {
        if let Some(home) = home_dir() {
            return home.join(rest);
        }
    } else if path == "~" {
        if let Some(home) = home_dir() {
            return home;
        }
    }
    PathBuf::from(path)
}

pub fn ensure_data_dir(data_dir: &Path) -> Result<(), ApiError> {
    fs::create_dir_all(data_dir)
        .map_err(|e| ApiError::internal(format!("failed to create data dir: {e}")))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(data_dir, fs::Permissions::from_mode(0o700));
    }
    Ok(())
}

/// Loads the per-install pairing token from `<data_dir>/token` or creates a new one
/// with restrictive `0600` permissions on Unix.
pub fn load_or_create_token(data_dir: &Path) -> Result<String, ApiError> {
    ensure_data_dir(data_dir)?;
    let token_path = data_dir.join("token");

    if token_path.exists() {
        let existing = fs::read_to_string(&token_path)
            .map_err(|e| ApiError::internal(format!("failed to read token file: {e}")))?;
        let trimmed = existing.trim();
        if !trimmed.is_empty() {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let _ = fs::set_permissions(&token_path, fs::Permissions::from_mode(0o600));
            }
            return Ok(trimmed.to_string());
        }
    }

    let token = generate_hex_token(32)
        .map_err(|e| ApiError::internal(format!("failed to generate pairing token: {e}")))?;
    write_token_file(&token_path, &token)
        .map_err(|e| ApiError::internal(format!("failed to write token file: {e}")))?;
    Ok(token)
}

fn write_token_file(path: &Path, token: &str) -> std::io::Result<()> {
    use std::io::Write;
    let mut opts = fs::OpenOptions::new();
    opts.write(true).create(true).truncate(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.mode(0o600);
    }
    let mut file = opts.open(path)?;
    file.write_all(token.as_bytes())?;
    file.write_all(b"\n")?;
    file.sync_all()?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o600))?;
    }
    Ok(())
}

fn is_safe_arg_value(val: &str) -> bool {
    !val.is_empty()
        && !val.starts_with('-')
        && !val.contains('\0')
        && !val.contains('\n')
        && !val.contains('\r')
}

fn resolve_safe_absolute_path(
    raw: &str,
    unsafe_msg: &'static str,
    relative_msg: &'static str,
) -> Result<PathBuf, &'static str> {
    if !is_safe_arg_value(raw) {
        return Err(unsafe_msg);
    }
    let expanded = expand_tilde(raw);
    if !expanded.is_absolute() {
        return Err(relative_msg);
    }
    Ok(expanded)
}

fn cookie_error_payload(detail: impl Into<String>) -> ErrorPayload {
    ErrorPayload {
        code: ErrorCode::CookieSourceError,
        detail: Some(detail.into()),
    }
}

/// Validates and normalizes `LoginConfig` to reject unsafe downloader arguments.
pub fn normalize_and_validate_login(login: LoginConfig) -> Result<LoginConfig, ApiError> {
    let browser = login
        .browser
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let cookies_file = match login
        .cookies_file
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
    {
        Some(raw) => {
            let expanded = resolve_safe_absolute_path(
                &raw,
                "invalid cookies file path",
                "cookiesFile must be an absolute path",
            )
            .map_err(ApiError::cookie_source_error)?;
            Some(expanded.to_string_lossy().into_owned())
        }
        None => None,
    };

    if let Some(ref b) = browser {
        validate_browser_spec(b)?;
    }

    Ok(LoginConfig {
        mode: login.mode,
        browser,
        cookies_file,
    })
}

/// Validate the downloader argument independently of local installations and discovery.
pub fn validate_browser_spec(spec: &str) -> Result<(), ApiError> {
    if !is_safe_arg_value(spec) || spec.len() > 128 {
        return Err(ApiError::cookie_source_error("invalid browser specification"));
    }

    let (browser_name, profile) = match spec.split_once(':') {
        Some((b, p)) => (b, Some(p)),
        None => (spec, None),
    };

    let source = yt_dlp_source(browser_name).ok_or_else(|| {
        ApiError::cookie_source_error(format!("unsupported browser: {browser_name}"))
    })?;

    if let Some(p) = profile {
        if matches!(source, YtDlpSource::AutomaticOnly) {
            return Err(ApiError::cookie_source_error(format!(
                "{browser_name} does not support named profiles"
            )));
        }
        if p.is_empty()
            || p.starts_with('-')
            || p.contains("..")
            || !p.bytes().all(|b| {
                b.is_ascii_alphanumeric() || matches!(b, b' ' | b'.' | b'_' | b'@' | b'+' | b'-')
            })
        {
            return Err(ApiError::cookie_source_error("invalid browser profile name"));
        }
    }

    Ok(())
}

/// Evaluates runtime health of the configured login source without exposing cookies.
pub fn evaluate_login_status(login: &LoginConfig) -> LoginStatus {
    let error = match login.mode {
        LoginMode::None => None,
        LoginMode::Browser => match login.browser.as_deref() {
            None | Some("") => Some(cookie_error_payload(
                "browser profile is required when login mode is browser",
            )),
            Some(spec) => validate_browser_spec(spec).err().map(|e| e.payload),
        },
        LoginMode::CookiesFile => match login.cookies_file.as_deref() {
            None | Some("") => Some(cookie_error_payload("cookies file path is required")),
            Some(path_str) => match resolve_safe_absolute_path(
                path_str,
                "invalid cookies file path",
                "cookiesFile must be an absolute path",
            ) {
                Err(msg) => Some(cookie_error_payload(msg)),
                Ok(path) => match fs::metadata(&path) {
                    Ok(meta) if meta.is_file() => match fs::File::open(&path) {
                        Ok(_) => None,
                        Err(e) => Some(cookie_error_payload(format!(
                            "cookies file is not readable: {e}"
                        ))),
                    },
                    Ok(_) => Some(cookie_error_payload(
                        "cookies path must point to a regular file",
                    )),
                    Err(_) => Some(cookie_error_payload("cookies file not found")),
                },
            },
        },
    };

    LoginStatus {
        mode: login.mode,
        browser: login.browser.clone(),
        cookies_file: login.cookies_file.clone(),
        error,
    }
}

/// Checks whether `cache_dir` exists and is writable, or its parent exists so it can be created.
pub fn is_cache_dir_available(path: &Path) -> bool {
    if path.as_os_str().is_empty() {
        return false;
    }
    if path.exists() {
        match fs::metadata(path) {
            Ok(meta) => {
                meta.is_dir() && !meta.permissions().readonly() && fs::read_dir(path).is_ok()
            }
            Err(_) => false,
        }
    } else if let Some(parent) = path.parent() {
        match fs::metadata(parent) {
            Ok(meta) => meta.is_dir() && !meta.permissions().readonly(),
            Err(_) => false,
        }
    } else {
        false
    }
}

/// Ensures `cache_dir` exists and is writable, creating it only when its parent already exists.
pub fn ensure_cache_dir(path: &Path) -> Result<(), ApiError> {
    if path.exists() {
        let meta = fs::metadata(path)
            .map_err(|e| ApiError::cache_folder_unavailable(format!("cannot stat cache dir: {e}")))?;
        if !meta.is_dir() {
            return Err(ApiError::cache_folder_unavailable(
                "cacheDir path is not a directory",
            ));
        }
        if meta.permissions().readonly() {
            return Err(ApiError::cache_folder_unavailable(
                "cacheDir is not writable",
            ));
        }
        return Ok(());
    }

    let parent = path.parent().ok_or_else(|| {
        ApiError::cache_folder_unavailable("cacheDir has no valid parent directory")
    })?;
    if !parent.is_dir() {
        return Err(ApiError::cache_folder_unavailable(
            "cacheDir parent directory does not exist",
        ));
    }
    fs::create_dir(path)
        .map_err(|e| ApiError::cache_folder_unavailable(format!("failed to create cacheDir: {e}")))
}

pub fn compute_readiness(tools: &ToolsStatus, cache_dir_available: bool) -> Readiness {
    if !tools.downloader.available {
        Readiness::MissingDownloader
    } else if !tools.ffmpeg.available {
        Readiness::MissingFfmpeg
    } else if !cache_dir_available {
        Readiness::CacheFolderUnavailable
    } else {
        Readiness::Ready
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::ToolInfo;

    #[test]
    fn browser_validation_accepts_known_and_rejects_flags() {
        for id in [
            "brave", "chrome", "chromium", "edge", "firefox", "vivaldi", "whale",
        ] {
            assert!(validate_browser_spec(id).is_ok());
            assert!(validate_browser_spec(&format!("{id}:Profile 1")).is_ok());
        }
        assert!(validate_browser_spec("opera").is_ok());
        assert!(validate_browser_spec("safari").is_ok());
        assert!(validate_browser_spec("firefox:default-release").is_ok());

        for bad in [
            "arc",
            "dia:Default",
            "zen",
            "chrome-beta",
            "opera:Default",
            "chrome:/tmp/Arc/Default",
            r"firefox:C:\Profiles\work",
            "",
            "--exec",
            "chrome;rm -rf /",
            "unknownbrowser",
            "chrome:../etc",
            "chrome:-flag",
            "chrome:a/b",
        ] {
            assert_eq!(
                validate_browser_spec(bad).unwrap_err().payload.code,
                ErrorCode::CookieSourceError,
                "bad browser: {bad}"
            );
        }
    }

    #[test]
    fn saved_unsupported_profile_is_reported_without_switching_to_automatic() {
        let login = LoginConfig {
            mode: LoginMode::Browser,
            browser: Some("opera:Default".into()),
            cookies_file: None,
        };
        let status = evaluate_login_status(&login);
        assert_eq!(status.browser, login.browser);
        let error = status.error.unwrap();
        assert_eq!(error.code, ErrorCode::CookieSourceError);
        assert_eq!(
            error.detail.as_deref(),
            Some("opera does not support named profiles")
        );
    }

    #[test]
    fn readiness_precedence_matches_contract() {
        let ok_dl = ToolInfo {
            name: "yt-dlp".into(),
            available: true,
            version: Some("1.0".into()),
        };
        let miss_dl = ToolInfo {
            available: false,
            version: None,
            ..ok_dl.clone()
        };
        let ok_ff = ToolInfo {
            name: "ffmpeg".into(),
            available: true,
            version: Some("7.0".into()),
        };
        let miss_ff = ToolInfo {
            available: false,
            version: None,
            ..ok_ff.clone()
        };

        assert_eq!(
            compute_readiness(
                &ToolsStatus {
                    downloader: miss_dl,
                    ffmpeg: miss_ff.clone()
                },
                false
            ),
            Readiness::MissingDownloader
        );
        assert_eq!(
            compute_readiness(
                &ToolsStatus {
                    downloader: ok_dl.clone(),
                    ffmpeg: miss_ff
                },
                false
            ),
            Readiness::MissingFfmpeg
        );
        assert_eq!(
            compute_readiness(
                &ToolsStatus {
                    downloader: ok_dl.clone(),
                    ffmpeg: ok_ff.clone()
                },
                false
            ),
            Readiness::CacheFolderUnavailable
        );
        assert_eq!(
            compute_readiness(
                &ToolsStatus {
                    downloader: ok_dl,
                    ffmpeg: ok_ff
                },
                true
            ),
            Readiness::Ready
        );
    }

    #[test]
    fn token_is_persisted_and_mode_0600_on_unix() {
        let dir = std::env::temp_dir().join(format!(
            "bibilili-token-test-{}",
            crate::model::next_job_id()
        ));
        let t1 = load_or_create_token(&dir).unwrap();
        let t2 = load_or_create_token(&dir).unwrap();
        assert_eq!(t1, t2);
        assert_eq!(t1.len(), 64);

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(dir.join("token")).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o600);
        }

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn cookies_file_expands_tilde_and_rejects_relative_or_flags() {
        let relative = normalize_and_validate_login(LoginConfig {
            mode: LoginMode::CookiesFile,
            browser: None,
            cookies_file: Some("relative/cookies.txt".into()),
        });
        assert_eq!(relative.unwrap_err().payload.code, ErrorCode::CookieSourceError);

        let flag = normalize_and_validate_login(LoginConfig {
            mode: LoginMode::CookiesFile,
            browser: None,
            cookies_file: Some("-cookies.txt".into()),
        });
        assert_eq!(flag.unwrap_err().payload.code, ErrorCode::CookieSourceError);

        if let Some(home) = home_dir() {
            let expanded = normalize_and_validate_login(LoginConfig {
                mode: LoginMode::CookiesFile,
                browser: None,
                cookies_file: Some("~/cookies.txt".into()),
            })
            .unwrap();
            assert_eq!(
                expanded.cookies_file.as_deref(),
                Some(home.join("cookies.txt").to_string_lossy().as_ref())
            );
        }
    }
}
