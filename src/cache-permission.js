(() => {
  "use strict";

  const LOCAL_CACHE_ORIGIN = "http://127.0.0.1/*";
  const PERMISSION_RESULT_TYPE = "bibilili:cache-permission-result";
  const LOCALE_DIRS = Object.freeze({ en: "en", "zh-Hans": "zh_CN", "zh-Hant": "zh_TW" });
  const api = globalThis.browser ?? globalThis.chrome;

  /** Resolves the UI language from `?lang=` or browser locale. */
  function resolveLanguage() {
    const param = new URLSearchParams(window.location.search).get("lang");
    if (param && LOCALE_DIRS[param]) return param;
    const raw = (api?.i18n?.getUILanguage?.() || navigator.language || "en").toLowerCase();
    if (raw.startsWith("zh")) {
      return raw.includes("hant") || raw.includes("tw") || raw.includes("hk") || raw.includes("mo")
        ? "zh-Hant" : "zh-Hans";
    }
    return "en";
  }

  /** Loads localized copy from `_locales` for the requested language. */
  async function applyLocalization() {
    const lang = resolveLanguage();
    document.documentElement.lang = lang;
    let catalog = null;
    try {
      const path = `_locales/${LOCALE_DIRS[lang]}/messages.json`;
      const response = await fetch(api?.runtime?.getURL ? api.runtime.getURL(path) : `../${path}`);
      if (response.ok) catalog = await response.json();
    } catch (_error) {
      catalog = null;
    }
    const text = (key, fallback) => catalog?.[key]?.message || api?.i18n?.getMessage?.(key) || fallback;
    const title = text("cachePermissionTitle", "Allow Local Cache access");
    document.title = title;
    document.getElementById("title").textContent = title;
    document.getElementById("description").textContent = text(
      "cachePermissionDescription",
      "Bibilili needs access to http://127.0.0.1/* to communicate with your local bibilili-cache service."
    );
    document.getElementById("allow").textContent = text("cachePermissionAllowButton", "Allow");
    document.getElementById("cancel").textContent = text("cacheCancelButton", "Cancel");
  }

  let finished = false;
  /** Sends the permission result back to the background relay and closes the window. */
  async function finish(granted) {
    if (finished) return;
    finished = true;
    try {
      await api?.runtime?.sendMessage?.({ type: PERMISSION_RESULT_TYPE, granted: Boolean(granted) });
    } catch (_error) {
      // Background waiter may already have settled on teardown.
    }
    window.close();
  }

  const allowButton = document.getElementById("allow");
  const cancelButton = document.getElementById("cancel");

  allowButton?.addEventListener("click", () => {
    allowButton.disabled = true;
    if (cancelButton) cancelButton.disabled = true;
    // Note: Invoke permissions.request synchronously in the click handler so
    // Firefox and Chrome treat it as a direct user gesture.
    let pending;
    try {
      pending = api?.permissions?.request
        ? Promise.resolve(api.permissions.request({ origins: [LOCAL_CACHE_ORIGIN] }))
        : Promise.resolve(false);
    } catch (_error) {
      pending = Promise.resolve(false);
    }
    pending.then((granted) => finish(Boolean(granted)), () => finish(false));
  });

  cancelButton?.addEventListener("click", () => { void finish(false); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") void finish(false);
  });

  void applyLocalization();
})();
