(() => {
  "use strict";

  const { BilibiliRoute } = window.__bibililiRoute;

  /** Runtime message namespace shared with `src/background.js`. */
  const CACHE_MESSAGE_TYPE = "bibilili:cache";
  /** Default polling interval while a cache surface is open or jobs are active. */
  const DEFAULT_POLL_INTERVAL_MS = 1500;
  const RESOURCE_ID_PATTERN = /^[A-Za-z0-9._-]+$/u;

  /** Closed readiness states surfaced by the cache tab, popup, and action badge. */
  const CacheReadiness = Object.freeze({
    DISCONNECTED: "disconnected", UNAUTHORIZED: "unauthorized",
    MISSING_DOWNLOADER: "missing_downloader", MISSING_FFMPEG: "missing_ffmpeg",
    CACHE_FOLDER_UNAVAILABLE: "cache_folder_unavailable", READY: "ready"
  });

  /** Closed caching scopes offered on Bilibili watch pages. */
  const CacheScope = Object.freeze({
    CURRENT_PART: "current_part", ALL_PARTS: "all_parts", COLLECTION: "collection"
  });

  /** Closed lifecycle states for one cache download job. */
  const CacheJobState = Object.freeze({
    QUEUED: "queued", DOWNLOADING: "downloading", MERGING: "merging",
    COMPLETED: "completed", FAILED: "failed", CANCELED: "canceled"
  });

  const VIDEO_WATCH_ID_PATTERN = /^(?:BV[0-9A-Za-z]+|av[1-9]\d*)$/u;
  const BANGUMI_MEDIA_ID_PATTERN = /^md[1-9]\d*$/u;
  const BANGUMI_PLAY_ID_PATTERN = /^(?:ep|ss)[1-9]\d*$/u;

  /** Closed quality downgrade note codes returned by the local cache service. */
  const CacheQualityNoteCode = Object.freeze({
    BELOW_CEILING_NO_LOGIN: "below_ceiling_no_login",
    BELOW_CEILING_UNAVAILABLE: "below_ceiling_unavailable",
    BEST_WITHOUT_LOGIN: "best_without_login"
  });

  /** Closed cookie sources accepted by the local cache service. */
  const CacheLoginMode = Object.freeze({
    NONE: "none", BROWSER: "browser", COOKIES_FILE: "cookies_file"
  });

  /** Closed typed error codes returned by the background relay and cache service. */
  const CacheErrorCode = Object.freeze({
    DISCONNECTED: "disconnected", UNAUTHORIZED: "unauthorized",
    MISSING_DOWNLOADER: "missing_downloader", MISSING_FFMPEG: "missing_ffmpeg",
    CACHE_FOLDER_UNAVAILABLE: "cache_folder_unavailable",
    INVALID_REQUEST: "invalid_request", INVALID_WATCH_IDENTITY: "invalid_watch_identity",
    COOKIE_SOURCE_ERROR: "cookie_source_error", LOGIN_REQUIRED: "login_required",
    DOWNLOADER_FAILED: "downloader_failed", MERGE_FAILED: "merge_failed",
    ENTRY_NOT_FOUND: "entry_not_found", JOB_NOT_FOUND: "job_not_found",
    FILE_ACTION_FAILED: "file_action_failed", PERMISSION_REQUIRED: "permission_required",
    INTERNAL_ERROR: "internal_error"
  });

  const ACTIVE_JOB_STATES = Object.freeze([
    CacheJobState.QUEUED, CacheJobState.DOWNLOADING, CacheJobState.MERGING
  ]);

  /** @param {string} code @param {string | null} [detail] @returns {CacheResponse} */
  const fail = (code, detail = null) => ({ ok: false, error: { code, detail } });

  /** @param {unknown} error @returns {string | null} */
  const errorDetail = (error) => (error instanceof Error ? error.message || null : null);

  /** @param {unknown} id @returns {boolean} True when safe for a single API path segment. */
  const isValidResourceId = (id) =>
    typeof id === "string" && RESOURCE_ID_PATTERN.test(id) && id !== "." && id !== "..";

  /**
   * Sends one cache message through the browser extension runtime.
   * @param {Record<string, unknown>} message
   * @returns {Promise<CacheResponse>}
   */
  async function sendRuntimeMessage(message) {
    const runtime = (globalThis.browser ?? globalThis.chrome)?.runtime;
    if (!runtime?.sendMessage) {
      return fail(CacheErrorCode.DISCONNECTED, "Extension runtime is unavailable.");
    }
    try {
      const response = await runtime.sendMessage(message);
      if (response && typeof response === "object" && typeof response.ok === "boolean") return response;
      return fail(CacheErrorCode.DISCONNECTED, "No response from background relay.");
    } catch (error) {
      return fail(CacheErrorCode.DISCONNECTED, errorDetail(error));
    }
  }

  /** Derives cache service watch identities from playable Bilibili watch URLs. */
  class CacheTarget {
    /**
     * Resolves a watch URL into `{ watchId, page }` matching `bibilili-cache`.
     * @param {string | URL | null | undefined} value
     * @param {string} [baseHref]
     * @returns {CacheTargetRecord | null}
     */
    static fromUrl(value, baseHref = BilibiliRoute.defaultBaseHref()) {
      if (!value) return null;
      const url = BilibiliRoute.bilibiliUrlFor(value, baseHref);
      const identity = url ? BilibiliRoute.playableIdentityForUrl(url, baseHref) : null;
      if (!identity) return null;
      if (identity.startsWith("video:")) {
        // Note: Bilibili routes accept lowercase `bv`, whereas bibilili-cache requires `BV`.
        return {
          watchId: identity.slice(6).replace(/^bv/iu, "BV"),
          page: BilibiliRoute.videoPageForUrl(url)
        };
      }
      if (identity.startsWith("bangumi:")) {
        return { watchId: identity.slice(8), page: null };
      }
      return null;
    }

    /**
     * Returns true when two targets identify the same video and archive page.
     * @param {CacheTargetRecord | null | undefined} left
     * @param {CacheTargetRecord | null | undefined} right
     * @returns {boolean}
     */
    static matches(left, right) {
      return Boolean(
        left && right && left.watchId === right.watchId && (left.page ?? null) === (right.page ?? null)
      );
    }

    /**
     * Builds the canonical Bilibili watch URL for a cache target record.
     * @param {CacheTargetRecord | null | undefined} target
     * @returns {string | null}
     */
    static watchUrl(target) {
      const watchId = target?.watchId;
      if (typeof watchId !== "string") return null;
      if (VIDEO_WATCH_ID_PATTERN.test(watchId)) {
        const page = target.page;
        const suffix = Number.isInteger(page) && page > 1 ? `?p=${page}` : "";
        return `https://www.bilibili.com/video/${watchId}${suffix}`;
      }
      if (BANGUMI_MEDIA_ID_PATTERN.test(watchId)) {
        return `https://www.bilibili.com/bangumi/media/${watchId}`;
      }
      if (BANGUMI_PLAY_ID_PATTERN.test(watchId)) {
        return `https://www.bilibili.com/bangumi/play/${watchId}`;
      }
      return null;
    }
  }

  /** Content-script client addressing `bibilili-cache` exclusively through the background relay. */
  class CacheClient {
    /** @param {(message: Record<string, unknown>) => Promise<CacheResponse>} [sendMessage] */
    constructor(sendMessage = sendRuntimeMessage) {
      this.sendMessage = sendMessage;
    }

    /** @param {string} op @param {Record<string, unknown>} [payload] @returns {Promise<CacheResponse>} */
    send(op, payload) {
      return this.sendMessage(
        payload === undefined ? { type: CACHE_MESSAGE_TYPE, op } : { type: CACHE_MESSAGE_TYPE, op, payload }
      );
    }

    /** @param {"GET"|"POST"|"PATCH"|"DELETE"} method @param {string} path @param {unknown} [body] @returns {Promise<CacheResponse>} */
    request(method, path, body) {
      return this.send("request", body === undefined ? { method, path } : { method, path, body });
    }

    /** @param {"POST"|"DELETE"} method @param {string} prefix @param {string} id @param {string} [suffix] @returns {Promise<CacheResponse>} */
    resourceRequest(method, prefix, id, suffix = "") {
      if (!isValidResourceId(id)) {
        return Promise.resolve(fail(CacheErrorCode.INVALID_REQUEST, "Invalid resource identifier."));
      }
      return this.request(method, `${prefix}/${id}${suffix}`);
    }

    /** @returns {Promise<CacheResponse>} */
    hasPermission() { return this.send("hasPermission"); }
    /** @param {string} [language] @returns {Promise<CacheResponse>} */
    requestPermission(language) {
      return this.send("requestPermission", language ? { language } : undefined);
    }
    /** @returns {Promise<CacheResponse>} */
    getPairingState() { return this.send("getPairingState"); }
    /** @param {{ token?: string, port?: number }} pairing @returns {Promise<CacheResponse>} */
    setPairing(pairing) { return this.send("setPairing", pairing); }
    /** @returns {Promise<CacheResponse>} */
    status() { return this.request("GET", "/api/v1/status"); }
    /** @returns {Promise<CacheResponse>} */
    browserProfiles() { return this.request("GET", "/api/v1/browser-profiles"); }
    /** @param {Record<string, unknown>} config @returns {Promise<CacheResponse>} */
    updateConfig(config) { return this.request("PATCH", "/api/v1/config", config); }
    /** @returns {Promise<CacheResponse>} */
    jobs() { return this.request("GET", "/api/v1/jobs"); }
    /** @param {Record<string, unknown>} jobRequest @returns {Promise<CacheResponse>} */
    createJobs(jobRequest) { return this.request("POST", "/api/v1/jobs", jobRequest); }
    /** @param {string} jobId @returns {Promise<CacheResponse>} */
    cancelJob(jobId) { return this.resourceRequest("POST", "/api/v1/jobs", jobId, "/cancel"); }
    /** @param {string} jobId @returns {Promise<CacheResponse>} */
    retryJob(jobId) { return this.resourceRequest("POST", "/api/v1/jobs", jobId, "/retry"); }
    /** @param {string} jobId @returns {Promise<CacheResponse>} */
    removeJob(jobId) { return this.resourceRequest("DELETE", "/api/v1/jobs", jobId); }
    /** @returns {Promise<CacheResponse>} */
    clearFinishedJobs() { return this.request("POST", "/api/v1/jobs/clear-finished"); }
    /** @returns {Promise<CacheResponse>} */
    entries() { return this.request("GET", "/api/v1/entries"); }
    /** @param {string} entryId @returns {Promise<CacheResponse>} */
    openEntry(entryId) { return this.resourceRequest("POST", "/api/v1/entries", entryId, "/open"); }
    /** @param {string} entryId @returns {Promise<CacheResponse>} */
    revealEntry(entryId) { return this.resourceRequest("POST", "/api/v1/entries", entryId, "/reveal"); }
    /** @param {string} entryId @returns {Promise<CacheResponse>} */
    deleteEntry(entryId) { return this.resourceRequest("DELETE", "/api/v1/entries", entryId); }
    /** @returns {Promise<CacheResponse>} */
    revealFolder() { return this.request("POST", "/api/v1/folder/reveal"); }
    /** @returns {Promise<CacheResponse>} */
    clearTemp() { return this.request("POST", "/api/v1/temp/clear"); }
  }

  /**
   * On-demand queue poller active only while a cache surface is open or at
   * least one job is active, leaving idle watch pages with zero cache traffic.
   */
  class CachePoller {
    /**
     * @param {CacheClient} client
     * @param {{ intervalMs?: number, onSnapshot?: (response: CacheResponse) => void, setTimeout?: typeof setTimeout, clearTimeout?: typeof clearTimeout }} [options]
     */
    constructor(client, options = {}) {
      this.client = client;
      this.intervalMs = Number.isFinite(options.intervalMs) && options.intervalMs >= 0
        ? options.intervalMs : DEFAULT_POLL_INTERVAL_MS;
      this.onSnapshot = typeof options.onSnapshot === "function" ? options.onSnapshot : null;
      this.scheduleTimeout = options.setTimeout ?? ((fn, delay) => globalThis.setTimeout(fn, delay));
      this.cancelTimeout = options.clearTimeout ?? ((id) => globalThis.clearTimeout(id));
      this.openSurfaces = new Set();
      this.activeJobs = false;
      this.timerId = null;
      this.inFlight = null;
      this.generation = 0;
      this.disposed = false;
    }

    /** @param {{ state?: string } | null | undefined} job @returns {boolean} */
    static isActiveJob(job) { return ACTIVE_JOB_STATES.includes(job?.state); }

    /** @param {unknown} jobs @returns {boolean} */
    static hasActiveJobs(jobs) { return Array.isArray(jobs) && jobs.some(CachePoller.isActiveJob); }

    /** @returns {boolean} True when polling should continue. */
    shouldPoll() { return !this.disposed && (this.openSurfaces.size > 0 || this.activeJobs); }

    /**
     * Marks one named cache surface (`popup`, `panel`, `settings`) open or closed.
     * @param {string} surface
     * @param {boolean} isOpen
     */
    setSurfaceOpen(surface, isOpen) {
      if (this.disposed || !surface) return;
      if (isOpen) {
        const wasOpen = this.openSurfaces.has(surface);
        this.openSurfaces.add(surface);
        if (!wasOpen) this.pollNow();
      } else {
        this.openSurfaces.delete(surface);
        if (!this.shouldPoll()) this.clearTimer();
      }
    }

    /**
     * Updates whether active jobs exist (for example after enqueueing or retrying).
     * @param {boolean} active
     */
    setHasActiveJobs(active) {
      if (this.disposed) return;
      this.activeJobs = Boolean(active);
      if (this.shouldPoll()) this.schedule();
      else this.clearTimer();
    }

    /**
     * Requests a single queue snapshot immediately, deduplicating in-flight reads.
     * @returns {Promise<CacheResponse | null>}
     */
    pollNow() {
      if (this.disposed) return Promise.resolve(null);
      if (this.inFlight) return this.inFlight;

      this.clearTimer();
      const generation = this.generation;
      const pending = new Promise((resolve) => resolve(this.client.jobs()))
        .catch((error) => fail(CacheErrorCode.DISCONNECTED, errorDetail(error)))
        .then((response) => {
          if (generation !== this.generation || this.disposed) return null;
          if (response?.ok) this.activeJobs = CachePoller.hasActiveJobs(response.data?.jobs);
          else if (this.openSurfaces.size === 0) this.activeJobs = false;
          if (this.onSnapshot) this.onSnapshot(response);
          return response;
        })
        .finally(() => {
          if (this.inFlight === pending) this.inFlight = null;
          if (generation === this.generation && this.shouldPoll()) this.schedule();
        });

      this.inFlight = pending;
      return pending;
    }

    /** Schedules the next poll tick if none is already pending. */
    schedule() {
      if (!this.shouldPoll() || this.timerId !== null || this.inFlight !== null) return;
      this.timerId = this.scheduleTimeout(() => {
        this.timerId = null;
        if (this.shouldPoll()) this.pollNow();
      }, this.intervalMs);
    }

    /** Cancels any pending scheduled poll tick. */
    clearTimer() {
      if (this.timerId !== null) {
        this.cancelTimeout(this.timerId);
        this.timerId = null;
      }
    }

    /** Stops polling and discards any in-flight snapshot callback. */
    stop() {
      this.generation += 1;
      this.openSurfaces.clear();
      this.activeJobs = false;
      this.clearTimer();
      this.inFlight = null;
    }

    /** Permanently stops polling during page teardown. */
    dispose() {
      this.disposed = true;
      this.stop();
    }
  }

  /** @typedef {{ watchId: string, page: number | null }} CacheTargetRecord */
  /** @typedef {{ ok: true, data: any } | { ok: false, error: { code: string, detail: string | null } }} CacheResponse */

  window.__bibililiCacheClient = Object.freeze({
    CACHE_MESSAGE_TYPE,
    CacheReadiness,
    CacheScope,
    CacheJobState,
    CacheLoginMode,
    CacheQualityNoteCode,
    CacheErrorCode,
    CacheTarget,
    CacheClient,
    CachePoller
  });
})();
