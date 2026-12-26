(() => {
  "use strict";

  const { UiControl, PopupPanel } = window.__bibililiControls;
  const { UiLanguage, UiMessage, UiStrings } = window.__bibililiI18n;
  const { CacheSettingsView } = window.__bibililiCache;
  const { PerformanceView, PerformanceWidget } = window.__bibililiPerformanceView;
  const { OperationHistoryView } = window.__bibililiOperationHistory;
  const {
    SettingsPreference, SettingsViewMode, SettingsTab, SettingsTabPreference, RailOpening
  } = window.__bibililiStorageState;

  /** Ordered view modes; each includes the controls of the preceding one. */
  const SETTINGS_VIEW_MODES = Object.freeze([
    { kind: SettingsViewMode.CONCISE, message: UiMessage.SETTINGS_VIEW_CONCISE },
    { kind: SettingsViewMode.FULLY_FLEDGED, message: UiMessage.SETTINGS_VIEW_FULLY_FLEDGED },
    { kind: SettingsViewMode.ADVANCED, message: UiMessage.SETTINGS_VIEW_ADVANCED }
  ]);

  /** Ordered rail opening choices, from always open to always closed. */
  const RAIL_OPENING_CHOICES = Object.freeze([
    { kind: RailOpening.ALWAYS, message: UiMessage.SETTINGS_RAIL_OPENING_ALWAYS },
    { kind: RailOpening.CONTEXTUAL, message: UiMessage.SETTINGS_RAIL_OPENING_CONTEXTUAL },
    { kind: RailOpening.NEVER, message: UiMessage.SETTINGS_RAIL_OPENING_NEVER }
  ]);

  const SOURCES_HINT_ID = "bibilili-settings-sources-hint";
  const SOURCE_CHIP_CLASS = "bibilili-source-chip";
  const SOURCE_CHIP_DRAGGING_CLASS = "bibilili-source-chip-dragging";
  const SOURCE_ARRANGEMENT_DRAGGING_CLASS = "bibilili-source-arrangement-dragging";
  /** Pointer travel that turns a press on a chip into a drag. */
  const SOURCE_DRAG_THRESHOLD_PX = 4;
  /** Window after a drag in which a stray click on the dropped chip is ignored. */
  const SOURCE_DRAG_CLICK_GUARD_MS = 300;
  const SOURCE_MOVE_ANIMATION = Object.freeze({ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" });

  /**
   * Edits source visibility and order as two trays of source-button chips.
   * Shown holds enabled sources in source bar order; Hidden holds the rest.
   * Dragging moves a chip within or between trays, clicking moves it to the
   * end of the other tray, and arrow keys move it one step. Every arrangement
   * change animates chips from their previous positions.
   *
   * Pointer capture stays on the stable root, so a dragged chip can change
   * trays without ending the drag.
   */
  class SourceArrangement {
    /**
     * @param {Document} document
     * @param {SourceArrangementParts} parts Extension-owned trays and chips built by the view.
     * @param {(arrangement: SourceArrangementRecord) => void} onCommit Receives a changed arrangement.
     */
    constructor(document, parts, onCommit) {
      this.document = document;
      this.root = parts.root;
      this.shown = parts.shown;
      this.hidden = parts.hidden;
      this.chips = parts.chips;
      this.onCommit = onCommit;
      /** @type {{ chip: HTMLElement, pointerId: number, x: number, y: number } | null} */
      this.press = null;
      /** @type {SourceDrag | null} */
      this.drag = null;
      this.dragEndedAt = -Infinity;
      for (const [kind, chip] of this.chips) {
        chip.dataset.sourceKind = kind;
        chip.addEventListener("click", () => this.toggle(chip));
        chip.addEventListener("keydown", (event) => this.moveByKey(chip, event));
      }
      this.root.addEventListener("pointerdown", (event) => this.handlePointerDown(event));
      this.root.addEventListener("pointermove", (event) => this.handlePointerMove(event));
      this.root.addEventListener("pointerup", (event) => this.handlePointerEnd(event, true));
      this.root.addEventListener("pointercancel", (event) => this.handlePointerEnd(event, false));
      this.root.addEventListener("lostpointercapture", (event) => this.handlePointerEnd(event, false));
    }

    /** @returns {SourceArrangementRecord} Kinds in each tray in displayed order. */
    arrangement() {
      const kinds = (tray) => [...tray.children].map((chip) => chip.dataset.sourceKind);
      return { shown: kinds(this.shown), hidden: kinds(this.hidden) };
    }

    /**
     * Shows saved preferences; an active drag keeps its preview.
     * @param {string[]} order Full configured source order.
     * @param {Record<string, boolean>} enabled Source switches.
     */
    sync(order, enabled) {
      if (this.drag) return;
      const target = { shown: order.filter((kind) => enabled[kind]), hidden: order.filter((kind) => !enabled[kind]) };
      if (SourceArrangement.equal(target, this.arrangement())) return;
      this.animate(() => this.place(target));
    }

    /** @param {SourceArrangementRecord} first @param {SourceArrangementRecord} second */
    static equal(first, second) {
      const same = (a, b) => a.length === b.length && a.every((kind, index) => kind === b[index]);
      return same(first.shown, second.shown) && same(first.hidden, second.hidden);
    }

    /** Places chips without detaching ones already in position. @param {SourceArrangementRecord} arrangement */
    place(arrangement) {
      for (const [tray, kinds] of [[this.shown, arrangement.shown], [this.hidden, arrangement.hidden]]) {
        let previous = null;
        for (const kind of kinds) {
          const chip = this.chips.get(kind);
          UiControl.place(tray, chip, previous);
          previous = chip;
        }
      }
    }

    /**
     * Applies a DOM change and animates each moved chip from its previous
     * visual position. Focus returns to a chip that a move detached.
     * @param {() => void} change
     */
    animate(change) {
      const chips = [...this.chips.values()].filter((chip) => chip !== this.drag?.chip);
      const before = new Map(chips.map((chip) => [chip, chip.getBoundingClientRect()]));
      const focused = [...this.chips.values()].find((chip) => chip === this.document.activeElement);
      change();
      if (focused && this.document.activeElement !== focused) focused.focus({ preventScroll: true });
      if (this.reducedMotion()) return;
      for (const chip of chips) {
        chip.getAnimations?.().forEach((animation) => animation.cancel());
        const from = before.get(chip);
        const to = chip.getBoundingClientRect();
        this.slide(chip, from.left - to.left, from.top - to.top);
      }
    }

    /** Animates a chip from an offset back to its layout position. @returns {Animation | null} */
    slide(chip, dx, dy) {
      if ((!dx && !dy) || typeof chip.animate !== "function") return null;
      return chip.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], SOURCE_MOVE_ANIMATION);
    }

    /** @returns {boolean} */
    reducedMotion() {
      return Boolean(this.document.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    }

    /** Reports the arrangement when it differs from the one before a move. @param {SourceArrangementRecord} initial */
    commit(initial) {
      const current = this.arrangement();
      if (!SourceArrangement.equal(current, initial)) this.onCommit(current);
    }

    /** Moves a chip to the end of the other tray. @param {HTMLElement} chip */
    toggle(chip) {
      if (this.drag || Date.now() - this.dragEndedAt < SOURCE_DRAG_CLICK_GUARD_MS) return;
      const initial = this.arrangement();
      this.animate(() => (chip.parentElement === this.shown ? this.hidden : this.shown).append(chip));
      this.commit(initial);
    }

    /**
     * Left and Right reorder a chip within its tray; Up and Down move it to the
     * same position in the other tray, clamped to that tray's length.
     */
    moveByKey(chip, event) {
      if (this.drag || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const tray = chip.parentElement;
      const siblings = [...tray.children];
      const index = siblings.indexOf(chip);
      let target = tray;
      let reference;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const step = event.key === "ArrowLeft" ? -1 : 1;
        if (!siblings[index + step]) return;
        reference = step < 0 ? siblings[index - 1] : siblings[index + 2] ?? null;
      } else {
        target = event.key === "ArrowUp" ? this.shown : this.hidden;
        if (target === tray) return;
        reference = target.children[index] ?? null;
      }
      const initial = this.arrangement();
      this.animate(() => target.insertBefore(chip, reference));
      this.commit(initial);
    }

    /** Records a primary press; a drag starts only after the pointer travels. */
    handlePointerDown(event) {
      const chip = event.target.closest?.(`.${SOURCE_CHIP_CLASS}`);
      if (this.drag || event.button !== 0 || !chip || !this.root.contains(chip)) return;
      this.press = { chip, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    }

    handlePointerMove(event) {
      if (this.drag) {
        if (event.pointerId === this.drag.pointerId) this.updateDrag(event);
        return;
      }
      const press = this.press;
      if (!press || event.pointerId !== press.pointerId ||
          Math.hypot(event.clientX - press.x, event.clientY - press.y) < SOURCE_DRAG_THRESHOLD_PX) return;
      this.press = null;
      this.startDrag(press, event);
    }

    /** Lifts the pressed chip and keeps its grab point under the pointer. */
    startDrag(press, event) {
      const { chip } = press;
      chip.getAnimations?.().forEach((animation) => animation.cancel());
      const rect = this.layoutRect(chip);
      this.root.setPointerCapture(event.pointerId);
      this.drag = {
        chip, pointerId: event.pointerId, initial: this.arrangement(),
        offsetX: press.x - rect.left, offsetY: press.y - rect.top
      };
      chip.classList.toggle(SOURCE_CHIP_DRAGGING_CLASS, true);
      this.root.classList.toggle(SOURCE_ARRANGEMENT_DRAGGING_CLASS, true);
      this.updateDrag(event);
    }

    /** Moves the dragged chip to the drop slot under the pointer, then follows the pointer. */
    updateDrag(event) {
      const { chip, offsetX, offsetY } = this.drag;
      const { tray, reference } = this.dropTarget(event.clientX, event.clientY);
      if (chip.parentElement !== tray || chip.nextSibling !== reference) {
        this.animate(() => tray.insertBefore(chip, reference));
      }
      const rect = this.layoutRect(chip);
      chip.style.transform =
        `translate(${event.clientX - offsetX - rect.left}px, ${event.clientY - offsetY - rect.top}px)`;
    }

    /**
     * Chooses the tray nearest the pointer and the first chip, in reading
     * order, that the pointer precedes. Layout positions ignore running
     * animations so targets do not flicker while chips slide.
     */
    dropTarget(x, y) {
      const distance = (tray) => {
        const rect = tray.getBoundingClientRect();
        return y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
      };
      const tray = distance(this.shown) <= distance(this.hidden) ? this.shown : this.hidden;
      const reference = [...tray.children].find((chip) => {
        if (chip === this.drag.chip) return false;
        const rect = this.layoutRect(chip);
        return y < rect.top || (y <= rect.top + rect.height && x < rect.left + rect.width / 2);
      }) ?? null;
      return { tray, reference };
    }

    /**
     * Returns a chip's untransformed viewport box from offsets within its tray.
     * Note: trays are positioned so they are each chip's offset parent.
     */
    layoutRect(chip) {
      const tray = chip.parentElement.getBoundingClientRect();
      const parent = chip.parentElement;
      return {
        left: tray.left + parent.clientLeft + chip.offsetLeft,
        top: tray.top + parent.clientTop + chip.offsetTop,
        width: chip.offsetWidth,
        height: chip.offsetHeight
      };
    }

    /** Settles a drag: release commits the preview, cancellation restores the initial arrangement. */
    handlePointerEnd(event, commit) {
      if (this.press?.pointerId === event.pointerId) this.press = null;
      if (event.pointerId !== this.drag?.pointerId) return;
      const { chip, initial } = this.drag;
      const visual = chip.getBoundingClientRect();
      if (!commit) this.animate(() => this.place(initial));
      this.drag = null;
      this.dragEndedAt = Date.now();
      chip.style.transform = "";
      this.root.classList.toggle(SOURCE_ARRANGEMENT_DRAGGING_CLASS, false);
      const settled = this.layoutRect(chip);
      const animation = this.reducedMotion() ? null
        : this.slide(chip, visual.left - settled.left, visual.top - settled.top);
      // A new drag of the same chip cancels this landing and keeps the chip lifted.
      const land = () => {
        if (this.drag?.chip !== chip) chip.classList.toggle(SOURCE_CHIP_DRAGGING_CLASS, false);
      };
      if (animation) animation.finished.then(land, land);
      else land();
      if (commit) this.commit(initial);
    }
  }

  /**
   * @typedef {object} SourceArrangementRecord
   * @property {string[]} shown Enabled source kinds in source bar order.
   * @property {string[]} hidden Disabled source kinds.
   */

  /**
   * @typedef {object} SourceArrangementParts
   * @property {HTMLElement} root Stable pointer-capture surface containing both trays.
   * @property {HTMLElement} shown Tray of enabled sources.
   * @property {HTMLElement} hidden Tray of disabled sources.
   * @property {Map<string, HTMLButtonElement>} chips One chip per source kind.
   */

  /**
   * @typedef {object} SourceDrag
   * @property {HTMLElement} chip Dragged chip.
   * @property {number} pointerId Captured pointer.
   * @property {SourceArrangementRecord} initial Arrangement restored on cancellation.
   * @property {number} offsetX Grab point from the chip's left edge.
   * @property {number} offsetY Grab point from the chip's top edge.
   */

  /**
   * Renders persisted preferences in a reusable popup with selectable levels of detail.
   * Native action icons are supplied by the layout's existing visual renderer.
   */
  class SettingsView {
    /** @param {Document} document @param {SettingsViewOptions} options */
    constructor(document, options) {
      this.document = document;
      this.options = options;
      this.performanceView = new PerformanceView(document, options.performance);
      this.performanceWidget = new PerformanceWidget(document, options.performance);
      this.operationHistoryView = new OperationHistoryView(document, options.operationHistory);
      this.cacheView = options.cache
        ? new CacheSettingsView(document, {
            ...options.cache,
            onLayoutChange: () => { if (this.panel.isOpen) this.panel.position(); }
          })
        : null;
      this.panel = new PopupPanel(document, "bibilili-settings");
      this.panel.onClose = () => this.syncCacheSurface();
      this.tab = SettingsTabPreference.read();
      this.preferences = SettingsPreference.defaults();
      this.enabled = true;
      this.language = "en";
      this.labels = new Map();
      this.helpButtons = new Map();
      /** @type {Map<HTMLElement, string>} Source trays and their empty-state messages. */
      this.trayEmptyLabels = new Map();
      this.languageOptions = new Map();
      this.inputs = new Map();
      this.actions = new Map();
      this.tabs = new Map();
      this.panels = new Map();
      this.viewModeElements = new Map();
      this.statusKey = UiMessage.SETTINGS_AUTOSAVE_LABEL;
      this.button = null;
      this.localCacheInput = null;
      this.localCachePending = false;
      this.cacheSetupPrompt = null;
      this.cacheSetupButton = null;
      this.unsubscribeCache = options.cache?.controller?.subscribe?.(() => {
        if (this.panel.isOpen && this.tab === SettingsTab.FEATURES) this.syncCacheSetupPrompt();
      }) ?? null;
      this.destroyed = false;
    }

    /** Returns the stable settings launcher shared by the dock and disabled page. */
    launcher() {
      if (!this.button) {
        this.button = UiControl.button(this.document, "bibilili-action-button bibilili-settings-button", () => {
          this.toggle(this.button);
        });
        this.button.append(UiControl.icon(this.document, "settings"));
        this.button.setAttribute("aria-haspopup", "dialog");
        this.button.setAttribute("aria-expanded", "false");
        this.button.setAttribute("aria-controls", "bibilili-settings");
      }
      UiControl.setLabel(this.button, UiStrings.message(UiMessage.SETTINGS_LABEL, this.language));
      return this.button;
    }

    /** @param {HTMLElement} anchor */
    toggle(anchor) {
      this.ensure();
      this.syncSelectedTab();
      const opening = !this.panel.isOpen;
      if (opening && this.tab === SettingsTab.PERFORMANCE) this.refreshPerformance();
      this.render();
      if (opening) this.options.onOpen();
      this.panel.toggle(anchor);
      this.syncCacheSurface();
    }

    /** Opens Settings directly on one available tab, switching in place if already open. */
    openTab(tab, anchor = this.launcher()) {
      this.ensure();
      if (this.tabs.has(tab) && this.isTabAvailable(tab)) {
        this.tab = tab;
        SettingsTabPreference.write(tab);
      } else {
        this.syncSelectedTab();
      }
      const opening = !this.panel.isOpen;
      if (this.tab === SettingsTab.PERFORMANCE) this.refreshPerformance();
      this.render();
      if (opening) {
        this.options.onOpen();
        this.panel.open(anchor);
      }
      this.syncCacheSurface();
      this.panel.position();
    }

    /** Builds stable rows once so reconciliation preserves focus and pointer input. */
    ensure() {
      if (this.panel.root) return;
      this.panel.ensure();
      const root = this.panel.root;
      root.id = "bibilili-settings";
      const header = this.element("div", "bibilili-popup-header bibilili-settings-header");
      header.append(this.text("div", UiMessage.EXTENSION_NAME, "bibilili-settings-title"));
      const activation = this.switchRow("enabled", UiMessage.SETTINGS_ENABLED_LABEL, (checked) => {
        this.options.onEnabledChange(checked);
      });
      header.append(activation.row);
      this.activationInput = activation.input;
      const close = UiControl.button(this.document, "bibilili-popup-close", () => this.panel.close(true));
      close.append(UiControl.icon(this.document, "close"));
      this.closeButton = close;
      header.append(close);

      const tabs = this.element("div", "bibilili-settings-tabs");
      tabs.setAttribute("role", "tablist");
      for (const [key, message] of [
        [SettingsTab.FEATURES, UiMessage.SETTINGS_FEATURES_LABEL],
        [SettingsTab.RAIL, UiMessage.SETTINGS_RAIL_LABEL],
        [SettingsTab.ACTIONS, UiMessage.SETTINGS_ACTION_BAR_LABEL],
        [SettingsTab.CACHE, UiMessage.CACHE_LABEL],
        [SettingsTab.OPERATION_HISTORY, UiMessage.OPERATION_HISTORY_LABEL],
        [SettingsTab.PERFORMANCE, UiMessage.PERFORMANCE_LABEL]
      ]) {
        const button = UiControl.button(this.document, "bibilili-settings-tab", () => this.selectTab(key));
        this.labels.set(button, message);
        button.id = `bibilili-settings-tab-${key}`;
        button.setAttribute("role", "tab");
        button.setAttribute("aria-controls", `bibilili-settings-panel-${key}`);
        button.addEventListener("keydown", (event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const order = [...this.tabs.keys()].filter((key) => this.isTabAvailable(key));
          const index = order.indexOf(this.tab);
          this.selectTab(event.key === "Home" ? order[0] : event.key === "End" ? order.at(-1)
            : order[(index + (event.key === "ArrowRight" ? 1 : -1) + order.length) % order.length]);
          this.tabs.get(this.tab).focus();
        });
        this.tabs.set(key, button);
        tabs.append(button);
        const panel = this.element("div", "bibilili-settings-body");
        panel.id = `bibilili-settings-panel-${key}`;
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", button.id);
        this.panels.set(key, panel);
      }
      // History scrolls its own list so the popup header, tabs, and footer stay in view.
      this.panels.get(SettingsTab.OPERATION_HISTORY).className += " bibilili-settings-body-fill";
      const features = this.panels.get(SettingsTab.FEATURES);
      features.append(this.viewModeRow(), this.languageRow());
      features.append(this.text("h3", UiMessage.SETTINGS_WATCH_PAGE_LABEL));
      for (const [key, message, hint, viewMode = SettingsViewMode.FULLY_FLEDGED, onToggle = null] of [
        ["description", UiMessage.SETTINGS_DESCRIPTION_LABEL, null, SettingsViewMode.CONCISE],
        ["thumbnails", UiMessage.SETTINGS_THUMBNAILS_LABEL],
        ["inPageNavigation", UiMessage.SETTINGS_IN_PAGE_NAVIGATION_LABEL,
          UiMessage.SETTINGS_IN_PAGE_NAVIGATION_HINT, SettingsViewMode.CONCISE],
        ["favoriteToSelectedFolder", UiMessage.SETTINGS_FAVORITE_FOLDER_LABEL, UiMessage.SETTINGS_FAVORITE_FOLDER_HINT],
        ["localCache", UiMessage.LOCAL_CACHE_LABEL, UiMessage.LOCAL_CACHE_HINT,
          SettingsViewMode.FULLY_FLEDGED, (input, checked) => this.handleLocalCacheToggle(input, checked)],
        ["operationHistory", UiMessage.OPERATION_HISTORY_LABEL, UiMessage.OPERATION_HISTORY_HINT]
      ]) {
        const input = this.addPreferenceSwitch(features, "features", key, message, hint, viewMode, onToggle);
        if (key === "localCache") {
          this.localCacheInput = input;
          this.cacheSetupPrompt = this.element("div", "bibilili-cache-setup-prompt");
          this.cacheSetupPrompt.hidden = true;
          this.cacheSetupButton = this.text(
            "button",
            UiMessage.CACHE_OPEN_SETTINGS_BUTTON,
            "bibilili-settings-placement bibilili-cache-action"
          );
          this.cacheSetupButton.type = "button";
          this.cacheSetupButton.addEventListener("click", () => this.openTab(SettingsTab.CACHE, this.launcher()));
          this.cacheSetupPrompt.append(
            this.text("span", UiMessage.CACHE_SETUP_PAIRING_PROMPT, "bibilili-cache-setup-prompt-text"),
            this.cacheSetupButton
          );
          features.append(this.cacheSetupPrompt);
        }
      }
      const diagnostics = this.element("section", "bibilili-settings-section");
      this.viewModeElements.set(diagnostics, SettingsViewMode.ADVANCED);
      diagnostics.append(this.text("h3", UiMessage.PERFORMANCE_LABEL));
      this.addPreferenceSwitch(diagnostics, "features", "performance", UiMessage.PERFORMANCE_TOGGLE, UiMessage.PERFORMANCE_TOGGLE_HINT);
      features.append(diagnostics);

      const rail = this.panels.get(SettingsTab.RAIL);
      const opening = this.choiceRow("railOpening", UiMessage.SETTINGS_RAIL_OPENING_LABEL,
        UiMessage.SETTINGS_RAIL_OPENING_HINT, RAIL_OPENING_CHOICES, (railOpening) => {
          this.options.onChange({ ...this.preferences, railOpening });
        });
      this.railOpeningSelect = opening.select;
      rail.append(opening.row);
      this.addPreferenceSwitch(rail, "features", "refreshRailOnStart", UiMessage.SETTINGS_REFRESH_RAIL_ON_START_LABEL);
      this.addPreferenceSwitch(rail, "features", "silentRailLoading", UiMessage.SETTINGS_SILENT_RAIL_LOADING_LABEL,
        UiMessage.SETTINGS_SILENT_RAIL_LOADING_HINT);
      rail.append(this.sourcesSection());

      const actions = this.panels.get(SettingsTab.ACTIONS);
      for (const group of this.options.actionGroups) {
        actions.append(this.text("h3", group.message));
        for (const definition of group.actions) {
          const row = this.element("div", "bibilili-settings-row");
          const name = this.element("span", "bibilili-settings-action-name");
          const visual = UiControl.actionVisual(this.document);
          const label = this.text("span", definition.message);
          name.append(visual, label);
          const button = UiControl.button(this.document, "bibilili-settings-placement", () => {
            this.change("pinnedActions", definition.kind, !this.preferences.pinnedActions[definition.kind]);
          });
          this.actions.set(definition.kind, {
            row,
            visual,
            button,
            label,
            feature: definition.feature ?? null
          });
          row.append(name, button);
          actions.append(row);
        }
      }
      // More follows the watch actions on the bar, so its switch follows them here.
      const more = this.element("section", "bibilili-settings-section");
      this.addPreferenceSwitch(more, "features", "moreButton", UiMessage.SETTINGS_MORE_BUTTON_LABEL);
      actions.append(more, this.text("p", UiMessage.SETTINGS_FIXED_HINT, "bibilili-settings-hint"));
      const footer = this.element("div", "bibilili-settings-footer");
      this.status = this.element("span", "bibilili-settings-status");
      this.status.setAttribute("role", "status");
      const restore = UiControl.button(this.document, "bibilili-settings-restore", () => {
        this.options.onChange({ ...SettingsPreference.defaults(), viewMode: this.preferences.viewMode });
      });
      this.labels.set(restore, UiMessage.SETTINGS_RESTORE_LABEL);
      footer.append(this.status, restore);
      root.append(header, tabs, ...this.panels.values(), footer);
    }

    /** @param {string} tag @param {string} [className] @returns {HTMLElement} */
    element(tag, className = "") {
      return UiControl.el(this.document, tag, className);
    }

    /** Creates a localized text node whose label is refreshed in place. */
    text(tag, message, className = "") {
      return UiControl.textNode(this.document, this.labels, tag, message, className);
    }

    /** Creates the Features view selector without changing feature values or tab availability. */
    viewModeRow() {
      const { row, select } = this.choiceRow("viewMode", UiMessage.SETTINGS_VIEW_LABEL,
        UiMessage.SETTINGS_VIEW_HINT, SETTINGS_VIEW_MODES, (viewMode) => {
          this.options.onChange({ ...this.preferences, viewMode });
        });
      this.viewModeSelect = select;
      return row;
    }

    /**
     * Creates a labeled native selector for one closed preference, with help beside its label.
     * @param {string} key Preference name.
     * @param {string} message Label message.
     * @param {string} hint Help message.
     * @param {readonly { kind: string, message: string }[]} choices Ordered closed values.
     * @param {(value: string) => void} onChange Receives the selected value.
     * @returns {{ row: HTMLElement, select: HTMLSelectElement }}
     */
    choiceRow(key, message, hint, choices, onChange) {
      const row = this.element("div", "bibilili-settings-row bibilili-settings-row-with-help");
      const name = this.element("span", "bibilili-settings-name");
      const select = this.element("select", "bibilili-settings-select");
      select.id = `bibilili-settings-${key}`;
      select.name = key;
      const label = this.text("label", message);
      label.setAttribute("for", select.id);
      name.append(label, this.helpControl(key, message, hint));
      for (const choice of choices) {
        const option = this.text("option", choice.message);
        option.value = choice.kind;
        select.append(option);
      }
      select.addEventListener("change", () => onChange(select.value));
      row.append(name, select);
      return { row, select };
    }

    /** Creates a native language selector with each language named in its own language. */
    languageRow() {
      const row = this.element("label", "bibilili-settings-row");
      this.languageSelect = this.element("select", "bibilili-settings-select");
      this.languageSelect.name = "language";
      const automatic = this.text("option", UiMessage.SETTINGS_LANGUAGE_AUTOMATIC_LABEL);
      automatic.value = "";
      this.languageSelect.append(automatic);
      for (const language of Object.values(UiLanguage)) {
        const option = this.element("option");
        option.value = language;
        option.lang = language;
        this.languageOptions.set(option, language);
        this.languageSelect.append(option);
      }
      this.languageSelect.addEventListener("change", () => {
        this.options.onChange({ ...this.preferences, language: this.languageSelect.value || null });
      });
      row.append(this.text("span", UiMessage.SETTINGS_LANGUAGE_LABEL), this.languageSelect);
      return row;
    }

    /** Creates a labeled native switch, keeping optional help outside its clickable label. */
    switchRow(key, message, onChange, hint = null) {
      const row = this.element(hint ? "div" : "label",
        `bibilili-settings-row${hint ? " bibilili-settings-row-with-help" : ""}`);
      const input = this.element("input", "bibilili-settings-switch");
      input.type = "checkbox";
      input.name = key;
      input.setAttribute("role", "switch");
      input.addEventListener("change", () => onChange(input.checked));
      if (hint) {
        input.id = `bibilili-settings-${key}`;
        const label = this.text("label", message);
        label.setAttribute("for", input.id);
        const name = this.element("span", "bibilili-settings-name");
        name.append(label, this.helpControl(key, message, hint));
        row.append(name, input);
      } else {
        row.append(this.text("span", message), input);
      }
      return { row, input };
    }

    /** Shows localized help on hover or focus; activation also focuses it for touch input. */
    helpControl(key, message, hint) {
      const help = this.element("span", "bibilili-settings-help");
      const button = UiControl.button(this.document, "bibilili-settings-help-button", () => button.focus());
      button.textContent = "?";
      const tooltip = this.text("span", hint, "bibilili-settings-tooltip");
      tooltip.id = `bibilili-settings-${key}-help`;
      tooltip.setAttribute("role", "tooltip");
      button.setAttribute("aria-describedby", tooltip.id);
      this.helpButtons.set(button, message);
      help.append(button, tooltip);
      return help;
    }

    /** Adds one switch with the least detailed view mode that exposes it. */
    addPreferenceSwitch(parent, group, key, message, hint = null, viewMode = SettingsViewMode.CONCISE, onToggle = null) {
      const { row, input } = this.switchRow(
        key,
        message,
        (checked) => (onToggle ? onToggle(input, checked) : this.change(group, key, checked)),
        hint
      );
      this.inputs.set(input, { group, key });
      this.viewModeElements.set(row, viewMode);
      parent.append(row);
      return input;
    }

    /**
     * Toggles Local Cache, requesting optional loopback host permission
     * synchronously inside the switch handler when turning on.
     * @param {HTMLInputElement} input
     * @param {boolean} checked
     */
    handleLocalCacheToggle(input, checked) {
      if (this.localCachePending) return;
      if (!checked) {
        this.change("features", "localCache", false);
        return;
      }
      const cacheController = this.options.cache?.controller;
      if (!cacheController) {
        this.change("features", "localCache", true);
        return;
      }
      this.localCachePending = true;
      input.disabled = true;
      // Note: Request permission synchronously before any await so Chrome's
      // one-hop content-script user gesture reaches permissions.request.
      let pending;
      try {
        pending = Promise.resolve(cacheController.requestPermission(this.language));
      } catch (_error) {
        pending = Promise.resolve(null);
      }
      pending
        .catch(() => null)
        .then((response) => {
          this.localCachePending = false;
          input.disabled = false;
          if (this.destroyed) return;
          if (response?.ok && response.data?.granted === true) {
            this.change("features", "localCache", true);
          } else {
            input.checked = Boolean(this.preferences.features.localCache);
          }
        });
    }

    /** Builds Video sources: a reset control, Shown and Hidden trays of source chips, and help. */
    sourcesSection() {
      const section = this.element("section", "bibilili-settings-section");
      const header = this.element("div", "bibilili-settings-section-header");
      const reset = UiControl.button(this.document, "bibilili-settings-section-reset", () => {
        const { sources, sourceOrder } = SettingsPreference.defaults();
        this.options.onChange({ ...this.preferences, sources, sourceOrder });
      });
      this.labels.set(reset, UiMessage.SETTINGS_SOURCES_RESET_LABEL);
      header.append(this.text("h3", UiMessage.SETTINGS_SOURCES_LABEL), reset);
      const root = this.element("div", "bibilili-source-arrangement");
      const trays = new Map();
      for (const [key, message, empty] of [
        ["shown", UiMessage.SETTINGS_SOURCES_SHOWN_LABEL, UiMessage.SETTINGS_SOURCES_SHOWN_EMPTY],
        ["hidden", UiMessage.SETTINGS_SOURCES_HIDDEN_LABEL, UiMessage.SETTINGS_SOURCES_HIDDEN_EMPTY]
      ]) {
        const label = this.text("span", message, "bibilili-source-tray-label");
        label.id = `bibilili-settings-sources-${key}-label`;
        const tray = this.element("div", `bibilili-source-tray bibilili-source-tray-${key}`);
        tray.setAttribute("role", "group");
        tray.setAttribute("aria-labelledby", label.id);
        this.trayEmptyLabels.set(tray, empty);
        trays.set(key, tray);
        root.append(label, tray);
      }
      const chips = new Map();
      for (const { kind, message } of this.options.sources) {
        const chip = this.text("button", message, `bibilili-source-button ${SOURCE_CHIP_CLASS}`);
        chip.type = "button";
        chip.setAttribute("aria-describedby", SOURCES_HINT_ID);
        trays.get("shown").append(chip);
        chips.set(kind, chip);
      }
      this.sourceArrangement = new SourceArrangement(this.document,
        { root, shown: trays.get("shown"), hidden: trays.get("hidden"), chips }, ({ shown, hidden }) => {
          this.options.onChange({ ...this.preferences,
            sources: Object.fromEntries([...shown.map((kind) => [kind, true]), ...hidden.map((kind) => [kind, false])]),
            sourceOrder: [...shown, ...hidden] });
        });
      const hint = this.text("p", UiMessage.SETTINGS_SOURCES_HINT, "bibilili-settings-hint");
      hint.id = SOURCES_HINT_ID;
      section.append(header, root, hint);
      return section;
    }

    /** Sends a fresh record to the controller; the view never persists independently. */
    change(group, key, value) {
      this.options.onChange({ ...this.preferences, [group]: { ...this.preferences[group], [key]: value } });
    }

    /** Selects and remembers a tab without changing extension feature preferences. @param {string} tab */
    selectTab(tab) {
      if (!this.tabs.has(tab) || !this.isTabAvailable(tab)) return;
      this.tab = tab;
      SettingsTabPreference.write(tab);
      if (tab === SettingsTab.PERFORMANCE) this.refreshPerformance();
      this.render();
      this.syncCacheSurface();
      this.panel.position();
    }

    /** Returns whether the selected view is detailed enough to include a control. */
    includesViewMode(viewMode) {
      return SETTINGS_VIEW_MODES.findIndex(({ kind }) => kind === this.preferences.viewMode) >=
        SETTINGS_VIEW_MODES.findIndex(({ kind }) => kind === viewMode);
    }

    /** Optional tabs follow their feature switches regardless of Settings view mode. */
    isTabAvailable(tab) {
      if (tab === SettingsTab.CACHE) return Boolean(this.preferences.features.localCache);
      if (tab === SettingsTab.OPERATION_HISTORY) return this.preferences.features.operationHistory;
      if (tab === SettingsTab.PERFORMANCE) return this.preferences.features.performance;
      return tab === SettingsTab.FEATURES || tab === SettingsTab.RAIL || tab === SettingsTab.ACTIONS;
    }

    /** Hides controls in place and moves focus to the selector if a focused row disappears. */
    syncViewModeVisibility() {
      const focused = this.document.activeElement;
      let moveFocus = false;
      for (const [element, viewMode] of this.viewModeElements) {
        const hidden = !this.includesViewMode(viewMode);
        if (hidden && element.contains(focused)) moveFocus = true;
        element.hidden = hidden;
      }
      if (moveFocus && this.panel.isOpen) this.viewModeSelect.focus({ preventScroll: true });
    }

    /** Hides feature-gated action rows while retaining their saved bar or More placement. */
    syncActionVisibility() {
      const focused = this.document.activeElement;
      let moveFocus = false;
      for (const { row, feature } of this.actions.values()) {
        if (!feature) continue;
        const hidden = !this.preferences.features[feature];
        if (hidden && row.contains(focused)) moveFocus = true;
        row.hidden = hidden;
      }
      if (moveFocus && this.panel.isOpen) this.tabs.get(SettingsTab.ACTIONS)?.focus({ preventScroll: true });
    }

    /** Falls back from an unavailable saved tab and keeps focus out of hidden content. */
    syncSelectedTab() {
      if (this.isTabAvailable(this.tab)) return;
      const focused = this.document.activeElement;
      const moveFocus = this.panel.isOpen && (focused === this.tabs.get(this.tab) ||
        this.panels.get(this.tab)?.contains(focused));
      this.tab = SettingsTab.FEATURES;
      SettingsTabPreference.write(this.tab);
      this.syncCacheSurface();
      if (moveFocus) this.tabs.get(this.tab)?.focus({ preventScroll: true });
    }

    /** Keeps Cache readiness checks active only while the Cache tab is open. */
    syncCacheSurface() {
      this.cacheView?.setActive(Boolean(this.panel.isOpen && this.tab === SettingsTab.CACHE));
    }

    /** Shows the pairing shortcut under Local cache while enabled, visible, and unpaired. */
    syncCacheSetupPrompt() {
      if (!this.cacheSetupPrompt) return;
      const cacheController = this.options.cache?.controller;
      const showPrompt = Boolean(
        cacheController &&
        this.preferences.features.localCache &&
        this.includesViewMode(SettingsViewMode.FULLY_FLEDGED) &&
        !cacheController.pairing?.paired
      );
      this.cacheSetupPrompt.hidden = !showPrompt;
    }

    /**
     * Refreshes labels and selected values without rebuilding interactive rows.
     * @param {SettingsPreferenceRecord} preferences
     * @param {boolean} enabled
     * @param {string} language
     */
    update(preferences, enabled, language) {
      const recordingChanged = this.preferences.features.performance !== preferences.features.performance;
      this.preferences = preferences;
      this.syncSelectedTab();
      this.enabled = enabled;
      this.language = language;
      this.performanceWidget.update(preferences.features.performance, language);
      if (this.button) UiControl.setLabel(this.button, UiStrings.message(UiMessage.SETTINGS_LABEL, language));
      if (this.panel.isOpen) {
        if (recordingChanged && this.tab === SettingsTab.PERFORMANCE) this.refreshPerformance();
        this.render();
        this.panel.position();
      }
    }

    /** Allocates statistics DOM on first use and captures an explicitly requested snapshot. */
    refreshPerformance() {
      this.performanceView.mount(this.panels.get(SettingsTab.PERFORMANCE));
      this.performanceView.refresh();
    }

    /** Refreshes operation results only while their tab is visible. */
    refreshOperationHistory() {
      if (!this.panel.isOpen || this.tab !== SettingsTab.OPERATION_HISTORY) return;
      this.operationHistoryView.render(this.language);
      this.panel.position();
    }

    /** Reports persistence failure without undoing the current page's choices. */
    showSaveResult(saved) {
      this.statusKey = saved ? UiMessage.SETTINGS_SAVED_LABEL : UiMessage.SETTINGS_PAGE_ONLY_LABEL;
      this.render();
    }

    /** Reuses the layout's icon renderer for all settings action rows. */
    render() {
      if (!this.panel.root) return;
      this.syncSelectedTab();
      this.syncViewModeVisibility();
      this.syncActionVisibility();
      this.syncCacheSetupPrompt();
      const message = (key) => UiStrings.message(key, this.language);
      this.panel.root.lang = this.language;
      this.panel.root.setAttribute("aria-label", message(UiMessage.SETTINGS_LABEL));
      UiControl.setLabel(this.closeButton, message(UiMessage.CLOSE_LABEL));
      UiControl.syncLabels(this.labels, this.language);
      for (const [button, key] of this.helpButtons) {
        button.setAttribute("aria-label", UiStrings.message(UiMessage.SETTINGS_HELP_LABEL, this.language, [message(key)]));
      }
      for (const [tray, key] of this.trayEmptyLabels) tray.dataset.emptyLabel = message(key);
      this.sourceArrangement.sync(this.preferences.sourceOrder, this.preferences.sources);
      for (const [option, language] of this.languageOptions) {
        const label = UiStrings.message(UiMessage.LANGUAGE_NAME, language);
        if (option.textContent !== label) option.textContent = label;
      }
      const languageValue = this.preferences.language ?? "";
      if (this.viewModeSelect.value !== this.preferences.viewMode) this.viewModeSelect.value = this.preferences.viewMode;
      if (this.railOpeningSelect.value !== this.preferences.railOpening) {
        this.railOpeningSelect.value = this.preferences.railOpening;
      }
      if (this.languageSelect.value !== languageValue) this.languageSelect.value = languageValue;
      this.activationInput.checked = this.enabled;
      for (const [input, { group, key }] of this.inputs) {
        if (input === this.localCacheInput && this.localCachePending) continue;
        input.checked = this.preferences[group][key];
      }
      for (const [key, button] of this.tabs) {
        button.hidden = !this.isTabAvailable(key);
        const active = key === this.tab;
        button.setAttribute("aria-selected", String(active));
        button.tabIndex = active ? 0 : -1;
        this.panels.get(key).hidden = !active;
      }
      for (const [kind, { row, visual, button, label }] of this.actions) {
        if (row.hidden) continue;
        const pinned = this.preferences.pinnedActions[kind];
        const placement = message(pinned ? UiMessage.SETTINGS_ON_BAR_LABEL : UiMessage.SETTINGS_IN_MORE_LABEL);
        button.textContent = placement;
        button.setAttribute("aria-pressed", String(pinned));
        UiControl.setLabel(button, `${label.textContent}: ${placement}`);
        this.options.renderIcon(kind, visual);
      }
      this.status.textContent = message(this.statusKey);
      if (this.tab === SettingsTab.CACHE && this.cacheView) {
        this.cacheView.mount(this.panels.get(SettingsTab.CACHE));
        this.cacheView.render(this.language);
      }
      if (this.tab === SettingsTab.OPERATION_HISTORY) {
        this.operationHistoryView.mount(this.panels.get(SettingsTab.OPERATION_HISTORY));
        this.operationHistoryView.render(this.language);
      }
      this.performanceView.render(this.language);
    }

    /** Releases panel listeners and DOM when the content runtime stops. */
    destroy() {
      this.destroyed = true;
      this.unsubscribeCache?.();
      this.unsubscribeCache = null;
      this.cacheView?.destroy();
      this.panel.destroy();
      this.performanceWidget.destroy();
      this.button?.remove();
    }
  }

  /**
   * @typedef {object} SettingsViewOptions
   * @property {{ kind: string, message: string }[]} sources Ordered source definitions.
   * @property {{ message: string, actions: { kind: string, message: string }[] }[]} actionGroups Ordered actions.
   * @property {(preferences: SettingsPreferenceRecord) => void} onChange Applies and persists a full record.
   * @property {(enabled: boolean) => void} onEnabledChange Changes global activation.
   * @property {() => void} onOpen Dismisses another action popup before opening settings.
   * @property {(kind: string, visual: Element) => void} renderIcon Shared action visual renderer.
   * @property {PerformanceViewOptions} performance On-demand diagnostics operations.
   * @property {OperationHistoryViewOptions} operationHistory Recorded operations and their inverses.
   * @property {CacheSettingsViewOptions} [cache] On-demand local cache settings and readiness controls.
   */

  window.__bibililiSettings = Object.freeze({ SettingsView });
})();
