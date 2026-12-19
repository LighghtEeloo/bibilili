pub mod config;
pub mod downloader;
pub mod entries;
pub mod http;
pub mod model;
pub mod queue;
pub mod service;
pub mod storage;

use crate::config::{
    compute_readiness, evaluate_login_status, is_cache_dir_available, load_or_create_token,
    ServiceConfig,
};
use crate::downloader::DownloaderBackend;
use crate::model::{
    ApiError, CacheEntry, ConfigPatch, CreateJobsRequest, JobRecord, Readiness, StatusResponse,
    ToolsStatus, SERVICE_VERSION,
};
use crate::queue::JobQueue;
use std::path::PathBuf;
use std::sync::{Arc, RwLock};

/// Shared runtime state for `bibilili-cache`.
pub struct AppState {
    data_dir: PathBuf,
    token: String,
    config: Arc<RwLock<ServiceConfig>>,
    backend: Arc<dyn DownloaderBackend>,
    pub queue: Arc<JobQueue>,
}

impl AppState {
    pub fn initialize(
        data_dir: PathBuf,
        backend: Arc<dyn DownloaderBackend>,
    ) -> Result<Arc<Self>, ApiError> {
        let token = load_or_create_token(&data_dir)?;
        let cfg = ServiceConfig::load(&data_dir)?;
        let config = Arc::new(RwLock::new(cfg));
        let queue = JobQueue::start(data_dir.clone(), Arc::clone(&config), Arc::clone(&backend))?;

        Ok(Arc::new(Self {
            data_dir,
            token,
            config,
            backend,
            queue,
        }))
    }

    pub fn token(&self) -> &str {
        &self.token
    }

    pub fn status(&self) -> StatusResponse {
        let cfg = self.config.read().unwrap().clone();
        let tools = ToolsStatus {
            downloader: self.backend.probe_downloader(),
            ffmpeg: self.backend.probe_ffmpeg(),
        };
        let cache_dir_available = is_cache_dir_available(&cfg.cache_dir_path());
        let readiness = compute_readiness(&tools, cache_dir_available);
        let login = evaluate_login_status(&cfg.login);
        let active_jobs = self.queue.active_job_count();

        StatusResponse {
            service_version: SERVICE_VERSION.to_string(),
            readiness,
            tools,
            cache_dir: cfg.cache_dir,
            cache_dir_available,
            login,
            concurrency: cfg.concurrency,
            active_jobs,
        }
    }

    pub fn update_config(&self, patch: ConfigPatch) -> Result<StatusResponse, ApiError> {
        let new_concurrency = {
            let mut guard = self.config.write().unwrap();
            let mut next = guard.clone();
            next.apply_patch(patch)?;
            next.save(&self.data_dir)?;
            let conc = next.concurrency;
            *guard = next;
            conc
        };
        self.queue.set_concurrency(new_concurrency);
        Ok(self.status())
    }

    pub fn create_jobs(&self, req: CreateJobsRequest) -> Result<Vec<JobRecord>, ApiError> {
        let st = self.status();
        match st.readiness {
            Readiness::MissingDownloader => return Err(ApiError::missing_downloader()),
            Readiness::MissingFfmpeg => return Err(ApiError::missing_ffmpeg()),
            Readiness::CacheFolderUnavailable => {
                return Err(ApiError::cache_folder_unavailable(
                    "cache folder is unavailable",
                ))
            }
            Readiness::Ready | Readiness::Unauthorized => {}
        }
        self.queue.enqueue(req)
    }

    pub fn entries(&self) -> Result<Vec<CacheEntry>, ApiError> {
        let cache_dir = self.config.read().unwrap().cache_dir_path();
        entries::scan_entries(&cache_dir)
    }

    pub fn open_entry(&self, entry_id: &str) -> Result<(), ApiError> {
        let cache_dir = self.config.read().unwrap().cache_dir_path();
        entries::open_entry(&cache_dir, entry_id)
    }

    pub fn reveal_entry(&self, entry_id: &str) -> Result<(), ApiError> {
        let cache_dir = self.config.read().unwrap().cache_dir_path();
        entries::reveal_entry(&cache_dir, entry_id)
    }

    pub fn delete_entry(&self, entry_id: &str) -> Result<(), ApiError> {
        let cache_dir = self.config.read().unwrap().cache_dir_path();
        entries::delete_entry(&cache_dir, entry_id)
    }

    pub fn reveal_folder(&self) -> Result<(), ApiError> {
        let cache_dir = self.config.read().unwrap().cache_dir_path();
        entries::reveal_folder(&cache_dir)
    }

    pub fn clear_temp(&self) -> Result<usize, ApiError> {
        let cache_dir = self.config.read().unwrap().cache_dir_path();
        let active = self.queue.active_job_ids();
        storage::clear_temp(&cache_dir, &active)
    }
}
