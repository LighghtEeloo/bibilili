use crate::config::{ensure_data_dir, ServiceConfig};
use crate::downloader::{DownloadProgress, DownloadRequest, DownloaderBackend, JobControl};
use crate::model::{
    next_job_id, now_rfc3339, ApiError, CacheRecord, Companions, CreateJobsRequest, JobRecord,
    JobState, QualityNoteCode, WatchIdentity, RECORD_SCHEMA_VERSION, SERVICE_VERSION,
};
use crate::storage::{
    atomic_write_bytes, commit_staged_entry, ensure_staging_dir, remove_staging_dir,
};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Condvar, Mutex, RwLock};
use std::thread::{self, JoinHandle};

const MAX_RETAINED_COMPLETED: usize = 20;
const MAX_WORKERS: usize = 2;

#[derive(Debug, Clone, Serialize, Deserialize)]
struct StoredJob {
    record: JobRecord,
    #[serde(default)]
    recache: bool,
}

struct QueueState {
    jobs: Vec<StoredJob>,
    controls: HashMap<String, Arc<JobControl>>,
    concurrency: usize,
    running_count: usize,
    shutdown: bool,
}

struct QueueShared {
    data_dir: PathBuf,
    config: Arc<RwLock<ServiceConfig>>,
    backend: Arc<dyn DownloaderBackend>,
    state: Mutex<QueueState>,
    condvar: Condvar,
}

/// Persistent job queue with configurable concurrency (1 or 2), deduplication,
/// cooperative cancellation, retry with resume, and crash/restart recovery.
pub struct JobQueue {
    shared: Arc<QueueShared>,
    workers: Mutex<Vec<JoinHandle<()>>>,
}

impl JobQueue {
    pub fn start(
        data_dir: PathBuf,
        config: Arc<RwLock<ServiceConfig>>,
        backend: Arc<dyn DownloaderBackend>,
    ) -> Result<Arc<Self>, ApiError> {
        let initial_concurrency = config.read().unwrap().concurrency.clamp(1, 2) as usize;
        let recovered = load_and_recover_jobs(&data_dir)?;

        let shared = Arc::new(QueueShared {
            data_dir,
            config,
            backend,
            state: Mutex::new(QueueState {
                jobs: recovered,
                controls: HashMap::new(),
                concurrency: initial_concurrency,
                running_count: 0,
                shutdown: false,
            }),
            condvar: Condvar::new(),
        });

        // Persist recovered state (interrupted jobs reset back to queued).
        {
            let guard = shared.state.lock().unwrap();
            let _ = persist_jobs(&shared.data_dir, &guard.jobs);
        }

        let mut handles = Vec::with_capacity(MAX_WORKERS);
        for idx in 0..MAX_WORKERS {
            let s = Arc::clone(&shared);
            let handle = thread::Builder::new()
                .name(format!("bibilili-worker-{idx}"))
                .spawn(move || worker_loop(s))
                .map_err(|e| ApiError::internal(format!("failed to spawn worker thread: {e}")))?;
            handles.push(handle);
        }

        let queue = Arc::new(Self {
            shared,
            workers: Mutex::new(handles),
        });
        queue.shared.condvar.notify_all();
        Ok(queue)
    }

    pub fn set_concurrency(&self, concurrency: u8) {
        let clamped = concurrency.clamp(1, 2) as usize;
        let mut guard = self.shared.state.lock().unwrap();
        guard.concurrency = clamped;
        self.shared.condvar.notify_all();
    }

    pub fn active_job_count(&self) -> usize {
        let guard = self.shared.state.lock().unwrap();
        guard
            .jobs
            .iter()
            .filter(|j| j.record.state.is_active())
            .count()
    }

    pub fn active_job_ids(&self) -> HashSet<String> {
        let guard = self.shared.state.lock().unwrap();
        guard
            .jobs
            .iter()
            .filter(|j| j.record.state.is_active())
            .map(|j| j.record.id.clone())
            .collect()
    }

    /// Returns jobs ordered for display: active jobs (running first, then queued in order),
    /// then failed jobs (newest first), then recent completed jobs (newest first, up to 20).
    pub fn list_jobs(&self) -> Vec<JobRecord> {
        let guard = self.shared.state.lock().unwrap();
        let mut running = Vec::new();
        let mut queued = Vec::new();
        let mut failed = Vec::new();
        let mut completed = Vec::new();

        for job in &guard.jobs {
            match job.record.state {
                JobState::Downloading | JobState::Merging => running.push(job.record.clone()),
                JobState::Queued => queued.push(job.record.clone()),
                JobState::Failed => failed.push(job.record.clone()),
                JobState::Completed => completed.push(job.record.clone()),
            }
        }

        failed.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        completed.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        completed.truncate(MAX_RETAINED_COMPLETED);

        let mut out = Vec::with_capacity(
            running.len() + queued.len() + failed.len() + completed.len(),
        );
        out.extend(running);
        out.extend(queued);
        out.extend(failed);
        out.extend(completed);
        out
    }

    /// Validates all requested items, deduplicates active jobs by `(watchId, page, requestedQuality)`,
    /// persists the queue, and wakes worker threads.
    pub fn enqueue(&self, req: CreateJobsRequest) -> Result<Vec<JobRecord>, ApiError> {
        if req.items.is_empty() {
            return Err(ApiError::invalid_request("items must not be empty"));
        }

        // Validate every watch identity up front before mutating queue state.
        let mut validated = Vec::with_capacity(req.items.len());
        for item in req.items {
            let identity = WatchIdentity::parse(&item.watch_id, item.page)?;
            let title = item
                .title
                .map(|t| t.trim().to_string())
                .filter(|t| !t.is_empty())
                .unwrap_or_else(|| identity.watch_id.clone());
            let uploader = item
                .uploader
                .map(|u| u.trim().to_string())
                .filter(|u| !u.is_empty());
            validated.push((identity, title, uploader));
        }

        let cache_dir = self.shared.config.read().unwrap().cache_dir_path();
        let superseded_ids = {
            let mut guard = self.shared.state.lock().unwrap();
            let mut result = Vec::with_capacity(validated.len());
            let mut superseded_ids = Vec::new();
            let mut added_any = false;

            for (identity, title, uploader) in validated {
                if let Some(existing) = find_active_match(
                    &guard.jobs,
                    &identity.watch_id,
                    identity.page,
                    req.quality,
                    None,
                ) {
                    result.push(existing.record.clone());
                    continue;
                }

                // Supersede stale failed jobs for the same (watchId, page) when starting fresh.
                guard.jobs.retain(|j| {
                    let supersede = j.record.state == JobState::Failed
                        && j.record.watch_id == identity.watch_id
                        && j.record.page == identity.page;
                    if supersede {
                        superseded_ids.push(j.record.id.clone());
                    }
                    !supersede
                });

                let now = now_rfc3339();
                let record = JobRecord {
                    id: next_job_id(),
                    watch_id: identity.watch_id,
                    page: identity.page,
                    title,
                    uploader,
                    scope: req.scope,
                    requested_quality: req.quality,
                    container: req.container,
                    subtitles: req.subtitles,
                    cover: req.cover,
                    state: JobState::Queued,
                    progress: None,
                    speed: None,
                    eta: None,
                    entry_id: None,
                    actual_quality: None,
                    quality_note: None,
                    quality_note_code: None,
                    error: None,
                    created_at: now.clone(),
                    updated_at: now,
                };

                result.push(record.clone());
                guard.jobs.push(StoredJob {
                    record,
                    recache: req.recache,
                });
                added_any = true;
            }

            if added_any {
                persist_jobs(&self.shared.data_dir, &guard.jobs)?;
                self.shared.condvar.notify_all();
            }

            (result, superseded_ids)
        };

        let (result, old_ids) = superseded_ids;
        for old_id in old_ids {
            remove_staging_dir(&cache_dir, &old_id);
        }

        Ok(result)
    }

    /// Cancels a queued or running job, kills its active child process, removes its
    /// `.incoming/<job-id>` directory, and removes the job from the queue.
    pub fn cancel(&self, job_id: &str) -> Result<(), ApiError> {
        let cache_dir = self.shared.config.read().unwrap().cache_dir_path();
        let control = {
            let mut guard = self.shared.state.lock().unwrap();
            let pos = guard
                .jobs
                .iter()
                .position(|j| j.record.id == job_id)
                .ok_or_else(ApiError::job_not_found)?;

            if guard.jobs[pos].record.state == JobState::Completed {
                return Err(ApiError::invalid_request(
                    "completed jobs cannot be canceled",
                ));
            }

            guard.jobs.remove(pos);
            let ctrl = guard.controls.remove(job_id);
            persist_jobs(&self.shared.data_dir, &guard.jobs)?;
            ctrl
        };

        if let Some(ctrl) = control {
            ctrl.cancel();
        }
        remove_staging_dir(&cache_dir, job_id);
        Ok(())
    }

    /// Removes a failed or completed job record from the queue.
    ///
    /// Active jobs must be canceled first. Failed jobs also remove their
    /// `.incoming/<job-id>` staging directory, whereas completed jobs preserve
    /// their committed media, record, and companion files in `cache_dir`.
    pub fn remove(&self, job_id: &str) -> Result<(), ApiError> {
        let cache_dir = self.shared.config.read().unwrap().cache_dir_path();
        let cleanup_staging = {
            let mut guard = self.shared.state.lock().unwrap();
            let pos = guard
                .jobs
                .iter()
                .position(|j| j.record.id == job_id)
                .ok_or_else(ApiError::job_not_found)?;

            let state = guard.jobs[pos].record.state;
            if state.is_active() {
                return Err(ApiError::invalid_request(
                    "active jobs must be canceled before removal",
                ));
            }

            let removed = guard.jobs.remove(pos);
            if let Err(err) = persist_jobs(&self.shared.data_dir, &guard.jobs) {
                guard.jobs.insert(pos, removed);
                return Err(err);
            }
            state == JobState::Failed
        };

        if cleanup_staging {
            remove_staging_dir(&cache_dir, job_id);
        }
        Ok(())
    }

    /// Removes all failed and completed job records from the queue while keeping
    /// active jobs untouched. Cleans `.incoming/<job-id>` only for removed failed
    /// jobs and never touches committed files in `cache_dir`.
    pub fn clear_finished(&self) -> Result<usize, ApiError> {
        let cache_dir = self.shared.config.read().unwrap().cache_dir_path();
        let (removed_count, failed_ids) = {
            let mut guard = self.shared.state.lock().unwrap();
            if !guard.jobs.iter().any(|j| !j.record.state.is_active()) {
                return Ok(0);
            }

            let (active_jobs, finished_jobs): (Vec<StoredJob>, Vec<StoredJob>) =
                guard.jobs.iter().cloned().partition(|j| j.record.state.is_active());

            persist_jobs(&self.shared.data_dir, &active_jobs)?;
            let failed_ids: Vec<String> = finished_jobs
                .iter()
                .filter(|j| j.record.state == JobState::Failed)
                .map(|j| j.record.id.clone())
                .collect();
            let count = finished_jobs.len();
            guard.jobs = active_jobs;
            (count, failed_ids)
        };

        for id in failed_ids {
            remove_staging_dir(&cache_dir, &id);
        }
        Ok(removed_count)
    }

    /// Re-queues a failed job while keeping `.incoming/<job-id>` intact for resume.
    pub fn retry(&self, job_id: &str) -> Result<JobRecord, ApiError> {
        let mut guard = self.shared.state.lock().unwrap();
        let pos = guard
            .jobs
            .iter()
            .position(|j| j.record.id == job_id)
            .ok_or_else(ApiError::job_not_found)?;

        if guard.jobs[pos].record.state != JobState::Failed {
            return Err(ApiError::invalid_request("only failed jobs can be retried"));
        }

        let watch_id = guard.jobs[pos].record.watch_id.clone();
        let page = guard.jobs[pos].record.page;
        let requested_quality = guard.jobs[pos].record.requested_quality;

        if find_active_match(&guard.jobs, &watch_id, page, requested_quality, Some(job_id))
            .is_some()
        {
            return Err(ApiError::invalid_request(
                "an active job for this watch target and quality already exists",
            ));
        }

        let job = &mut guard.jobs[pos];
        job.record.state = JobState::Queued;
        clear_completed_progress(&mut job.record.progress);
        job.record.error = None;
        job.record.speed = None;
        job.record.eta = None;
        job.record.updated_at = now_rfc3339();
        let updated = job.record.clone();

        persist_jobs(&self.shared.data_dir, &guard.jobs)?;
        self.shared.condvar.notify_all();
        Ok(updated)
    }

    /// Stops all worker threads cleanly, interrupting active child processes while
    /// preserving staged files and active queue entries for restart recovery.
    pub fn shutdown(&self) {
        let controls: Vec<Arc<JobControl>> = {
            let mut guard = self.shared.state.lock().unwrap();
            guard.shutdown = true;
            self.shared.condvar.notify_all();
            guard.controls.values().cloned().collect()
        };
        for ctrl in controls {
            ctrl.interrupt();
        }
        if let Ok(mut handles) = self.workers.lock() {
            for handle in handles.drain(..) {
                let _ = handle.join();
            }
        }
    }
}

fn clear_completed_progress(progress: &mut Option<f64>) {
    if matches!(*progress, Some(p) if p >= 100.0) {
        *progress = None;
    }
}

fn find_active_match<'a>(
    jobs: &'a [StoredJob],
    watch_id: &str,
    page: Option<u32>,
    requested_quality: crate::model::Quality,
    exclude_id: Option<&str>,
) -> Option<&'a StoredJob> {
    jobs.iter().find(|j| {
        exclude_id != Some(j.record.id.as_str())
            && j.record.state.is_active()
            && j.record.watch_id == watch_id
            && j.record.page == page
            && j.record.requested_quality == requested_quality
    })
}

impl Drop for JobQueue {
    fn drop(&mut self) {
        self.shutdown();
    }
}

fn worker_loop(shared: Arc<QueueShared>) {
    loop {
        let next_task = {
            let mut guard = shared.state.lock().unwrap();
            loop {
                if guard.shutdown {
                    return;
                }
                if guard.running_count < guard.concurrency {
                    if let Some(idx) = guard
                        .jobs
                        .iter()
                        .position(|j| j.record.state == JobState::Queued)
                    {
                        let job = &mut guard.jobs[idx];
                        job.record.state = JobState::Downloading;
                        job.record.error = None;
                        job.record.updated_at = now_rfc3339();
                        let job_snapshot = job.clone();
                        let control = Arc::new(JobControl::new());
                        guard
                            .controls
                            .insert(job_snapshot.record.id.clone(), Arc::clone(&control));
                        guard.running_count += 1;
                        let _ = persist_jobs(&shared.data_dir, &guard.jobs);
                        break (job_snapshot, control);
                    }
                }
                guard = shared.condvar.wait(guard).unwrap();
            }
        };

        let (stored, control) = next_task;
        run_single_job(&shared, stored, control);

        let mut guard = shared.state.lock().unwrap();
        guard.running_count = guard.running_count.saturating_sub(1);
        shared.condvar.notify_all();
    }
}

struct CompletedJobInfo {
    entry_id: String,
    actual_quality: String,
    quality_note: Option<String>,
    quality_note_code: Option<QualityNoteCode>,
    title: String,
    uploader: Option<String>,
}

fn run_single_job(shared: &Arc<QueueShared>, stored: StoredJob, control: Arc<JobControl>) {
    let job_id = stored.record.id.clone();
    let cfg = shared.config.read().unwrap().clone();
    let cache_dir = cfg.cache_dir_path();

    let outcome: Result<CompletedJobInfo, ApiError> = (|| {
        let identity = WatchIdentity::parse(&stored.record.watch_id, stored.record.page)?;
        let staging_dir = ensure_staging_dir(&cache_dir, &job_id)?;

        let req = DownloadRequest {
            identity: identity.clone(),
            quality: stored.record.requested_quality,
            container: stored.record.container,
            subtitles: stored.record.subtitles,
            cover: stored.record.cover,
            login: cfg.login.clone(),
            staging_dir: staging_dir.clone(),
            fallback_title: stored.record.title.clone(),
            fallback_uploader: stored.record.uploader.clone(),
        };

        let mut on_progress = |evt: DownloadProgress| {
            let mut guard = shared.state.lock().unwrap();
            if let Some(job) = guard.jobs.iter_mut().find(|j| j.record.id == job_id) {
                match evt {
                    DownloadProgress::Downloading {
                        percent,
                        speed,
                        eta,
                    } => {
                        if job.record.state == JobState::Downloading {
                            if let Some(p) = percent {
                                job.record.progress = Some(p);
                            }
                            job.record.speed = speed;
                            job.record.eta = eta;
                            job.record.updated_at = now_rfc3339();
                        }
                    }
                    DownloadProgress::Merging => {
                        if job.record.state != JobState::Merging {
                            job.record.state = JobState::Merging;
                            job.record.progress = Some(100.0);
                            job.record.speed = None;
                            job.record.eta = Some(0);
                            job.record.updated_at = now_rfc3339();
                            let _ = persist_jobs(&shared.data_dir, &guard.jobs);
                        }
                    }
                }
            }
        };

        let artifact = shared
            .backend
            .download(&req, &control, &mut on_progress)?;

        if control.is_stopped() {
            return Err(ApiError::internal("stopped"));
        }

        let completed_at = now_rfc3339();
        let record = CacheRecord {
            schema_version: RECORD_SCHEMA_VERSION,
            watch_id: identity.watch_id.clone(),
            page: identity.page,
            title: artifact.title.clone(),
            uploader: artifact.uploader.clone(),
            source_url: identity.source_url(),
            requested_quality: stored.record.requested_quality,
            actual_quality: artifact.actual_quality.clone(),
            quality_note: artifact.quality_note.clone(),
            quality_note_code: artifact.quality_note_code,
            resolution: artifact.resolution,
            codecs: artifact.codecs,
            container: artifact.container,
            duration_seconds: artifact.duration_seconds,
            completed_at,
            service_version: SERVICE_VERSION.to_string(),
            downloader_version: artifact.downloader_version,
            companions: Companions::default(),
        };

        let entry_id = commit_staged_entry(
            &cache_dir,
            &staging_dir,
            &identity,
            &artifact.staged,
            record,
            stored.recache,
        )?;

        Ok(CompletedJobInfo {
            entry_id,
            actual_quality: artifact.actual_quality,
            quality_note: artifact.quality_note,
            quality_note_code: artifact.quality_note_code,
            title: artifact.title,
            uploader: artifact.uploader,
        })
    })();

    let mut guard = shared.state.lock().unwrap();
    guard.controls.remove(&job_id);

    // User cancel removes staged files; graceful shutdown preserves `.incoming/<job-id>`
    // and leaves incomplete jobs active in `jobs.json` so restart recovery resumes them.
    if control.is_canceled() {
        drop(guard);
        remove_staging_dir(&cache_dir, &job_id);
        return;
    }
    if control.is_interrupted() && outcome.is_err() {
        return;
    }

    if let Some(job) = guard.jobs.iter_mut().find(|j| j.record.id == job_id) {
        match outcome {
            Ok(info) => {
                job.record.state = JobState::Completed;
                job.record.progress = Some(100.0);
                job.record.speed = None;
                job.record.eta = Some(0);
                job.record.entry_id = Some(info.entry_id);
                job.record.actual_quality = Some(info.actual_quality);
                job.record.quality_note = info.quality_note;
                job.record.quality_note_code = info.quality_note_code;
                job.record.title = info.title;
                job.record.uploader = info.uploader;
                job.record.error = None;
                job.record.updated_at = now_rfc3339();
            }
            Err(err) => {
                // Keep `.incoming/<job-id>` on disk so Retry can resume.
                job.record.state = JobState::Failed;
                job.record.speed = None;
                job.record.eta = None;
                job.record.error = Some(err.payload);
                job.record.updated_at = now_rfc3339();
            }
        }
    }

    trim_completed_jobs(&mut guard.jobs);
    let _ = persist_jobs(&shared.data_dir, &guard.jobs);
}

fn trim_completed_jobs(jobs: &mut Vec<StoredJob>) {
    let mut completed_indices: Vec<(usize, String)> = jobs
        .iter()
        .enumerate()
        .filter(|(_, j)| j.record.state == JobState::Completed)
        .map(|(i, j)| (i, j.record.updated_at.clone()))
        .collect();

    if completed_indices.len() <= MAX_RETAINED_COMPLETED {
        return;
    }

    completed_indices.sort_by(|a, b| b.1.cmp(&a.1));
    let drop_indices: HashSet<usize> = completed_indices
        .into_iter()
        .skip(MAX_RETAINED_COMPLETED)
        .map(|(idx, _)| idx)
        .collect();

    let mut idx = 0;
    jobs.retain(|_| {
        let keep = !drop_indices.contains(&idx);
        idx += 1;
        keep
    });
}

fn jobs_file_path(data_dir: &Path) -> PathBuf {
    data_dir.join("jobs.json")
}

fn load_and_recover_jobs(data_dir: &Path) -> Result<Vec<StoredJob>, ApiError> {
    let path = jobs_file_path(data_dir);
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&path)
        .map_err(|e| ApiError::internal(format!("failed to read jobs.json: {e}")))?;
    let mut jobs: Vec<StoredJob> = match serde_json::from_str(&raw) {
        Ok(list) => list,
        Err(_) => return Ok(Vec::new()),
    };

    // On restart, resume interrupted jobs from staged files; never auto-retry failed jobs.
    let now = now_rfc3339();
    for job in &mut jobs {
        if matches!(job.record.state, JobState::Downloading | JobState::Merging) {
            job.record.state = JobState::Queued;
            clear_completed_progress(&mut job.record.progress);
            job.record.speed = None;
            job.record.eta = None;
            job.record.updated_at = now.clone();
        }
    }

    trim_completed_jobs(&mut jobs);
    Ok(jobs)
}

fn persist_jobs(data_dir: &Path, jobs: &[StoredJob]) -> Result<(), ApiError> {
    ensure_data_dir(data_dir)?;
    let bytes = serde_json::to_vec_pretty(jobs)
        .map_err(|e| ApiError::internal(format!("failed to serialize queue: {e}")))?;
    atomic_write_bytes(&jobs_file_path(data_dir), &bytes)
        .map_err(|e| ApiError::internal(format!("failed to persist queue: {e}")))
}
