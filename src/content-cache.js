(() => {
  "use strict";

  const { UiControl, PopupPanel } = window.__bibililiControls;
  const { UiMessage, UiStrings } = window.__bibililiI18n;
  const { CacheQuality, CacheContainer, CACHE_CONCURRENCIES } = window.__bibililiStorageState;
  const {
    CacheReadiness, CacheScope, CacheJobState, CacheLoginMode, CacheErrorCode,
    CacheTarget, CacheClient, CachePoller
  } = window.__bibililiCacheClient;

  const DEFAULT_CACHE_PORT = 47123;
  const MIN_CACHE_PORT = 1024;
  const MAX_CACHE_PORT = 65535;
  /** Batch size above which the popup asks for explicit inline confirmation. */
  const CACHE_BATCH_CONFIRM_THRESHOLD = 20;
  const CACHE_POPUP_ID = "bibilili-cache-popup";
  const CACHE_RELEASES_URL = "https://github.com/LighghtEeloo/bibilili/releases";

  const QUALITY_CHOICES = Object.freeze([
    { kind: CacheQuality.BEST, message: UiMessage.CACHE_QUALITY_BEST },
    { kind: CacheQuality.P1080, message: UiMessage.CACHE_QUALITY_1080P },
    { kind: CacheQuality.P720, message: UiMessage.CACHE_QUALITY_720P },
    { kind: CacheQuality.P480, message: UiMessage.CACHE_QUALITY_480P },
    { kind: CacheQuality.AUDIO, message: UiMessage.CACHE_QUALITY_AUDIO }
  ]);
  const CONTAINER_CHOICES = Object.freeze([
    { kind: CacheContainer.AUTO, message: UiMessage.CACHE_CONTAINER_AUTO },
    { kind: CacheContainer.MP4, message: UiMessage.CACHE_CONTAINER_MP4 },
    { kind: CacheContainer.MKV, message: UiMessage.CACHE_CONTAINER_MKV }
  ]);
  const LOGIN_MODE_CHOICES = Object.freeze([
    { kind: CacheLoginMode.NONE, message: UiMessage.CACHE_LOGIN_MODE_NONE },
    { kind: CacheLoginMode.BROWSER, message: UiMessage.CACHE_LOGIN_MODE_BROWSER },
    { kind: CacheLoginMode.COOKIES_FILE, message: UiMessage.CACHE_LOGIN_MODE_COOKIES_FILE }
  ]);
  const QUALITY_MESSAGES = Object.freeze(Object.fromEntries(QUALITY_CHOICES.map(({ kind, message }) => [kind, message])));
  const SCOPE_MESSAGES = Object.freeze({
    [CacheScope.CURRENT_PART]: UiMessage.CACHE_SCOPE_CURRENT_PART,
    [CacheScope.ALL_PARTS]: UiMessage.CACHE_SCOPE_ALL_PARTS,
    [CacheScope.COLLECTION]: UiMessage.CACHE_SCOPE_COLLECTION
  });
  const JOB_STATE_MESSAGES = Object.freeze({
    [CacheJobState.QUEUED]: UiMessage.CACHE_JOB_QUEUED, [CacheJobState.DOWNLOADING]: UiMessage.CACHE_JOB_DOWNLOADING,
    [CacheJobState.MERGING]: UiMessage.CACHE_JOB_MERGING, [CacheJobState.COMPLETED]: UiMessage.CACHE_JOB_COMPLETED,
    [CacheJobState.FAILED]: UiMessage.CACHE_JOB_FAILED, [CacheJobState.CANCELED]: UiMessage.CACHE_JOB_CANCELED
  });
  const READINESS_LABELS = Object.freeze({
    [CacheReadiness.READY]: UiMessage.CACHE_READY_LABEL, [CacheReadiness.DISCONNECTED]: UiMessage.CACHE_DISCONNECTED_LABEL,
    [CacheReadiness.UNAUTHORIZED]: UiMessage.CACHE_UNAUTHORIZED_LABEL, [CacheReadiness.MISSING_DOWNLOADER]: UiMessage.CACHE_MISSING_DOWNLOADER_LABEL,
    [CacheReadiness.MISSING_FFMPEG]: UiMessage.CACHE_MISSING_FFMPEG_LABEL, [CacheReadiness.CACHE_FOLDER_UNAVAILABLE]: UiMessage.CACHE_FOLDER_UNAVAILABLE_LABEL
  });
  const READINESS_REMEDIES = Object.freeze({
    [CacheReadiness.DISCONNECTED]: UiMessage.CACHE_DISCONNECTED_REMEDY, [CacheReadiness.UNAUTHORIZED]: UiMessage.CACHE_UNAUTHORIZED_REMEDY,
    [CacheReadiness.MISSING_DOWNLOADER]: UiMessage.CACHE_MISSING_DOWNLOADER_REMEDY, [CacheReadiness.MISSING_FFMPEG]: UiMessage.CACHE_MISSING_FFMPEG_REMEDY,
    [CacheReadiness.CACHE_FOLDER_UNAVAILABLE]: UiMessage.CACHE_FOLDER_UNAVAILABLE_REMEDY
  });
  const ERROR_MESSAGES = Object.freeze({
    [CacheErrorCode.DISCONNECTED]: UiMessage.CACHE_ERROR_DISCONNECTED, [CacheErrorCode.UNAUTHORIZED]: UiMessage.CACHE_ERROR_UNAUTHORIZED,
    [CacheErrorCode.MISSING_DOWNLOADER]: UiMessage.CACHE_ERROR_MISSING_DOWNLOADER, [CacheErrorCode.MISSING_FFMPEG]: UiMessage.CACHE_ERROR_MISSING_FFMPEG,
    [CacheErrorCode.CACHE_FOLDER_UNAVAILABLE]: UiMessage.CACHE_ERROR_CACHE_FOLDER_UNAVAILABLE, [CacheErrorCode.INVALID_REQUEST]: UiMessage.CACHE_ERROR_INVALID_REQUEST,
    [CacheErrorCode.INVALID_WATCH_IDENTITY]: UiMessage.CACHE_ERROR_INVALID_WATCH_IDENTITY, [CacheErrorCode.COOKIE_SOURCE_ERROR]: UiMessage.CACHE_ERROR_COOKIE_SOURCE_ERROR,
    [CacheErrorCode.LOGIN_REQUIRED]: UiMessage.CACHE_ERROR_LOGIN_REQUIRED, [CacheErrorCode.DOWNLOADER_FAILED]: UiMessage.CACHE_ERROR_DOWNLOADER_FAILED,
    [CacheErrorCode.MERGE_FAILED]: UiMessage.CACHE_ERROR_MERGE_FAILED, [CacheErrorCode.ENTRY_NOT_FOUND]: UiMessage.CACHE_ERROR_ENTRY_NOT_FOUND,
    [CacheErrorCode.JOB_NOT_FOUND]: UiMessage.CACHE_ERROR_JOB_NOT_FOUND, [CacheErrorCode.FILE_ACTION_FAILED]: UiMessage.CACHE_ERROR_FILE_ACTION_FAILED,
    [CacheErrorCode.PERMISSION_REQUIRED]: UiMessage.CACHE_ERROR_PERMISSION_REQUIRED,
    [CacheErrorCode.INTERNAL_ERROR]: UiMessage.CACHE_ERROR_INTERNAL_ERROR
  });

  /** @param {Document} doc @param {string} tag @param {string} [className] @returns {HTMLElement} */
  function el(doc, tag, className = "") {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  /** Creates a localized element tracked in `labels` for in-place language updates. */
  function textNode(doc, labels, tag, message, className = "") {
    const node = el(doc, tag, className);
    labels.set(node, message);
    return node;
  }

  /** Creates a localized button using `UiControl.button`. */
  function actionBtn(doc, labels, className, message, onClick) {
    const button = UiControl.button(doc, className, onClick);
    if (message) labels.set(button, message);
    return button;
  }

  /** Refreshes every tracked localized element in place. */
  function syncLabels(labels, language) {
    for (const [node, key] of labels) {
      const text = UiStrings.message(key, language);
      if (node.textContent !== text) node.textContent = text;
    }
  }

  /** Formats remaining seconds as `m:ss` or `h:mm:ss`. @param {number | null | undefined} seconds */
  function formatEta(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return "";
    const total = Math.round(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const pad = (value) => String(value).padStart(2, "0");
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(total % 60)}` : `${minutes}:${pad(total % 60)}`;
  }

  /** Parses a port string into an integer inside `1024..65535`. */
  function parsePortInput(value) {
    const text = String(value ?? "").trim();
    const port = /^\d+$/u.test(text) ? Number(text) : Number.NaN;
    return Number.isInteger(port) && port >= MIN_CACHE_PORT && port <= MAX_CACHE_PORT ? port : null;
  }

  /** Creates an expandable `<details>` disclosure for raw service error text. */
  function createErrorDetails(doc) {
    const details = el(doc, "details", "bibilili-cache-error-details");
    details.hidden = true;
    const summary = el(doc, "summary");
    const body = el(doc, "pre", "bibilili-cache-error-raw");
    details.append(summary, body);
    return { details, summary, body };
  }

  /** Updates an expandable `<details>` block and hides it when raw detail is empty. */
  function syncErrorDetails(parts, detail, language) {
    const text = typeof detail === "string" ? detail.trim() : "";
    parts.details.hidden = !text;
    if (!text) {
      parts.details.open = false;
      parts.body.textContent = "";
      return;
    }
    parts.summary.textContent = UiStrings.message(UiMessage.CACHE_ERROR_DETAIL_LABEL, language);
    if (parts.body.textContent !== text) parts.body.textContent = text;
  }

  /** Creates a status/alert box containing concise text, an optional Releases link, and raw error details. */
  function createNoticeBox(doc, className = "bibilili-cache-notice", role = "status") {
    const box = el(doc, "div", className);
    box.setAttribute("role", role);
    const text = el(doc, "p", "bibilili-cache-notice-text");
    const link = el(doc, "a", "bibilili-cache-notice-link");
    link.href = CACHE_RELEASES_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.hidden = true;
    const details = createErrorDetails(doc);
    box.append(text, link, details.details);
    return { box, text, link, details };
  }

  /** Renders readiness badge tone, text, non-ready remedy, Releases download link, and raw detail disclosure. */
  function renderReadinessStatus(badge, notice, controller, language, idleMessageKey) {
    const { readiness, checking, lastError } = controller;
    if (!readiness) {
      badge.dataset.readiness = checking ? "checking" : "idle";
      badge.dataset.tone = "idle";
      badge.textContent = UiStrings.message(checking ? UiMessage.CACHE_CHECKING_LABEL : idleMessageKey, language);
      notice.box.hidden = true;
      if (notice.link) notice.link.hidden = true;
      return;
    }
    const info = CacheController.readinessInfo(readiness, language);
    badge.dataset.readiness = readiness;
    badge.dataset.tone = readiness === CacheReadiness.READY ? "ok" : "error";
    badge.textContent = info.label;
    notice.box.hidden = !info.remedy;
    notice.text.textContent = info.remedy;
    if (notice.link) {
      const showLink = readiness === CacheReadiness.DISCONNECTED;
      notice.link.hidden = !showLink;
      if (showLink) notice.link.textContent = UiStrings.message(UiMessage.CACHE_DOWNLOAD_LINK_LABEL, language);
    }
    syncErrorDetails(notice.details, info.remedy ? lastError?.detail : null, language);
  }

  /** Creates a labeled native `<select>` row with localized choices. */
  function selectRow(doc, labels, name, labelMessage, choices, onChange, rowClass = "bibilili-settings-row") {
    const row = el(doc, "label", rowClass);
    const select = el(doc, "select", "bibilili-settings-select");
    select.name = name;
    for (const choice of choices) {
      const option = choice.message ? textNode(doc, labels, "option", choice.message) : el(doc, "option");
      option.value = String(choice.kind);
      if (!choice.message) option.textContent = String(choice.kind);
      select.append(option);
    }
    select.addEventListener("change", () => onChange(select.value));
    row.append(textNode(doc, labels, "span", labelMessage), select);
    return { row, select };
  }

  /** Creates a labeled text/password/number input row. */
  function inputRow(doc, labels, name, labelMessage, type, inputClass, onInput = null) {
    const row = el(doc, "label", "bibilili-settings-row");
    const input = el(doc, "input", inputClass);
    input.type = type;
    input.name = name;
    input.value = "";
    if (onInput) input.addEventListener("input", onInput);
    row.append(textNode(doc, labels, "span", labelMessage), input);
    return { row, input };
  }

  /** Creates a labeled checkbox row (switch or standard checkbox). */
  function checkRow(doc, labels, name, labelMessage, isSwitch, onChange) {
    const row = el(doc, "label", isSwitch ? "bibilili-settings-row" : "bibilili-cache-checkbox");
    const input = el(doc, "input", isSwitch ? "bibilili-settings-switch" : "");
    input.type = "checkbox";
    input.name = name;
    if (isSwitch) input.setAttribute("role", "switch");
    input.addEventListener("change", () => onChange(input.checked));
    const label = textNode(doc, labels, "span", labelMessage);
    if (isSwitch) row.append(label, input);
    else row.append(input, label);
    return { row, input };
  }

  /** Creates one tool status row with a hidden install hint paragraph. */
  function toolRow(doc, labels, toolName, hintMessage) {
    const row = el(doc, "div", "bibilili-settings-row");
    const name = el(doc, "span");
    name.textContent = toolName;
    const value = el(doc, "span", "bibilili-cache-tool-status");
    row.append(name, value);
    const hint = textNode(doc, labels, "p", hintMessage, "bibilili-settings-hint bibilili-cache-install-hint");
    hint.hidden = true;
    return { row, value, hint };
  }

  /** Creates a titled Settings section with an optional top divider. */
  function settingsSection(doc, labels, headingMessage, divider = true) {
    const section = el(doc, "section", divider ? "bibilili-settings-section bibilili-cache-section" : "bibilili-cache-section");
    section.append(textNode(doc, labels, "h3", headingMessage));
    return section;
  }

  /** Creates an inline status text node paired with an expandable error detail block. */
  function feedbackNodes(doc) {
    const status = el(doc, "span", "bibilili-cache-feedback");
    status.setAttribute("role", "status");
    return { status, details: createErrorDetails(doc) };
  }

  /**
   * Coordinates on-demand Local Cache readiness checks, pairing, service config,
   * queue polling, entry scanning, and scope resolution without making requests
   * on idle watch pages.
   */
  class CacheController {
    /** @param {CacheControllerOptions} [options] */
    constructor(options = {}) {
      this.options = options;
      this.client = options.client ?? new CacheClient();
      this.poller = options.poller ?? new CachePoller(this.client, {
        onSnapshot: (response) => this.handleJobsSnapshot(response)
      });
      this.pairing = { paired: false, port: DEFAULT_CACHE_PORT, loaded: false };
      this.status = null;
      this.readiness = null;
      this.lastError = null;
      this.checking = false;
      this.jobs = [];
      this.entries = [];
      this.entriesLoaded = false;
      this.pendingEntryRefresh = false;
      this.seenCompletedJobIds = new Set();
      this.openSurfaces = new Set();
      this.listeners = new Set();
      this.retestSeq = 0;
      this.entriesSeq = 0;
      this.enabled = options.getPreferences ? Boolean(options.getPreferences()?.features?.localCache) : true;
      this.disposed = false;
    }

    /** Returns localized label and non-ready remedy for a readiness state. */
    static readinessInfo(readiness, language) {
      const remedyKey = READINESS_REMEDIES[readiness] ?? null;
      return {
        label: UiStrings.message(READINESS_LABELS[readiness] ?? UiMessage.CACHE_DISCONNECTED_LABEL, language),
        remedy: remedyKey ? UiStrings.message(remedyKey, language) : ""
      };
    }

    /** Localizes one typed cache error payload while preserving raw detail. */
    static localizeError(error, language) {
      const detail = typeof error?.detail === "string" && error.detail.trim() ? error.detail.trim() : null;
      return { message: UiStrings.message(ERROR_MESSAGES[error?.code] ?? UiMessage.CACHE_ERROR_INTERNAL_ERROR, language), detail };
    }

    static qualityLabel(quality, language) {
      return QUALITY_MESSAGES[quality] ? UiStrings.message(QUALITY_MESSAGES[quality], language) : String(quality ?? "");
    }

    static scopeLabel(scope, language) {
      return SCOPE_MESSAGES[scope] ? UiStrings.message(SCOPE_MESSAGES[scope], language) : String(scope ?? "");
    }

    static jobStateLabel(state, language) {
      return JOB_STATE_MESSAGES[state] ? UiStrings.message(JOB_STATE_MESSAGES[state], language) : String(state ?? "");
    }

    static needsBatchConfirmation(count) { return Number.isFinite(count) && count > CACHE_BATCH_CONFIRM_THRESHOLD; }

    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }

    notify() {
      if (this.disposed) return;
      this.options.onChange?.();
      for (const listener of this.listeners) listener();
    }

    get isReady() { return this.readiness === CacheReadiness.READY; }
    get isConnected() { return this.status !== null; }

    context() {
      return this.options.getContext?.() ?? {
        href: window.location?.href ?? "", title: null, uploader: null, partsItems: [], collectionItems: []
      };
    }

    cachePreferences() {
      return this.options.getPreferences?.()?.cache ?? {
        quality: CacheQuality.BEST, container: CacheContainer.AUTO, subtitles: true, cover: true, concurrency: 1
      };
    }

    currentTarget() { return CacheTarget.fromUrl(this.context().href); }

    /**
     * Returns the current route's active job and recognized completed entry.
     * Falls back to a completed job only before scanned entries settle so
     * entries deleted from disk are never resurrected.
     */
    currentRouteMatch() {
      const target = this.currentTarget();
      if (!target) return { target: null, activeJob: null, completedEntry: null };
      const activeJob = this.jobs.find((job) => CachePoller.isActiveJob(job) && CacheTarget.matches(job, target)) ?? null;
      let completedEntry = this.entries.find((entry) => entry.recognized !== false && CacheTarget.matches(entry, target)) ?? null;
      if (!completedEntry && (!this.entriesLoaded || this.pendingEntryRefresh)) {
        const job = this.jobs.find((c) => c.state === CacheJobState.COMPLETED && c.entryId && CacheTarget.matches(c, target));
        if (job) {
          completedEntry = {
            id: job.entryId, recognized: true, watchId: job.watchId, page: job.page ?? null,
            title: job.title, actualQuality: job.actualQuality ?? null, qualityNote: job.qualityNote ?? null
          };
        }
      }
      return { target, activeJob, completedEntry };
    }

    /** Resolves deduplicated cache job items for one closed scope. */
    resolveScopeItems(scope) {
      const ctx = this.context();
      if (scope === CacheScope.CURRENT_PART) {
        const target = CacheTarget.fromUrl(ctx.href);
        if (!target) return [];
        return [{ watchId: target.watchId, page: target.page, ...(ctx.title ? { title: ctx.title } : {}), ...(ctx.uploader ? { uploader: ctx.uploader } : {}) }];
      }
      const list = scope === CacheScope.ALL_PARTS ? ctx.partsItems : scope === CacheScope.COLLECTION ? ctx.collectionItems : [];
      if (!Array.isArray(list) || list.length === 0) return [];
      const seen = new Set();
      const items = [];
      for (const entry of list) {
        const target = CacheTarget.fromUrl(entry?.targetUrl, ctx.href);
        const key = target ? `${target.watchId}#${target.page ?? ""}` : "";
        if (!target || seen.has(key)) continue;
        seen.add(key);
        const uploader = entry.uploader || (scope === CacheScope.ALL_PARTS ? ctx.uploader : null);
        items.push({ watchId: target.watchId, page: target.page, ...(entry.title ? { title: entry.title } : {}), ...(uploader ? { uploader } : {}) });
      }
      return items;
    }

    /** Returns available scopes for the current watch route in canonical order. */
    availableScopes() {
      const scopes = [];
      for (const [scope, minCount] of [[CacheScope.CURRENT_PART, 1], [CacheScope.ALL_PARTS, 2], [CacheScope.COLLECTION, 1]]) {
        const items = this.resolveScopeItems(scope);
        if (items.length >= minCount) scopes.push({ scope, items, count: items.length });
      }
      return scopes;
    }

    /** Enables or disables Local Cache activity, halting polling when turned off. */
    setEnabled(enabled) {
      const next = Boolean(enabled);
      if (this.enabled === next) return;
      this.enabled = next;
      if (!next) this.resetRuntimeState();
    }

    /** Clears transient state and stops polling without disposing the controller. */
    resetRuntimeState() {
      this.retestSeq += 1;
      this.entriesSeq += 1;
      this.checking = false;
      this.openSurfaces.clear();
      this.poller.stop();
      this.status = null;
      this.readiness = null;
      this.lastError = null;
      this.jobs = [];
      this.entries = [];
      this.entriesLoaded = false;
      this.pendingEntryRefresh = false;
      this.seenCompletedJobIds.clear();
      this.notify();
    }

    /** Requests optional loopback host permission synchronously for the Local Cache switch. */
    requestPermission(language) {
      return this.client.requestPermission(language);
    }

    /**
     * Reconciles a persisted `localCache: true` site preference with actual
     * extension loopback permission without sending any loopback HTTP request.
     */
    async verifyEnabledPermission() {
      if (this.disposed || !this.enabled) return true;
      const response = await this.client.hasPermission();
      if (this.disposed || !this.enabled) return false;
      if (response?.ok && response.data?.granted === false) {
        this.checkPermissionRevoked({
          ok: false,
          error: { code: CacheErrorCode.PERMISSION_REQUIRED, detail: null }
        });
        return false;
      }
      return true;
    }

    /** Turns Local Cache off cleanly when host permission was revoked externally. */
    checkPermissionRevoked(response) {
      if (this.disposed || response?.ok || response?.error?.code !== CacheErrorCode.PERMISSION_REQUIRED) {
        return false;
      }
      this.setEnabled(false);
      const preferences = this.options.getPreferences?.();
      if (preferences?.features?.localCache && this.options.onPreferencesChange) {
        this.options.onPreferencesChange({
          ...preferences,
          features: { ...preferences.features, localCache: false }
        });
      }
      return true;
    }

    /** Invokes one relay action only while enabled, turning Local Cache off on revocation. */
    async runChecked(invoke) {
      if (this.disposed || !this.enabled) {
        return { ok: false, error: { code: CacheErrorCode.PERMISSION_REQUIRED, detail: null } };
      }
      const response = await invoke();
      this.checkPermissionRevoked(response);
      return response;
    }

    /** Marks a cache UI surface (`settings`, `popup`, `panel`) open or closed. */
    setSurfaceOpen(surface, isOpen) {
      if (this.disposed || !surface) return;
      if (isOpen) {
        if (!this.enabled) return;
        const wasOpen = this.openSurfaces.has(surface);
        this.openSurfaces.add(surface);
        if (!wasOpen) void this.retest({ loadEntries: surface === "popup" || surface === "panel" });
      } else {
        this.openSurfaces.delete(surface);
        if (surface === "popup" || surface === "panel") this.poller.setSurfaceOpen(surface, false);
      }
    }

    /** Checks pairing state and local service readiness on demand. */
    async retest(options = {}) {
      if (this.disposed || !this.enabled) {
        return { ok: false, error: { code: CacheErrorCode.DISCONNECTED, detail: null } };
      }
      const seq = ++this.retestSeq;
      this.checking = true;
      this.notify();

      const [pairingRes, statusRes] = await Promise.all([this.client.getPairingState(), this.client.status()]);
      if (this.disposed || !this.enabled || seq !== this.retestSeq) return statusRes;
      if (pairingRes?.ok && pairingRes.data) {
        this.pairing = { paired: Boolean(pairingRes.data.paired), port: Number(pairingRes.data.port) || DEFAULT_CACHE_PORT, loaded: true };
      }
      this.checking = false;
      if (this.checkPermissionRevoked(statusRes)) return statusRes;
      if (statusRes?.ok && statusRes.data) {
        this.applyStatus(statusRes.data);
        const wantsQueue = this.openSurfaces.has("popup") || this.openSurfaces.has("panel");
        if (wantsQueue) {
          if (this.openSurfaces.has("popup")) this.poller.setSurfaceOpen("popup", true);
          if (this.openSurfaces.has("panel")) this.poller.setSurfaceOpen("panel", true);
        } else if (statusRes.data.activeJobs > 0) {
          this.poller.setHasActiveJobs(true);
          void this.poller.pollNow();
        }
        if ((options.loadEntries || wantsQueue) && statusRes.data.cacheDirAvailable !== false) void this.refreshEntries();
        this.notify();
      } else {
        this.markUnreachable(statusRes?.error ?? { code: CacheErrorCode.DISCONNECTED, detail: null });
      }
      return statusRes;
    }

    applyStatus(data) {
      this.status = data;
      this.readiness = Object.values(CacheReadiness).includes(data.readiness) ? data.readiness : CacheReadiness.READY;
      this.lastError = null;
    }

    /** Records a readiness-level failure and halts surface polling when unreachable. */
    markUnreachable(error) {
      const readiness = Object.values(CacheReadiness).includes(error?.code) ? error.code : CacheReadiness.DISCONNECTED;
      if (readiness === CacheReadiness.DISCONNECTED || readiness === CacheReadiness.UNAUTHORIZED) {
        this.status = null;
        this.poller.setSurfaceOpen("popup", false);
        this.poller.setSurfaceOpen("panel", false);
      }
      this.readiness = readiness;
      this.lastError = error ?? { code: readiness, detail: null };
      this.notify();
    }

    /** Refreshes the scanned cache folder entries from the service. */
    async refreshEntries() {
      if (this.disposed || !this.enabled) {
        return { ok: false, error: { code: CacheErrorCode.DISCONNECTED, detail: null } };
      }
      const seq = ++this.entriesSeq;
      const response = await this.client.entries();
      if (this.disposed || !this.enabled || seq !== this.entriesSeq) return response;
      this.pendingEntryRefresh = false;
      if (this.checkPermissionRevoked(response)) return response;
      if (response?.ok) {
        this.entries = Array.isArray(response.data?.entries) ? response.data.entries : [];
        this.entriesLoaded = true;
        this.notify();
      }
      return response;
    }

    /** Processes one polled `/api/v1/jobs` snapshot without re-scanning already-seen completions. */
    handleJobsSnapshot(response) {
      if (this.disposed || !this.enabled || !response) return;
      if (!response.ok) {
        if (this.checkPermissionRevoked(response)) return;
        if (response.error?.code === CacheErrorCode.DISCONNECTED || response.error?.code === CacheErrorCode.UNAUTHORIZED) {
          this.markUnreachable(response.error);
        }
        return;
      }
      const nextJobs = Array.isArray(response.data?.jobs) ? response.data.jobs : [];
      let newlyCompleted = false;
      for (const job of nextJobs) {
        if (CachePoller.isActiveJob(job)) this.seenCompletedJobIds.delete(job.id);
        else if (job.state === CacheJobState.COMPLETED && !this.seenCompletedJobIds.has(job.id)) {
          this.seenCompletedJobIds.add(job.id);
          newlyCompleted = true;
        }
      }
      this.jobs = nextJobs;
      if (newlyCompleted) {
        this.pendingEntryRefresh = true;
        void this.refreshEntries();
      }
      this.notify();
    }

    /** Stores pairing in extension-local storage and immediately retests readiness. */
    async savePairing(token, port) {
      if (this.disposed || !this.enabled) {
        return { ok: false, error: { code: CacheErrorCode.PERMISSION_REQUIRED, detail: null } };
      }
      const parsedPort = parsePortInput(port);
      if (parsedPort === null) {
        return { ok: false, error: { code: CacheErrorCode.INVALID_REQUEST, detail: `Port must be an integer between ${MIN_CACHE_PORT} and ${MAX_CACHE_PORT}.` } };
      }
      const trimmed = typeof token === "string" ? token.trim() : "";
      if (!trimmed && !this.pairing.paired) {
        return { ok: false, error: { code: CacheErrorCode.INVALID_REQUEST, detail: "Pairing token is required." } };
      }
      const response = await this.client.setPairing(trimmed ? { token: trimmed, port: parsedPort } : { port: parsedPort });
      if (this.disposed || !this.enabled || !response?.ok) return response;
      this.pairing = { paired: Boolean(response.data?.paired), port: Number(response.data?.port) || parsedPort, loaded: true };
      await this.retest({ loadEntries: this.openSurfaces.has("popup") || this.openSurfaces.has("panel") });
      return response;
    }

    /** Updates service-side configuration (`login`, `concurrency`, `cacheDir`). */
    async updateServiceConfig(patch) {
      const response = await this.runChecked(() => this.client.updateConfig(patch));
      if (!this.disposed && this.enabled && response?.ok && response.data) {
        this.applyStatus(response.data);
        this.notify();
      }
      return response;
    }

    /** Merges newly enqueued or retried jobs into the snapshot and arms polling. */
    mergeJobs(updatedJobs) {
      if (!Array.isArray(updatedJobs) || updatedJobs.length === 0) return;
      const byId = new Map(this.jobs.map((job) => [job.id, job]));
      for (const job of updatedJobs) {
        if (!job?.id) continue;
        if (CachePoller.isActiveJob(job)) this.seenCompletedJobIds.delete(job.id);
        byId.set(job.id, job);
      }
      this.jobs = [...byId.values()];
      const hasActive = CachePoller.hasActiveJobs(this.jobs);
      this.poller.setHasActiveJobs(hasActive);
      if (hasActive && (this.openSurfaces.has("popup") || this.openSurfaces.has("panel"))) void this.poller.pollNow();
      this.notify();
    }

    /** Shared job-submission helper used by `startCache` and `recache`. */
    async enqueueItems(items, scope, options = {}) {
      if (this.disposed || !this.enabled) {
        return { ok: false, error: { code: CacheErrorCode.PERMISSION_REQUIRED, detail: null } };
      }
      if (items.length === 0) return { ok: false, error: { code: CacheErrorCode.INVALID_WATCH_IDENTITY, detail: null } };
      const defaults = this.cachePreferences();
      const response = await this.runChecked(() => this.client.createJobs({
        items, scope,
        quality: options.quality ?? defaults.quality,
        container: options.container ?? defaults.container,
        subtitles: typeof options.subtitles === "boolean" ? options.subtitles : defaults.subtitles,
        cover: typeof options.cover === "boolean" ? options.cover : defaults.cover,
        recache: Boolean(options.recache)
      }));
      if (!this.disposed && this.enabled) {
        if (response?.ok) this.mergeJobs(response.data?.jobs);
        else if (Object.values(CacheReadiness).includes(response?.error?.code)) this.markUnreachable(response.error);
      }
      return response;
    }

    startCache(options = {}) {
      const scope = options.scope ?? CacheScope.CURRENT_PART;
      return this.enqueueItems(this.resolveScopeItems(scope), scope, options);
    }

    recache(target = null, options = {}) {
      const ctx = this.context();
      const item = target?.watchId
        ? { watchId: target.watchId, page: target.page ?? null, ...(target.title ? { title: target.title } : {}), ...(target.uploader ? { uploader: target.uploader } : {}) }
        : this.resolveScopeItems(CacheScope.CURRENT_PART)[0] ?? null;
      if (item && !item.title && ctx.title && CacheTarget.matches(item, this.currentTarget())) item.title = ctx.title;
      return this.enqueueItems(item ? [item] : [], CacheScope.CURRENT_PART, { ...options, recache: true });
    }

    async cancelJob(jobId) {
      const response = await this.runChecked(() => this.client.cancelJob(jobId));
      if (!this.disposed && this.enabled && response?.ok) {
        this.jobs = this.jobs.filter((job) => job.id !== jobId);
        this.poller.setHasActiveJobs(CachePoller.hasActiveJobs(this.jobs));
        this.notify();
      }
      return response;
    }

    async retryJob(jobId) {
      const response = await this.runChecked(() => this.client.retryJob(jobId));
      if (!this.disposed && this.enabled && response?.ok && response.data?.job) this.mergeJobs([response.data.job]);
      return response;
    }

    openEntry(entryId) { return this.runChecked(() => this.client.openEntry(entryId)); }
    revealEntry(entryId) { return this.runChecked(() => this.client.revealEntry(entryId)); }

    /** Deletes one cached entry and updates scanned entries immediately. */
    async deleteEntry(entryId) {
      const response = await this.runChecked(() => this.client.deleteEntry(entryId));
      if (!this.disposed && this.enabled && response?.ok) {
        this.entries = this.entries.filter((entry) => entry.id !== entryId);
        this.entriesLoaded = true;
        this.pendingEntryRefresh = false;
        this.notify();
      }
      return response;
    }

    revealFolder() { return this.runChecked(() => this.client.revealFolder()); }
    clearTemp() { return this.runChecked(() => this.client.clearTemp()); }
    openPanel() { this.options.onOpenPanel?.(); }

    destroy() {
      this.disposed = true;
      this.openSurfaces.clear();
      this.poller.dispose();
      this.listeners.clear();
    }
  }

  /**
   * Renders the Settings Cache tab: service readiness, pairing, login source,
   * downloader tools, default preferences, and cache folder actions.
   */
  class CacheSettingsView {
    /** @param {Document} document @param {CacheSettingsViewOptions} options */
    constructor(document, options) {
      this.document = document;
      this.options = options;
      this.controller = options.controller;
      this.root = null;
      this.language = "en";
      this.active = false;
      this.unsubscribe = null;
      this.labels = new Map();
      this.portDirty = false;
      this.loginDirty = false;
      this.folderDirty = false;
      this.savingFolder = false;
      this.pairingFeedback = this.loginFeedback = this.folderFeedback = null;
    }

    /** Builds stable Settings Cache controls once on first tab selection. */
    mount(parent) {
      if (this.root) return;
      const doc = this.document;
      this.root = el(doc, "div", "bibilili-cache-settings");
      this.root.append(
        this.buildServiceSection(doc), this.buildPairingSection(doc), this.buildLoginSection(doc),
        this.buildToolsSection(doc), this.buildDefaultsSection(doc), this.buildFolderSection(doc)
      );
      parent.append(this.root);
      this.unsubscribe = this.controller.subscribe(() => {
        if (!this.active) return;
        this.render(this.language);
        this.options.onLayoutChange?.();
      });
    }

    setActive(isActive) {
      if (this.active === isActive) return;
      this.active = isActive;
      this.controller.setSurfaceOpen("settings", isActive);
    }

    buildServiceSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_SERVICE_SECTION, false);
      const row = el(doc, "div", "bibilili-settings-row");
      const group = el(doc, "span", "bibilili-cache-status-group");
      this.readinessBadge = el(doc, "span", "bibilili-cache-badge");
      this.versionText = el(doc, "span", "bibilili-cache-version");
      group.append(this.readinessBadge, this.versionText);
      this.retestButton = actionBtn(doc, this.labels, "bibilili-settings-placement bibilili-cache-action",
        UiMessage.CACHE_RETEST_BUTTON, () => { void this.controller.retest(); });
      row.append(group, this.retestButton);
      this.statusNotice = createNoticeBox(doc);
      section.append(row, this.statusNotice.box);
      return section;
    }

    buildPairingSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_PAIRING_SECTION);
      const token = inputRow(doc, this.labels, "cachePairingToken", UiMessage.CACHE_PAIRING_TOKEN_LABEL, "password", "bibilili-cache-input");
      token.input.autocomplete = "off";
      const port = inputRow(doc, this.labels, "cachePort", UiMessage.CACHE_PORT_LABEL, "number", "bibilili-cache-input bibilili-cache-port-input", () => {
        this.portDirty = true;
      });
      Object.assign(port.input, { min: String(MIN_CACHE_PORT), max: String(MAX_CACHE_PORT), value: String(DEFAULT_CACHE_PORT) });
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      this.pairingButton = actionBtn(doc, this.labels, "bibilili-settings-placement bibilili-cache-action", null, () => { void this.handlePairingSave(); });
      const fb = feedbackNodes(doc);
      actions.append(this.pairingButton, fb.status);
      Object.assign(this, { tokenInput: token.input, portInput: port.input, pairingStatus: fb.status, pairingDetails: fb.details });
      section.append(token.row, port.row, actions, fb.details.details);
      return section;
    }

    buildLoginSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_LOGIN_SECTION);
      const mode = selectRow(doc, this.labels, "cacheLoginMode", UiMessage.CACHE_LOGIN_MODE_LABEL, LOGIN_MODE_CHOICES, () => {
        this.loginDirty = true;
        this.syncLoginVisibility();
      });
      const markDirty = () => { this.loginDirty = true; };
      const browser = inputRow(doc, this.labels, "cacheLoginBrowser", UiMessage.CACHE_LOGIN_BROWSER_LABEL, "text", "bibilili-cache-input", markDirty);
      const cookies = inputRow(doc, this.labels, "cacheLoginCookiesFile", UiMessage.CACHE_LOGIN_COOKIES_FILE_LABEL, "text", "bibilili-cache-input", markDirty);
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      this.loginSaveButton = actionBtn(doc, this.labels, "bibilili-settings-placement bibilili-cache-action",
        UiMessage.CACHE_LOGIN_SAVE_BUTTON, () => { void this.handleLoginSave(); });
      const fb = feedbackNodes(doc);
      actions.append(this.loginSaveButton, fb.status);
      Object.assign(this, {
        loginModeSelect: mode.select, browserRow: browser.row, browserInput: browser.input,
        cookiesFileRow: cookies.row, cookiesFileInput: cookies.input, loginStatus: fb.status, loginDetails: fb.details
      });
      section.append(mode.row, browser.row, cookies.row, actions, fb.details.details,
        textNode(doc, this.labels, "p", UiMessage.CACHE_LOGIN_HINT, "bibilili-settings-hint"));
      return section;
    }

    buildToolsSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_TOOLS_SECTION);
      const ytdlp = toolRow(doc, this.labels, "yt-dlp", UiMessage.CACHE_INSTALL_YTDLP_HINT);
      const ffmpeg = toolRow(doc, this.labels, "ffmpeg", UiMessage.CACHE_INSTALL_FFMPEG_HINT);
      Object.assign(this, { ytdlpValue: ytdlp.value, ytdlpHint: ytdlp.hint, ffmpegValue: ffmpeg.value, ffmpegHint: ffmpeg.hint });
      section.append(ytdlp.row, ytdlp.hint, ffmpeg.row, ffmpeg.hint);
      return section;
    }

    buildDefaultsSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_DEFAULTS_SECTION);
      const quality = selectRow(doc, this.labels, "cacheDefaultQuality", UiMessage.CACHE_DEFAULT_QUALITY_LABEL, QUALITY_CHOICES, (v) => this.updateCachePreference("quality", v));
      const container = selectRow(doc, this.labels, "cacheDefaultContainer", UiMessage.CACHE_CONTAINER_LABEL, CONTAINER_CHOICES, (v) => this.updateCachePreference("container", v));
      const subtitles = checkRow(doc, this.labels, "cacheDefaultSubtitles", UiMessage.CACHE_SUBTITLES_LABEL, true, (v) => this.updateCachePreference("subtitles", v));
      const cover = checkRow(doc, this.labels, "cacheDefaultCover", UiMessage.CACHE_COVER_LABEL, true, (v) => this.updateCachePreference("cover", v));
      const concurrency = selectRow(doc, this.labels, "cacheDefaultConcurrency", UiMessage.CACHE_CONCURRENCY_LABEL,
        CACHE_CONCURRENCIES.map((kind) => ({ kind })), (v) => {
          const limit = Number(v);
          this.updateCachePreference("concurrency", limit);
          if (this.controller.isConnected) void this.controller.updateServiceConfig({ concurrency: limit });
        });
      Object.assign(this, {
        qualitySelect: quality.select, containerSelect: container.select,
        subtitlesSwitch: subtitles.input, coverSwitch: cover.input, concurrencySelect: concurrency.select
      });
      section.append(quality.row, container.row, subtitles.row, cover.row, concurrency.row);
      return section;
    }

    buildFolderSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_FOLDER_SECTION);
      const pathField = inputRow(
        doc, this.labels, "cacheFolderPath", UiMessage.CACHE_FOLDER_PATH_LABEL,
        "text", "bibilili-cache-input bibilili-cache-folder-input",
        () => { this.folderDirty = true; }
      );
      this.folderInput = pathField.input;
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      this.folderSaveButton = actionBtn(doc, this.labels, "bibilili-settings-placement bibilili-cache-action",
        UiMessage.CACHE_FOLDER_SAVE_BUTTON, () => { void this.handleFolderSave(); });
      this.revealFolderButton = actionBtn(doc, this.labels, "bibilili-settings-placement bibilili-cache-action",
        UiMessage.CACHE_REVEAL_BUTTON, () => { void this.handleRevealFolder(); });
      this.clearTempButton = actionBtn(doc, this.labels, "bibilili-settings-placement bibilili-cache-action",
        UiMessage.CACHE_CLEAR_TEMP_BUTTON, () => { void this.handleClearTemp(); });
      actions.append(this.folderSaveButton, this.revealFolderButton, this.clearTempButton);
      const fb = feedbackNodes(doc);
      Object.assign(this, { folderStatus: fb.status, folderDetails: fb.details });
      section.append(pathField.row, actions, fb.status, fb.details.details);
      return section;
    }

    updateCachePreference(key, value) {
      const preferences = this.options.getPreferences();
      this.options.onPreferencesChange({ ...preferences, cache: { ...preferences.cache, [key]: value } });
    }

    async handlePairingSave() {
      this.pairingButton.disabled = true;
      const response = await this.controller.savePairing(this.tokenInput.value, this.portInput.value);
      this.pairingButton.disabled = false;
      if (response?.ok) {
        this.tokenInput.value = "";
        this.portDirty = false;
        this.pairingFeedback = { ok: true, messageKey: UiMessage.CACHE_PAIRING_SAVED_STATUS, error: null };
      } else {
        this.pairingFeedback = { ok: false, messageKey: null, error: response?.error ?? null };
      }
      this.render(this.language);
    }

    async handleLoginSave() {
      this.loginSaveButton.disabled = true;
      const mode = this.loginModeSelect.value;
      const response = await this.controller.updateServiceConfig({
        login: {
          mode,
          browser: mode === CacheLoginMode.BROWSER ? this.browserInput.value.trim() || null : null,
          cookiesFile: mode === CacheLoginMode.COOKIES_FILE ? this.cookiesFileInput.value.trim() || null : null
        }
      });
      this.loginSaveButton.disabled = false;
      if (response?.ok) this.loginDirty = false;
      this.loginFeedback = response?.ok
        ? { ok: true, messageKey: UiMessage.CACHE_CONFIG_SAVED, error: null }
        : { ok: false, messageKey: null, error: response?.error ?? null };
      this.render(this.language);
    }

    async handleFolderSave() {
      if (this.savingFolder) return;
      const cacheDir = this.folderInput.value.trim();
      if (!cacheDir) {
        this.folderFeedback = { ok: false, messageKey: null, error: { code: CacheErrorCode.INVALID_REQUEST, detail: null } };
        this.render(this.language);
        return;
      }
      this.savingFolder = true;
      this.folderSaveButton.disabled = true;
      const response = await this.controller.updateServiceConfig({ cacheDir });
      this.savingFolder = false;
      if (response?.ok) {
        this.folderDirty = false;
        if (response.data?.cacheDir) this.folderInput.value = response.data.cacheDir;
        this.folderFeedback = { ok: true, messageKey: UiMessage.CACHE_CONFIG_SAVED, error: null };
      } else {
        this.folderFeedback = response?.error ? { ok: false, messageKey: null, error: response.error } : null;
      }
      this.render(this.language);
    }

    async handleRevealFolder() {
      const response = await this.controller.revealFolder();
      this.folderFeedback = response?.ok ? null : { ok: false, error: response?.error ?? null };
      this.render(this.language);
    }

    async handleClearTemp() {
      this.clearTempButton.disabled = true;
      const response = await this.controller.clearTemp();
      this.clearTempButton.disabled = false;
      this.folderFeedback = response?.ok
        ? { ok: true, removedCount: Number(response.data?.removedCount ?? 0), error: null }
        : { ok: false, removedCount: null, error: response?.error ?? null };
      this.render(this.language);
    }

    syncLoginVisibility() {
      const mode = this.loginModeSelect.value;
      this.browserRow.hidden = mode !== CacheLoginMode.BROWSER;
      this.cookiesFileRow.hidden = mode !== CacheLoginMode.COOKIES_FILE;
    }

    /** Refreshes all labels, status indicators, and values in place. */
    render(language) {
      this.language = language;
      if (!this.root) return;
      const message = (key, subs) => UiStrings.message(key, language, subs);
      syncLabels(this.labels, language);

      const { status, checking, pairing } = this.controller;
      this.retestButton.disabled = checking;
      renderReadinessStatus(this.readinessBadge, this.statusNotice, this.controller, language, UiMessage.CACHE_STATUS_LABEL);
      this.versionText.textContent = status?.serviceVersion ? `${message(UiMessage.CACHE_SERVICE_VERSION_LABEL)}: v${status.serviceVersion}` : "";
      this.versionText.hidden = !status?.serviceVersion;

      // Pairing never populates or displays a raw saved token.
      this.tokenInput.placeholder = message(pairing.paired ? UiMessage.CACHE_PAIRING_SAVED_PLACEHOLDER : UiMessage.CACHE_PAIRING_TOKEN_PLACEHOLDER);
      this.pairingButton.textContent = message(pairing.paired ? UiMessage.CACHE_PAIRING_REPAIR_BUTTON : UiMessage.CACHE_PAIRING_SAVE_BUTTON);
      if (pairing.loaded && !this.portDirty && this.document.activeElement !== this.portInput) this.portInput.value = String(pairing.port);
      this.renderFeedback(this.pairingFeedback, this.pairingStatus, this.pairingDetails, language);

      this.browserInput.placeholder = message(UiMessage.CACHE_LOGIN_BROWSER_PLACEHOLDER);
      this.cookiesFileInput.placeholder = message(UiMessage.CACHE_LOGIN_COOKIES_FILE_PLACEHOLDER);
      this.loginSaveButton.disabled = !status;
      if (status?.login && !this.loginDirty && ![this.loginModeSelect, this.browserInput, this.cookiesFileInput].includes(this.document.activeElement)) {
        this.loginModeSelect.value = status.login.mode ?? CacheLoginMode.NONE;
        this.browserInput.value = status.login.browser ?? "";
        this.cookiesFileInput.value = status.login.cookiesFile ?? "";
      }
      this.syncLoginVisibility();
      const loginError = !this.loginFeedback?.ok && this.loginFeedback?.error ? this.loginFeedback.error : status?.login?.error ?? null;
      this.renderFeedback(loginError ? { ok: false, error: loginError } : this.loginFeedback, this.loginStatus, this.loginDetails, language);

      this.renderTool(this.ytdlpValue, this.ytdlpHint, status?.tools?.downloader ?? null, language);
      this.renderTool(this.ffmpegValue, this.ffmpegHint, status?.tools?.ffmpeg ?? null, language);

      const prefs = this.options.getPreferences().cache;
      if (this.qualitySelect.value !== prefs.quality) this.qualitySelect.value = prefs.quality;
      if (this.containerSelect.value !== prefs.container) this.containerSelect.value = prefs.container;
      this.subtitlesSwitch.checked = prefs.subtitles;
      this.coverSwitch.checked = prefs.cover;
      if (this.concurrencySelect.value !== String(prefs.concurrency)) this.concurrencySelect.value = String(prefs.concurrency);

      const canEditFolder = Boolean(status);
      this.folderInput.disabled = !canEditFolder;
      this.folderInput.placeholder = message(canEditFolder ? UiMessage.CACHE_FOLDER_PATH_PLACEHOLDER : UiMessage.CACHE_FOLDER_UNKNOWN);
      if (!this.folderDirty && this.document.activeElement !== this.folderInput) {
        this.folderInput.value = status?.cacheDir ?? "";
      }
      this.folderSaveButton.disabled = !canEditFolder || this.savingFolder;
      this.revealFolderButton.disabled = !canEditFolder;
      this.clearTempButton.disabled = !canEditFolder;
      if (this.folderFeedback?.ok && Number.isFinite(this.folderFeedback.removedCount)) {
        this.folderStatus.dataset.state = "ok";
        this.folderStatus.textContent = message(UiMessage.CACHE_TEMP_CLEARED, [String(this.folderFeedback.removedCount)]);
        syncErrorDetails(this.folderDetails, null, language);
      } else {
        this.renderFeedback(this.folderFeedback, this.folderStatus, this.folderDetails, language);
      }
    }

    renderTool(valueEl, hintEl, tool, language) {
      if (!tool) {
        valueEl.dataset.state = "unknown";
        valueEl.textContent = "—";
        hintEl.hidden = true;
        return;
      }
      valueEl.dataset.state = tool.available ? "available" : "missing";
      valueEl.textContent = tool.available
        ? (tool.version ? UiStrings.message(UiMessage.CACHE_TOOL_AVAILABLE, language, [tool.version])
          : UiStrings.message(UiMessage.CACHE_TOOL_AVAILABLE_NO_VERSION, language))
        : UiStrings.message(UiMessage.CACHE_TOOL_MISSING, language);
      hintEl.hidden = tool.available;
    }

    renderFeedback(feedback, statusEl, detailsParts, language) {
      if (!feedback) {
        statusEl.textContent = "";
        delete statusEl.dataset.state;
        syncErrorDetails(detailsParts, null, language);
        return;
      }
      if (feedback.ok && feedback.messageKey) {
        statusEl.dataset.state = "ok";
        statusEl.textContent = UiStrings.message(feedback.messageKey, language);
        syncErrorDetails(detailsParts, null, language);
      } else if (feedback.error) {
        const localized = CacheController.localizeError(feedback.error, language);
        statusEl.dataset.state = "error";
        statusEl.textContent = localized.message;
        syncErrorDetails(detailsParts, localized.detail, language);
      }
    }

    destroy() {
      this.setActive(false);
      this.unsubscribe?.();
      this.unsubscribe = null;
    }
  }

  /**
   * Renders the nonmodal Cache Popup anchored to the watch action or More button.
   * Closing the popup leaves active jobs running.
   */
  class CachePopupView {
    /** @param {Document} document @param {CachePopupViewOptions} options */
    constructor(document, options) {
      this.document = document;
      this.options = options;
      this.controller = options.controller;
      this.panel = new PopupPanel(document, "bibilili-cache-popup");
      this.panel.onClose = () => {
        this.pendingConfirmCount = 0;
        this.actionError = null;
        this.controller.setSurfaceOpen("popup", false);
        this.options.onClose?.();
      };
      this.language = "en";
      this.labels = new Map();
      this.jobRows = new Map();
      this.selectedQuality = CacheQuality.BEST;
      this.selectedScope = CacheScope.CURRENT_PART;
      this.subtitles = true;
      this.cover = true;
      this.pendingConfirmCount = 0;
      this.actionError = null;
      this.submitting = false;
      this.unsubscribe = this.controller.subscribe(() => { if (this.panel.isOpen) this.render(); });
    }

    get isOpen() { return this.panel.isOpen; }
    setLanguage(language) { this.language = language; if (this.panel.isOpen) this.render(); }
    toggle(anchor) { if (this.panel.isOpen) this.panel.close(true); else this.open(anchor); }
    close(restoreFocus = false) { this.panel.close(restoreFocus); }

    /** Opens the popup, seeds defaults from preferences, and checks readiness. */
    open(anchor) {
      if (!this.controller.enabled) return;
      this.ensure();
      const defaults = this.controller.cachePreferences();
      Object.assign(this, {
        selectedQuality: defaults.quality, selectedScope: CacheScope.CURRENT_PART,
        subtitles: defaults.subtitles, cover: defaults.cover, pendingConfirmCount: 0, actionError: null
      });
      this.render();
      this.options.onOpen?.();
      this.panel.open(anchor);
      this.controller.setSurfaceOpen("popup", true);
    }

    /** Allocates stable popup controls once; rebuilt cleanly if destroyed. */
    ensure() {
      if (this.panel.root) return;
      const doc = this.document;
      this.panel.ensure();
      this.panel.root.id = CACHE_POPUP_ID;
      this.statusNotice = createNoticeBox(doc);
      const body = el(doc, "div", "bibilili-cache-popup-body");
      body.append(this.statusNotice.box, this.buildCachedBanner(doc), this.buildControls(doc), this.buildQueueSection(doc));
      this.panel.root.append(this.buildHeader(doc), body, this.buildFooter(doc));
    }

    buildHeader(doc) {
      const header = el(doc, "div", "bibilili-popup-header bibilili-cache-popup-header");
      header.append(textNode(doc, this.labels, "div", UiMessage.CACHE_LABEL, "bibilili-cache-popup-title"));
      this.readinessBadge = el(doc, "span", "bibilili-cache-badge");
      this.retestButton = UiControl.button(doc, "bibilili-popup-close bibilili-cache-retest", () => { void this.controller.retest({ loadEntries: true }); });
      this.retestButton.append(UiControl.icon(doc, "refresh"));
      this.closeButton = UiControl.button(doc, "bibilili-popup-close", () => this.panel.close(true));
      this.closeButton.append(UiControl.icon(doc, "close"));
      header.append(this.readinessBadge, this.retestButton, this.closeButton);
      return header;
    }

    buildCachedBanner(doc) {
      this.cachedBox = el(doc, "div", "bibilili-cache-existing");
      this.cachedBox.hidden = true;
      this.cachedSummary = el(doc, "div", "bibilili-cache-existing-summary");
      this.cachedQualityNote = el(doc, "p", "bibilili-cache-quality-note");
      this.cachedQualityNote.hidden = true;
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      const entryBtn = (msg, fn) => actionBtn(doc, this.labels, "bibilili-cache-secondary", msg, () => {
        const entry = this.controller.currentRouteMatch().completedEntry;
        if (entry) void this.runAction(() => fn(entry));
      });
      this.cachedOpenButton = entryBtn(UiMessage.CACHE_OPEN_BUTTON, (e) => this.controller.openEntry(e.id));
      this.cachedRevealButton = entryBtn(UiMessage.CACHE_REVEAL_BUTTON, (e) => this.controller.revealEntry(e.id));
      this.cachedRecacheButton = actionBtn(doc, this.labels, "bibilili-cache-secondary", UiMessage.CACHE_RECACHE_BUTTON, () => {
        void this.runAction(() => this.controller.recache(this.controller.currentRouteMatch().completedEntry, this.currentOptions()));
      });
      actions.append(this.cachedOpenButton, this.cachedRevealButton, this.cachedRecacheButton);
      this.cachedBox.append(this.cachedSummary, this.cachedQualityNote, actions);
      return this.cachedBox;
    }

    buildControls(doc) {
      const controls = el(doc, "div", "bibilili-cache-controls");
      const quality = selectRow(doc, this.labels, "cacheQuality", UiMessage.CACHE_QUALITY_LABEL, QUALITY_CHOICES, (v) => {
        this.selectedQuality = v; this.pendingConfirmCount = 0; this.render();
      }, "bibilili-cache-control-row");
      const scope = selectRow(doc, this.labels, "cacheScope", UiMessage.CACHE_SCOPE_LABEL, [], (v) => {
        this.selectedScope = v; this.pendingConfirmCount = 0; this.render();
      }, "bibilili-cache-control-row");
      const companions = el(doc, "div", "bibilili-cache-companions");
      const sub = checkRow(doc, this.labels, "cacheSubtitles", UiMessage.CACHE_SUBTITLES_LABEL, false, (v) => { this.subtitles = v; });
      const cover = checkRow(doc, this.labels, "cacheCover", UiMessage.CACHE_COVER_LABEL, false, (v) => { this.cover = v; });
      companions.append(sub.row, cover.row);

      this.startButton = UiControl.button(doc, "bibilili-cache-primary", () => { void this.handleStartClick(); });
      this.confirmBar = el(doc, "div", "bibilili-cache-confirm");
      this.confirmBar.hidden = true;
      this.confirmText = el(doc, "p", "bibilili-cache-confirm-text");
      const confirmActions = el(doc, "div", "bibilili-cache-inline-actions");
      this.confirmAcceptButton = actionBtn(doc, this.labels, "bibilili-cache-primary", UiMessage.CACHE_CONFIRM_BUTTON, () => { void this.submitStartCache(); });
      this.confirmCancelButton = actionBtn(doc, this.labels, "bibilili-cache-secondary", UiMessage.CACHE_CANCEL_BUTTON, () => {
        this.pendingConfirmCount = 0; this.render();
      });
      confirmActions.append(this.confirmAcceptButton, this.confirmCancelButton);
      this.confirmBar.append(this.confirmText, confirmActions);

      const errorNotice = createNoticeBox(doc, "bibilili-cache-action-error", "alert");
      errorNotice.box.hidden = true;
      Object.assign(this, {
        qualitySelect: quality.select, scopeSelect: scope.select, subtitlesInput: sub.input, coverInput: cover.input,
        actionErrorBox: errorNotice.box, actionErrorText: errorNotice.text, actionErrorDetails: errorNotice.details
      });
      controls.append(quality.row, scope.row, companions, this.startButton, this.confirmBar, errorNotice.box);
      return controls;
    }

    buildQueueSection(doc) {
      const section = el(doc, "section", "bibilili-cache-queue-section");
      section.append(textNode(doc, this.labels, "h3", UiMessage.CACHE_QUEUE_LABEL));
      this.queueEmpty = textNode(doc, this.labels, "p", UiMessage.CACHE_QUEUE_EMPTY, "bibilili-cache-queue-empty");
      this.queueList = el(doc, "ol", "bibilili-cache-queue-list");
      section.append(this.queueEmpty, this.queueList);
      return section;
    }

    buildFooter(doc) {
      const footer = el(doc, "div", "bibilili-cache-popup-footer");
      this.openPanelButton = actionBtn(doc, this.labels, "bibilili-cache-footer-link", UiMessage.CACHE_OPEN_PANEL_BUTTON, () => {
        this.panel.close(false);
        this.controller.openPanel();
      });
      this.openFolderButton = UiControl.button(doc, "bibilili-cache-footer-link", () => { void this.runAction(() => this.controller.revealFolder()); });
      this.openFolderButton.append(UiControl.icon(doc, "folder"), textNode(doc, this.labels, "span", UiMessage.CACHE_OPEN_FOLDER_BUTTON));
      footer.append(this.openPanelButton, this.openFolderButton);
      return footer;
    }

    currentOptions() {
      return { quality: this.selectedQuality, container: this.controller.cachePreferences().container, subtitles: this.subtitles, cover: this.cover };
    }

    async runAction(action) {
      this.actionError = null;
      const response = await action();
      if (response && !response.ok) this.actionError = response.error;
      if (this.panel.isOpen) this.render();
      return response;
    }

    async handleStartClick() {
      const scopes = this.controller.availableScopes();
      const selected = scopes.find((entry) => entry.scope === this.selectedScope) ?? scopes[0];
      if (!selected) return;
      if (CacheController.needsBatchConfirmation(selected.count)) {
        this.pendingConfirmCount = selected.count;
        this.render();
        return;
      }
      await this.submitStartCache();
    }

    async submitStartCache() {
      this.pendingConfirmCount = 0;
      this.submitting = true;
      this.render();
      try {
        await this.runAction(() => this.controller.startCache({ scope: this.selectedScope, ...this.currentOptions() }));
      } finally {
        this.submitting = false;
        if (this.panel.isOpen) this.render();
      }
    }

    createJobRow(jobId) {
      const doc = this.document;
      const row = el(doc, "li", "bibilili-cache-job-row");
      const top = el(doc, "div", "bibilili-cache-job-top");
      const title = el(doc, "span", "bibilili-cache-job-title");
      const actions = el(doc, "div", "bibilili-cache-job-actions");
      const rowBtn = (fn) => UiControl.button(doc, "bibilili-cache-row-button", fn);
      const entryAction = (fn) => () => {
        const job = this.controller.jobs.find((c) => c.id === jobId);
        if (job?.entryId) void this.runAction(() => fn(job.entryId));
      };
      const cancelButton = rowBtn(() => { void this.runAction(() => this.controller.cancelJob(jobId)); });
      const retryButton = rowBtn(() => { void this.runAction(() => this.controller.retryJob(jobId)); });
      const openButton = rowBtn(entryAction((id) => this.controller.openEntry(id)));
      const revealButton = rowBtn(entryAction((id) => this.controller.revealEntry(id)));
      actions.append(cancelButton, retryButton, openButton, revealButton);
      top.append(title, actions);
      const meta = el(doc, "div", "bibilili-cache-job-meta");
      const progressTrack = el(doc, "div", "bibilili-cache-progress");
      const progressFill = el(doc, "div", "bibilili-cache-progress-fill");
      progressTrack.append(progressFill);
      const note = el(doc, "p", "bibilili-cache-quality-note");
      note.hidden = true;
      const errorText = el(doc, "p", "bibilili-cache-job-error");
      errorText.hidden = true;
      const errorDetails = createErrorDetails(doc);
      row.append(top, meta, progressTrack, note, errorText, errorDetails.details);
      return { row, title, meta, progressTrack, progressFill, note, errorText, errorDetails, cancelButton, retryButton, openButton, revealButton };
    }

    /** Reconciles header, readiness, current-video controls, and queue rows in place. */
    render() {
      if (!this.panel.root) return;
      const lang = this.language;
      const message = (key, subs) => UiStrings.message(key, lang, subs);
      this.panel.root.lang = lang;
      this.panel.root.setAttribute("aria-label", message(UiMessage.CACHE_LABEL));
      UiControl.setLabel(this.closeButton, message(UiMessage.CLOSE_LABEL));
      UiControl.setLabel(this.retestButton, message(UiMessage.CACHE_RETEST_BUTTON));
      syncLabels(this.labels, lang);

      const { checking, isReady, isConnected, jobs } = this.controller;
      this.retestButton.disabled = checking;
      renderReadinessStatus(this.readinessBadge, this.statusNotice, this.controller, lang, UiMessage.CACHE_CHECKING_LABEL);

      const { completedEntry } = this.controller.currentRouteMatch();
      this.cachedBox.hidden = !completedEntry;
      if (completedEntry) {
        this.cachedSummary.textContent = completedEntry.actualQuality
          ? message(UiMessage.CACHE_CACHED_SUMMARY, [completedEntry.actualQuality]) : message(UiMessage.CACHE_CACHED_LABEL);
        this.cachedQualityNote.textContent = completedEntry.qualityNote ?? "";
        this.cachedQualityNote.hidden = !completedEntry.qualityNote;
        this.cachedOpenButton.disabled = !isConnected;
        this.cachedRevealButton.disabled = !isConnected;
        this.cachedRecacheButton.disabled = !isReady || this.submitting;
      }

      const scopes = this.controller.availableScopes();
      if (!scopes.some((entry) => entry.scope === this.selectedScope)) {
        this.selectedScope = scopes[0]?.scope ?? CacheScope.CURRENT_PART;
        this.pendingConfirmCount = 0;
      }
      this.renderScopeOptions(scopes, lang);
      const activeScope = scopes.find((entry) => entry.scope === this.selectedScope) ?? null;
      if (this.qualitySelect.value !== this.selectedQuality) this.qualitySelect.value = this.selectedQuality;
      if (activeScope && this.scopeSelect.value !== activeScope.scope) this.scopeSelect.value = activeScope.scope;
      this.scopeSelect.disabled = scopes.length <= 1;
      this.subtitlesInput.checked = this.subtitles;
      this.coverInput.checked = this.cover;

      const count = activeScope?.count ?? 0;
      this.startButton.textContent = count > 1 ? message(UiMessage.CACHE_START_COUNT_BUTTON, [String(count)]) : message(UiMessage.CACHE_START_BUTTON);
      this.startButton.disabled = !isReady || count === 0 || this.submitting;

      const showConfirm = this.pendingConfirmCount > CACHE_BATCH_CONFIRM_THRESHOLD;
      this.confirmBar.hidden = !showConfirm;
      if (showConfirm) this.confirmText.textContent = message(UiMessage.CACHE_CONFIRM_BATCH, [String(this.pendingConfirmCount)]);

      this.actionErrorBox.hidden = !this.actionError;
      if (this.actionError) {
        const localized = CacheController.localizeError(this.actionError, lang);
        this.actionErrorText.textContent = localized.message;
        syncErrorDetails(this.actionErrorDetails, localized.detail, lang);
      }

      this.renderQueue(jobs, lang);
      this.openFolderButton.disabled = !isConnected;
      if (this.panel.isOpen) this.panel.position();
    }

    renderScopeOptions(scopes, language) {
      const existing = [...this.scopeSelect.children];
      const matches = existing.length === scopes.length && existing.every((opt, i) => opt.value === scopes[i].scope);
      const options = matches ? existing : scopes.map(({ scope }) => {
        const opt = el(this.document, "option");
        opt.value = scope;
        return opt;
      });
      scopes.forEach(({ scope, count }, index) => {
        const base = CacheController.scopeLabel(scope, language);
        const text = scope === CacheScope.CURRENT_PART ? base : UiStrings.message(UiMessage.CACHE_SCOPE_COUNT, language, [base, String(count)]);
        if (options[index].textContent !== text) options[index].textContent = text;
      });
      if (!matches) this.scopeSelect.replaceChildren(...options);
    }

    renderQueue(jobs, language) {
      this.queueEmpty.hidden = jobs.length > 0;
      const seen = new Set();
      let previous = null;
      for (const job of jobs) {
        seen.add(job.id);
        let parts = this.jobRows.get(job.id);
        if (!parts) {
          parts = this.createJobRow(job.id);
          this.jobRows.set(job.id, parts);
        }
        UiControl.place(this.queueList, parts.row, previous);
        previous = parts.row;
        this.renderJobRow(parts, job, language);
      }
      for (const [id, parts] of this.jobRows) {
        if (seen.has(id)) continue;
        parts.row.remove();
        this.jobRows.delete(id);
      }
    }

    renderJobRow(parts, job, language) {
      const message = (key, subs) => UiStrings.message(key, language, subs);
      const title = job.title || job.watchId;
      parts.row.dataset.state = job.state;
      parts.title.textContent = title;
      parts.title.title = title;

      const isActive = CachePoller.isActiveJob(job);
      const isFailed = job.state === CacheJobState.FAILED;
      const isCompleted = job.state === CacheJobState.COMPLETED;
      const isDownloading = job.state === CacheJobState.DOWNLOADING;
      const showProgress = isDownloading || job.state === CacheJobState.MERGING;

      const metaParts = [
        CacheController.scopeLabel(job.scope, language),
        CacheController.qualityLabel(job.requestedQuality, language),
        CacheController.jobStateLabel(job.state, language)
      ];
      if (showProgress && Number.isFinite(job.progress)) metaParts.push(`${Math.round(job.progress)}%`);
      if (isDownloading && job.speed) metaParts.push(job.speed);
      const eta = isDownloading ? formatEta(job.eta) : "";
      if (eta) metaParts.push(message(UiMessage.CACHE_ETA_LABEL, [eta]));
      parts.meta.textContent = metaParts.join(" · ");

      parts.progressTrack.hidden = !showProgress;
      if (showProgress) {
        const pct = Number.isFinite(job.progress) ? Math.max(0, Math.min(100, job.progress)) : (isDownloading ? 0 : 100);
        parts.progressFill.style.width = `${pct}%`;
      }
      parts.note.hidden = !(isCompleted && job.qualityNote);
      parts.note.textContent = isCompleted && job.qualityNote ? job.qualityNote : "";

      const localized = isFailed && job.error ? CacheController.localizeError(job.error, language) : null;
      parts.errorText.hidden = !localized;
      parts.errorText.textContent = localized?.message ?? "";
      syncErrorDetails(parts.errorDetails, localized?.detail ?? null, language);

      const canFileAction = isCompleted && Boolean(job.entryId);
      for (const [button, visible, key] of [
        [parts.cancelButton, isActive, UiMessage.CACHE_CANCEL_BUTTON],
        [parts.retryButton, isFailed, UiMessage.CACHE_RETRY_BUTTON],
        [parts.openButton, canFileAction, UiMessage.CACHE_OPEN_BUTTON],
        [parts.revealButton, canFileAction, UiMessage.CACHE_REVEAL_BUTTON]
      ]) {
        button.hidden = !visible;
        UiControl.setTextButtonLabel(button, message(key));
      }
    }

    destroy() {
      this.panel.destroy();
      this.labels.clear();
      this.jobRows.clear();
    }

    dispose() {
      this.destroy();
      this.unsubscribe?.();
      this.unsubscribe = null;
    }
  }

  /**
   * @typedef {object} CacheWatchContext
   * @property {string} href Current watch URL.
   * @property {string | null} title Current video title.
   * @property {string | null} uploader Current uploader name.
   * @property {Array<{ targetUrl?: string, title?: string, uploader?: string }>} partsItems Discovered parts items.
   * @property {Array<{ targetUrl?: string, title?: string, uploader?: string }>} collectionItems Discovered collection items.
   */

  /**
   * @typedef {object} CacheControllerOptions
   * @property {CacheClient} [client] Relay client addressing `bibilili-cache`.
   * @property {CachePoller} [poller] On-demand queue poller.
   * @property {() => SettingsPreferenceRecord} [getPreferences] Reads current extension preferences.
   * @property {(next: SettingsPreferenceRecord) => void} [onPreferencesChange] Persists extension preferences.
   * @property {() => CacheWatchContext} [getContext] Reads current watch route and source items.
   * @property {() => void} [onOpenPanel] Callback opening the full Cache Panel overlay.
   * @property {() => void} [onChange] Host notification when cache state updates.
   */

  /**
   * @typedef {object} CacheSettingsViewOptions
   * @property {CacheController} controller Shared Local Cache controller.
   * @property {() => SettingsPreferenceRecord} getPreferences Reads current extension preferences.
   * @property {(next: SettingsPreferenceRecord) => void} onPreferencesChange Persists extension preferences.
   * @property {() => void} [onLayoutChange] Repositions the containing settings popup after content height changes.
   */

  /**
   * @typedef {object} CachePopupViewOptions
   * @property {CacheController} controller Shared Local Cache controller.
   * @property {() => void} [onOpen] Dismisses sibling popups before opening.
   * @property {() => void} [onClose] Syncs launcher state after closing.
   */

  const CacheUiHelpers = Object.freeze({
    el, textNode, actionBtn, syncLabels, createNoticeBox, syncErrorDetails, renderReadinessStatus, formatEta
  });

  window.__bibililiCache = Object.freeze({
    CACHE_POPUP_ID, CACHE_BATCH_CONFIRM_THRESHOLD, DEFAULT_CACHE_PORT,
    CacheController, CacheSettingsView, CachePopupView, CacheUiHelpers, formatEta
  });
})();
