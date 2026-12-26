(() => {
  "use strict";

  const { UiControl, PopupPanel } = window.__bibililiControls;
  const { UiMessage, UiStrings } = window.__bibililiI18n;
  const { CacheQuality, CacheContainer, CACHE_CONCURRENCIES } = window.__bibililiStorageState;
  const {
    CacheReadiness, CacheScope, CacheJobState, CacheLoginMode, CacheQualityNoteCode,
    CacheErrorCode, CacheTarget, CacheClient, CachePoller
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
  const SETTINGS_ACTION_CODES = new Set([
    CacheErrorCode.UNAUTHORIZED, CacheErrorCode.MISSING_DOWNLOADER, CacheErrorCode.MISSING_FFMPEG,
    CacheErrorCode.CACHE_FOLDER_UNAVAILABLE, CacheErrorCode.COOKIE_SOURCE_ERROR, CacheErrorCode.LOGIN_REQUIRED
  ]);
  const QUALITY_NOTE_CODES = new Set(Object.values(CacheQualityNoteCode));
  const QUALITY_NOTE_MESSAGES = Object.freeze({
    [CacheQualityNoteCode.BELOW_CEILING_NO_LOGIN]: UiMessage.CACHE_QUALITY_NOTE_BELOW_NO_LOGIN,
    [CacheQualityNoteCode.BELOW_CEILING_UNAVAILABLE]: UiMessage.CACHE_QUALITY_NOTE_BELOW_UNAVAILABLE,
    [CacheQualityNoteCode.BEST_WITHOUT_LOGIN]: UiMessage.CACHE_QUALITY_NOTE_BEST_NO_LOGIN
  });
  const LEGACY_QUALITY_NOTE_PATTERNS = Object.freeze([
    {
      code: CacheQualityNoteCode.BELOW_CEILING_NO_LOGIN,
      pattern: /^Downloaded (.+?) instead of (.+?); configure a Bilibili login source in Cache settings for higher streams\.$/u
    },
    {
      code: CacheQualityNoteCode.BELOW_CEILING_UNAVAILABLE,
      pattern: /^Downloaded (.+?) instead of (.+?); higher streams were unavailable for this video\.$/u
    },
    {
      code: CacheQualityNoteCode.BEST_WITHOUT_LOGIN,
      pattern: /^Downloaded (.+?) without Bilibili login; configure a browser profile or cookies file for 1080P and higher streams\.$/u
    }
  ]);
  const SETTINGS_ACTION_BUTTON_CLASS = "bibilili-settings-placement bibilili-cache-action";

  const { el, textNode, actionBtn, syncLabels } = UiControl;

  /** Formats remaining seconds as `m:ss` or `h:mm:ss`. @param {number | null | undefined} seconds */
  function formatEta(seconds) {
    return UiStrings.formatDuration(seconds, { round: true }) ?? "";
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

  /** Creates a status/alert box containing concise text, optional actions, and raw error details. */
  function createNoticeBox(doc, className = "bibilili-cache-notice", role = "status", { onOpenSettings = null } = {}) {
    const box = el(doc, "div", className);
    box.setAttribute("role", role);
    const text = el(doc, "p", "bibilili-cache-notice-text");
    const link = el(doc, "a", "bibilili-cache-notice-link");
    link.href = CACHE_RELEASES_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.hidden = true;
    const settingsButton = typeof onOpenSettings === "function"
      ? UiControl.button(doc, "bibilili-cache-row-button bibilili-cache-notice-action", onOpenSettings)
      : null;
    if (settingsButton) settingsButton.hidden = true;
    const details = createErrorDetails(doc);
    box.append(text, link, ...(settingsButton ? [settingsButton] : []), details.details);
    return { box, text, link, settingsButton, details };
  }

  /** Renders readiness badge tone, text, non-ready remedy, Releases link, settings shortcut, and raw details. */
  function renderReadinessStatus(badge, notice, controller, language, idleMessageKey) {
    const { readiness, checking, lastError } = controller;
    if (!readiness) {
      badge.dataset.readiness = checking ? "checking" : "idle";
      badge.dataset.tone = "idle";
      badge.textContent = UiStrings.message(checking ? UiMessage.CACHE_CHECKING_LABEL : idleMessageKey, language);
      notice.box.hidden = true;
      if (notice.link) notice.link.hidden = true;
      if (notice.settingsButton) notice.settingsButton.hidden = true;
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
    if (notice.settingsButton) {
      const showSettings = CacheController.needsSettingsAction(readiness);
      notice.settingsButton.hidden = !showSettings;
      if (showSettings) {
        UiControl.setTextButtonLabel(
          notice.settingsButton,
          UiStrings.message(UiMessage.CACHE_OPEN_SETTINGS_BUTTON, language)
        );
      }
    }
    syncErrorDetails(notice.details, info.remedy ? lastError?.detail : null, language);
  }

  /** Creates a quality note row keeping `<p>` text isolated alongside an optional Cache settings button. */
  function createQualityNoteRow(doc, onOpenSettings = null) {
    const wrap = el(doc, "div", "bibilili-cache-quality-note-wrap");
    wrap.hidden = true;
    const note = el(doc, "p", "bibilili-cache-quality-note");
    const settingsButton = typeof onOpenSettings === "function"
      ? UiControl.button(doc, "bibilili-cache-row-button bibilili-cache-inline-settings", onOpenSettings)
      : null;
    if (settingsButton) settingsButton.hidden = true;
    wrap.append(note, ...(settingsButton ? [settingsButton] : []));
    return { wrap, note, settingsButton };
  }

  /** Updates a quality note row from a localized `{ text, needsLoginSettings }` descriptor. */
  function syncQualityNoteRow(parts, localized, language) {
    const hasText = Boolean(localized?.text);
    parts.wrap.hidden = !hasText;
    parts.note.hidden = !hasText;
    parts.note.textContent = hasText ? localized.text : "";
    if (parts.settingsButton) {
      const showSettings = hasText && Boolean(localized.needsLoginSettings);
      parts.settingsButton.hidden = !showSettings;
      if (showSettings) {
        UiControl.setTextButtonLabel(
          parts.settingsButton,
          UiStrings.message(UiMessage.CACHE_OPEN_SETTINGS_BUTTON, language)
        );
      }
    }
  }

  /** Returns true when a job is in a terminal removable state (`failed` or `completed`). */
  function isFinishedJob(job) {
    return job?.state === CacheJobState.FAILED || job?.state === CacheJobState.COMPLETED;
  }

  /** Replaces an element's tag in place when toggling between a watch link and plain text. */
  function syncWatchTitleElement(container, current, className, title, watchUrl) {
    const wantLink = Boolean(watchUrl);
    const isLink = current.tagName?.toLowerCase?.() === "a";
    let node = current;
    if (wantLink !== isLink) {
      node = el(container.ownerDocument, wantLink ? "a" : "span", className);
      container.insertBefore(node, current);
      current.remove();
    }
    const targetClass = wantLink ? `${className} bibilili-cache-watch-link` : className;
    if (node.className !== targetClass) node.className = targetClass;
    if (wantLink) {
      if (node.href !== watchUrl) node.href = watchUrl;
      node.setAttribute("href", watchUrl);
      node.target = "_blank";
      node.rel = "noopener noreferrer";
    }
    if (node.textContent !== title) node.textContent = title;
    node.title = title;
    return node;
  }

  /** Attaches Enter-to-submit handling while respecting IME composition and disabled controls. */
  function bindEnterSubmit(input, isDisabled, onSubmit) {
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing || isDisabled()) return;
      event.preventDefault();
      onSubmit();
    });
  }

  /** Updates a Settings action button's primary emphasis class without relying on `classList.toggle`. */
  function setActionEmphasis(button, emphasized) {
    button.className = emphasized ? `${SETTINGS_ACTION_BUTTON_CLASS} bibilili-cache-primary` : SETTINGS_ACTION_BUTTON_CLASS;
  }

  /**
   * Builds and reconciles the shared live queue section used by both
   * `CachePopupView` and `CachePanel`.
   */
  function createQueueSection(doc, { controller, runAction, onOpenSettings = null, showWhenEmpty = true, className = "" }) {
    const section = el(doc, "section", className ? `bibilili-cache-queue-section ${className}` : "bibilili-cache-queue-section");
    const header = el(doc, "div", "bibilili-cache-queue-header");
    const heading = el(doc, "h3");
    const clearFinishedButton = UiControl.button(doc, "bibilili-cache-row-button bibilili-cache-clear-finished", () => {
      void runAction(() => controller.clearFinishedJobs());
    });
    clearFinishedButton.hidden = true;
    header.append(heading, clearFinishedButton);

    const empty = el(doc, "p", "bibilili-cache-queue-empty");
    const list = el(doc, "ol", "bibilili-cache-queue-list");
    section.append(header, empty, list);

    /** @type {Map<string, any>} */
    const rows = new Map();

    const createJobRow = (jobId) => {
      const row = el(doc, "li", "bibilili-cache-job-row");
      const top = el(doc, "div", "bibilili-cache-job-top");
      const title = el(doc, "span", "bibilili-cache-job-title");
      const actions = el(doc, "div", "bibilili-cache-job-actions");
      const rowBtn = (fn) => UiControl.button(doc, "bibilili-cache-row-button", fn);
      const entryAction = (fn) => () => {
        const job = controller.jobs.find((c) => c.id === jobId);
        if (job?.entryId) void runAction(() => fn(job.entryId));
      };
      const cancelButton = rowBtn(() => { void runAction(() => controller.cancelJob(jobId)); });
      const retryButton = rowBtn(() => { void runAction(() => controller.retryJob(jobId)); });
      const openButton = rowBtn(entryAction((id) => controller.openEntry(id)));
      const revealButton = rowBtn(entryAction((id) => controller.revealEntry(id)));
      const removeButton = rowBtn(() => { void runAction(() => controller.removeJob(jobId)); });
      actions.append(cancelButton, retryButton, openButton, revealButton, removeButton);
      top.append(title, actions);
      const meta = el(doc, "div", "bibilili-cache-job-meta");
      const progressTrack = el(doc, "div", "bibilili-cache-progress");
      const progressFill = el(doc, "div", "bibilili-cache-progress-fill");
      progressTrack.append(progressFill);
      const noteRow = createQualityNoteRow(doc, onOpenSettings);
      const errorRow = el(doc, "div", "bibilili-cache-job-error-row");
      errorRow.hidden = true;
      const errorText = el(doc, "p", "bibilili-cache-job-error");
      errorText.hidden = true;
      const errorSettingsButton = typeof onOpenSettings === "function"
        ? UiControl.button(doc, "bibilili-cache-row-button bibilili-cache-inline-settings", onOpenSettings)
        : null;
      if (errorSettingsButton) errorSettingsButton.hidden = true;
      errorRow.append(errorText, ...(errorSettingsButton ? [errorSettingsButton] : []));
      const errorDetails = createErrorDetails(doc);
      row.append(top, meta, progressTrack, noteRow.wrap, errorRow, errorDetails.details);
      return {
        row, top, title, meta, progressTrack, progressFill,
        noteWrap: noteRow.wrap, note: noteRow.note, noteSettingsButton: noteRow.settingsButton,
        errorRow, errorText, errorSettingsButton, errorDetails,
        cancelButton, retryButton, openButton, revealButton, removeButton
      };
    };

    const renderJobRow = (parts, job, language, currentTarget) => {
      const message = (key, subs) => UiStrings.message(key, language, subs);
      const titleText = job.title || job.watchId;
      const watchUrl = CacheTarget.watchUrl(job);
      parts.row.dataset.state = job.state;
      parts.title = syncWatchTitleElement(parts.top, parts.title, "bibilili-cache-job-title", titleText, watchUrl);

      const isActive = CachePoller.isActiveJob(job);
      const isFailed = job.state === CacheJobState.FAILED;
      const isCompleted = job.state === CacheJobState.COMPLETED;
      const isDownloading = job.state === CacheJobState.DOWNLOADING;
      const showProgress = isDownloading || job.state === CacheJobState.MERGING;

      parts.meta.textContent = CacheController.formatJobMeta(job, language, currentTarget);
      parts.progressTrack.hidden = !showProgress;
      if (showProgress) {
        const pct = Number.isFinite(job.progress) ? Math.max(0, Math.min(100, job.progress)) : (isDownloading ? 0 : 100);
        parts.progressFill.style.width = `${pct}%`;
      }

      const localizedNote = isCompleted
        ? CacheController.localizeQualityNote(job, language)
        : { text: "", needsLoginSettings: false };
      syncQualityNoteRow(
        { wrap: parts.noteWrap, note: parts.note, settingsButton: parts.noteSettingsButton },
        localizedNote,
        language
      );

      const localizedError = isFailed && job.error ? CacheController.localizeError(job.error, language) : null;
      parts.errorRow.hidden = !localizedError;
      parts.errorText.hidden = !localizedError;
      parts.errorText.textContent = localizedError?.message ?? "";
      if (parts.errorSettingsButton) {
        const showErrorSettings = Boolean(localizedError && CacheController.needsSettingsAction(job.error?.code));
        parts.errorSettingsButton.hidden = !showErrorSettings;
        if (showErrorSettings) {
          UiControl.setTextButtonLabel(parts.errorSettingsButton, message(UiMessage.CACHE_OPEN_SETTINGS_BUTTON));
        }
      }
      syncErrorDetails(parts.errorDetails, localizedError?.detail ?? null, language);

      const canFileAction = isCompleted && Boolean(job.entryId);
      const canRemove = isFailed || isCompleted;
      for (const [button, visible, key] of [
        [parts.cancelButton, isActive, UiMessage.CACHE_CANCEL_BUTTON],
        [parts.retryButton, isFailed, UiMessage.CACHE_RETRY_BUTTON],
        [parts.openButton, canFileAction, UiMessage.CACHE_OPEN_BUTTON],
        [parts.revealButton, canFileAction, UiMessage.CACHE_REVEAL_BUTTON],
        [parts.removeButton, canRemove, UiMessage.CACHE_REMOVE_JOB_BUTTON]
      ]) {
        button.hidden = !visible;
        UiControl.setTextButtonLabel(button, message(key));
      }
    };

    const render = (jobs, language) => {
      const listJobs = Array.isArray(jobs) ? jobs : [];
      const message = (key) => UiStrings.message(key, language);
      UiControl.setText(heading, message(UiMessage.CACHE_QUEUE_LABEL));
      UiControl.setText(empty, message(UiMessage.CACHE_QUEUE_EMPTY));
      const hasFinished = listJobs.some(isFinishedJob);
      clearFinishedButton.hidden = !hasFinished;
      if (hasFinished) {
        UiControl.setTextButtonLabel(clearFinishedButton, message(UiMessage.CACHE_CLEAR_FINISHED_BUTTON));
      }
      empty.hidden = !showWhenEmpty || listJobs.length > 0;
      const currentTarget = controller.currentTarget();
      const seen = new Set();
      let previous = null;
      for (const job of listJobs) {
        seen.add(job.id);
        let parts = rows.get(job.id);
        if (!parts) {
          parts = createJobRow(job.id);
          rows.set(job.id, parts);
        }
        UiControl.place(list, parts.row, previous);
        previous = parts.row;
        renderJobRow(parts, job, language, currentTarget);
      }
      for (const [id, parts] of rows) {
        if (seen.has(id)) continue;
        parts.row.remove();
        rows.delete(id);
      }
    };

    const clear = () => {
      for (const parts of rows.values()) parts.row.remove();
      rows.clear();
    };

    return { section, header, heading, clearFinishedButton, empty, list, rows, render, clear };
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

    /** Returns true when a readiness or job error code can be resolved in Settings → Cache. */
    static needsSettingsAction(code) {
      return SETTINGS_ACTION_CODES.has(code);
    }

    /**
     * Localizes a typed quality note code, falling back to legacy v0.1.0
     * English strings so existing `.bibilili.json` records stay translatable.
     *
     * @param {{ qualityNoteCode?: string | null, qualityNote?: string | null, actualQuality?: string | null, requestedQuality?: string | null } | null | undefined} record
     * @param {string} language
     * @returns {{ text: string, needsLoginSettings: boolean }}
     */
    static localizeQualityNote(record, language) {
      const rawNote = typeof record?.qualityNote === "string" ? record.qualityNote.trim() : "";
      let code = QUALITY_NOTE_CODES.has(record?.qualityNoteCode) ? record.qualityNoteCode : null;
      let legacyMatch = null;
      for (const candidate of LEGACY_QUALITY_NOTE_PATTERNS) {
        const hit = rawNote ? rawNote.match(candidate.pattern) : null;
        if (hit) {
          legacyMatch = hit;
          if (!code) code = candidate.code;
          break;
        }
      }
      if (!code) {
        return { text: rawNote, needsLoginSettings: false };
      }
      const needsLoginSettings = code !== CacheQualityNoteCode.BELOW_CEILING_UNAVAILABLE;
      const messageKey = QUALITY_NOTE_MESSAGES[code];
      const actual = (typeof record?.actualQuality === "string" && record.actualQuality.trim())
        || legacyMatch?.[1] || "";
      if (code === CacheQualityNoteCode.BEST_WITHOUT_LOGIN) {
        return {
          text: actual ? UiStrings.message(messageKey, language, [actual]) : rawNote,
          needsLoginSettings
        };
      }
      const requested = (record?.requestedQuality ? CacheController.qualityLabel(record.requestedQuality, language) : "")
        || legacyMatch?.[2] || "";
      return {
        text: actual && requested ? UiStrings.message(messageKey, language, [actual, requested]) : rawNote,
        needsLoginSettings
      };
    }

    /**
     * Formats queue row metadata with watch/part identity instead of repeating
     * the popup's `"Current part"` scope label.
     *
     * @param {Record<string, any>} job
     * @param {string} language
     * @param {CacheTargetRecord | null | undefined} currentTarget
     * @returns {string}
     */
    static formatJobMeta(job, language, currentTarget = null) {
      const metaParts = [];
      if (job?.watchId && !CacheTarget.matches(job, currentTarget)) {
        metaParts.push(job.watchId);
      }
      if (Number.isInteger(job?.page) && (job.page > 1 || job.scope === CacheScope.ALL_PARTS)) {
        metaParts.push(`P${job.page}`);
      }
      if (job?.scope === CacheScope.COLLECTION) {
        metaParts.push(CacheController.scopeLabel(CacheScope.COLLECTION, language));
      }
      const isCompleted = job?.state === CacheJobState.COMPLETED;
      const isDownloading = job?.state === CacheJobState.DOWNLOADING;
      const showProgress = isDownloading || job?.state === CacheJobState.MERGING;
      if (isCompleted && job?.actualQuality) {
        metaParts.push(job.actualQuality);
      } else if (job?.requestedQuality) {
        metaParts.push(CacheController.qualityLabel(job.requestedQuality, language));
      }
      metaParts.push(CacheController.jobStateLabel(job?.state, language));
      if (showProgress && Number.isFinite(job.progress)) metaParts.push(`${Math.round(job.progress)}%`);
      if (isDownloading && job.speed) metaParts.push(job.speed);
      const eta = isDownloading ? formatEta(job.eta) : "";
      if (eta) metaParts.push(UiStrings.message(UiMessage.CACHE_ETA_LABEL, language, [eta]));
      return metaParts.join(" · ");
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
     * Returns the current route's active job, unhandled failed job, and
     * recognized completed entry. Falls back to a completed job only before
     * scanned entries settle so entries deleted from disk are never resurrected.
     */
    currentRouteMatch() {
      const target = this.currentTarget();
      if (!target) return { target: null, activeJob: null, completedEntry: null, failedJob: null };
      const activeJob = this.jobs.find((job) => CachePoller.isActiveJob(job) && CacheTarget.matches(job, target)) ?? null;
      const failedJob = !activeJob
        ? (this.jobs.find((job) => job.state === CacheJobState.FAILED && CacheTarget.matches(job, target)) ?? null)
        : null;
      let completedEntry = this.entries.find((entry) => entry.recognized !== false && CacheTarget.matches(entry, target)) ?? null;
      if (!completedEntry && (!this.entriesLoaded || this.pendingEntryRefresh)) {
        const job = this.jobs.find((c) => c.state === CacheJobState.COMPLETED && c.entryId && CacheTarget.matches(c, target));
        if (job) {
          completedEntry = {
            id: job.entryId, recognized: true, watchId: job.watchId, page: job.page ?? null,
            title: job.title, requestedQuality: job.requestedQuality ?? null,
            actualQuality: job.actualQuality ?? null, qualityNote: job.qualityNote ?? null,
            qualityNoteCode: job.qualityNoteCode ?? null
          };
        }
      }
      return { target, activeJob, completedEntry, failedJob };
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
      const activeTargets = updatedJobs.filter((job) => CachePoller.isActiveJob(job) && job?.watchId);
      const byId = new Map(
        this.jobs
          .filter((job) => !(job.state === CacheJobState.FAILED && activeTargets.some((next) => CacheTarget.matches(job, next))))
          .map((job) => [job.id, job])
      );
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

    /** Removes one finished or failed job record without deleting cached media files. */
    async removeJob(jobId) {
      const response = await this.runChecked(() => this.client.removeJob(jobId));
      if (!this.disposed && this.enabled && response?.ok) {
        this.jobs = this.jobs.filter((job) => job.id !== jobId);
        this.poller.setHasActiveJobs(CachePoller.hasActiveJobs(this.jobs));
        this.notify();
      }
      return response;
    }

    /** Removes all completed and failed job records while leaving active jobs and cached files intact. */
    async clearFinishedJobs() {
      const response = await this.runChecked(() => this.client.clearFinishedJobs());
      if (!this.disposed && this.enabled && response?.ok) {
        this.jobs = this.jobs.filter((job) => !isFinishedJob(job));
        this.poller.setHasActiveJobs(CachePoller.hasActiveJobs(this.jobs));
        this.notify();
      }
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

    browserProfiles() { return this.runChecked(() => this.client.browserProfiles()); }
    revealFolder() { return this.runChecked(() => this.client.revealFolder()); }
    clearTemp() { return this.runChecked(() => this.client.clearTemp()); }
    openPanel() { this.options.onOpenPanel?.(); }
    openSettings() { this.options.onOpenSettings?.(); }

    destroy() {
      this.disposed = true;
      this.openSurfaces.clear();
      this.poller.dispose();
      this.listeners.clear();
    }
  }

  const BROWSER_NAMES = new Map([
    ["chrome", "Google Chrome"], ["edge", "Microsoft Edge"], ["brave", "Brave"],
    ["vivaldi", "Vivaldi"], ["firefox", "Firefox"]
  ]);

  /** Best-effort identification only. Chromium derivatives can share Chrome’s user agent. */
  function detectCacheBrowser(navigator) {
    const ua = navigator?.userAgent ?? "";
    const brands = navigator?.userAgentData?.brands?.map(({ brand }) => brand) ?? [];
    if (brands.includes("Vivaldi") || /Vivaldi\//u.test(ua)) return "vivaldi";
    if (/Firefox\//u.test(ua)) return "firefox";
    if (brands.includes("Microsoft Edge") || /Edg\//u.test(ua)) return "edge";
    if (brands.includes("Brave") || typeof navigator?.brave?.isBrave === "function") return "brave";
    if (brands.includes("Google Chrome")) return "chrome";
    if (!brands.length && /Chrome\//u.test(ua) && !/(?:OPR|Chromium)\//u.test(ua)) return "chrome";
    return "";
  }

  /** @typedef {{browser: string, profile: string, name: string}} BrowserProfile */

  /** Keeps local profile names and the manual specification out of the watch page’s light DOM. */
  class BrowserProfilePicker {
    constructor(doc, labels, onEdit) {
      this.host = el(doc, "div", "bibilili-cache-picker");
      const root = this.host.attachShadow({ mode: "closed" });
      this.profiles = [];
      this.current = detectCacheBrowser(doc.defaultView?.navigator);
      this.edited = false;
      const edit = () => {
        this.edited = true;
        onEdit();
      };
      this.browser = selectRow(doc, labels, "cacheBrowser", UiMessage.CACHE_LOGIN_BROWSER_SELECT, [
        { kind: "", message: UiMessage.CACHE_LOGIN_BROWSER_PROMPT },
        ...[...BROWSER_NAMES.keys()].map((kind) => ({ kind })),
        { kind: "manual", message: UiMessage.CACHE_LOGIN_MANUAL }
      ], (browser) => {
        if (browser === "manual") this.manual.input.value = this.value;
        this.showBrowser(browser);
        edit();
      });
      this.profile = selectRow(doc, labels, "cacheProfile", UiMessage.CACHE_LOGIN_PROFILE_LABEL, [
        { kind: "", message: UiMessage.CACHE_LOGIN_PROFILE_AUTO }
      ], edit);
      this.manual = inputRow(doc, labels, "cacheLoginBrowser", UiMessage.CACHE_LOGIN_BROWSER_LABEL,
        "text", "bibilili-cache-input", edit);
      this.browser.select.firstChild.disabled = true;
      this.autoOption = this.profile.select.firstChild;
      for (const field of [this.browser, this.profile, this.manual]) {
        const wrapper = el(doc, "div");
        field.row.setAttribute("part", "row");
        (field.select ?? field.input).setAttribute("part", field.select ? "select" : "input");
        wrapper.append(field.row);
        root.append(wrapper);
      }
      this.showBrowser(this.current);
    }

    localize(language) {
      for (const option of this.browser.select.children) {
        const name = BROWSER_NAMES.get(option.value);
        if (name) UiControl.setText(option, option.value === this.current
          ? UiStrings.message(UiMessage.CACHE_LOGIN_BROWSER_CURRENT, language, [name]) : name);
      }
    }

    get value() {
      if (this.selectedBrowser === "manual") return this.manual.input.value.trim();
      const profile = this.profile.select.value;
      return profile ? `${this.selectedBrowser}:${profile}` : this.selectedBrowser;
    }

    /** Bare browser IDs delegate profile selection to yt-dlp. Keep unavailable specs intact. */
    restore(spec) {
      if (!spec || BROWSER_NAMES.has(spec)) {
        this.showBrowser(spec || this.current);
        return;
      }
      const match = this.profiles.find(({ browser, profile }) => `${browser}:${profile}` === spec);
      if (match) this.showBrowser(match.browser, match.profile);
      else {
        this.manual.input.value = spec;
        this.showBrowser("manual");
      }
    }

    /**
     * The service can identify a masked browser from the requesting process. A late result
     * may update the current-browser label, but never replaces a saved or edited choice.
     * @param {BrowserProfile[]} profiles
     * @param {string | null} currentBrowser
     * @param {string | null} savedSpec
     */
    setProfiles(profiles, currentBrowser, savedSpec) {
      if (BROWSER_NAMES.has(currentBrowser)) this.current = currentBrowser;
      this.profiles = profiles.filter((item) => BROWSER_NAMES.has(item?.browser) &&
        typeof item.profile === "string" && item.profile && typeof item.name === "string");
      if (this.edited && this.selectedBrowser === "manual") return;
      this.restore(this.edited ? this.value : savedSpec);
    }

    showBrowser(browser, profile = "") {
      this.selectedBrowser = browser;
      this.browser.select.value = browser;
      const options = this.profiles.filter((item) => item.browser === browser);
      this.profile.select.replaceChildren(this.autoOption, ...options.map(({ name, profile }) => {
        const option = el(this.host.ownerDocument, "option");
        option.value = profile;
        option.textContent = name && name !== profile ? `${name} (${profile})` : profile;
        return option;
      }));
      this.profile.select.value = profile;
      this.profile.row.parentElement.hidden = !BROWSER_NAMES.has(browser);
      this.manual.row.parentElement.hidden = browser !== "manual";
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
      this.tokenDirty = false;
      this.loginDirty = false;
      this.savingLogin = false;
      this.profileRequest = null;
      this.profileHintKey = null;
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
      if (!isActive) this.profileRequest = null;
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
      const onPairingEdit = () => {
        this.tokenDirty = Boolean(this.tokenInput.value.trim());
        this.portDirty = this.computePortDirty();
        if (this.pairingFeedback?.ok) this.pairingFeedback = null;
        this.syncPairingDirtyState(this.language);
      };
      const token = inputRow(doc, this.labels, "cachePairingToken", UiMessage.CACHE_PAIRING_TOKEN_LABEL, "password", "bibilili-cache-input", onPairingEdit);
      token.input.autocomplete = "off";
      const port = inputRow(doc, this.labels, "cachePort", UiMessage.CACHE_PORT_LABEL, "number", "bibilili-cache-input bibilili-cache-port-input", onPairingEdit);
      Object.assign(port.input, { min: String(MIN_CACHE_PORT), max: String(MAX_CACHE_PORT), value: String(DEFAULT_CACHE_PORT) });
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      this.pairingButton = actionBtn(doc, this.labels, SETTINGS_ACTION_BUTTON_CLASS, null, () => { void this.handlePairingSave(); });
      const fb = feedbackNodes(doc);
      actions.append(this.pairingButton, fb.status);
      Object.assign(this, { tokenInput: token.input, portInput: port.input, pairingStatus: fb.status, pairingDetails: fb.details });
      const submitPairing = () => { void this.handlePairingSave(); };
      bindEnterSubmit(token.input, () => this.pairingButton.disabled, submitPairing);
      bindEnterSubmit(port.input, () => this.pairingButton.disabled, submitPairing);
      section.append(token.row, port.row, actions, fb.details.details);
      return section;
    }

    buildLoginSection(doc) {
      const section = settingsSection(doc, this.labels, UiMessage.CACHE_LOGIN_SECTION);
      const onLoginEdit = () => {
        this.syncProfileHint();
        this.loginDirty = this.computeLoginDirty();
        if (this.loginFeedback?.ok) this.loginFeedback = null;
        this.syncLoginDirtyState(this.language);
        this.options.onLayoutChange?.();
      };
      const mode = selectRow(doc, this.labels, "cacheLoginMode", UiMessage.CACHE_LOGIN_MODE_LABEL, LOGIN_MODE_CHOICES, () => {
        this.syncLoginVisibility();
        onLoginEdit();
      });
      this.picker = new BrowserProfilePicker(doc, this.labels, onLoginEdit);
      this.profileHint = el(doc, "p", "bibilili-settings-hint");
      this.profileHint.setAttribute("role", "status");
      const cookies = inputRow(doc, this.labels, "cacheLoginCookiesFile", UiMessage.CACHE_LOGIN_COOKIES_FILE_LABEL, "text", "bibilili-cache-input", onLoginEdit);
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      this.loginSaveButton = actionBtn(doc, this.labels, SETTINGS_ACTION_BUTTON_CLASS,
        UiMessage.CACHE_LOGIN_SAVE_BUTTON, () => { void this.handleLoginSave(); });
      const fb = feedbackNodes(doc);
      actions.append(this.loginSaveButton, fb.status);
      Object.assign(this, {
        loginModeSelect: mode.select, browserRow: this.picker.host, browserInput: this.picker.manual.input,
        cookiesFileRow: cookies.row, cookiesFileInput: cookies.input, loginStatus: fb.status, loginDetails: fb.details
      });
      const submitLogin = () => { void this.handleLoginSave(); };
      bindEnterSubmit(this.browserInput, () => this.loginSaveButton.disabled, submitLogin);
      bindEnterSubmit(cookies.input, () => this.loginSaveButton.disabled, submitLogin);
      section.append(mode.row, this.browserRow, this.profileHint, cookies.row, actions, fb.details.details,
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
        () => {
          this.folderDirty = this.computeFolderDirty();
          if (this.folderFeedback?.ok) this.folderFeedback = null;
          this.syncFolderDirtyState(this.language);
        }
      );
      this.folderInput = pathField.input;
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      this.folderSaveButton = actionBtn(doc, this.labels, SETTINGS_ACTION_BUTTON_CLASS,
        UiMessage.CACHE_FOLDER_SAVE_BUTTON, () => { void this.handleFolderSave(); });
      this.revealFolderButton = actionBtn(doc, this.labels, SETTINGS_ACTION_BUTTON_CLASS,
        UiMessage.CACHE_REVEAL_BUTTON, () => { void this.handleRevealFolder(); });
      this.clearTempButton = actionBtn(doc, this.labels, SETTINGS_ACTION_BUTTON_CLASS,
        UiMessage.CACHE_CLEAR_TEMP_BUTTON, () => { void this.handleClearTemp(); });
      bindEnterSubmit(this.folderInput, () => this.folderSaveButton.disabled, () => { void this.handleFolderSave(); });
      actions.append(this.folderSaveButton, this.revealFolderButton, this.clearTempButton);
      const fb = feedbackNodes(doc);
      Object.assign(this, { folderStatus: fb.status, folderDetails: fb.details });
      section.append(pathField.row, actions, fb.status, fb.details.details);
      return section;
    }

    computePortDirty() {
      const expected = this.controller.pairing.loaded ? String(this.controller.pairing.port) : String(DEFAULT_CACHE_PORT);
      return this.portInput.value.trim() !== expected;
    }

    computeLoginDirty() {
      const saved = this.controller.status?.login;
      if (!saved) return false;
      const mode = this.loginModeSelect.value;
      if (mode !== (saved.mode ?? CacheLoginMode.NONE)) return true;
      if (mode === CacheLoginMode.BROWSER) return this.picker.value !== (saved.browser ?? "");
      if (mode === CacheLoginMode.COOKIES_FILE) return this.cookiesFileInput.value.trim() !== (saved.cookiesFile ?? "");
      return false;
    }

    computeFolderDirty() {
      if (!this.controller.status) return false;
      return this.folderInput.value.trim() !== (this.controller.status.cacheDir ?? "");
    }

    syncPairingDirtyState(language) {
      const dirty = this.tokenDirty || this.portDirty;
      setActionEmphasis(this.pairingButton, dirty);
      this.renderFeedback(this.pairingFeedback, this.pairingStatus, this.pairingDetails, language, dirty);
    }

    syncLoginDirtyState(language) {
      const awaitingDefault = this.profileHintKey === UiMessage.CACHE_LOGIN_SCANNING &&
        !this.picker.edited && !this.controller.status?.login?.browser;
      this.loginSaveButton.disabled = !this.controller.isConnected || this.savingLogin ||
        (this.loginModeSelect.value === CacheLoginMode.BROWSER && (!this.picker.value || awaitingDefault));
      setActionEmphasis(this.loginSaveButton, this.loginDirty);
      const loginError = !this.loginFeedback?.ok && this.loginFeedback?.error
        ? this.loginFeedback.error
        : this.controller.status?.login?.error ?? null;
      this.renderFeedback(
        loginError ? { ok: false, error: loginError } : this.loginFeedback,
        this.loginStatus,
        this.loginDetails,
        language,
        this.loginDirty
      );
    }

    syncFolderDirtyState(language) {
      setActionEmphasis(this.folderSaveButton, this.folderDirty);
      if (this.folderFeedback?.ok && Number.isFinite(this.folderFeedback.removedCount)) {
        this.folderStatus.dataset.state = "ok";
        this.folderStatus.textContent = UiStrings.message(UiMessage.CACHE_TEMP_CLEARED, language, [String(this.folderFeedback.removedCount)]);
        syncErrorDetails(this.folderDetails, null, language);
      } else {
        this.renderFeedback(this.folderFeedback, this.folderStatus, this.folderDetails, language, this.folderDirty);
      }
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
        this.tokenDirty = false;
        this.portDirty = false;
        this.pairingFeedback = { ok: true, messageKey: UiMessage.CACHE_PAIRING_SAVED_STATUS, error: null };
      } else {
        this.pairingFeedback = { ok: false, messageKey: null, error: response?.error ?? null };
      }
      this.render(this.language);
    }

    async handleLoginSave() {
      if (this.loginSaveButton.disabled) return;
      this.savingLogin = this.loginSaveButton.disabled = true;
      const mode = this.loginModeSelect.value;
      const response = await this.controller.updateServiceConfig({
        login: {
          mode,
          browser: mode === CacheLoginMode.BROWSER ? this.picker.value : null,
          cookiesFile: mode === CacheLoginMode.COOKIES_FILE ? this.cookiesFileInput.value.trim() || null : null
        }
      });
      this.savingLogin = false;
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
      if (this.browserRow.hidden || !this.controller.isConnected) {
        this.profileRequest = null;
        this.profileHintKey = null;
      } else if (this.active && !this.controller.checking && this.profileRequest?.seq !== this.controller.retestSeq) {
        void this.loadProfiles();
      }
      this.syncProfileHint();
    }

    syncProfileHint() {
      const browser = this.picker.selectedBrowser;
      let key = this.profileHintKey;
      if (!key && this.profileRequest && BROWSER_NAMES.has(browser) && !this.picker.profile.select.value) {
        key = this.picker.profiles.some((p) => p.browser === browser)
          ? UiMessage.CACHE_LOGIN_AUTO_HINT : UiMessage.CACHE_LOGIN_NO_PROFILES;
      }
      this.profileHint.hidden = this.browserRow.hidden || !key;
      UiControl.setText(this.profileHint, key ? UiStrings.message(key, this.language) : "");
    }

    /** One lookup per connection check. Ignore responses after closing, switching mode or re-pairing. */
    async loadProfiles() {
      const request = { seq: this.controller.retestSeq };
      this.profileRequest = request;
      this.profileHintKey = UiMessage.CACHE_LOGIN_SCANNING;
      const response = await this.controller.browserProfiles();
      if (request !== this.profileRequest || request.seq !== this.controller.retestSeq) return;
      const profiles = response?.ok && Array.isArray(response.data?.profiles) ? response.data.profiles : null;
      this.picker.setProfiles(profiles ?? [], response?.ok ? response.data?.currentBrowser : null,
        this.controller.status?.login?.browser ?? null);
      this.picker.localize(this.language);
      this.profileHintKey = profiles ? null : UiMessage.CACHE_LOGIN_SCAN_FAILED;
      this.syncLoginVisibility();
      this.loginDirty = this.computeLoginDirty();
      this.syncLoginDirtyState(this.language);
      this.options.onLayoutChange?.();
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
      this.tokenDirty = Boolean(this.tokenInput.value.trim());
      this.portDirty = this.computePortDirty();
      this.syncPairingDirtyState(language);

      this.picker.localize(language);
      this.browserInput.placeholder = message(UiMessage.CACHE_LOGIN_BROWSER_PLACEHOLDER);
      this.cookiesFileInput.placeholder = message(UiMessage.CACHE_LOGIN_COOKIES_FILE_PLACEHOLDER);
      if (status?.login && !this.loginDirty && ![this.loginModeSelect, this.browserRow, this.cookiesFileInput].includes(this.document.activeElement)) {
        this.loginModeSelect.value = status.login.mode ?? CacheLoginMode.NONE;
        const spec = status.login.browser ?? "";
        if (this.picker.value !== (spec || this.picker.current)) {
          this.picker.edited = false;
          this.picker.restore(spec);
        }
        this.cookiesFileInput.value = status.login.cookiesFile ?? "";
      }
      this.syncLoginVisibility();
      this.loginDirty = this.computeLoginDirty();
      this.syncLoginDirtyState(language);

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
      this.folderDirty = this.computeFolderDirty();
      this.syncFolderDirtyState(language);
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

    renderFeedback(feedback, statusEl, detailsParts, language, isDirty = false) {
      if (!feedback) {
        if (isDirty) {
          statusEl.dataset.state = "dirty";
          statusEl.textContent = UiStrings.message(UiMessage.CACHE_UNSAVED_HINT, language);
        } else {
          statusEl.textContent = "";
          delete statusEl.dataset.state;
        }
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
      this.queue = null;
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
      this.statusNotice = createNoticeBox(doc, "bibilili-cache-notice", "status", {
        onOpenSettings: () => this.openSettings()
      });
      const body = el(doc, "div", "bibilili-cache-popup-body");
      body.append(this.statusNotice.box, this.buildCachedBanner(doc), this.buildControls(doc), this.buildQueueSection(doc));
      this.panel.root.append(this.buildHeader(doc), body, this.buildFooter(doc));
    }

    openSettings() {
      this.panel.close(false);
      this.controller.openSettings();
    }

    buildHeader(doc) {
      const header = el(doc, "div", "bibilili-popup-header bibilili-cache-popup-header");
      header.append(textNode(doc, this.labels, "div", UiMessage.CACHE_LABEL, "bibilili-cache-popup-title"));
      this.readinessBadge = el(doc, "span", "bibilili-cache-badge");
      this.retestButton = UiControl.button(doc, "bibilili-popup-close bibilili-cache-retest", () => { void this.controller.retest({ loadEntries: true }); });
      this.retestButton.append(UiControl.icon(doc, "refresh"));
      this.settingsButton = UiControl.button(doc, "bibilili-popup-close bibilili-cache-settings-button", () => this.openSettings());
      this.settingsButton.append(UiControl.icon(doc, "settings"));
      this.closeButton = UiControl.button(doc, "bibilili-popup-close", () => this.panel.close(true));
      this.closeButton.append(UiControl.icon(doc, "close"));
      header.append(this.readinessBadge, this.retestButton, this.settingsButton, this.closeButton);
      return header;
    }

    buildCachedBanner(doc) {
      this.cachedBox = el(doc, "div", "bibilili-cache-existing");
      this.cachedBox.hidden = true;
      this.cachedSummary = el(doc, "div", "bibilili-cache-existing-summary");
      const noteRow = createQualityNoteRow(doc, () => this.openSettings());
      this.cachedQualityNoteWrap = noteRow.wrap;
      this.cachedQualityNote = noteRow.note;
      this.cachedSettingsButton = noteRow.settingsButton;
      const actions = el(doc, "div", "bibilili-cache-inline-actions");
      const entryBtn = (msg, fn) => actionBtn(doc, this.labels, "bibilili-cache-secondary", msg, () => {
        const entry = this.controller.currentRouteMatch().completedEntry;
        if (entry) void this.runAction(() => fn(entry));
      });
      this.cachedOpenButton = entryBtn(UiMessage.CACHE_OPEN_BUTTON, (e) => this.controller.openEntry(e.id));
      this.cachedRevealButton = entryBtn(UiMessage.CACHE_REVEAL_BUTTON, (e) => this.controller.revealEntry(e.id));
      actions.append(this.cachedOpenButton, this.cachedRevealButton);
      this.cachedBox.append(this.cachedSummary, this.cachedQualityNoteWrap, actions);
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
      this.queue = createQueueSection(doc, {
        controller: this.controller,
        runAction: (action) => this.runAction(action),
        onOpenSettings: () => this.openSettings(),
        showWhenEmpty: true
      });
      this.queueEmpty = this.queue.empty;
      this.queueList = this.queue.list;
      this.jobRows = this.queue.rows;
      return this.queue.section;
    }

    buildFooter(doc) {
      const footer = el(doc, "div", "bibilili-cache-popup-footer");
      this.openPanelButton = UiControl.button(doc, "bibilili-cache-footer-link", () => {
        this.panel.close(false);
        this.controller.openPanel();
      });
      this.openPanelButton.append(UiControl.icon(doc, "library"), textNode(doc, this.labels, "span", UiMessage.CACHE_OPEN_PANEL_BUTTON));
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
      if (this.selectedScope === CacheScope.CURRENT_PART) {
        const { activeJob, completedEntry } = this.controller.currentRouteMatch();
        if (activeJob) return;
        if (completedEntry) {
          await this.submitRecache(completedEntry);
          return;
        }
      }
      if (CacheController.needsBatchConfirmation(selected.count)) {
        this.pendingConfirmCount = selected.count;
        this.render();
        return;
      }
      await this.submitStartCache();
    }

    async submitRecache(entry) {
      this.pendingConfirmCount = 0;
      this.submitting = true;
      this.render();
      try {
        await this.runAction(() => this.controller.recache(entry, this.currentOptions()));
      } finally {
        this.submitting = false;
        if (this.panel.isOpen) this.render();
      }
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

    /** Reconciles header, readiness, current-video controls, and queue rows in place. */
    render() {
      if (!this.panel.root) return;
      const lang = this.language;
      const message = (key, subs) => UiStrings.message(key, lang, subs);
      this.panel.root.lang = lang;
      this.panel.root.setAttribute("aria-label", message(UiMessage.CACHE_LABEL));
      UiControl.setLabel(this.closeButton, message(UiMessage.CLOSE_LABEL));
      UiControl.setLabel(this.retestButton, message(UiMessage.CACHE_RETEST_BUTTON));
      UiControl.setLabel(this.settingsButton, message(UiMessage.CACHE_OPEN_SETTINGS_BUTTON));
      syncLabels(this.labels, lang);

      const { checking, isReady, isConnected, jobs } = this.controller;
      this.retestButton.disabled = checking;
      renderReadinessStatus(this.readinessBadge, this.statusNotice, this.controller, lang, UiMessage.CACHE_CHECKING_LABEL);

      const { activeJob, completedEntry } = this.controller.currentRouteMatch();
      this.cachedBox.hidden = !completedEntry;
      if (completedEntry) {
        this.cachedSummary.textContent = completedEntry.actualQuality
          ? message(UiMessage.CACHE_CACHED_SUMMARY, [completedEntry.actualQuality]) : message(UiMessage.CACHE_CACHED_LABEL);
        syncQualityNoteRow(
          { wrap: this.cachedQualityNoteWrap, note: this.cachedQualityNote, settingsButton: this.cachedSettingsButton },
          CacheController.localizeQualityNote(completedEntry, lang),
          lang
        );
        this.cachedOpenButton.disabled = !isConnected;
        this.cachedRevealButton.disabled = !isConnected;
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
      if (this.selectedScope === CacheScope.CURRENT_PART && activeJob) {
        const stateLabel = CacheController.jobStateLabel(activeJob.state, lang);
        this.startButton.textContent = activeJob.state === CacheJobState.DOWNLOADING && Number.isFinite(activeJob.progress)
          ? `${stateLabel} · ${Math.round(activeJob.progress)}%`
          : stateLabel;
        this.startButton.disabled = true;
      } else if (this.selectedScope === CacheScope.CURRENT_PART && completedEntry) {
        this.startButton.textContent = message(UiMessage.CACHE_RECACHE_BUTTON);
        this.startButton.disabled = !isReady || count === 0 || this.submitting;
      } else {
        this.startButton.textContent = count > 1
          ? message(UiMessage.CACHE_START_COUNT_BUTTON, [String(count)])
          : message(UiMessage.CACHE_START_BUTTON);
        this.startButton.disabled = !isReady || count === 0 || this.submitting;
      }

      const showConfirm = CacheController.needsBatchConfirmation(this.pendingConfirmCount);
      this.confirmBar.hidden = !showConfirm;
      if (showConfirm) this.confirmText.textContent = message(UiMessage.CACHE_CONFIRM_BATCH, [String(this.pendingConfirmCount)]);

      this.actionErrorBox.hidden = !this.actionError;
      if (this.actionError) {
        const localized = CacheController.localizeError(this.actionError, lang);
        this.actionErrorText.textContent = localized.message;
        syncErrorDetails(this.actionErrorDetails, localized.detail, lang);
      }

      this.queue.render(jobs, lang);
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

    destroy() {
      this.queue?.clear();
      this.queue = null;
      this.panel.destroy();
      this.labels.clear();
      this.jobRows = new Map();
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
   * @property {() => void} [onOpenSettings] Callback opening Settings directly on the Cache tab.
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
    el, textNode, actionBtn, syncLabels, createNoticeBox, syncErrorDetails, renderReadinessStatus,
    createQualityNoteRow, syncQualityNoteRow, syncWatchTitleElement, createQueueSection, formatEta
  });

  window.__bibililiCache = Object.freeze({
    CACHE_POPUP_ID,
    CacheController, CacheSettingsView, CachePopupView, CacheUiHelpers
  });
})();
