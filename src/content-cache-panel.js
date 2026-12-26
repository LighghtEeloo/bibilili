(() => {
  "use strict";

  const { UiControl, ModalSheet } = window.__bibililiControls;
  const { UiMessage, UiStrings } = window.__bibililiI18n;
  const { CacheErrorCode, CacheJobState, CacheTarget, CachePoller } = window.__bibililiCacheClient;
  const { CacheController, CacheUiHelpers } = window.__bibililiCache;
  const { el, textNode, actionBtn, syncLabels } = UiControl;
  const {
    createNoticeBox, syncErrorDetails, renderReadinessStatus,
    createQualityNoteRow, syncQualityNoteRow, syncWatchTitleElement, createQueueSection, formatEta
  } = CacheUiHelpers;

  const CACHE_PANEL_ID = "bibilili-cache-panel";
  const CACHE_PANEL_SEARCH_ID = "bibilili-cache-panel-search-input";
  const CACHE_PANEL_LIST_ID = "bibilili-cache-panel-list";
  const BYTE_UNITS = Object.freeze(["B", "KB", "MB", "GB", "TB"]);
  const DATE_FORMATTERS = new Map();

  /**
   * Returns true when a cache entry matches a normalized search query against
   * its title (falling back to filename) or recognized watch identity.
   *
   * @param {CacheEntryRecord} entry
   * @param {string} normalizedQuery
   * @returns {boolean}
   */
  function matchesEntryQuery(entry, normalizedQuery) {
    if (!normalizedQuery) return true;
    const fields = [entry?.title || entry?.mediaFilename || ""];
    if (entry?.recognized !== false && entry?.watchId) fields.push(entry.watchId);
    return fields.some((field) => UiStrings.normalizeSearch(field).includes(normalizedQuery));
  }

  /**
   * Returns true when a live queue job matches a normalized search query on
   * its title or watch identity.
   *
   * @param {Record<string, any>} job
   * @param {string} normalizedQuery
   * @returns {boolean}
   */
  function matchesJobQuery(job, normalizedQuery) {
    if (!normalizedQuery) return true;
    const fields = [job?.title || "", job?.watchId || ""];
    return fields.some((field) => UiStrings.normalizeSearch(field).includes(normalizedQuery));
  }

  /**
   * Resolves a safe `https://www.bilibili.com/` watch URL for a recognized
   * cache entry, validating explicit `sourceUrl` values before falling back.
   *
   * @param {CacheEntryRecord} entry
   * @returns {string | null}
   */
  function safeWatchUrl(entry) {
    if (entry?.recognized === false) return null;
    if (typeof entry?.sourceUrl === "string" && entry.sourceUrl.trim()) {
      try {
        const url = new URL(entry.sourceUrl.trim());
        return url.protocol === "https:" && url.hostname === "www.bilibili.com" ? url.href : null;
      } catch (_error) {
        return null;
      }
    }
    return CacheTarget.watchUrl(entry);
  }

  /**
   * Returns a shallow copy ordered newest first by completion timestamp,
   * breaking ties by filename then entry id.
   *
   * @param {CacheEntryRecord[]} entries
   * @returns {CacheEntryRecord[]}
   */
  function sortEntriesNewestFirst(entries) {
    if (!Array.isArray(entries) || entries.length <= 1) return Array.isArray(entries) ? [...entries] : [];
    return [...entries].sort((left, right) => {
      const leftTime = Date.parse(left?.completedAt ?? "");
      const rightTime = Date.parse(right?.completedAt ?? "");
      if (Number.isFinite(leftTime) && Number.isFinite(rightTime) && rightTime !== leftTime) {
        return rightTime - leftTime;
      }
      const leftIso = String(left?.completedAt ?? "");
      const rightIso = String(right?.completedAt ?? "");
      if (rightIso !== leftIso) return rightIso.localeCompare(leftIso);
      const leftName = String(left?.mediaFilename ?? left?.id ?? "");
      const rightName = String(right?.mediaFilename ?? right?.id ?? "");
      return leftName.localeCompare(rightName);
    });
  }

  /** Formats a byte count into a compact human-readable size label. */
  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "";
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
      value /= 1024;
      unit += 1;
    }
    if (unit === 0) return `${Math.round(value)} ${BYTE_UNITS[0]}`;
    const digits = unit >= 3 && value < 10 ? 2 : value < 100 ? 1 : 0;
    return `${value.toFixed(digits)} ${BYTE_UNITS[unit]}`;
  }

  /** Formats a completion ISO timestamp for the active UI language. */
  function formatCompletedAt(isoString, language) {
    if (typeof isoString !== "string" || !isoString.trim()) return "";
    const timestamp = Date.parse(isoString);
    if (!Number.isFinite(timestamp)) return "";
    const locale = UiStrings.numberLocale(language);
    try {
      let formatter = DATE_FORMATTERS.get(locale);
      if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, {
          year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
        });
        DATE_FORMATTERS.set(locale, formatter);
      }
      return formatter.format(new Date(timestamp));
    } catch (_error) {
      return isoString.slice(0, 16).replace("T", " ");
    }
  }

  /**
   * Renders the full-library Local Cache overlay inside `#bibilili-layout-root`,
   * sharing the Browse Panel's scrim, scroll containment, focus trap, and
   * keyboard isolation without joining video-list sources or watch navigation.
   */
  class CachePanel extends ModalSheet {
    /**
     * @param {Document} document
     * @param {HTMLElement} root Extension layout root (`#bibilili-layout-root`).
     * @param {CachePanelOptions} options
     */
    constructor(document, root, options) {
      super(document, root, {
        id: CACHE_PANEL_ID,
        scrimClass: "bibilili-browse-scrim bibilili-cache-panel-scrim",
        panelClass: "bibilili-browse-panel bibilili-cache-panel",
        focusableSelector: "button, input, select, summary, a",
        onFocusFallback: options.onFocusFallback
      });
      this.controller = options.controller;
      this.copyText = options.copyText;
      this.language = "en";
      this.query = "";
      this.confirmDeleteId = null;
      this.deletingId = null;
      this.actionError = null;
      this.statusNoteKey = null;
      this.labels = new Map();
      this.entryRows = new Map();

      const openSettings = () => this.openSettings();
      const titleId = `${CACHE_PANEL_ID}-title`;
      this.statusNotice = createNoticeBox(document, "bibilili-cache-notice", "status", { onOpenSettings: openSettings });
      this.statusNotice.box.hidden = true;
      this.statusBanner = el(document, "p", "bibilili-cache-panel-status");
      this.statusBanner.setAttribute("role", "status");
      this.statusBanner.hidden = true;
      this.actionErrorNotice = createNoticeBox(document, "bibilili-cache-action-error", "alert", { onOpenSettings: openSettings });
      this.actionErrorNotice.box.hidden = true;

      this.mountSheet(
        this.buildHeader(document, titleId),
        this.buildSearchRow(document),
        this.statusNotice.box,
        this.statusBanner,
        this.actionErrorNotice.box,
        this.buildBody(document)
      );

      this.unsubscribe = this.controller.subscribe(() => {
        if (this.isOpen) this.render();
      });
    }

    buildHeader(doc, titleId) {
      this.title = textNode(doc, this.labels, "h2", UiMessage.CACHE_PANEL_TITLE, "bibilili-browse-title");
      this.title.id = titleId;
      this.count = el(doc, "span", "bibilili-browse-count");
      this.count.setAttribute("role", "status");
      this.count.setAttribute("aria-live", "polite");
      const heading = el(doc, "div", "bibilili-browse-heading");
      heading.append(this.title, this.count);

      const actions = el(doc, "div", "bibilili-cache-panel-header-actions");
      this.readinessBadge = el(doc, "span", "bibilili-cache-badge");
      this.openFolderButton = UiControl.button(doc, "bibilili-cache-secondary bibilili-cache-panel-folder", () => {
        void this.runAction(() => this.controller.revealFolder());
      });
      this.openFolderButton.append(
        UiControl.icon(doc, "folder"),
        textNode(doc, this.labels, "span", UiMessage.CACHE_OPEN_FOLDER_BUTTON)
      );
      this.settingsButton = UiControl.button(doc, "bibilili-browse-close bibilili-cache-panel-settings", () => {
        this.openSettings();
      });
      this.settingsButton.append(UiControl.icon(doc, "settings"));
      this.refreshButton = UiControl.button(doc, "bibilili-browse-close bibilili-cache-panel-refresh", () => {
        void this.controller.retest({ loadEntries: true });
      });
      this.refreshButton.append(UiControl.icon(doc, "refresh"));
      this.closeButton = UiControl.button(doc, "bibilili-browse-close", () => this.close(true));
      this.closeButton.append(UiControl.icon(doc, "close"));
      actions.append(this.readinessBadge, this.openFolderButton, this.settingsButton, this.refreshButton, this.closeButton);

      const header = el(doc, "header", "bibilili-browse-header");
      header.append(heading, actions);
      return header;
    }

    buildSearchRow(doc) {
      const searchRow = el(doc, "div", "bibilili-browse-search");
      searchRow.setAttribute("role", "search");
      const field = el(doc, "div", "bibilili-browse-search-field");
      this.searchInput = el(doc, "input", "bibilili-browse-search-input");
      this.searchInput.id = CACHE_PANEL_SEARCH_ID;
      this.searchInput.type = "search";
      this.searchInput.autocomplete = "off";
      this.searchInput.setAttribute("aria-controls", CACHE_PANEL_LIST_ID);
      this.searchInput.addEventListener("input", () => {
        this.query = this.searchInput.value;
        this.render();
      });
      field.append(this.searchInput);
      searchRow.append(field);
      return searchRow;
    }

    buildBody(doc) {
      const body = el(doc, "div", "bibilili-browse-body bibilili-cache-panel-body");
      this.scroll = el(doc, "div", "bibilili-cache-panel-scroll");
      this.queue = createQueueSection(doc, {
        controller: this.controller,
        runAction: (action) => this.runAction(action),
        onOpenSettings: () => this.openSettings(),
        showWhenEmpty: false,
        className: "bibilili-cache-panel-queue"
      });
      this.queue.section.hidden = true;
      this.emptyState = el(doc, "div", "bibilili-cache-panel-empty");
      this.emptyState.hidden = true;
      this.emptyText = el(doc, "p", "bibilili-cache-panel-empty-text");
      this.clearSearchButton = actionBtn(
        doc, this.labels, "bibilili-cache-secondary", UiMessage.CACHE_PANEL_CLEAR_SEARCH,
        () => this.clearSearch()
      );
      this.emptyState.append(this.emptyText, this.clearSearchButton);

      this.list = el(doc, "ol", "bibilili-cache-panel-list");
      this.list.id = CACHE_PANEL_LIST_ID;
      this.scroll.append(this.queue.section, this.emptyState, this.list);
      body.append(this.scroll);
      return body;
    }

    openSettings() {
      this.close(false);
      this.controller.openSettings();
    }

    /** Excludes href-less anchors from modal Tab focus trapping. */
    focusableControls() {
      return super.focusableControls().filter((control) =>
        control.tagName?.toLowerCase?.() !== "a" || Boolean(control.getAttribute("href"))
      );
    }

    /**
     * Opens the cache library sheet, focuses the search input, and activates
     * the `"panel"` surface on `CacheController` so entries and status refresh.
     *
     * @param {{ anchor?: HTMLElement | null, language?: string | null }} [options]
     */
    open({ anchor = null, language = null } = {}) {
      if (!this.controller.enabled) return;
      if (language) this.language = UiStrings.normalizeLanguage(language);
      this.confirmDeleteId = null;
      this.actionError = null;
      this.statusNoteKey = null;
      this.openSheet(anchor);
      this.render();
      this.focusInitial();
      this.controller.setSurfaceOpen("panel", true);
    }

    /** Updates the active UI language without changing open state. */
    setLanguage(language) {
      this.language = UiStrings.normalizeLanguage(language ?? this.language);
      if (this.isOpen) this.render();
    }

    /** Clears a non-empty search query and returns focus to the search input. */
    clearSearch() {
      if (!this.query && !this.searchInput.value) return false;
      this.query = "";
      this.searchInput.value = "";
      this.render();
      this.focusInitial();
      return true;
    }

    /**
     * Isolates keys from Bilibili watch-page shortcuts, clears search on first
     * Escape, closes on second Escape, and traps Tab inside the sheet.
     *
     * @param {KeyboardEvent} event
     */
    handleKeydown(event) {
      // Note: Bilibili handles player shortcuts on the containing document.
      event.stopPropagation();
      this.handleEscapeOrTab(event);
    }

    /**
     * Closes the cache library sheet, releases the `"panel"` surface, and
     * optionally restores focus to the launching control.
     *
     * @param {boolean} [restoreFocus]
     */
    close(restoreFocus = false) {
      if (!this.isOpen) return;
      this.confirmDeleteId = null;
      this.deletingId = null;
      this.actionError = null;
      this.statusNoteKey = null;
      this.controller.setSurfaceOpen("panel", false);
      this.closeSheet(restoreFocus);
    }

    async runAction(action, okMessageKey = null) {
      this.actionError = null;
      this.statusNoteKey = null;
      const response = await action();
      if (response && !response.ok) this.actionError = response.error;
      else if (okMessageKey) this.statusNoteKey = okMessageKey;
      if (this.isOpen) this.render();
      return response;
    }

    async handleCopyPath(entry) {
      if (!entry?.mediaPath) return;
      this.actionError = null;
      this.statusNoteKey = null;
      try {
        await this.copyText(this.document, entry.mediaPath, this.panel);
        this.statusNoteKey = UiMessage.CACHE_PATH_COPIED;
      } catch (error) {
        this.actionError = { code: CacheErrorCode.FILE_ACTION_FAILED, detail: error instanceof Error ? error.message : null };
      }
      if (this.isOpen) this.render();
    }

    async handleConfirmDelete(entryId) {
      this.deletingId = entryId;
      this.actionError = null;
      this.statusNoteKey = null;
      if (this.isOpen) this.render();
      const row = this.entryRows.get(entryId)?.row;
      const focusWasInRow = Boolean(row?.contains(this.document.activeElement));
      const response = await this.controller.deleteEntry(entryId);
      if (this.deletingId === entryId) this.deletingId = null;
      if (response?.ok) {
        if (this.confirmDeleteId === entryId) this.confirmDeleteId = null;
      } else if (response) {
        this.actionError = response.error;
      }
      if (this.isOpen) {
        this.render();
        if (response?.ok && focusWasInRow) this.focusInitial();
      }
    }

    createEntryRow(entryId) {
      const doc = this.document;
      const row = el(doc, "li", "bibilili-cache-entry-row");
      const main = el(doc, "div", "bibilili-cache-entry-main");
      const titleLine = el(doc, "div", "bibilili-cache-entry-title-line");
      const title = el(doc, "span", "bibilili-cache-entry-title");
      const pageBadge = el(doc, "span", "bibilili-cache-entry-tag");
      const idBadge = el(doc, "span", "bibilili-cache-entry-tag bibilili-cache-entry-id");
      const localBadge = el(doc, "span", "bibilili-cache-entry-tag bibilili-cache-entry-local");
      titleLine.append(title, pageBadge, idBadge, localBadge);

      const meta = el(doc, "div", "bibilili-cache-entry-meta");
      const companions = el(doc, "div", "bibilili-cache-entry-companions");
      const subtitlesBadge = el(doc, "span", "bibilili-cache-entry-pill");
      const coverBadge = el(doc, "span", "bibilili-cache-entry-pill");
      companions.append(subtitlesBadge, coverBadge);
      const noteRow = createQualityNoteRow(doc, () => this.openSettings());
      main.append(titleLine, meta, companions, noteRow.wrap);

      const actions = el(doc, "div", "bibilili-cache-entry-actions");
      const findEntry = () => this.controller.entries.find((item) => item.id === entryId) ?? null;
      const openButton = UiControl.button(doc, "bibilili-cache-row-button", () => {
        void this.runAction(() => this.controller.openEntry(entryId));
      });
      const revealButton = UiControl.button(doc, "bibilili-cache-row-button", () => {
        void this.runAction(() => this.controller.revealEntry(entryId));
      });
      const copyPathButton = UiControl.button(doc, "bibilili-cache-row-button", () => {
        void this.handleCopyPath(findEntry());
      });
      const watchLink = el(doc, "a", "bibilili-cache-row-button bibilili-cache-watch-button");
      watchLink.target = "_blank";
      watchLink.rel = "noopener noreferrer";
      watchLink.hidden = true;
      const recacheButton = UiControl.button(doc, "bibilili-cache-row-button", () => {
        const entry = findEntry();
        if (entry?.recognized !== false && entry?.watchId) {
          void this.runAction(() => this.controller.recache(entry), UiMessage.CACHE_RECACHE_QUEUED);
        }
      });
      const deleteButton = UiControl.button(doc, "bibilili-cache-row-button bibilili-cache-delete-button", () => {
        this.confirmDeleteId = this.confirmDeleteId === entryId ? null : entryId;
        this.render();
        if (this.confirmDeleteId === entryId) {
          this.entryRows.get(entryId)?.confirmDeleteButton.focus?.({ preventScroll: true });
        }
      });
      actions.append(openButton, revealButton, copyPathButton, watchLink, recacheButton, deleteButton);

      const top = el(doc, "div", "bibilili-cache-entry-top");
      top.append(main, actions);

      const confirmBar = el(doc, "div", "bibilili-cache-confirm bibilili-cache-entry-confirm");
      confirmBar.hidden = true;
      const confirmText = el(doc, "p", "bibilili-cache-confirm-text");
      const confirmActions = el(doc, "div", "bibilili-cache-inline-actions");
      const confirmDeleteButton = UiControl.button(doc, "bibilili-cache-primary bibilili-cache-danger", () => {
        void this.handleConfirmDelete(entryId);
      });
      const cancelDeleteButton = UiControl.button(doc, "bibilili-cache-secondary", () => {
        this.confirmDeleteId = null;
        this.render();
        deleteButton.focus?.({ preventScroll: true });
      });
      confirmActions.append(confirmDeleteButton, cancelDeleteButton);
      confirmBar.append(confirmText, confirmActions);

      row.append(top, confirmBar);
      return {
        row, titleLine, title, pageBadge, idBadge, localBadge, meta, companions, subtitlesBadge, coverBadge,
        qualityNoteWrap: noteRow.wrap, qualityNote: noteRow.note, qualityNoteSettingsButton: noteRow.settingsButton,
        openButton, revealButton, copyPathButton, watchLink, recacheButton, deleteButton,
        confirmBar, confirmText, confirmDeleteButton, cancelDeleteButton
      };
    }

    /** Reconciles header, search, status banners, and newest-first entry rows in place. */
    render() {
      const lang = this.language;
      const message = (key, subs) => UiStrings.message(key, lang, subs);
      this.panel.lang = lang;
      syncLabels(this.labels, lang);
      UiControl.setLabel(this.closeButton, message(UiMessage.CLOSE_LABEL));
      UiControl.setLabel(this.refreshButton, message(UiMessage.CACHE_PANEL_REFRESH_BUTTON));
      UiControl.setLabel(this.settingsButton, message(UiMessage.CACHE_OPEN_SETTINGS_BUTTON));
      const searchLabel = message(UiMessage.CACHE_PANEL_SEARCH_LABEL);
      if (this.searchInput.placeholder !== searchLabel) {
        UiControl.setLabel(this.searchInput, searchLabel);
        this.searchInput.placeholder = searchLabel;
      }

      const { checking, isConnected, isReady } = this.controller;
      this.refreshButton.disabled = checking;
      this.openFolderButton.disabled = !isConnected;
      renderReadinessStatus(this.readinessBadge, this.statusNotice, this.controller, lang, UiMessage.CACHE_CHECKING_LABEL);

      this.statusBanner.hidden = !this.statusNoteKey;
      this.statusBanner.textContent = this.statusNoteKey ? message(this.statusNoteKey) : "";

      this.actionErrorNotice.box.hidden = !this.actionError;
      if (this.actionError) {
        const localized = CacheController.localizeError(this.actionError, lang);
        this.actionErrorNotice.text.textContent = localized.message;
        if (this.actionErrorNotice.settingsButton) {
          const showSettings = CacheController.needsSettingsAction(this.actionError.code);
          this.actionErrorNotice.settingsButton.hidden = !showSettings;
          if (showSettings) {
            UiControl.setTextButtonLabel(
              this.actionErrorNotice.settingsButton,
              message(UiMessage.CACHE_OPEN_SETTINGS_BUTTON)
            );
          }
        }
        syncErrorDetails(this.actionErrorNotice.details, localized.detail, lang);
      }

      const sorted = sortEntriesNewestFirst(this.controller.entries);
      const normalizedQuery = UiStrings.normalizeSearch(this.query).trim();
      const visible = normalizedQuery
        ? sorted.filter((entry) => matchesEntryQuery(entry, normalizedQuery))
        : sorted;
      const visibleJobs = normalizedQuery
        ? this.controller.jobs.filter((job) => matchesJobQuery(job, normalizedQuery))
        : this.controller.jobs;

      this.queue.section.hidden = visibleJobs.length === 0;
      this.queue.render(visibleJobs, lang);

      this.count.textContent = normalizedQuery
        ? message(UiMessage.CACHE_COUNT_FILTERED, [String(visible.length), String(sorted.length)])
        : message(UiMessage.BROWSE_ITEM_COUNT_LABEL, [String(sorted.length)]);

      const showEmpty = visible.length === 0 && visibleJobs.length === 0;
      this.emptyState.hidden = !showEmpty;
      this.list.hidden = visible.length === 0;
      if (showEmpty) {
        this.emptyText.textContent = message(normalizedQuery ? UiMessage.CACHE_PANEL_NO_MATCHES : UiMessage.CACHE_PANEL_EMPTY);
        this.clearSearchButton.hidden = !normalizedQuery;
      }

      if (this.confirmDeleteId && !visible.some((entry) => entry.id === this.confirmDeleteId)) {
        this.confirmDeleteId = null;
      }

      const seen = new Set();
      let previous = null;
      for (const entry of visible) {
        seen.add(entry.id);
        let parts = this.entryRows.get(entry.id);
        if (!parts) {
          parts = this.createEntryRow(entry.id);
          this.entryRows.set(entry.id, parts);
        }
        UiControl.place(this.list, parts.row, previous);
        previous = parts.row;
        this.renderEntryRow(parts, entry, lang, isConnected, isReady);
      }
      for (const [id, parts] of this.entryRows) {
        if (seen.has(id)) continue;
        parts.row.remove();
        this.entryRows.delete(id);
      }
    }

    renderEntryRow(parts, entry, language, isConnected, isReady) {
      const message = (key, subs) => UiStrings.message(key, language, subs);
      const recognized = entry.recognized !== false;
      const title = entry.title || entry.mediaFilename || entry.id;
      const confirming = this.confirmDeleteId === entry.id;
      const deleting = this.deletingId === entry.id;

      parts.row.dataset.entryId = entry.id;
      parts.row.dataset.recognized = String(recognized);
      const watchUrl = safeWatchUrl(entry);
      parts.title = syncWatchTitleElement(parts.titleLine, parts.title, "bibilili-cache-entry-title", title, watchUrl);

      const hasPage = recognized && Number.isInteger(entry.page) && entry.page >= 1;
      parts.pageBadge.hidden = !hasPage;
      parts.pageBadge.textContent = hasPage ? `P${entry.page}` : "";
      const hasWatchId = recognized && Boolean(entry.watchId);
      parts.idBadge.hidden = !hasWatchId;
      parts.idBadge.textContent = hasWatchId ? entry.watchId : "";
      parts.localBadge.hidden = recognized;
      parts.localBadge.textContent = recognized ? "" : message(UiMessage.CACHE_LOCAL_FILE_BADGE);

      const metaParts = [];
      if (recognized && entry.actualQuality) metaParts.push(entry.actualQuality);
      else if (!recognized && entry.container) metaParts.push(String(entry.container).toUpperCase());
      const size = formatBytes(entry.fileSizeBytes);
      if (size) metaParts.push(size);
      const duration = formatEta(entry.durationSeconds);
      if (duration) metaParts.push(duration);
      const completed = formatCompletedAt(entry.completedAt, language);
      if (completed) metaParts.push(completed);
      parts.meta.textContent = metaParts.join(" · ");

      const hasSubtitles = recognized && Array.isArray(entry.companions?.subtitles) && entry.companions.subtitles.length > 0;
      const hasCover = recognized && Boolean(entry.companions?.cover);
      parts.companions.hidden = !hasSubtitles && !hasCover;
      parts.subtitlesBadge.hidden = !hasSubtitles;
      parts.subtitlesBadge.textContent = hasSubtitles ? message(UiMessage.CACHE_SUBTITLES_LABEL) : "";
      parts.coverBadge.hidden = !hasCover;
      parts.coverBadge.textContent = hasCover ? message(UiMessage.CACHE_COVER_LABEL) : "";

      const localizedNote = recognized
        ? CacheController.localizeQualityNote(entry, language)
        : { text: "", needsLoginSettings: false };
      syncQualityNoteRow(
        { wrap: parts.qualityNoteWrap, note: parts.qualityNote, settingsButton: parts.qualityNoteSettingsButton },
        localizedNote,
        language
      );

      UiControl.setTextButtonLabel(parts.openButton, message(UiMessage.CACHE_OPEN_BUTTON));
      UiControl.setTextButtonLabel(parts.revealButton, message(UiMessage.CACHE_REVEAL_BUTTON));
      UiControl.setTextButtonLabel(parts.copyPathButton, message(UiMessage.CACHE_COPY_PATH_BUTTON));
      const watchLabel = message(UiMessage.CACHE_OPEN_VIDEO_BUTTON);
      parts.watchLink.hidden = !watchUrl;
      if (watchUrl) {
        parts.watchLink.href = watchUrl;
        parts.watchLink.setAttribute("href", watchUrl);
        parts.watchLink.textContent = watchLabel;
        UiControl.setLabel(parts.watchLink, watchLabel);
      } else {
        parts.watchLink.removeAttribute("href");
      }
      UiControl.setTextButtonLabel(parts.deleteButton, message(UiMessage.CACHE_DELETE_BUTTON));

      parts.openButton.disabled = !isConnected || deleting;
      parts.revealButton.disabled = !isConnected || deleting;
      parts.copyPathButton.disabled = !entry.mediaPath || deleting;
      parts.recacheButton.hidden = !recognized || !entry.watchId;
      const activeJob = recognized && entry.watchId
        ? (this.controller.jobs.find((job) => CachePoller.isActiveJob(job) && CacheTarget.matches(job, entry)) ?? null)
        : null;
      if (activeJob) {
        const stateLabel = CacheController.jobStateLabel(activeJob.state, language);
        const recacheText = activeJob.state === CacheJobState.DOWNLOADING && Number.isFinite(activeJob.progress)
          ? `${stateLabel} ${Math.round(activeJob.progress)}%`
          : stateLabel;
        UiControl.setTextButtonLabel(parts.recacheButton, recacheText);
        parts.recacheButton.disabled = true;
      } else {
        UiControl.setTextButtonLabel(parts.recacheButton, message(UiMessage.CACHE_RECACHE_BUTTON));
        parts.recacheButton.disabled = !isReady || deleting;
      }
      parts.deleteButton.disabled = !isConnected || deleting;
      parts.deleteButton.setAttribute("aria-expanded", String(confirming));

      parts.confirmBar.hidden = !confirming;
      if (confirming) {
        parts.confirmText.textContent = message(UiMessage.CACHE_DELETE_CONFIRM);
        UiControl.setTextButtonLabel(parts.confirmDeleteButton, message(UiMessage.CACHE_CONFIRM_BUTTON));
        UiControl.setTextButtonLabel(parts.cancelDeleteButton, message(UiMessage.CACHE_CANCEL_BUTTON));
        parts.confirmDeleteButton.disabled = deleting;
        parts.cancelDeleteButton.disabled = deleting;
      }
    }

    /** Releases listeners and removes owned sheet and scrim elements. */
    destroy() {
      this.close(false);
      this.queue?.clear();
      this.unsubscribe?.();
      this.unsubscribe = null;
      this.destroySheet();
      this.labels.clear();
      this.entryRows.clear();
    }
  }

  /**
   * @typedef {object} CacheEntryRecord
   * @property {string} id Stable entry identifier.
   * @property {boolean} recognized Whether paired with a valid `.bibilili.json` record.
   * @property {string | null} [watchId] Bilibili watch identity for recognized entries.
   * @property {number | null} [page] Archive page number when present.
   * @property {string} title Entry title or media stem.
   * @property {string | null} [uploader] Uploader name when known.
   * @property {string | null} [actualQuality] Actual cached quality label.
   * @property {string | null} [qualityNote] Optional explanation when below requested ceiling.
   * @property {string | null} [qualityNoteCode] Optional typed quality note code.
   * @property {string | null} [sourceUrl] Optional canonical watch URL.
   * @property {string | null} [container] Container extension.
   * @property {number | null} [durationSeconds] Duration in seconds when known.
   * @property {number} fileSizeBytes Media file size in bytes.
   * @property {string} completedAt RFC 3339 completion or modification timestamp.
   * @property {string} mediaFilename Direct media filename inside the cache folder.
   * @property {string} mediaPath Full local path of the media file.
   * @property {{ subtitles?: string[], cover?: string | null }} [companions] Companion files.
   */

  /**
   * @typedef {object} CachePanelOptions
   * @property {CacheController} controller Shared Local Cache controller.
   * @property {(document: Document, text: string, container?: HTMLElement) => Promise<void>} copyText Clipboard helper.
   * @property {() => void} [onFocusFallback] Fallback focus target when the anchor is gone.
   */

  window.__bibililiCachePanel = Object.freeze({
    CACHE_PANEL_ID,
    CachePanel,
    matchesEntryQuery,
    matchesJobQuery,
    safeWatchUrl,
    sortEntriesNewestFirst,
    formatBytes
  });
})();
