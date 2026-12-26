use bibilili_cache::config::ServiceConfig;
use bibilili_cache::downloader::{
    determine_actual_quality_and_note, DownloadArtifact, DownloadProgress, DownloadRequest,
    DownloaderBackend, JobControl,
};
use bibilili_cache::http::handle_http_bytes;
use bibilili_cache::model::{next_job_id, ApiError, ErrorCode, JobState, Quality, ToolInfo};
use bibilili_cache::storage::{StagedFiles, StagedSubtitle};
use bibilili_cache::AppState;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Condvar, Mutex};
use std::thread;
use std::time::{Duration, Instant};

struct TempWorkspace {
    root: PathBuf,
    data_dir: PathBuf,
    cache_dir: PathBuf,
}

impl TempWorkspace {
    fn new(prefix: &str) -> Self {
        let root = std::env::temp_dir().join(format!("bibilili-int-{prefix}-{}", next_job_id()));
        let data_dir = root.join("data");
        let cache_dir = root.join("cache");
        fs::create_dir_all(&data_dir).unwrap();
        fs::create_dir_all(&cache_dir).unwrap();
        let cfg = ServiceConfig {
            cache_dir: cache_dir.to_string_lossy().into_owned(),
            ..ServiceConfig::default()
        };
        cfg.save(&data_dir).unwrap();
        Self {
            root,
            data_dir,
            cache_dir,
        }
    }
}

impl Drop for TempWorkspace {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.root);
    }
}

struct TestService {
    token: String,
    state: Arc<AppState>,
}

impl TestService {
    fn start(data_dir: PathBuf, backend: Arc<dyn DownloaderBackend>) -> Self {
        let state = AppState::initialize(data_dir, backend).unwrap();
        let token = state.token().to_string();
        Self { token, state }
    }

    fn request(
        &self,
        method: &str,
        path: &str,
        auth_header: Option<&str>,
        body: Option<&Value>,
    ) -> (u16, HashMap<String, String>, Value) {
        let body_bytes = body
            .map(|v| serde_json::to_vec(v).unwrap())
            .unwrap_or_default();

        let mut raw = format!(
            "{method} {path} HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: {}\r\nConnection: close\r\n",
            body_bytes.len()
        );
        if let Some(auth) = auth_header {
            raw.push_str(&format!("Authorization: {auth}\r\n"));
        }
        if !body_bytes.is_empty() {
            raw.push_str("Content-Type: application/json\r\n");
        }
        raw.push_str("\r\n");

        let mut req_bytes = raw.into_bytes();
        req_bytes.extend_from_slice(&body_bytes);

        let resp = handle_http_bytes(&req_bytes, &self.state);
        let text = String::from_utf8(resp).unwrap();
        let (head, body_str) = text.split_once("\r\n\r\n").unwrap();
        let mut lines = head.lines();
        let status_line = lines.next().unwrap();
        let status: u16 = status_line.split_whitespace().nth(1).unwrap().parse().unwrap();

        let mut headers = HashMap::new();
        for line in lines {
            if let Some((k, v)) = line.split_once(':') {
                headers.insert(k.trim().to_ascii_lowercase(), v.trim().to_string());
            }
        }
        let json: Value = serde_json::from_str(body_str).unwrap();
        (status, headers, json)
    }

    fn authed(&self, method: &str, path: &str, body: Option<&Value>) -> (u16, Value) {
        let auth = format!("Bearer {}", self.token);
        let (status, _, json) = self.request(method, path, Some(&auth), body);
        (status, json)
    }
}

impl Drop for TestService {
    fn drop(&mut self) {
        self.state.queue.shutdown();
    }
}

#[derive(Default)]
struct Gate {
    state: Mutex<bool>,
    cv: Condvar,
}

impl Gate {
    fn open(&self) {
        *self.state.lock().unwrap() = true;
        self.cv.notify_all();
    }

    fn wait_or_stop(&self, control: &JobControl) -> bool {
        let mut guard = self.state.lock().unwrap();
        while !*guard && !control.is_stopped() {
            let (g, _) = self
                .cv
                .wait_timeout(guard, Duration::from_millis(15))
                .unwrap();
            guard = g;
        }
        !control.is_stopped()
    }
}

struct FakeBackend {
    downloader_available: bool,
    ffmpeg_available: bool,
    gate: Option<Arc<Gate>>,
    fail_remaining: Mutex<usize>,
    started: AtomicUsize,
    active_now: AtomicUsize,
    max_active: AtomicUsize,
    saw_resumed_part: AtomicBool,
    returned_height: u32,
    media_ext: String,
    execution_order: Mutex<Vec<String>>,
}

impl FakeBackend {
    fn ready() -> Self {
        Self {
            downloader_available: true,
            ffmpeg_available: true,
            gate: None,
            fail_remaining: Mutex::new(0),
            started: AtomicUsize::new(0),
            active_now: AtomicUsize::new(0),
            max_active: AtomicUsize::new(0),
            saw_resumed_part: AtomicBool::new(false),
            returned_height: 1080,
            media_ext: "mp4".into(),
            execution_order: Mutex::new(Vec::new()),
        }
    }
}

impl DownloaderBackend for FakeBackend {
    fn probe_downloader(&self) -> ToolInfo {
        ToolInfo {
            name: "yt-dlp".into(),
            available: self.downloader_available,
            version: self.downloader_available.then(|| "2026.12.06".into()),
        }
    }

    fn probe_ffmpeg(&self) -> ToolInfo {
        ToolInfo {
            name: "ffmpeg".into(),
            available: self.ffmpeg_available,
            version: self.ffmpeg_available.then(|| "9.1".into()),
        }
    }

    fn download(
        &self,
        req: &DownloadRequest,
        control: &JobControl,
        on_progress: &mut dyn FnMut(DownloadProgress),
    ) -> Result<DownloadArtifact, ApiError> {
        let now = self.active_now.fetch_add(1, Ordering::SeqCst) + 1;
        self.max_active.fetch_max(now, Ordering::SeqCst);
        self.started.fetch_add(1, Ordering::SeqCst);
        self.execution_order
            .lock()
            .unwrap()
            .push(req.identity.watch_id.clone());

        let result = (|| {
            let part_path = req.staging_dir.join("media.mp4.part");
            if part_path.exists() {
                self.saw_resumed_part.store(true, Ordering::SeqCst);
            } else {
                fs::write(&part_path, b"partial-bytes").unwrap();
            }

            on_progress(DownloadProgress::Downloading {
                percent: Some(50.0),
                speed: Some("4.5MiB/s".into()),
                eta: Some(8),
            });

            if let Some(ref gate) = self.gate {
                if !gate.wait_or_stop(control) {
                    return Err(ApiError::new(
                        499,
                        ErrorCode::DownloaderFailed,
                        Some("stopped".into()),
                    ));
                }
            }

            let should_fail = {
                let mut rem = self.fail_remaining.lock().unwrap();
                if *rem > 0 {
                    *rem -= 1;
                    true
                } else {
                    false
                }
            };
            if should_fail {
                return Err(ApiError::new(
                    500,
                    ErrorCode::DownloaderFailed,
                    Some("simulated network error".into()),
                ));
            }

            on_progress(DownloadProgress::Merging);

            let media_path = req.staging_dir.join(format!("media.{}", self.media_ext));
            fs::write(&media_path, b"merged-media-payload").unwrap();

            let mut subtitles = Vec::new();
            if req.subtitles {
                let sub_path = req.staging_dir.join("media.zh-Hans.srt");
                fs::write(&sub_path, b"1\n00:00:00,000 --> 00:00:01,000\nHi\n").unwrap();
                subtitles.push(StagedSubtitle {
                    lang: "zh-Hans".into(),
                    ext: "srt".into(),
                    path: sub_path,
                });
            }

            let cover_path = if req.cover {
                let p = req.staging_dir.join("media.jpg");
                fs::write(&p, b"\xff\xd8\xff\xd9").unwrap();
                Some(p)
            } else {
                None
            };

            let is_audio = req.quality == Quality::Audio;
            let height = if is_audio {
                None
            } else {
                Some(self.returned_height)
            };
            let (actual_quality, quality_note, quality_note_code) =
                determine_actual_quality_and_note(req.quality, height, is_audio, req.login.mode);

            Ok(DownloadArtifact {
                staged: StagedFiles {
                    media_path,
                    media_ext: self.media_ext.clone(),
                    subtitles,
                    cover_path,
                },
                title: req.fallback_title.clone(),
                uploader: req.fallback_uploader.clone(),
                actual_quality,
                quality_note,
                quality_note_code,
                resolution: height.map(|h| format!("{}x{h}", h * 16 / 9)),
                codecs: Some("avc1 + mp4a".into()),
                container: self.media_ext.clone(),
                duration_seconds: Some(95.0),
                downloader_version: Some("2026.12.06".into()),
            })
        })();

        self.active_now.fetch_sub(1, Ordering::SeqCst);
        result
    }
}

fn wait_until<F: Fn() -> bool>(timeout: Duration, cond: F) {
    let deadline = Instant::now() + timeout;
    while Instant::now() < deadline {
        if cond() {
            return;
        }
        thread::sleep(Duration::from_millis(15));
    }
    panic!("condition not met within {timeout:?}");
}

#[test]
fn http_auth_and_no_cors_headers() {
    let ws = TempWorkspace::new("auth");
    let srv = TestService::start(ws.data_dir.clone(), Arc::new(FakeBackend::ready()));

    // Missing token -> 401 with exact error envelope and no CORS headers.
    let (status, headers, body) = srv.request("GET", "/api/v1/status", None, None);
    assert_eq!(status, 401);
    assert_eq!(
        body,
        json!({ "error": { "code": "unauthorized", "detail": null } })
    );
    assert!(!headers.contains_key("access-control-allow-origin"));

    // Wrong token -> 401.
    let (status, _, body) = srv.request(
        "GET",
        "/api/v1/browser-profiles",
        Some("Bearer wrong"),
        None,
    );
    assert_eq!(status, 401);
    assert_eq!(body["error"]["code"], "unauthorized");
    assert!(body.get("profiles").is_none());

    let (status, _, body) = srv.request("GET", "/api/v1/status", Some("Bearer wrong"), None);
    assert_eq!(status, 401);
    assert_eq!(body["error"]["code"], "unauthorized");

    // Path traversal rejected.
    let auth = format!("Bearer {}", srv.token);
    let (status, _, body) = srv.request("DELETE", "/api/v1/entries/..", Some(&auth), None);
    assert_eq!(status, 400);
    assert_eq!(body["error"]["code"], "invalid_request");

    // Valid token -> 200 with exact status payload and no CORS headers.
    let (status, headers, body) = srv.request("GET", "/api/v1/status", Some(&auth), None);
    assert_eq!(status, 200);
    assert!(!headers.contains_key("access-control-allow-origin"));
    assert_eq!(body["readiness"], "ready");
    assert_eq!(body["tools"]["downloader"]["name"], "yt-dlp");
    assert_eq!(body["tools"]["downloader"]["available"], true);
    assert_eq!(body["tools"]["ffmpeg"]["name"], "ffmpeg");
    assert_eq!(body["tools"]["ffmpeg"]["available"], true);
    assert_eq!(body["cacheDirAvailable"], true);
    assert_eq!(body["concurrency"], 1);
    assert_eq!(body["activeJobs"], 0);
    assert_eq!(body["login"]["mode"], "none");
}

#[test]
fn browser_capabilities_reject_invalid_changes_without_replacing_saved_login() {
    let ws = TempWorkspace::new("browser-login");
    let srv = TestService::start(ws.data_dir.clone(), Arc::new(FakeBackend::ready()));
    let save = |spec| {
        srv.authed(
            "PATCH",
            "/api/v1/config",
            Some(&json!({ "login": { "mode": "browser", "browser": spec } })),
        )
    };
    for spec in ["whale:Profile 1", "opera"] {
        let (status, body) = save(spec);
        assert_eq!(status, 200);
        assert_eq!(body["login"]["browser"], spec);
        assert!(body["login"]["error"].is_null());
    }
    for (spec, detail) in [
        ("opera:Default", "opera does not support named profiles"),
        ("arc", "unsupported browser: arc"),
    ] {
        let (status, body) = save(spec);
        assert_eq!(status, 400);
        assert_eq!(body["error"]["code"], "cookie_source_error");
        assert_eq!(body["error"]["detail"], detail);
        assert_eq!(srv.state.status().login.browser.as_deref(), Some("opera"));
        let saved = ServiceConfig::load(&ws.data_dir).unwrap();
        assert_eq!(saved.login.browser.as_deref(), Some("opera"));
    }
}

#[test]
fn http_config_patch_validation_and_persistence() {
    let ws = TempWorkspace::new("config");
    let cookies_path = ws.root.join("cookies.txt");
    fs::write(&cookies_path, b"# Netscape HTTP Cookie File\n").unwrap();

    let srv = TestService::start(ws.data_dir.clone(), Arc::new(FakeBackend::ready()));

    // Invalid concurrency rejected.
    let (status, body) = srv.authed("PATCH", "/api/v1/config", Some(&json!({ "concurrency": 3 })));
    assert_eq!(status, 400);
    assert_eq!(body["error"]["code"], "invalid_request");

    // Unsafe browser flag rejected.
    let (status, body) = srv.authed(
        "PATCH",
        "/api/v1/config",
        Some(&json!({ "login": { "mode": "browser", "browser": "--exec" } })),
    );
    assert_eq!(status, 400);
    assert_eq!(body["error"]["code"], "cookie_source_error");

    // Missing cookies file surfaces login.error cleanly.
    let missing_cookies = ws.root.join("missing.txt");
    let (status, body) = srv.authed(
        "PATCH",
        "/api/v1/config",
        Some(&json!({
            "concurrency": 2,
            "login": { "mode": "cookies_file", "cookiesFile": missing_cookies }
        })),
    );
    assert_eq!(status, 200);
    assert_eq!(body["concurrency"], 2);
    assert_eq!(body["login"]["error"]["code"], "cookie_source_error");

    // Valid cookies file clears login.error and persists across restart.
    let (status, body) = srv.authed(
        "PATCH",
        "/api/v1/config",
        Some(&json!({
            "login": { "mode": "cookies_file", "cookiesFile": cookies_path }
        })),
    );
    assert_eq!(status, 200);
    assert!(body["login"]["error"].is_null());

    drop(srv);

    let srv2 = TestService::start(ws.data_dir.clone(), Arc::new(FakeBackend::ready()));
    let (status, body) = srv2.authed("GET", "/api/v1/status", None);
    assert_eq!(status, 200);
    assert_eq!(body["concurrency"], 2);
    assert_eq!(body["login"]["mode"], "cookies_file");
    assert!(body["login"]["error"].is_null());
}

#[test]
fn http_jobs_validation_dedup_completion_entries_and_delete() {
    let ws = TempWorkspace::new("flow");
    let gate = Arc::new(Gate::default());
    let mut raw_backend = FakeBackend::ready();
    raw_backend.gate = Some(Arc::clone(&gate));
    raw_backend.returned_height = 720;
    let backend = Arc::new(raw_backend);
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    // Invalid watchId rejected with invalid_watch_identity.
    let (status, body) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "https://evil.example/video", "page": 1 }]
        })),
    );
    assert_eq!(status, 400);
    assert_eq!(body["error"]["code"], "invalid_watch_identity");

    // Enqueue with duplicate item inside same request + second call dedup.
    let (status, body1) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [
                { "watchId": "BV1xx411c7mD", "page": 1, "title": "中文标题:测试", "uploader": "UP主" },
                { "watchId": "BV1xx411c7mD", "page": null, "title": "Duplicate", "uploader": "UP主" }
            ],
            "scope": "current_part",
            "quality": "1080p",
            "container": "auto",
            "subtitles": true,
            "cover": true,
            "recache": false
        })),
    );
    assert_eq!(status, 200);
    let jobs1 = body1["jobs"].as_array().unwrap();
    assert_eq!(jobs1.len(), 2);
    assert_eq!(jobs1[0]["id"], jobs1[1]["id"]);
    let job_id = jobs1[0]["id"].as_str().unwrap().to_string();

    // Second POST with same (watchId, page, requestedQuality) returns existing active job.
    let (status, body2) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1xx411c7mD", "page": 1 }],
            "quality": "1080p"
        })),
    );
    assert_eq!(status, 200);
    assert_eq!(body2["jobs"][0]["id"], job_id);

    // Let job finish.
    gate.open();
    wait_until(Duration::from_secs(3), || {
        let (_, j) = srv.authed("GET", "/api/v1/jobs", None);
        j["jobs"][0]["state"] == "completed"
    });

    let (_, jobs_resp) = srv.authed("GET", "/api/v1/jobs", None);
    let done = &jobs_resp["jobs"][0];
    assert_eq!(done["actualQuality"], "720P");
    assert!(done["qualityNote"].as_str().unwrap().contains("login"));
    assert_eq!(done["qualityNoteCode"], "below_ceiling_no_login");
    let entry_id = done["entryId"].as_str().unwrap().to_string();

    // Canceling an already completed job returns 400 invalid_request.
    let (status, cancel_err) = srv.authed("POST", &format!("/api/v1/jobs/{job_id}/cancel"), None);
    assert_eq!(status, 400);
    assert_eq!(cancel_err["error"]["code"], "invalid_request");

    // Add a local-only media file and an orphan .bibilili.json to test scanner classification.
    fs::write(ws.cache_dir.join("local_only.mp4"), b"local").unwrap();
    fs::write(
        ws.cache_dir.join("orphan.bibilili.json"),
        b"{\"schemaVersion\":1}",
    )
    .unwrap();

    let (status, entries_resp) = srv.authed("GET", "/api/v1/entries", None);
    assert_eq!(status, 200);
    let entries = entries_resp["entries"].as_array().unwrap();
    assert_eq!(entries.len(), 2);

    let rec_entry = entries.iter().find(|e| e["id"] == entry_id).unwrap();
    assert_eq!(rec_entry["recognized"], true);
    assert_eq!(rec_entry["watchId"], "BV1xx411c7mD");
    assert_eq!(rec_entry["page"], 1);
    assert_eq!(rec_entry["actualQuality"], "720P");
    assert_eq!(rec_entry["qualityNoteCode"], "below_ceiling_no_login");
    assert_eq!(
        rec_entry["companions"]["subtitles"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    assert!(rec_entry["companions"]["cover"]
        .as_str()
        .unwrap()
        .ends_with(".cover.jpg"));

    let local_entry = entries.iter().find(|e| e["recognized"] == false).unwrap();
    assert!(local_entry["watchId"].is_null());
    assert!(local_entry.get("qualityNoteCode").is_none());
    assert_eq!(local_entry["title"], "local_only");

    // Unknown entry open/reveal returns 404 entry_not_found.
    let (status, open_err) = srv.authed("POST", "/api/v1/entries/unknown123/open", None);
    assert_eq!(status, 404);
    assert_eq!(open_err["error"]["code"], "entry_not_found");

    let (status, rev_err) = srv.authed("POST", "/api/v1/entries/unknown123/reveal", None);
    assert_eq!(status, 404);
    assert_eq!(rev_err["error"]["code"], "entry_not_found");

    // Delete recognized entry via API.
    let (status, del_resp) = srv.authed("DELETE", &format!("/api/v1/entries/{entry_id}"), None);
    assert_eq!(status, 200);
    assert_eq!(del_resp["deleted"], true);

    // Deleting again returns 404 entry_not_found.
    let (status, err_resp) = srv.authed("DELETE", &format!("/api/v1/entries/{entry_id}"), None);
    assert_eq!(status, 404);
    assert_eq!(err_resp["error"]["code"], "entry_not_found");
}

#[test]
fn queue_concurrency_one_vs_two() {
    let ws = TempWorkspace::new("conc");
    let gate = Arc::new(Gate::default());
    let mut raw_backend = FakeBackend::ready();
    raw_backend.gate = Some(Arc::clone(&gate));
    let backend = Arc::new(raw_backend);
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    // Enqueue 2 distinct jobs with concurrency = 1.
    let (status, _) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [
                { "watchId": "BV1aa1111111", "page": 1 },
                { "watchId": "BV1bb2222222", "page": 1 }
            ]
        })),
    );
    assert_eq!(status, 200);

    wait_until(Duration::from_secs(2), || {
        backend.started.load(Ordering::SeqCst) == 1
    });
    thread::sleep(Duration::from_millis(80));
    assert_eq!(backend.max_active.load(Ordering::SeqCst), 1);

    // Raise concurrency to 2 -> second worker wakes immediately and runs concurrently.
    let (status, _) = srv.authed("PATCH", "/api/v1/config", Some(&json!({ "concurrency": 2 })));
    assert_eq!(status, 200);

    wait_until(Duration::from_secs(2), || {
        backend.max_active.load(Ordering::SeqCst) == 2
    });
    gate.open();

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .all(|j| j["state"] == "completed")
    });
}

#[test]
fn queue_cancel_removes_job_and_staging_dir() {
    let ws = TempWorkspace::new("cancel");
    let gate = Arc::new(Gate::default());
    let mut raw_backend = FakeBackend::ready();
    raw_backend.gate = Some(Arc::clone(&gate));
    let backend = Arc::new(raw_backend);
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    let (_, created) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1cc3333333", "page": 1 }] })),
    );
    let job_id = created["jobs"][0]["id"].as_str().unwrap().to_string();
    let stage_dir = ws.cache_dir.join(".incoming").join(&job_id);

    wait_until(Duration::from_secs(2), || stage_dir.exists());

    let (status, resp) = srv.authed("POST", &format!("/api/v1/jobs/{job_id}/cancel"), None);
    assert_eq!(status, 200);
    assert_eq!(resp["canceled"], true);

    wait_until(Duration::from_secs(2), || !stage_dir.exists());
    let (_, list) = srv.authed("GET", "/api/v1/jobs", None);
    assert!(list["jobs"].as_array().unwrap().is_empty());
}

#[test]
fn queue_failure_keeps_staging_and_retry_resumes() {
    let ws = TempWorkspace::new("retry");
    let raw_backend = FakeBackend::ready();
    *raw_backend.fail_remaining.lock().unwrap() = 1;
    let backend = Arc::new(raw_backend);
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    let (_, created) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1dd4444444", "page": 1 }] })),
    );
    let job_id = created["jobs"][0]["id"].as_str().unwrap().to_string();
    let part_file = ws
        .cache_dir
        .join(".incoming")
        .join(&job_id)
        .join("media.mp4.part");

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "failed"
    });

    // Failed job does not auto-retry and keeps its staged `.part` file.
    assert!(part_file.exists());
    assert_eq!(backend.started.load(Ordering::SeqCst), 1);

    let (status, retried) = srv.authed("POST", &format!("/api/v1/jobs/{job_id}/retry"), None);
    assert_eq!(status, 200);
    assert!(matches!(
        retried["job"]["state"].as_str().unwrap(),
        "queued" | "downloading" | "merging" | "completed"
    ));

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });

    assert!(backend.saw_resumed_part.load(Ordering::SeqCst));

    // Retrying a completed job returns 400 invalid_request.
    let (status, err) = srv.authed("POST", &format!("/api/v1/jobs/{job_id}/retry"), None);
    assert_eq!(status, 400);
    assert_eq!(err["error"]["code"], "invalid_request");
}

#[test]
fn queue_restart_recovery_resumes_interrupted_and_keeps_failed() {
    let ws = TempWorkspace::new("recover");

    // Pre-populate jobs.json as if the service crashed mid-download.
    let stage1 = ws.cache_dir.join(".incoming").join("job-interrupted");
    fs::create_dir_all(&stage1).unwrap();
    fs::write(stage1.join("media.mp4.part"), b"partial-before-crash").unwrap();

    let jobs_json = json!([
        {
            "record": {
                "id": "job-interrupted",
                "watchId": "BV1ee5555555",
                "page": 1,
                "title": "Interrupted",
                "uploader": null,
                "scope": "current_part",
                "requestedQuality": "best",
                "container": "auto",
                "subtitles": false,
                "cover": false,
                "state": "downloading",
                "progress": 42.0,
                "speed": "2MiB/s",
                "eta": 10,
                "entryId": null,
                "actualQuality": null,
                "qualityNote": null,
                "error": null,
                "createdAt": "2026-12-19T00:00:01Z",
                "updatedAt": "2026-12-19T00:00:02Z"
            },
            "recache": false
        },
        {
            "record": {
                "id": "job-queued",
                "watchId": "BV1ff6666666",
                "page": 1,
                "title": "Queued",
                "uploader": null,
                "scope": "current_part",
                "requestedQuality": "best",
                "container": "auto",
                "subtitles": false,
                "cover": false,
                "state": "queued",
                "progress": null,
                "speed": null,
                "eta": null,
                "entryId": null,
                "actualQuality": null,
                "qualityNote": null,
                "error": null,
                "createdAt": "2026-12-19T00:00:03Z",
                "updatedAt": "2026-12-19T00:00:03Z"
            },
            "recache": false
        },
        {
            "record": {
                "id": "job-failed",
                "watchId": "BV1gg7777777",
                "page": 1,
                "title": "Already Failed",
                "uploader": null,
                "scope": "current_part",
                "requestedQuality": "best",
                "container": "auto",
                "subtitles": false,
                "cover": false,
                "state": "failed",
                "progress": 10.0,
                "speed": null,
                "eta": null,
                "entryId": null,
                "actualQuality": null,
                "qualityNote": null,
                "error": { "code": "downloader_failed", "detail": "boom" },
                "createdAt": "2026-12-19T00:00:00Z",
                "updatedAt": "2026-12-19T00:00:01Z"
            },
            "recache": false
        }
    ]);
    fs::write(
        ws.data_dir.join("jobs.json"),
        serde_json::to_vec_pretty(&jobs_json).unwrap(),
    )
    .unwrap();

    let backend = Arc::new(FakeBackend::ready());
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        let jobs = r["jobs"].as_array().unwrap();
        let completed = jobs.iter().filter(|j| j["state"] == "completed").count();
        completed == 2
    });

    // Executed in FIFO order: interrupted first, then queued; failed was NOT auto-retried.
    assert_eq!(
        *backend.execution_order.lock().unwrap(),
        vec!["BV1ee5555555".to_string(), "BV1ff6666666".to_string()]
    );
    assert!(backend.saw_resumed_part.load(Ordering::SeqCst));

    let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
    let jobs = r["jobs"].as_array().unwrap();
    let failed = jobs.iter().find(|j| j["id"] == "job-failed").unwrap();
    assert_eq!(failed["state"], "failed");
    let recovered = jobs.iter().find(|j| j["id"] == "job-interrupted").unwrap();
    assert_eq!(recovered["progress"], 100.0);
}

#[test]
fn queue_retry_clears_stale_completed_progress() {
    struct FailOnceAfterMergingBackend {
        attempts: AtomicUsize,
        gate: Arc<Gate>,
    }

    impl DownloaderBackend for FailOnceAfterMergingBackend {
        fn probe_downloader(&self) -> ToolInfo {
            ToolInfo {
                name: "yt-dlp".into(),
                available: true,
                version: Some("2026.12.06".into()),
            }
        }

        fn probe_ffmpeg(&self) -> ToolInfo {
            ToolInfo {
                name: "ffmpeg".into(),
                available: true,
                version: Some("9.1".into()),
            }
        }

        fn download(
            &self,
            req: &DownloadRequest,
            control: &JobControl,
            on_progress: &mut dyn FnMut(DownloadProgress),
        ) -> Result<DownloadArtifact, ApiError> {
            let attempt = self.attempts.fetch_add(1, Ordering::SeqCst);
            if attempt == 0 {
                on_progress(DownloadProgress::Merging);
                return Err(ApiError::new(
                    500,
                    ErrorCode::DownloaderFailed,
                    Some("ERROR: unable to download video data: HTTP Error 403: Forbidden".into()),
                ));
            }
            if !self.gate.wait_or_stop(control) {
                return Err(ApiError::new(499, ErrorCode::DownloaderFailed, Some("stopped".into())));
            }
            let media_path = req.staging_dir.join("media.mp4");
            fs::write(&media_path, b"ok").unwrap();
            Ok(DownloadArtifact {
                staged: StagedFiles {
                    media_path,
                    media_ext: "mp4".into(),
                    subtitles: Vec::new(),
                    cover_path: None,
                },
                title: req.fallback_title.clone(),
                uploader: req.fallback_uploader.clone(),
                actual_quality: "1080P".into(),
                quality_note: None,
                quality_note_code: None,
                resolution: Some("1920x1080".into()),
                codecs: Some("avc1 + mp4a".into()),
                container: "mp4".into(),
                duration_seconds: Some(10.0),
                downloader_version: Some("2026.12.06".into()),
            })
        }
    }

    let ws = TempWorkspace::new("retry-progress");
    let gate = Arc::new(Gate::default());
    let backend = Arc::new(FailOnceAfterMergingBackend {
        attempts: AtomicUsize::new(0),
        gate: Arc::clone(&gate),
    });
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    let (_, created) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1mm1111111", "page": 1 }] })),
    );
    let job_id = created["jobs"][0]["id"].as_str().unwrap().to_string();

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "failed"
    });
    let (_, failed_list) = srv.authed("GET", "/api/v1/jobs", None);
    assert_eq!(failed_list["jobs"][0]["progress"], 100.0);

    let (status, retried) = srv.authed("POST", &format!("/api/v1/jobs/{job_id}/retry"), None);
    assert_eq!(status, 200);
    assert!(
        retried["job"]["progress"].is_null(),
        "retry should clear stale 100% progress, got: {}",
        retried["job"]["progress"]
    );

    gate.open();
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });
}

#[test]
fn queue_restart_recovery_preserves_partial_and_clears_completed_progress() {
    let ws = TempWorkspace::new("recover-progress");
    let jobs_json = json!([
        {
            "record": {
                "id": "job-partial",
                "watchId": "BV1nn2222222",
                "page": 1,
                "title": "Partial",
                "uploader": null,
                "scope": "current_part",
                "requestedQuality": "best",
                "container": "auto",
                "subtitles": false,
                "cover": false,
                "state": "downloading",
                "progress": 42.0,
                "speed": "2MiB/s",
                "eta": 10,
                "entryId": null,
                "actualQuality": null,
                "qualityNote": null,
                "error": null,
                "createdAt": "2026-12-19T00:00:01Z",
                "updatedAt": "2026-12-19T00:00:02Z"
            },
            "recache": false
        },
        {
            "record": {
                "id": "job-stale-100",
                "watchId": "BV1pp3333333",
                "page": 1,
                "title": "Stale 100",
                "uploader": null,
                "scope": "current_part",
                "requestedQuality": "best",
                "container": "auto",
                "subtitles": false,
                "cover": false,
                "state": "merging",
                "progress": 100.0,
                "speed": null,
                "eta": 0,
                "entryId": null,
                "actualQuality": null,
                "qualityNote": null,
                "error": null,
                "createdAt": "2026-12-19T00:00:03Z",
                "updatedAt": "2026-12-19T00:00:04Z"
            },
            "recache": false
        }
    ]);
    fs::write(
        ws.data_dir.join("jobs.json"),
        serde_json::to_vec_pretty(&jobs_json).unwrap(),
    )
    .unwrap();

    struct WaitBeforeProgressBackend {
        gate: Arc<Gate>,
    }

    impl DownloaderBackend for WaitBeforeProgressBackend {
        fn probe_downloader(&self) -> ToolInfo {
            ToolInfo {
                name: "yt-dlp".into(),
                available: true,
                version: Some("2026.12.06".into()),
            }
        }

        fn probe_ffmpeg(&self) -> ToolInfo {
            ToolInfo {
                name: "ffmpeg".into(),
                available: true,
                version: Some("9.1".into()),
            }
        }

        fn download(
            &self,
            req: &DownloadRequest,
            control: &JobControl,
            _on_progress: &mut dyn FnMut(DownloadProgress),
        ) -> Result<DownloadArtifact, ApiError> {
            if !self.gate.wait_or_stop(control) {
                return Err(ApiError::new(
                    499,
                    ErrorCode::DownloaderFailed,
                    Some("stopped".into()),
                ));
            }
            let media_path = req.staging_dir.join("media.mp4");
            fs::write(&media_path, b"ok").unwrap();
            Ok(DownloadArtifact {
                staged: StagedFiles {
                    media_path,
                    media_ext: "mp4".into(),
                    subtitles: Vec::new(),
                    cover_path: None,
                },
                title: req.fallback_title.clone(),
                uploader: req.fallback_uploader.clone(),
                actual_quality: "1080P".into(),
                quality_note: None,
                quality_note_code: None,
                resolution: Some("1920x1080".into()),
                codecs: Some("avc1 + mp4a".into()),
                container: "mp4".into(),
                duration_seconds: Some(10.0),
                downloader_version: Some("2026.12.06".into()),
            })
        }
    }

    let gate = Arc::new(Gate::default());
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::new(WaitBeforeProgressBackend {
            gate: Arc::clone(&gate),
        }),
    );

    let (_, list) = srv.authed("GET", "/api/v1/jobs", None);
    let jobs = list["jobs"].as_array().unwrap();
    let partial = jobs.iter().find(|j| j["id"] == "job-partial").unwrap();
    let stale = jobs.iter().find(|j| j["id"] == "job-stale-100").unwrap();
    assert_eq!(partial["progress"], 42.0);
    assert!(stale["progress"].is_null());

    gate.open();
}

#[test]
fn recache_replaces_only_after_success_and_temp_clear_skips_active() {
    let ws = TempWorkspace::new("recache");

    // Step 1: initial 720P mp4 download.
    let mut b1 = FakeBackend::ready();
    b1.returned_height = 720;
    let srv1 = TestService::start(ws.data_dir.clone(), Arc::new(b1));
    srv1.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1hh8888888", "page": 1, "title": "Recache Demo" }],
            "quality": "720p"
        })),
    );
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv1.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });
    let (_, initial_entries) = srv1.authed("GET", "/api/v1/entries", None);
    let old_filename = initial_entries["entries"][0]["mediaFilename"]
        .as_str()
        .unwrap()
        .to_string();
    assert!(old_filename.contains("[720P].mp4"));
    drop(srv1);

    // Step 2: gated 1080P mkv recache + stale temp directory.
    let stale_temp = ws.cache_dir.join(".incoming").join("job-stale-temp");
    fs::create_dir_all(&stale_temp).unwrap();
    fs::write(stale_temp.join("junk"), b"x").unwrap();

    let gate = Arc::new(Gate::default());
    let mut b2 = FakeBackend::ready();
    b2.returned_height = 1080;
    b2.media_ext = "mkv".into();
    b2.gate = Some(Arc::clone(&gate));
    let b2 = Arc::new(b2);
    let srv2 = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&b2) as Arc<dyn DownloaderBackend>,
    );

    let (_, created) = srv2.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1hh8888888", "page": 1, "title": "Recache Demo" }],
            "quality": "1080p",
            "container": "mkv",
            "recache": true
        })),
    );
    let recache_job_id = created["jobs"][0]["id"].as_str().unwrap().to_string();

    wait_until(Duration::from_secs(2), || {
        b2.started.load(Ordering::SeqCst) == 1
    });

    // While re-caching, the old 720P entry MUST remain available.
    let (_, mid_entries) = srv2.authed("GET", "/api/v1/entries", None);
    assert_eq!(mid_entries["entries"].as_array().unwrap().len(), 1);
    assert_eq!(mid_entries["entries"][0]["mediaFilename"], old_filename);

    // Clear temp removes only the stale dir, preserving active recache staging dir.
    let (status, temp_resp) = srv2.authed("POST", "/api/v1/temp/clear", None);
    assert_eq!(status, 200);
    assert_eq!(temp_resp["removedCount"], 1);
    assert!(!stale_temp.exists());
    assert!(ws.cache_dir.join(".incoming").join(&recache_job_id).exists());

    // Release recache job -> new 1080P mkv replaces old 720P mp4 atomically.
    gate.open();
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv2.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|j| j["id"] == recache_job_id && j["state"] == "completed")
    });

    let (_, final_entries) = srv2.authed("GET", "/api/v1/entries", None);
    let list = final_entries["entries"].as_array().unwrap();
    assert_eq!(list.len(), 1);
    assert!(list[0]["mediaFilename"]
        .as_str()
        .unwrap()
        .contains("[1080P].mkv"));
    assert!(!ws.cache_dir.join(&old_filename).exists());
}

#[test]
fn readiness_missing_tools_and_unavailable_folder_block_jobs() {
    let ws = TempWorkspace::new("readiness");

    let mut no_dl = FakeBackend::ready();
    no_dl.downloader_available = false;
    let srv1 = TestService::start(ws.data_dir.clone(), Arc::new(no_dl));
    let (_, st) = srv1.authed("GET", "/api/v1/status", None);
    assert_eq!(st["readiness"], "missing_downloader");
    let (status, err) = srv1.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1xx411c7mD" }] })),
    );
    assert_eq!(status, 503);
    assert_eq!(err["error"]["code"], "missing_downloader");
    drop(srv1);

    let mut no_ff = FakeBackend::ready();
    no_ff.ffmpeg_available = false;
    let srv2 = TestService::start(ws.data_dir.clone(), Arc::new(no_ff));
    let (_, st) = srv2.authed("GET", "/api/v1/status", None);
    assert_eq!(st["readiness"], "missing_ffmpeg");
    let (status, err) = srv2.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1xx411c7mD" }] })),
    );
    assert_eq!(status, 503);
    assert_eq!(err["error"]["code"], "missing_ffmpeg");
    drop(srv2);

    let srv3 = TestService::start(ws.data_dir.clone(), Arc::new(FakeBackend::ready()));
    let missing_dir = Path::new("/nonexistent-bibilili-volume-9999/Bibilili");
    let (_, st) = srv3.authed(
        "PATCH",
        "/api/v1/config",
        Some(&json!({ "cacheDir": missing_dir })),
    );
    assert_eq!(st["readiness"], "cache_folder_unavailable");
    assert_eq!(st["cacheDirAvailable"], false);
    let (status, err) = srv3.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1xx411c7mD" }] })),
    );
    assert_eq!(status, 503);
    assert_eq!(err["error"]["code"], "cache_folder_unavailable");
}

#[cfg(unix)]
#[test]
fn job_control_kills_real_child_process() {
    use std::process::{Command, Stdio};
    let control = JobControl::new();
    let child = Command::new("sleep")
        .arg("30")
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .unwrap();
    assert!(control.attach_child(child));
    let started = Instant::now();
    control.cancel();
    let status = control.take_child().unwrap().wait().unwrap();
    assert!(!status.success());
    assert!(started.elapsed() < Duration::from_secs(5));
}

#[test]
fn queue_graceful_shutdown_retains_staging_and_resumes_on_restart() {
    let ws = TempWorkspace::new("shutdown-resume");
    let gate = Arc::new(Gate::default());
    let mut b1 = FakeBackend::ready();
    b1.gate = Some(Arc::clone(&gate));
    let b1 = Arc::new(b1);
    let srv1 = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&b1) as Arc<dyn DownloaderBackend>,
    );

    let (_, created) = srv1.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1kk9999999", "page": 1, "title": "Shutdown Resume" }]
        })),
    );
    let job_id = created["jobs"][0]["id"].as_str().unwrap().to_string();
    let part_file = ws
        .cache_dir
        .join(".incoming")
        .join(&job_id)
        .join("media.mp4.part");

    wait_until(Duration::from_secs(2), || part_file.exists());

    // Drop triggers graceful JobQueue::shutdown() while the job is actively downloading.
    drop(srv1);

    // Partial staged data and persisted active job MUST survive clean shutdown.
    assert!(part_file.exists());
    let persisted: Value =
        serde_json::from_str(&fs::read_to_string(ws.data_dir.join("jobs.json")).unwrap()).unwrap();
    assert_eq!(persisted[0]["record"]["id"], job_id);
    assert_eq!(persisted[0]["record"]["state"], "downloading");

    // Restart with a fresh service instance: job resumes from retained `.part` and completes.
    let b2 = Arc::new(FakeBackend::ready());
    let srv2 = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&b2) as Arc<dyn DownloaderBackend>,
    );

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv2.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|j| j["id"] == job_id && j["state"] == "completed")
    });

    assert!(b2.saw_resumed_part.load(Ordering::SeqCst));
    let (_, entries) = srv2.authed("GET", "/api/v1/entries", None);
    assert_eq!(entries["entries"].as_array().unwrap().len(), 1);
}

#[test]
fn queue_remove_finished_jobs_and_rejects_active_or_invalid() {
    let ws = TempWorkspace::new("remove");
    let gate = Arc::new(Gate::default());
    let mut raw_backend = FakeBackend::ready();
    raw_backend.fail_remaining = Mutex::new(1);
    raw_backend.gate = Some(Arc::clone(&gate));
    let backend = Arc::new(raw_backend);
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    // Invalid path traversal and unknown IDs are rejected.
    let (status, err) = srv.authed("DELETE", "/api/v1/jobs/..", None);
    assert_eq!(status, 400);
    assert_eq!(err["error"]["code"], "invalid_request");

    let (status, err) = srv.authed("DELETE", "/api/v1/jobs/.", None);
    assert_eq!(status, 404);
    assert_eq!(err["error"]["code"], "job_not_found");

    let (status, err) = srv.authed("DELETE", "/api/v1/jobs/does-not-exist", None);
    assert_eq!(status, 404);
    assert_eq!(err["error"]["code"], "job_not_found");

    // Create a failing job and wait until it fails while holding its staging dir.
    let (_, created_failed) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1aa1111112", "page": 1 }] })),
    );
    let failed_id = created_failed["jobs"][0]["id"].as_str().unwrap().to_string();
    let failed_stage = ws.cache_dir.join(".incoming").join(&failed_id);
    gate.open();
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|j| j["id"] == failed_id && j["state"] == "failed")
    });
    assert!(failed_stage.exists());

    // Remove failed job -> record gone and staging dir removed.
    let (status, resp) = srv.authed("DELETE", &format!("/api/v1/jobs/{failed_id}"), None);
    assert_eq!(status, 200);
    assert_eq!(resp, json!({ "removed": true }));
    assert!(!failed_stage.exists());
    let (_, list) = srv.authed("GET", "/api/v1/jobs", None);
    assert!(list["jobs"].as_array().unwrap().is_empty());

    // Reset gate so next job stays active and test active removal rejection.
    let ws2 = TempWorkspace::new("remove-active");
    let gate2 = Arc::new(Gate::default());
    let mut b2 = FakeBackend::ready();
    b2.gate = Some(Arc::clone(&gate2));
    let srv2 = TestService::start(ws2.data_dir.clone(), Arc::new(b2));

    let (_, created_active) = srv2.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1bb2222223", "page": 1 }] })),
    );
    let active_id = created_active["jobs"][0]["id"].as_str().unwrap().to_string();
    let (status, err) = srv2.authed("DELETE", &format!("/api/v1/jobs/{active_id}"), None);
    assert_eq!(status, 400);
    assert_eq!(err["error"]["code"], "invalid_request");
    assert_eq!(
        err["error"]["detail"],
        "active jobs must be canceled before removal"
    );

    // Let active job complete and verify removing it keeps media and record files intact.
    gate2.open();
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv2.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });
    let (_, entries_before) = srv2.authed("GET", "/api/v1/entries", None);
    let entry = &entries_before["entries"][0];
    let media_filename = entry["mediaFilename"].as_str().unwrap().to_string();
    let record_filename = entry["recordFilename"].as_str().unwrap().to_string();
    assert!(entry.get("qualityNoteCode").is_none());

    let (status, resp) = srv2.authed("DELETE", &format!("/api/v1/jobs/{active_id}"), None);
    assert_eq!(status, 200);
    assert_eq!(resp, json!({ "removed": true }));
    let (_, list2) = srv2.authed("GET", "/api/v1/jobs", None);
    assert!(list2["jobs"].as_array().unwrap().is_empty());
    assert!(ws2.cache_dir.join(&media_filename).exists());
    assert!(ws2.cache_dir.join(&record_filename).exists());
    let (_, entries_after) = srv2.authed("GET", "/api/v1/entries", None);
    assert_eq!(entries_after["entries"].as_array().unwrap().len(), 1);
}

#[test]
fn queue_clear_finished_keeps_active_and_completed_files() {
    let ws = TempWorkspace::new("clear-finished");

    // First create one completed job and one failed job.
    let mut b1 = FakeBackend::ready();
    b1.fail_remaining = Mutex::new(0);
    let srv1 = TestService::start(ws.data_dir.clone(), Arc::new(b1));
    let (_, completed_resp) = srv1.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1cc3333334", "page": 1 }] })),
    );
    let completed_id = completed_resp["jobs"][0]["id"].as_str().unwrap().to_string();
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv1.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });
    let (_, entries_before) = srv1.authed("GET", "/api/v1/entries", None);
    let media_file = entries_before["entries"][0]["mediaFilename"]
        .as_str()
        .unwrap()
        .to_string();
    let record_file = entries_before["entries"][0]["recordFilename"]
        .as_str()
        .unwrap()
        .to_string();
    drop(srv1);

    // Now run a backend that fails the next job and then blocks the active job.
    let gate = Arc::new(Gate::default());
    let mut b2 = FakeBackend::ready();
    b2.fail_remaining = Mutex::new(1);
    b2.gate = Some(Arc::clone(&gate));
    let srv2 = TestService::start(ws.data_dir.clone(), Arc::new(b2));

    let (_, failed_resp) = srv2.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1dd4444445", "page": 1 }] })),
    );
    let failed_id = failed_resp["jobs"][0]["id"].as_str().unwrap().to_string();
    let failed_stage = ws.cache_dir.join(".incoming").join(&failed_id);
    gate.open();
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv2.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|j| j["id"] == failed_id && j["state"] == "failed")
    });
    assert!(failed_stage.exists());
    drop(srv2);

    // Restart with a gated backend and enqueue an active job alongside finished jobs.
    let active_gate = Arc::new(Gate::default());
    let mut b3 = FakeBackend::ready();
    b3.gate = Some(Arc::clone(&active_gate));
    let b3 = Arc::new(b3);
    let srv3 = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&b3) as Arc<dyn DownloaderBackend>,
    );
    let (_, active_resp) = srv3.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({ "items": [{ "watchId": "BV1ee5555556", "page": 1 }] })),
    );
    let active_id = active_resp["jobs"][0]["id"].as_str().unwrap().to_string();
    let active_stage = ws.cache_dir.join(".incoming").join(&active_id);
    wait_until(Duration::from_secs(2), || active_stage.exists());

    // Empty body (Content-Length: 0) must succeed.
    let (status, clear_resp) = srv3.authed("POST", "/api/v1/jobs/clear-finished", None);
    assert_eq!(status, 200);
    assert_eq!(clear_resp, json!({ "removedCount": 2 }));

    // Failed staging dir removed; active job and staging dir remain; completed files remain.
    assert!(!failed_stage.exists());
    assert!(active_stage.exists());
    assert!(ws.cache_dir.join(&media_file).exists());
    assert!(ws.cache_dir.join(&record_file).exists());

    let (_, list) = srv3.authed("GET", "/api/v1/jobs", None);
    let jobs = list["jobs"].as_array().unwrap();
    assert_eq!(jobs.len(), 1);
    assert_eq!(jobs[0]["id"], active_id);
    assert!(jobs.iter().all(|j| j["id"] != completed_id && j["id"] != failed_id));

    // Calling clear-finished again when only active jobs remain removes 0.
    let (status, clear_again) = srv3.authed("POST", "/api/v1/jobs/clear-finished", None);
    assert_eq!(status, 200);
    assert_eq!(clear_again, json!({ "removedCount": 0 }));

    active_gate.open();
}

#[test]
fn queue_enqueue_supersedes_failed_for_same_watch_target() {
    let ws = TempWorkspace::new("supersede");
    let mut raw_backend = FakeBackend::ready();
    raw_backend.fail_remaining = Mutex::new(3);
    let backend = Arc::new(raw_backend);
    let srv = TestService::start(
        ws.data_dir.clone(),
        Arc::clone(&backend) as Arc<dyn DownloaderBackend>,
    );

    let (_, r1) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [
                { "watchId": "BV1ff6666667", "page": 1 },
                { "watchId": "BV1ff6666667", "page": 2 },
                { "watchId": "BV1gg7777778", "page": 1 }
            ],
            "quality": "1080p"
        })),
    );
    let j_same = r1["jobs"][0]["id"].as_str().unwrap().to_string();
    let j_other_page = r1["jobs"][1]["id"].as_str().unwrap().to_string();
    let j_other_watch = r1["jobs"][2]["id"].as_str().unwrap().to_string();

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|j| j["state"] == "failed")
            .count()
            == 3
    });

    let stage_same = ws.cache_dir.join(".incoming").join(&j_same);
    let stage_other_page = ws.cache_dir.join(".incoming").join(&j_other_page);
    let stage_other_watch = ws.cache_dir.join(".incoming").join(&j_other_watch);
    assert!(stage_same.exists());
    assert!(stage_other_page.exists());
    assert!(stage_other_watch.exists());

    // Enqueuing a fresh job for (BV1ff6666667, page 1) even at another quality supersedes j_same.
    let (status, r2) = srv.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1ff6666667", "page": 1 }],
            "quality": "720p"
        })),
    );
    assert_eq!(status, 200);
    let j_fresh = r2["jobs"][0]["id"].as_str().unwrap().to_string();
    assert_ne!(j_fresh, j_same);

    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv.authed("GET", "/api/v1/jobs", None);
        r["jobs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|j| j["id"] == j_fresh && j["state"] == "completed")
    });

    assert!(!stage_same.exists());
    assert!(stage_other_page.exists());
    assert!(stage_other_watch.exists());

    let (_, list) = srv.authed("GET", "/api/v1/jobs", None);
    let jobs = list["jobs"].as_array().unwrap();
    assert!(jobs.iter().all(|j| j["id"] != j_same));
    assert!(jobs.iter().any(|j| j["id"] == j_other_page && j["state"] == "failed"));
    assert!(jobs.iter().any(|j| j["id"] == j_other_watch && j["state"] == "failed"));
    assert!(jobs.iter().any(|j| j["id"] == j_fresh && j["state"] == "completed"));
}

#[test]
fn quality_note_code_covers_all_variants_and_legacy_records() {
    // 1. best_without_login
    let ws1 = TempWorkspace::new("qnc-best");
    let mut b1 = FakeBackend::ready();
    b1.returned_height = 720;
    let srv1 = TestService::start(ws1.data_dir.clone(), Arc::new(b1));
    srv1.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1hh8888889", "page": 1 }],
            "quality": "best"
        })),
    );
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv1.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });
    let (_, jobs1) = srv1.authed("GET", "/api/v1/jobs", None);
    assert_eq!(jobs1["jobs"][0]["qualityNoteCode"], "best_without_login");
    let (_, entries1) = srv1.authed("GET", "/api/v1/entries", None);
    assert_eq!(entries1["entries"][0]["qualityNoteCode"], "best_without_login");

    // 2. below_ceiling_unavailable (login configured, still got 720P for 1080p request)
    let ws2 = TempWorkspace::new("qnc-unavail");
    let cookies_path = ws2.root.join("cookies.txt");
    fs::write(&cookies_path, b"# Netscape HTTP Cookie File\n").unwrap();
    let mut b2 = FakeBackend::ready();
    b2.returned_height = 720;
    let srv2 = TestService::start(ws2.data_dir.clone(), Arc::new(b2));
    srv2.authed(
        "PATCH",
        "/api/v1/config",
        Some(&json!({
            "login": { "mode": "cookies_file", "cookiesFile": cookies_path }
        })),
    );
    srv2.authed(
        "POST",
        "/api/v1/jobs",
        Some(&json!({
            "items": [{ "watchId": "BV1ii9999990", "page": 1 }],
            "quality": "1080p"
        })),
    );
    wait_until(Duration::from_secs(3), || {
        let (_, r) = srv2.authed("GET", "/api/v1/jobs", None);
        r["jobs"][0]["state"] == "completed"
    });
    let (_, jobs2) = srv2.authed("GET", "/api/v1/jobs", None);
    assert_eq!(
        jobs2["jobs"][0]["qualityNoteCode"],
        "below_ceiling_unavailable"
    );
    let (_, entries2) = srv2.authed("GET", "/api/v1/entries", None);
    assert_eq!(
        entries2["entries"][0]["qualityNoteCode"],
        "below_ceiling_unavailable"
    );

    // 3. Legacy .bibilili.json without qualityNoteCode still scans and omits qualityNoteCode.
    fs::write(ws2.cache_dir.join("legacy.mp4"), b"legacy-media").unwrap();
    fs::write(
        ws2.cache_dir.join("legacy.bibilili.json"),
        serde_json::to_vec(&json!({
            "schemaVersion": 1,
            "watchId": "BV1jj0000001",
            "page": 1,
            "title": "Legacy Entry",
            "uploader": null,
            "sourceUrl": "https://www.bilibili.com/video/BV1jj0000001",
            "requestedQuality": "1080p",
            "actualQuality": "720P",
            "qualityNote": "Downloaded 720P instead of 1080P; higher streams were unavailable for this video.",
            "resolution": "1280x720",
            "codecs": null,
            "container": "mp4",
            "durationSeconds": 12.0,
            "completedAt": "2026-12-01T00:00:00Z",
            "serviceVersion": "0.1.0",
            "downloaderVersion": null
        }))
        .unwrap(),
    )
    .unwrap();
    let (_, entries_with_legacy) = srv2.authed("GET", "/api/v1/entries", None);
    let legacy = entries_with_legacy["entries"]
        .as_array()
        .unwrap()
        .iter()
        .find(|e| e["watchId"] == "BV1jj0000001")
        .unwrap();
    assert_eq!(legacy["recognized"], true);
    assert!(legacy.get("qualityNoteCode").is_none());
}

#[test]
fn job_state_is_active_matches_contract() {
    assert!(JobState::Queued.is_active());
    assert!(JobState::Downloading.is_active());
    assert!(JobState::Merging.is_active());
    assert!(!JobState::Completed.is_active());
    assert!(!JobState::Failed.is_active());
}
