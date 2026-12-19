(() => {
  "use strict";

  const { UiControl } = window.__bibililiControls;
  const { UiMessage, UiStrings } = window.__bibililiI18n;
  const { CacheErrorCode } = window.__bibililiCacheClient;
  const { CacheController, CacheUiHelpers } = window.__bibililiCache;
  const {
    el, textNode, actionBtn, syncLabels, createNoticeBox,
    syncErrorDetails, renderReadinessStatus, formatEta
  } = CacheUiHelpers;

  const CACHE_PANEL_ID = "bibilili-cache-panel";
  const CACHE_PANEL_SEARCH_ID = "bibilili-cache-panel-search-input";
  const CACHE_PANEL_LIST_ID = "bibilili-cache-panel-list";
  const BYTE_UNITS = Object.freeze(["B", "KB", "MB", "GB", "TB"]);
  const DATE_FORMATTERS = new Map();

  /** Normalizes text for case-insensitive Unicode substring matching. */
  function normalizeSearchText(value) {
    return String(value ?? "").normalize("NFKC").toLowerCase();
  }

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
    return fields.some((field) => normalizeSearchText(field).includes(normalizedQuery));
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
  class CachePanel {
    /**
     * @param {Document} document
     * @param {HTMLElement} root Extension layout root (`#bibilili-layout-root`).
     * @param {CachePanelOptions} options
     */
    constructor(document, root, options) {
      this.document = document;
      this.root = root;
      this.controller = options.controller;
      this.copyText = options.copyText;
      this.onClose = options.onClose ?? null;
      this.onFocusFallback = options.onFocusFallback ?? null;
      this.isOpen = false;
      this.anchor = null;
      this.language = "en";
      this.query = "";
      this.confirmDeleteId = null;
      this.deletingId = null;
      this.actionError = null;
      this.statusNoteKey = null;
      this.labels = new Map();
      this.entryRows = new Map();

      this.scrim = el(document, "div", "bibilili-browse-scrim bibilili-cache-panel-scrim");
      this.scrim.dataset.open = "false";
      this.scrim.setAttribute("aria-hidden", "true");
      this.scrim.addEventListener("pointerdown", (event) => event.stopPropagation());
      this.scrim.addEventListener("click", (event) => {
        event.stopPropagation();
        this.close(false);
      });

      this.panel = el(document, "section", "bibilili-browse-panel bibilili-cache-panel");
      this.panel.id = CACHE_PANEL_ID;
      this.panel.dataset.open = "false";
      this.panel.tabIndex = -1;
      this.panel.setAttribute("role", "dialog");
      this.panel.setAttribute("aria-modal", "true");
      this.panel.setAttribute("aria-hidden", "true");
      this.panel.setAttribute("inert", "");

      const titleId = `${CACHE_PANEL_ID}-title`;
      this.panel.setAttribute("aria-labelledby", titleId);

      this.statusNotice = createNoticeBox(document);
      this.statusNotice.box.hidden = true;
      this.statusBanner = el(document, "p", "bibilili-cache-panel-status");
      this.statusBanner.setAttribute("role", "status");
      this.statusBanner.hidden = true;
      this.actionErrorNotice = createNoticeBox(document, "bibilili-cache-action-error", "alert");
      this.actionErrorNotice.box.hidden = true;

      this.panel.append(
        this.buildHeader(document, titleId),
        this.buildSearchRow(document),
        this.statusNotice.box,
        this.statusBanner,
        this.actionErrorNotice.box,
        this.buildBody(document)
      );
      this.panel.addEventListener("keydown", (event) => this.handleKeydown(event));
      this.panel.addEventListener("keyup", (event) => event.stopPropagation());
      this.panel.addEventListener("keypress", (event) => event.stopPropagation());
      root.append(this.scrim, this.panel);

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
      this.refreshButton = UiControl.button(doc, "bibilili-browse-close bibilili-cache-panel-refresh", () => {
        void this.controller.retest({ loadEntries: true });
      });
      this.refreshButton.append(UiControl.icon(doc, "refresh"));
      this.closeButton = UiControl.button(doc, "bibilili-browse-close", () => this.close(true));
      this.closeButton.append(UiControl.icon(doc, "close"));
      actions.append(this.readinessBadge, this.openFolderButton, this.refreshButton, this.closeButton);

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
      this.scroll.append(this.emptyState, this.list);
      body.append(this.scroll);
      return body;
    }

    /**
     * Opens the cache library sheet, focuses the search input, and activates
     * the `"panel"` surface on `CacheController` so entries and status refresh.
     *
     * @param {{ anchor?: HTMLElement | null, language?: string | null }} [options]
     */
    open({ anchor = null, language = null } = {}) {
      if (!this.controller.enabled) return;
      if (anchor) this.anchor = anchor;
      if (language) this.language = UiStrings.normalizeLanguage(language);
      this.confirmDeleteId = null;
      this.actionError = null;
      this.statusNoteKey = null;
      if (!this.isOpen) {
        this.isOpen = true;
        this.panel.dataset.open = "true";
        this.scrim.dataset.open = "true";
        this.panel.removeAttribute("inert");
        this.panel.setAttribute("aria-hidden", "false");
      }
      this.render();
      this.focusInitial();
      this.controller.setSurfaceOpen("panel", true);
    }

    /** Updates the active UI language without changing open state. */
    setLanguage(language) {
      this.language = UiStrings.normalizeLanguage(language ?? this.language);
      if (this.isOpen) this.render();
    }

    /** Moves focus into the search input. */
    focusInitial() {
      this.searchInput?.focus?.({ preventScroll: true });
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

    /** @returns {HTMLElement[]} Visible enabled controls inside the modal sheet. */
    focusableControls() {
      return [...this.panel.querySelectorAll("button, input, select, summary")]
        .filter((control) => !control.disabled && !this.isHiddenWithin(control));
    }

    isHiddenWithin(control) {
      for (let node = control; node && node !== this.panel; node = node.parentElement) {
        if (node.hidden) return true;
      }
      return false;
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

      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        if (this.clearSearch()) return;
        this.close(true);
        return;
      }

      if (event.key !== "Tab") return;
      const controls = this.focusableControls();
      if (controls.length === 0) {
        event.preventDefault();
        this.panel.focus?.({ preventScroll: true });
        return;
      }

      const first = controls[0];
      const last = controls[controls.length - 1];
      const active = this.document.activeElement;
      const inside = this.panel.contains(active);
      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault();
        last.focus?.({ preventScroll: true });
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus?.({ preventScroll: true });
      }
    }

    /**
     * Closes the cache library sheet, releases the `"panel"` surface, and
     * optionally restores focus to the launching control.
     *
     * @param {boolean} [restoreFocus]
     */
    close(restoreFocus = false) {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.confirmDeleteId = null;
      this.deletingId = null;
      this.actionError = null;
      this.statusNoteKey = null;
      this.panel.dataset.open = "false";
      this.scrim.dataset.open = "false";
      this.panel.setAttribute("aria-hidden", "true");
      this.panel.setAttribute("inert", "");
      this.controller.setSurfaceOpen("panel", false);

      const anchor = this.anchor;
      this.anchor = null;
      this.onClose?.();

      if (restoreFocus) {
        if (anchor?.isConnected && !anchor.disabled && !anchor.hidden) {
          anchor.focus?.({ preventScroll: true });
        } else {
          this.onFocusFallback?.();
          if (this.panel.contains(this.document.activeElement)) {
            this.document.activeElement.blur?.();
          }
        }
      } else if (this.panel.contains(this.document.activeElement)) {
        this.document.activeElement.blur?.();
      }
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
      const qualityNote = el(doc, "p", "bibilili-cache-quality-note");
      qualityNote.hidden = true;
      main.append(titleLine, meta, companions, qualityNote);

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
      actions.append(openButton, revealButton, copyPathButton, recacheButton, deleteButton);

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
        row, title, pageBadge, idBadge, localBadge, meta, companions, subtitlesBadge, coverBadge,
        qualityNote, openButton, revealButton, copyPathButton, recacheButton, deleteButton,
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
        syncErrorDetails(this.actionErrorNotice.details, localized.detail, lang);
      }

      const sorted = sortEntriesNewestFirst(this.controller.entries);
      const normalizedQuery = normalizeSearchText(this.query).trim();
      const visible = normalizedQuery
        ? sorted.filter((entry) => matchesEntryQuery(entry, normalizedQuery))
        : sorted;

      this.count.textContent = normalizedQuery
        ? message(UiMessage.CACHE_COUNT_FILTERED, [String(visible.length), String(sorted.length)])
        : message(UiMessage.BROWSE_ITEM_COUNT_LABEL, [String(sorted.length)]);

      const isEmpty = visible.length === 0;
      this.emptyState.hidden = !isEmpty;
      this.list.hidden = isEmpty;
      if (isEmpty) {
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
      parts.title.textContent = title;
      parts.title.title = title;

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

      const showNote = recognized && Boolean(entry.qualityNote);
      parts.qualityNote.hidden = !showNote;
      parts.qualityNote.textContent = showNote ? entry.qualityNote : "";

      UiControl.setTextButtonLabel(parts.openButton, message(UiMessage.CACHE_OPEN_BUTTON));
      UiControl.setTextButtonLabel(parts.revealButton, message(UiMessage.CACHE_REVEAL_BUTTON));
      UiControl.setTextButtonLabel(parts.copyPathButton, message(UiMessage.CACHE_COPY_PATH_BUTTON));
      UiControl.setTextButtonLabel(parts.recacheButton, message(UiMessage.CACHE_RECACHE_BUTTON));
      UiControl.setTextButtonLabel(parts.deleteButton, message(UiMessage.CACHE_DELETE_BUTTON));

      parts.openButton.disabled = !isConnected || deleting;
      parts.revealButton.disabled = !isConnected || deleting;
      parts.copyPathButton.disabled = !entry.mediaPath || deleting;
      parts.recacheButton.hidden = !recognized || !entry.watchId;
      parts.recacheButton.disabled = !isReady || deleting;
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
      this.unsubscribe?.();
      this.unsubscribe = null;
      this.scrim.remove();
      this.panel.remove();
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
   * @property {() => void} [onClose] Callback after the overlay closes.
   * @property {() => void} [onFocusFallback] Fallback focus target when the anchor is gone.
   */

  window.__bibililiCachePanel = Object.freeze({
    CACHE_PANEL_ID,
    CACHE_PANEL_SEARCH_ID,
    CACHE_PANEL_LIST_ID,
    CachePanel,
    normalizeSearchText,
    matchesEntryQuery,
    sortEntriesNewestFirst,
    formatBytes,
    formatCompletedAt
  });
})();
