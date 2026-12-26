(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const POPUP_GAP = 8;
  const ICON_PATHS = Object.freeze({
    locate: "M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    start: "M5 5v14M17 6l-6 6 6 6",
    refresh: "M20 4v6h-6M20 10a8 8 0 1 0-1.1 6",
    undo: "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-4",
    redo: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h4",
    search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M16 16l5 5",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    performance: "M3 12h4l3-8 4 16 3-8h4",
    settings: "M10 3h4l.7 2.4 2.1 1.2 2.5-.6 2 3.5-1.8 1.8v2.4l1.8 1.8-2 3.5-2.5-.6-2.1 1.2L14 22h-4l-.7-2.4-2.1-1.2-2.5.6-2-3.5 1.8-1.8v-2.4L2.7 9.5l2-3.5 2.5.6 2.1-1.2L10 3M15 12.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    close: "M6 6l12 12M6 18 18 6",
    check: "M5 12l4 4L19 6",
    chevronUp: "M6 15l6-6 6 6",
    chevronDown: "M6 9l6 6 6-6",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
    play: "M8 5.5v13l10-6.5z",
    star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z",
    person: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4.5 20a7.5 7.5 0 0 1 15 0",
    cache: "M12 4v11m-4-4 4 4 4-4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2",
    folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    library: "M16 6l4 14M12 6v14M8 8v12M4 4v16"
  });

  /**
   * Utility methods for extension-owned interactive controls.
   */
  class UiControl {
    /**
     * Creates one SVG icon element from an explicit path string.
     *
     * @param {Document} document
     * @param {string} pathData
     * @param {{ viewBox?: string, size?: number, strokeWidth?: number, className?: string }} [options]
     * @returns {SVGSVGElement}
     */
    static svgIcon(document, pathData, {
      viewBox = "0 0 24 24",
      size = 20,
      strokeWidth = 2,
      className = "bibilili-local-icon"
    } = {}) {
      const svg = document.createElementNS(SVG_NS, "svg");
      if (className) svg.setAttribute("class", className);
      for (const [name, value] of Object.entries({
        viewBox, width: String(size), height: String(size), fill: "none",
        stroke: "currentColor", "stroke-width": String(strokeWidth),
        "stroke-linecap": "round", "stroke-linejoin": "round",
        "aria-hidden": "true", focusable: "false"
      })) svg.setAttribute(name, value);
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", pathData);
      svg.append(path);
      return svg;
    }

    /**
     * Creates one decorative extension icon from the shared path registry.
     * Native watch actions use Bilibili's sanitized visual clones instead.
     * @param {Document} document
     * @param {string} kind Key in the closed icon registry.
     * @returns {SVGSVGElement}
     */
    static icon(document, kind) {
      if (!Object.hasOwn(ICON_PATHS, kind)) throw new Error(`Unknown icon: ${kind}`);
      return UiControl.svgIcon(document, ICON_PATHS[kind], {
        strokeWidth: kind === "more" ? 3 : 2
      });
    }

    /**
     * Creates an element with an optional class name.
     * @param {Document} document
     * @param {string} tag
     * @param {string} [className]
     * @returns {HTMLElement}
     */
    static el(document, tag, className = "") {
      const node = document.createElement(tag);
      if (className) node.className = className;
      return node;
    }

    /**
     * Updates textContent only when changed to avoid unnecessary DOM mutations.
     * @param {Element | null | undefined} element
     * @param {string} text
     */
    static setText(element, text) {
      if (element && element.textContent !== text) element.textContent = text;
    }

    /**
     * Creates a localized element tracked in `labels` for in-place language updates.
     * @param {Document} document
     * @param {Map<HTMLElement, string>} labels
     * @param {string} tag
     * @param {string | null} message
     * @param {string} [className]
     * @returns {HTMLElement}
     */
    static textNode(document, labels, tag, message, className = "") {
      const node = UiControl.el(document, tag, className);
      if (message) labels.set(node, message);
      return node;
    }

    /**
     * Creates a localized button tracked in `labels` for in-place language updates.
     * @param {Document} document
     * @param {Map<HTMLElement, string>} labels
     * @param {string} className
     * @param {string | null} message
     * @param {(event: MouseEvent) => void} onClick
     * @returns {HTMLButtonElement}
     */
    static actionBtn(document, labels, className, message, onClick) {
      const button = UiControl.button(document, className, onClick);
      if (message) labels.set(button, message);
      return button;
    }

    /**
     * Refreshes every tracked localized element in place.
     * @param {Map<HTMLElement, string>} labels
     * @param {string} language
     */
    static syncLabels(labels, language) {
      const { UiStrings } = window.__bibililiI18n;
      for (const [node, key] of labels) {
        UiControl.setText(node, UiStrings.message(key, language));
      }
    }

    /**
     * Places a stable child only when its parent or order changes.
     * @param {Element} parent
     * @param {Element} child
     * @param {Element | null} [previous]
     */
    static place(parent, child, previous = null) {
      const reference = previous ? previous.nextSibling : parent.firstChild;
      if (reference !== child) parent.insertBefore(child, reference);
    }

    /**
     * Creates the shared native-action visual slot used by every action surface.
     * @param {Document} document
     * @returns {HTMLSpanElement}
     */
    static actionVisual(document) {
      const visual = document.createElement("span");
      visual.className = "bibilili-action-native-visual";
      visual.setAttribute("aria-hidden", "true");
      return visual;
    }

    /**
     * Creates a button with the extension's standard button setup.
     *
     * @param {Document} document
     * @param {string} className
     * @param {(event: MouseEvent) => void} onClick
     * @returns {HTMLButtonElement}
     */
    static button(document, className, onClick) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.addEventListener("click", onClick);
      return button;
    }

    /**
     * Applies the same label to the hover title and accessible name.
     *
     * @param {HTMLElement} element
     * @param {string} label
     */
    static setLabel(element, label) {
      element.title = label;
      element.setAttribute("aria-label", label);
    }

    /**
     * Applies a visible text label and matching accessible name.
     *
     * @param {HTMLButtonElement} button
     * @param {string} label
     */
    static setTextButtonLabel(button, label) {
      button.textContent = label;
      UiControl.setLabel(button, label);
    }

    /**
     * Removes keyed buttons whose keys are absent from the latest render pass.
     *
     * @param {Map<string, HTMLButtonElement>} buttons
     * @param {Set<string>} availableKeys
     */
    static removeStaleButtons(buttons, availableKeys) {
      for (const [key, button] of buttons) {
        if (availableKeys.has(key)) {
          continue;
        }

        button.remove();
        buttons.delete(key);
      }
    }
  }

  /**
   * Owns a nonmodal panel above a page control, including dismissal and focus.
   * The panel lives outside the layout so Settings can survive deactivation.
   */
  class PopupPanel {
    /** @param {Document} document @param {string} className */
    constructor(document, className) {
      this.document = document;
      this.className = className;
      this.root = null;
      this.anchor = null;
      /** @type {HTMLElement | null} Element whose left edge the panel follows instead of the anchor's right edge. */
      this.startAnchor = null;
      /** @type {boolean} Centers the panel horizontally over its anchor when no start or side anchor is set. */
      this.centerAnchor = false;
      /** @type {HTMLElement | null} Containing panel beside which this panel sits instead of above its anchor. */
      this.sideAnchor = null;
      /** @type {(() => void) | null} Optional cleanup run when the panel closes. */
      this.onClose = null;
      this.restoringFocus = false;
      this.outsideHandler = (event) => {
        if (!this.root.contains(event.target) && !this.anchor?.contains(event.target)) {
          this.close(false);
        }
      };
      this.keyHandler = (event) => {
        if (event.key === "Escape" && !event.isComposing) {
          event.preventDefault();
          this.close(true);
        }
        // Note: Bilibili handles player shortcuts on the containing document.
        event.stopPropagation();
      };
      this.resizeHandler = () => this.position();
      this.escapeHandler = (event) => {
        if (event.key === "Escape" && !event.isComposing && !this.root.contains(event.target)) {
          this.close(true);
        }
      };
    }

    /** Creates the panel once; its keyed children survive subsequent openings. */
    ensure() {
      if (this.root) return;
      this.root = this.document.createElement("section");
      this.root.className = `bibilili-popup ${this.className}`;
      this.root.setAttribute("role", "dialog");
      this.root.hidden = true;
      this.root.addEventListener("keydown", this.keyHandler);
      this.root.addEventListener("keyup", (event) => event.stopPropagation());
    }

    /** @returns {boolean} Whether this panel is visible. */
    get isOpen() { return Boolean(this.root && !this.root.hidden); }

    /** @param {HTMLElement} anchor */
    toggle(anchor) {
      if (this.isOpen) this.close(true);
      else this.open(anchor);
    }

    /**
     * Opens the panel and optionally focuses its first available control.
     * @param {HTMLElement} anchor
     * @param {{ focus?: boolean }} [options]
     */
    open(anchor, { focus = true } = {}) {
      this.ensure();
      this.anchor = anchor;
      if (!this.root.isConnected) this.document.body.append(this.root);
      this.root.hidden = false;
      anchor.setAttribute("aria-expanded", "true");
      this.position();
      this.document.addEventListener("pointerdown", this.outsideHandler, true);
      this.document.addEventListener("keydown", this.escapeHandler);
      window.addEventListener("resize", this.resizeHandler);
      if (focus) this.root.querySelector("button:not(:disabled), input:not(:disabled)")?.focus();
    }

    /** Clamps the panel above or beside its anchor within the visible viewport. */
    position() {
      if (!this.isOpen) return;
      const rect = this.anchor?.isConnected ? this.anchor.getBoundingClientRect() : null;
      const width = this.document.documentElement.clientWidth;
      const height = this.document.documentElement.clientHeight;
      const clamp = (value, max) => `${Math.max(POPUP_GAP, Math.min(value, max - POPUP_GAP))}px`;
      this.root.style.maxHeight = `${Math.max(0, height - 2 * POPUP_GAP)}px`;
      const panel = this.root.getBoundingClientRect();
      const side = this.sideAnchor?.isConnected ? this.sideAnchor.getBoundingClientRect() : null;
      if (side && rect) {
        const onLeft = side.left - panel.width - POPUP_GAP >= POPUP_GAP;
        this.root.dataset.placement = onLeft ? "left" : "right";
        this.root.style.left = clamp(onLeft ? side.left - panel.width - POPUP_GAP : side.right + POPUP_GAP, width - panel.width);
        this.root.style.top = clamp(rect.top + (rect.height - panel.height) / 2, height - panel.height);
        return;
      }
      delete this.root.dataset.placement;
      const start = this.startAnchor?.isConnected ? this.startAnchor.getBoundingClientRect().left : null;
      const idealLeft = start ?? (this.centerAnchor && rect
        ? rect.left + (rect.width - panel.width) / 2 : (rect?.right ?? width) - panel.width);
      this.root.style.left = clamp(idealLeft, width - panel.width);
      this.root.style.top = clamp((rect?.top ?? height) - panel.height - POPUP_GAP, height - panel.height);
    }

    /** Dismisses without removing controls. @param {boolean} [restoreFocus] */
    close(restoreFocus = false) {
      if (!this.isOpen) return;
      this.root.hidden = true;
      this.anchor?.setAttribute("aria-expanded", "false");
      this.document.removeEventListener("pointerdown", this.outsideHandler, true);
      this.document.removeEventListener("keydown", this.escapeHandler);
      window.removeEventListener("resize", this.resizeHandler);
      this.onClose?.();
      if (restoreFocus && this.anchor?.isConnected) {
        this.restoringFocus = true;
        try {
          this.anchor.focus();
        } finally {
          this.restoringFocus = false;
        }
      }
    }

    /** Removes only the owned panel and its global listeners. */
    destroy() {
      this.close();
      this.root?.remove();
      this.root = null;
      this.anchor = null;
    }
  }

  /**
   * Shared base for modal bottom-sheet overlays inside `#bibilili-layout-root`,
   * owning the scrim, dialog ARIA/inert lifecycle, focus trapping, and return.
   */
  class ModalSheet {
    /**
     * @param {Document} document
     * @param {HTMLElement} root Extension layout root.
     * @param {{ id: string, scrimClass?: string, panelClass?: string, focusableSelector?: string, onClose?: (() => void) | null, onFocusFallback?: (() => void) | null }} options
     */
    constructor(document, root, {
      id,
      scrimClass = "bibilili-browse-scrim",
      panelClass = "bibilili-browse-panel",
      focusableSelector = "button, input, select, summary",
      onClose = null,
      onFocusFallback = null
    }) {
      this.document = document;
      this.root = root;
      this.isOpen = false;
      this.anchor = null;
      this.onClose = onClose ?? null;
      this.onFocusFallback = onFocusFallback ?? null;
      this.focusableSelector = focusableSelector;
      this.searchInput = null;

      this.scrim = UiControl.el(document, "div", scrimClass);
      this.scrim.dataset.open = "false";
      this.scrim.setAttribute("aria-hidden", "true");
      this.scrim.addEventListener("pointerdown", (event) => event?.stopPropagation?.());
      this.scrim.addEventListener("click", (event) => {
        event?.stopPropagation?.();
        this.close(false);
      });

      this.panel = UiControl.el(document, "section", panelClass);
      this.panel.id = id;
      this.panel.dataset.open = "false";
      this.panel.tabIndex = -1;
      this.panel.setAttribute("role", "dialog");
      this.panel.setAttribute("aria-modal", "true");
      this.panel.setAttribute("aria-hidden", "true");
      this.panel.setAttribute("inert", "");
      this.panel.setAttribute("aria-labelledby", `${id}-title`);
      this.panel.addEventListener("keydown", (event) => this.handleKeydown(event));
      this.panel.addEventListener("keyup", (event) => event?.stopPropagation?.());
      this.panel.addEventListener("keypress", (event) => event?.stopPropagation?.());
    }

    /** Appends sheet sections and mounts scrim and sheet under the layout root. */
    mountSheet(...children) {
      this.panel.append(...children);
      this.root.append(this.scrim, this.panel);
    }

    /** Transitions the scrim and dialog into the open interactive state. */
    openSheet(anchor = null) {
      if (anchor) this.anchor = anchor;
      if (!this.isOpen) {
        this.isOpen = true;
        this.panel.dataset.open = "true";
        this.scrim.dataset.open = "true";
        this.panel.removeAttribute("inert");
        this.panel.setAttribute("aria-hidden", "false");
      }
    }

    /** Moves focus into the search input when present. */
    focusInitial() {
      this.searchInput?.focus?.({ preventScroll: true });
    }

    /** @returns {HTMLElement[]} Visible enabled controls inside the modal sheet. */
    focusableControls() {
      return [...this.panel.querySelectorAll(this.focusableSelector)]
        .filter((control) => !control.disabled && !this.isHiddenWithin(control));
    }

    /** @param {HTMLElement} control @returns {boolean} */
    isHiddenWithin(control) {
      for (let node = control; node && node !== this.panel; node = node.parentElement) {
        if (node.hidden) return true;
      }
      return false;
    }

    /**
     * Handles Escape (clear search before closing) and Tab focus trapping.
     * @param {KeyboardEvent} event
     * @param {(() => boolean) | null} [onShiftFirst] Optional hook before wrapping backward from the first control.
     * @returns {boolean}
     */
    handleEscapeOrTab(event, onShiftFirst = null) {
      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        if (!this.clearSearch()) this.close(true);
        return true;
      }
      if (event.key !== "Tab") return false;
      const controls = this.focusableControls();
      if (controls.length === 0) {
        event.preventDefault();
        this.panel.focus?.({ preventScroll: true });
        return true;
      }
      const first = controls[0];
      const last = controls[controls.length - 1];
      const active = this.document.activeElement;
      const inside = this.panel.contains(active);
      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault();
        if (active === first && onShiftFirst?.()) return true;
        last.focus?.({ preventScroll: true });
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus?.({ preventScroll: true });
      }
      return true;
    }

    /** Closes the sheet, clears its ARIA/inert state, and manages focus return. */
    closeSheet(restoreFocus = false) {
      this.isOpen = false;
      this.panel.dataset.open = "false";
      this.scrim.dataset.open = "false";
      this.panel.setAttribute("aria-hidden", "true");
      this.panel.setAttribute("inert", "");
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

    /** Removes scrim and panel elements from the DOM. */
    destroySheet() {
      this.scrim.remove();
      this.panel.remove();
    }
  }

  window.__bibililiControls = Object.freeze({ UiControl, PopupPanel, ModalSheet });
})();
