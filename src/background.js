(() => {
  "use strict";

  /** Runtime message namespace handled by the local cache background relay. */
  const CACHE_MESSAGE_TYPE = "bibilili:cache";
  /** Result message posted by the fallback permission prompt page. */
  const PERMISSION_RESULT_TYPE = "bibilili:cache-permission-result";
  /** Optional host permission pattern required for loopback requests. */
  const LOCAL_CACHE_ORIGIN = "http://127.0.0.1/*";
  const PERMISSION_PAGE_PATH = "src/cache-permission.html";
  const PERMISSION_WINDOW_WIDTH = 420;
  const PERMISSION_WINDOW_HEIGHT = 220;
  const ALLOWED_LANGUAGES = Object.freeze(["en", "zh-Hans", "zh-Hant"]);
  /** Extension-local storage keys (never synchronized). */
  const STORAGE_TOKEN_KEY = "bibililiCacheToken";
  const STORAGE_PORT_KEY = "bibililiCachePort";
  /** Default loopback port exposed by `bibilili-cache`. */
  const DEFAULT_CACHE_PORT = 47123;
  const MIN_CACHE_PORT = 1024;
  const MAX_CACHE_PORT = 65535;
  const LOOPBACK_ORIGIN_PREFIX = "http://127.0.0.1:";

  /** Exact `(method, path)` pairs exposed by the local cache service. */
  const ALLOWED_ROUTES = Object.freeze([
    ["GET", /^\/api\/v1\/(status|jobs|entries)$/],
    ["PATCH", /^\/api\/v1\/config$/],
    ["POST", /^\/api\/v1\/(jobs|folder\/reveal|temp\/clear)$/],
    ["POST", /^\/api\/v1\/jobs\/[A-Za-z0-9._-]+\/(cancel|retry)$/],
    ["POST", /^\/api\/v1\/entries\/[A-Za-z0-9._-]+\/(open|reveal)$/],
    ["DELETE", /^\/api\/v1\/entries\/[A-Za-z0-9._-]+$/]
  ]);

  /** @param {string} code @param {string | null} [detail] @returns {RelayResponse} */
  const fail = (code, detail = null) => ({ ok: false, error: { code, detail } });
  /** @param {boolean} granted @returns {RelayResponse} */
  const permissionResult = (granted) => ({ ok: true, data: { granted: Boolean(granted) } });

  /** @param {unknown} error @returns {string | null} */
  const errorDetail = (error) => {
    const message = typeof error === "string"
      ? error
      : typeof error?.message === "string" ? error.message : "";
    return message || null;
  };

  /**
   * Returns true when `permissions.request` rejected because a browser requires
   * a direct extension-page user gesture (for example Firefox from sendMessage).
   * @param {unknown} error
   * @returns {boolean}
   */
  function isUserGestureError(error) {
    const message = errorDetail(error);
    return Boolean(message && /user\s+(?:input|gesture)/iu.test(message));
  }

  /**
   * Validates a loopback TCP port inside the unprivileged range `1024..65535`.
   * @param {unknown} value
   * @returns {number | null}
   */
  function parsePort(value) {
    const number = typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/u.test(value.trim()) ? Number(value.trim()) : Number.NaN;
    return Number.isInteger(number) && number >= MIN_CACHE_PORT && number <= MAX_CACHE_PORT ? number : null;
  }

  /**
   * Returns true only for allowlisted `(method, path)` pairs without traversal segments.
   * @param {unknown} method
   * @param {unknown} path
   * @returns {boolean}
   */
  function isAllowedRoute(method, path) {
    if (typeof method !== "string" || typeof path !== "string") return false;
    if (path.split("/").some((segment) => segment === "." || segment === "..")) return false;
    return ALLOWED_ROUTES.some(([allowed, pattern]) => allowed === method && pattern.test(path));
  }

  /**
   * Stateless background relay bridging extension content scripts and the
   * loopback `bibilili-cache` HTTP service without exposing the pairing token.
   */
  class CacheBackgroundRelay {
    /**
     * @param {{ get: Function, set: Function, remove: Function }} storageArea Extension `storage.local`.
     * @param {(url: string, init?: RequestInit) => Promise<Response>} [fetchImpl]
     * @param {{ permissions?: any, runtime?: any, windows?: any, tabs?: any } | null} [api]
     */
    constructor(storageArea, fetchImpl = (url, init) => globalThis.fetch(url, init), api = null) {
      this.storage = storageArea;
      this.fetchImpl = fetchImpl;
      this.permissions = api?.permissions ?? null;
      this.runtime = api?.runtime ?? null;
      this.windows = api?.windows ?? null;
      this.tabs = api?.tabs ?? null;
      this.pendingPermissionPopup = null;
    }

    /**
     * Handles one `bibilili:cache` runtime message and never rejects.
     * Note: `requestPermission` is dispatched synchronously before any `await`
     * so Chrome preserves the content-script user gesture for `permissions.request`.
     * @param {{ type?: string, op?: string, payload?: Record<string, unknown> }} message
     * @returns {Promise<RelayResponse>}
     */
    handleMessage(message) {
      if (message?.op === "requestPermission") {
        return this.requestPermission(message.payload);
      }
      return this.handleAsyncMessage(message);
    }

    /** @param {{ op?: string, payload?: Record<string, unknown> }} message @returns {Promise<RelayResponse>} */
    async handleAsyncMessage(message) {
      try {
        switch (message?.op) {
          case "hasPermission": return await this.hasPermission();
          case "getPairingState": return await this.getPairingState();
          case "setPairing": return await this.setPairing(message.payload);
          case "clearPairing": return await this.clearPairing();
          case "request": return await this.forwardRequest(message.payload);
          default: return fail("invalid_request", "Unsupported cache operation.");
        }
      } catch (error) {
        return fail("internal_error", errorDetail(error));
      }
    }

    /** Checks whether the optional loopback host permission is currently granted. */
    async hasPermission() {
      if (!this.permissions?.contains) return permissionResult(false);
      return permissionResult(await this.permissions.contains({ origins: [LOCAL_CACHE_ORIGIN] }));
    }

    /**
     * Requests `http://127.0.0.1/*` synchronously in the message turn, falling
     * back to a small extension permission dialog when a browser requires a
     * direct extension-page user gesture.
     * @param {Record<string, unknown> | null | undefined} payload
     * @returns {Promise<RelayResponse>}
     */
    requestPermission(payload) {
      if (!this.permissions?.request) {
        return Promise.resolve(fail("permission_required", "Extension permissions API is unavailable."));
      }
      const onError = (error) => (isUserGestureError(error)
        ? this.requestPermissionViaPopup(payload)
        : fail("internal_error", errorDetail(error)));
      try {
        return Promise.resolve(this.permissions.request({ origins: [LOCAL_CACHE_ORIGIN] }))
          .then((granted) => permissionResult(granted), onError);
      } catch (error) {
        return Promise.resolve(onError(error));
      }
    }

    /**
     * Opens the localized fallback permission dialog (after verifying permission
     * is not already granted) and coalesces concurrent requests.
     * @param {Record<string, unknown> | null | undefined} payload
     * @returns {Promise<RelayResponse>}
     */
    async requestPermissionViaPopup(payload) {
      if (this.pendingPermissionPopup) return this.pendingPermissionPopup;
      if (this.permissions?.contains) {
        try {
          if (await this.permissions.contains({ origins: [LOCAL_CACHE_ORIGIN] })) return permissionResult(true);
        } catch (_error) { /* Proceed to prompt dialog if contains check fails. */ }
      }
      if (this.pendingPermissionPopup) return this.pendingPermissionPopup;
      const pending = this.openPermissionPopup(payload).finally(() => {
        if (this.pendingPermissionPopup === pending) this.pendingPermissionPopup = null;
      });
      this.pendingPermissionPopup = pending;
      return pending;
    }

    /** Opens the fallback permission window/tab and waits for its result or close. */
    async openPermissionPopup(payload) {
      const runtime = this.runtime;
      if (!runtime?.onMessage?.addListener) {
        return fail("permission_required", "Extension runtime is unavailable.");
      }
      const lang = ALLOWED_LANGUAGES.includes(payload?.language) ? payload.language : "en";
      const pagePath = `${PERMISSION_PAGE_PATH}?lang=${encodeURIComponent(lang)}`;
      const url = runtime.getURL ? runtime.getURL(pagePath) : pagePath;

      let settled = false;
      let target = { windowId: null, tabId: null };
      let resolvePromise;
      const resultPromise = new Promise((resolve) => { resolvePromise = resolve; });

      const finish = (response) => {
        if (settled) return;
        settled = true;
        runtime.onMessage?.removeListener?.(onMessage);
        this.windows?.onRemoved?.removeListener?.(onWindowRemoved);
        this.tabs?.onRemoved?.removeListener?.(onTabRemoved);
        resolvePromise(response);
      };

      const onMessage = (message, sender, sendResponse) => {
        if (message?.type !== PERMISSION_RESULT_TYPE) return undefined;
        if (runtime.id && sender?.id && sender.id !== runtime.id) return undefined;
        if (target.tabId !== null && sender?.tab?.id !== undefined && sender.tab.id !== target.tabId) return undefined;
        if (target.windowId !== null && sender?.tab?.windowId !== undefined && sender.tab.windowId !== target.windowId) {
          return undefined;
        }
        finish(permissionResult(message.granted));
        if (typeof sendResponse === "function") sendResponse({ ok: true });
        return undefined;
      };
      const onWindowRemoved = (id) => { if (target.windowId !== null && id === target.windowId) finish(permissionResult(false)); };
      const onTabRemoved = (id) => { if (target.tabId !== null && id === target.tabId) finish(permissionResult(false)); };

      runtime.onMessage.addListener(onMessage);
      this.windows?.onRemoved?.addListener?.(onWindowRemoved);
      this.tabs?.onRemoved?.addListener?.(onTabRemoved);

      const opened = await this.createPermissionSurface(url);
      if (!opened) finish(fail("permission_required", "Could not open permission dialog."));
      else if (!settled) target = opened;
      return resultPromise;
    }

    /** Creates a centered popup window for the permission page, falling back to a tab. */
    async createPermissionSurface(url) {
      if (this.windows?.create) {
        const options = { url, type: "popup", width: PERMISSION_WINDOW_WIDTH, height: PERMISSION_WINDOW_HEIGHT };
        try {
          const focused = await this.windows.getLastFocused?.();
          if ([focused?.left, focused?.top, focused?.width, focused?.height].every(Number.isFinite)) {
            options.left = Math.round(focused.left + (focused.width - PERMISSION_WINDOW_WIDTH) / 2);
            options.top = Math.round(focused.top + (focused.height - PERMISSION_WINDOW_HEIGHT) / 2);
          }
        } catch (_error) { /* Use browser default placement when geometry is unavailable. */ }
        try {
          const win = await this.windows.create(options);
          if (win) {
            return {
              windowId: typeof win.id === "number" ? win.id : null,
              tabId: typeof win.tabs?.[0]?.id === "number" ? win.tabs[0].id : null
            };
          }
        } catch (_error) { /* Fall back to tabs.create when popup windows are unsupported. */ }
      }
      if (this.tabs?.create) {
        try {
          const tab = await this.tabs.create({ url });
          if (tab) return { windowId: null, tabId: typeof tab.id === "number" ? tab.id : null };
        } catch (_error) { return null; }
      }
      return null;
    }

    /** @returns {Promise<{ token: string, port: number }>} Current pairing state from `storage.local`. */
    async readPairing() {
      const stored = await this.storage.get([STORAGE_TOKEN_KEY, STORAGE_PORT_KEY]);
      const rawToken = stored?.[STORAGE_TOKEN_KEY];
      return {
        token: typeof rawToken === "string" ? rawToken.trim() : "",
        port: parsePort(stored?.[STORAGE_PORT_KEY]) ?? DEFAULT_CACHE_PORT
      };
    }

    /** @returns {Promise<{ ok: true, data: { paired: boolean, port: number } }>} */
    async getPairingState() {
      const { token, port } = await this.readPairing();
      return { ok: true, data: { paired: Boolean(token), port } };
    }

    /**
     * Stores a trimmed pairing token and optional loopback port in `storage.local`.
     * @param {Record<string, unknown> | null | undefined} payload
     * @returns {Promise<RelayResponse>}
     */
    async setPairing(payload) {
      if (!payload || typeof payload !== "object") {
        return fail("invalid_request", "Pairing payload is required.");
      }
      const hasToken = payload.token !== undefined;
      const hasPort = payload.port !== undefined;
      if (!hasToken && !hasPort) return fail("invalid_request", "Token or port is required.");
      if (hasToken && typeof payload.token !== "string") {
        return fail("invalid_request", "Token must be a string.");
      }
      const nextPort = hasPort ? parsePort(payload.port) : null;
      if (hasPort && nextPort === null) {
        return fail("invalid_request", `Port must be an integer between ${MIN_CACHE_PORT} and ${MAX_CACHE_PORT}.`);
      }

      const current = await this.readPairing();
      const updates = {};
      let paired = Boolean(current.token);
      if (hasToken) {
        const trimmed = payload.token.trim();
        if (trimmed) {
          updates[STORAGE_TOKEN_KEY] = trimmed;
          paired = true;
        } else {
          await this.storage.remove(STORAGE_TOKEN_KEY);
          paired = false;
        }
      }
      if (nextPort !== null) updates[STORAGE_PORT_KEY] = nextPort;
      if (Object.keys(updates).length > 0) await this.storage.set(updates);
      return { ok: true, data: { paired, port: nextPort ?? current.port } };
    }

    /** Removes the stored pairing token while preserving the configured port. */
    async clearPairing() {
      await this.storage.remove(STORAGE_TOKEN_KEY);
      const { port } = await this.readPairing();
      return { ok: true, data: { paired: false, port } };
    }

    /**
     * Forwards one allowlisted HTTP request to the loopback cache service.
     * @param {Record<string, unknown> | null | undefined} payload
     * @returns {Promise<RelayResponse>}
     */
    async forwardRequest(payload) {
      const method = payload?.method;
      const path = payload?.path;
      if (!isAllowedRoute(method, path)) {
        return fail("invalid_request", "Disallowed request method or path.");
      }
      if (this.permissions?.contains) {
        const granted = await this.permissions.contains({ origins: [LOCAL_CACHE_ORIGIN] });
        if (!granted) return fail("permission_required", null);
      }

      const { token, port } = await this.readPairing();
      /** @type {Record<string, string>} */
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      /** @type {RequestInit} */
      const init = { method, headers, redirect: "error" };
      if (payload.body !== undefined && method !== "GET") {
        try {
          init.body = JSON.stringify(payload.body);
        } catch (_error) {
          return fail("invalid_request", "Request body is not JSON-serializable.");
        }
        headers["Content-Type"] = "application/json";
      }

      let response;
      let text;
      try {
        response = await this.fetchImpl(`${LOOPBACK_ORIGIN_PREFIX}${port}${path}`, init);
        if (response.status === 401) return fail("unauthorized", null);
        text = await response.text();
      } catch (error) {
        return fail("disconnected", errorDetail(error));
      }

      let parsed = null;
      if (text) {
        try { parsed = JSON.parse(text); } catch (_error) { parsed = null; }
      }
      if (response.ok) {
        return text && parsed === null
          ? fail("internal_error", "Invalid JSON response from cache service.")
          : { ok: true, data: parsed };
      }
      if (typeof parsed?.error?.code === "string" && parsed.error.code) {
        return fail(parsed.error.code, parsed.error.detail ?? null);
      }
      return fail("internal_error", text || `HTTP ${response.status}`);
    }
  }

  /**
   * Registers the cache relay on `runtime.onMessage`.
   * Note: Firefox `browser.runtime.onMessage` accepts a returned Promise, while
   * Chrome MV3 `chrome.runtime.onMessage` requires `sendResponse` + `return true`.
   *
   * @param {{ id?: string, onMessage?: { addListener: Function } }} runtime
   * @param {CacheBackgroundRelay} relay
   * @param {boolean} usePromiseReturn
   * @returns {Function | null}
   */
  function attachRuntimeListener(runtime, relay, usePromiseReturn) {
    if (!runtime?.onMessage?.addListener) return null;
    const listener = (message, sender, sendResponse) => {
      if (message?.type !== CACHE_MESSAGE_TYPE) return undefined;
      if (runtime.id && sender?.id && sender.id !== runtime.id) return undefined;
      const response = relay.handleMessage(message);
      if (usePromiseReturn || typeof sendResponse !== "function") return response;
      response.then(sendResponse);
      return true;
    };
    runtime.onMessage.addListener(listener);
    return listener;
  }

  const extensionApi = globalThis.browser ?? globalThis.chrome;
  if (extensionApi?.runtime?.onMessage?.addListener && extensionApi.storage?.local) {
    const relay = new CacheBackgroundRelay(extensionApi.storage.local, undefined, extensionApi);
    attachRuntimeListener(extensionApi.runtime, relay, Boolean(globalThis.browser?.runtime));
  }

  /** @typedef {{ ok: true, data: unknown } | { ok: false, error: { code: string, detail: string | null } }} RelayResponse */

  globalThis.__bibililiBackground = Object.freeze({
    CACHE_MESSAGE_TYPE,
    PERMISSION_RESULT_TYPE,
    LOCAL_CACHE_ORIGIN,
    PERMISSION_PAGE_PATH,
    STORAGE_TOKEN_KEY,
    STORAGE_PORT_KEY,
    DEFAULT_CACHE_PORT,
    parsePort,
    isAllowedRoute,
    isUserGestureError,
    CacheBackgroundRelay,
    attachRuntimeListener
  });
})();
