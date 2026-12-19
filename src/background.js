(() => {
  "use strict";

  /** Runtime message namespace handled by the local cache background relay. */
  const CACHE_MESSAGE_TYPE = "bibilili:cache";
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

  /** @param {unknown} error @returns {string | null} */
  const errorDetail = (error) =>
    error instanceof Error ? error.message || null : typeof error === "string" && error ? error : null;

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
     */
    constructor(storageArea, fetchImpl = (url, init) => globalThis.fetch(url, init)) {
      this.storage = storageArea;
      this.fetchImpl = fetchImpl;
    }

    /**
     * Handles one `bibilili:cache` runtime message and never rejects.
     * @param {{ type?: string, op?: string, payload?: Record<string, unknown> }} message
     * @returns {Promise<RelayResponse>}
     */
    async handleMessage(message) {
      try {
        switch (message?.op) {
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
    const relay = new CacheBackgroundRelay(extensionApi.storage.local);
    attachRuntimeListener(extensionApi.runtime, relay, Boolean(globalThis.browser?.runtime));
  }

  /** @typedef {{ ok: true, data: unknown } | { ok: false, error: { code: string, detail: string | null } }} RelayResponse */

  globalThis.__bibililiBackground = Object.freeze({
    CACHE_MESSAGE_TYPE,
    STORAGE_TOKEN_KEY,
    STORAGE_PORT_KEY,
    DEFAULT_CACHE_PORT,
    parsePort,
    isAllowedRoute,
    CacheBackgroundRelay,
    attachRuntimeListener
  });
})();
