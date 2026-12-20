(() => {
  "use strict";

  const { UiLanguage } = window.__bibililiI18n;

  const ENABLED_STORAGE_KEY = "bibilili:enabled";
  const CARD_NAVIGATION_ORIGIN_STORAGE_KEY =
    "bibilili:card-navigation-origin";
  const SOURCE_ROUTE_STATE_STORAGE_KEY = "bibilili:source-route-state";
  const FAVORITE_FOLDER_STORAGE_PREFIX = "bibilili:favorite-folder:";
  const COMMENT_PANE_WIDTH_STORAGE_KEY = "bibilili:comment-pane-width";
  const SETTINGS_STORAGE_KEY = "bibilili:settings";
  const SETTINGS_TAB_STORAGE_KEY = "bibilili:settings-tab";
  /** Supported operation history capacities in display order. */
  const OPERATION_HISTORY_LIMITS = Object.freeze([10, 20, 100, 500]);
  const DEFAULT_OPERATION_HISTORY_LIMIT = 100;
  /** Closed settings tabs shared by the view and its persisted navigation state. */
  const SettingsTab = Object.freeze({
    FEATURES: "features", RAIL: "rail", ACTIONS: "actions", CACHE: "cache",
    OPERATION_HISTORY: "operation_history", PERFORMANCE: "performance"
  });
  /** Closed settings view modes, independent of feature values. */
  const SettingsViewMode = Object.freeze({
    CONCISE: "concise", FULLY_FLEDGED: "fully_fledged", ADVANCED: "advanced"
  });
  /**
   * Closed rail states for an automatically selected source route: open, open
   * only for the parts or collection source containing the video, or closed.
   */
  const RailOpening = Object.freeze({
    ALWAYS: "always", CONTEXTUAL: "contextual", NEVER: "never"
  });
  /** Closed default cache quality ceilings matching the local cache service. */
  const CacheQuality = Object.freeze({
    BEST: "best", P1080: "1080p", P720: "720p", P480: "480p", AUDIO: "audio"
  });
  /** Closed cache container preferences matching the local cache service. */
  const CacheContainer = Object.freeze({
    AUTO: "auto", MP4: "mp4", MKV: "mkv"
  });
  /** Supported local cache concurrency limits. */
  const CACHE_CONCURRENCIES = Object.freeze([1, 2]);
  const CACHE_DEFAULTS = Object.freeze({
    quality: CacheQuality.BEST,
    container: CacheContainer.AUTO,
    subtitles: true,
    cover: true,
    concurrency: 1
  });
  const FEATURE_DEFAULTS = Object.freeze({
    description: true, thumbnails: true, inPageNavigation: true,
    favoriteToSelectedFolder: true, refreshRailOnStart: true,
    silentRailLoading: true, moreButton: true, localCache: false,
    operationHistory: false, performance: false
  });
  const CARD_NAVIGATION_ORIGIN_TTL_MS = 120000;

  let storageConfig = Object.freeze({
    sourceOrder: Object.freeze([]),
    favoritesKind: null,
    actionDefaults: Object.freeze({}),
    commentPaneMinWidth: 0,
    commentPaneMaxWidth: Number.MAX_SAFE_INTEGER
  });

  /**
   * Configures storage validation rules owned by the main runtime.
   *
   * @param {StorageStateConfig} config
   */
  function configure(config) {
    storageConfig = Object.freeze({
      sourceOrder: Object.freeze([...(config.sourceOrder ?? [])]),
      favoritesKind: config.favoritesKind ?? null,
      actionDefaults: Object.freeze({ ...(config.actionDefaults ?? {}) }),
      commentPaneMinWidth: config.commentPaneMinWidth ?? 0,
      commentPaneMaxWidth:
        config.commentPaneMaxWidth ?? Number.MAX_SAFE_INTEGER
    });
  }

  /**
   * Stores the global activation preference for Bilibili pages.
   */
  class ActivationPreference {
    /** @returns {string} Origin-local key observed across Bilibili tabs. */
    static get key() { return ENABLED_STORAGE_KEY; }
    /**
     * Returns true when the transformed layout should start enabled.
     *
     * @returns {boolean}
     */
    static readEnabled() {
      try {
        return window.localStorage.getItem(ENABLED_STORAGE_KEY) !== "off";
      } catch (_error) {
        return true;
      }
    }

    /**
     * Persists the transformed layout activation state.
     *
     * @param {boolean} enabled
     * @returns {boolean} Whether the requested state was persisted.
     */
    static writeEnabled(enabled) {
      try {
        window.localStorage.setItem(ENABLED_STORAGE_KEY, enabled ? "on" : "off");
        return true;
      } catch (_error) {
        return false;
      }
    }
  }

  /** Persists settings view mode, UI language, history capacity, features, sources, action placement, and cache defaults. */
  class SettingsPreference {
    /** @returns {string} Origin-local key observed across Bilibili tabs. */
    static get key() { return SETTINGS_STORAGE_KEY; }

    /** @returns {SettingsPreferenceRecord} Fresh defaults in canonical key order. */
    static defaults() {
      return {
        viewMode: SettingsViewMode.CONCISE,
        language: null,
        operationHistoryLimit: DEFAULT_OPERATION_HISTORY_LIMIT,
        railOpening: RailOpening.ALWAYS,
        features: { ...FEATURE_DEFAULTS },
        sources: Object.fromEntries(storageConfig.sourceOrder.map((kind) => [kind, true])),
        sourceOrder: [...storageConfig.sourceOrder],
        pinnedActions: { ...storageConfig.actionDefaults },
        cache: { ...CACHE_DEFAULTS }
      };
    }

    /**
     * Keeps supported choices and known booleans, defaulting missing values.
     * @param {unknown} value
     * @returns {SettingsPreferenceRecord}
     */
    static normalize(value) {
      const result = SettingsPreference.defaults();
      if (Object.values(SettingsViewMode).includes(value?.viewMode)) result.viewMode = value.viewMode;
      if (Object.values(UiLanguage).includes(value?.language)) result.language = value.language;
      if (OPERATION_HISTORY_LIMITS.includes(value?.operationHistoryLimit)) {
        result.operationHistoryLimit = value.operationHistoryLimit;
      }
      if (Object.values(RailOpening).includes(value?.railOpening)) result.railOpening = value.railOpening;
      result.sourceOrder = SettingsPreference.normalizeSourceOrder(value?.sourceOrder);
      for (const group of ["features", "sources", "pinnedActions"]) {
        const defaults = result[group];
        for (const key of Object.keys(defaults)) {
          if (typeof value?.[group]?.[key] === "boolean") defaults[key] = value[group][key];
        }
      }
      if (Object.values(CacheQuality).includes(value?.cache?.quality)) {
        result.cache.quality = value.cache.quality;
      }
      if (Object.values(CacheContainer).includes(value?.cache?.container)) {
        result.cache.container = value.cache.container;
      }
      if (typeof value?.cache?.subtitles === "boolean") result.cache.subtitles = value.cache.subtitles;
      if (typeof value?.cache?.cover === "boolean") result.cache.cover = value.cache.cover;
      if (CACHE_CONCURRENCIES.includes(value?.cache?.concurrency)) {
        result.cache.concurrency = value.cache.concurrency;
      }
      return result;
    }

    /**
     * Keeps known source kinds once in their saved order and appends missing
     * kinds in canonical order, so the result is always a full permutation.
     * @param {unknown} value
     * @returns {string[]}
     */
    static normalizeSourceOrder(value) {
      const canonical = storageConfig.sourceOrder;
      const saved = Array.isArray(value)
        ? value.filter((kind, index) => canonical.includes(kind) && value.indexOf(kind) === index) : [];
      return [...saved, ...canonical.filter((kind) => !saved.includes(kind))];
    }

    /** @returns {SettingsPreferenceRecord} Saved preferences or defaults when unavailable. */
    static read() {
      try {
        return SettingsPreference.normalize(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY)));
      } catch (_error) {
        return SettingsPreference.defaults();
      }
    }

    /**
     * Writes validated preferences; false means the caller must retain page-only state.
     * @param {SettingsPreferenceRecord} preferences
     * @returns {boolean}
     */
    static write(preferences) {
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY,
          JSON.stringify(SettingsPreference.normalize(preferences)));
        return true;
      } catch (_error) {
        return false;
      }
    }
  }

  /** Remembers the last settings tab across page loads, defaulting to Features. */
  class SettingsTabPreference {
    /** @returns {string} Saved tab, or Features when absent, invalid, or unavailable. */
    static read() {
      try {
        const tab = window.localStorage.getItem(SETTINGS_TAB_STORAGE_KEY);
        return Object.values(SettingsTab).includes(tab) ? tab : SettingsTab.FEATURES;
      } catch (_error) {
        return SettingsTab.FEATURES;
      }
    }

    /** @param {string} tab Closed settings tab selected by pointer or keyboard. */
    static write(tab) {
      if (!Object.values(SettingsTab).includes(tab)) return;
      try {
        window.localStorage.setItem(SETTINGS_TAB_STORAGE_KEY, tab);
      } catch (_error) {
        // The settings view retains its tab for this page when storage is blocked.
      }
    }
  }

  /**
   * Stores the preferred comment pane width across page loads.
   */
  class CommentPaneWidthPreference {
    /**
     * Returns the saved comment pane width.
     *
     * @returns {number | null}
     */
    static read() {
      try {
        const width = Number(
          window.localStorage.getItem(COMMENT_PANE_WIDTH_STORAGE_KEY)
        );

        return CommentPaneWidthPreference.isValidWidth(width) ? width : null;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Persists the preferred comment pane width.
     *
     * @param {number} width
     */
    static write(width) {
      if (!CommentPaneWidthPreference.isValidWidth(width)) {
        return;
      }

      try {
        window.localStorage.setItem(
          COMMENT_PANE_WIDTH_STORAGE_KEY,
          String(Math.round(width))
        );
      } catch (_error) {
        return;
      }
    }

    /**
     * Returns true when a stored width is inside the supported range.
     *
     * @param {number} width
     * @returns {boolean}
     */
    static isValidWidth(width) {
      return (
        Number.isFinite(width) &&
        width >= storageConfig.commentPaneMinWidth &&
        width <= storageConfig.commentPaneMaxWidth
      );
    }
  }

  /** Stores the last selected favorite folder separately for each Bilibili account. */
  class FavoriteFolderPreference {
    /** @param {unknown} value @returns {string | null} Positive decimal API identity. */
    static normalizeId(value) {
      const text = typeof value === "number" && Number.isSafeInteger(value)
        ? String(value) : typeof value === "string" ? value : "";
      return /^[1-9]\d*$/u.test(text) ? text : null;
    }

    /** @param {string} accountId @returns {string | null} */
    static read(accountId) {
      if (!this.normalizeId(accountId)) return null;
      try {
        return this.normalizeId(window.localStorage.getItem(FAVORITE_FOLDER_STORAGE_PREFIX + accountId));
      } catch (_error) { return null; }
    }

    /** @param {string} accountId @param {string | null} folderId */
    static write(accountId, folderId) {
      if (!this.normalizeId(accountId)) return;
      try {
        const key = FAVORITE_FOLDER_STORAGE_PREFIX + accountId;
        if (this.normalizeId(folderId)) window.localStorage.setItem(key, folderId);
        else window.localStorage.removeItem(key);
      } catch (_error) { /* The current session retains the selection. */ }
    }
  }

  /** Validates source routes and retains a folder identity only for Favorites. */
  class SourceRoute {
    /** @param {object} route @returns {{ sourceKind: string, folderId?: string } | null} */
    static normalize(route) {
      if (!storageConfig.sourceOrder.includes(route?.sourceKind)) return null;
      const result = { sourceKind: route.sourceKind };
      if (route.sourceKind === storageConfig.favoritesKind && route.folderId != null) {
        const folderId = FavoriteFolderPreference.normalizeId(route.folderId);
        if (!folderId) return null;
        result.folderId = folderId;
      }
      return result;
    }
  }

  /**
   * Stores a tab-scoped video-card navigation origin across document loads.
   */
  class CardNavigationOriginStore {
    /**
     * Persists one pending origin route for the clicked target route.
     *
     * @param {{ sourceKind: string, folderId?: string }} route
     * @param {string} targetRouteKey
     * @param {NavigationGeometry | null} [geometry]
     */
    static write(route, targetRouteKey, geometry = null) {
      const normalized = SourceRoute.normalize(route);
      if (
        !normalized ||
        !targetRouteKey
      ) {
        return;
      }

      try {
        const record = {
          ...normalized,
          targetRouteKey,
          createdAt: Date.now(),
          geometry: CardNavigationOriginStore.validGeometry(geometry)
        };
        window.sessionStorage.setItem(
          CARD_NAVIGATION_ORIGIN_STORAGE_KEY,
          JSON.stringify(record)
        );
      } catch (_error) {
        return;
      }
    }

    /**
     * Returns and clears the pending origin when it matches the current route.
     *
     * @param {string | null} currentRouteKey
     * @returns {{ sourceKind: string, folderId?: string } | null}
     */
    static take(currentRouteKey) {
      const record = CardNavigationOriginStore.read();
      CardNavigationOriginStore.clear();

      if (
        !record ||
        !currentRouteKey ||
        record.targetRouteKey !== currentRouteKey
      ) {
        return null;
      }

      return record.folderId !== undefined
        ? { sourceKind: record.sourceKind, folderId: record.folderId }
        : { sourceKind: record.sourceKind };
    }

    /**
     * Reads a valid unexpired origin record.
     *
     * @returns {CardNavigationOriginRecord | null}
     */
    static read() {
      try {
        const raw = window.sessionStorage.getItem(
          CARD_NAVIGATION_ORIGIN_STORAGE_KEY
        );

        if (!raw) {
          return null;
        }

        const record = JSON.parse(raw);
        const route = CardNavigationOriginStore.freshRoute(record);

        if (!route) {
          return null;
        }

        return {
          ...route,
          targetRouteKey: record.targetRouteKey,
          createdAt: Number(record.createdAt),
          geometry: CardNavigationOriginStore.validGeometry(record.geometry)
        };
      } catch (_error) {
        return null;
      }
    }

    /**
     * Keeps bounded pane dimensions for the next document's loading surface.
     *
     * @param {NavigationGeometry | null | undefined} geometry
     * @returns {NavigationGeometry | null}
     */
    static validGeometry(geometry) {
      const commentWidth = geometry?.commentWidth;
      const dockHeight = geometry?.dockHeight;
      if (
        !Number.isFinite(commentWidth) || commentWidth < 0 || commentWidth > 640 ||
        !Number.isFinite(dockHeight) || dockHeight < 0 || dockHeight > 400
      ) {
        return null;
      }
      return { commentWidth, dockHeight };
    }

    /**
     * Returns the normalized origin route when a record is valid for the current tab.
     *
     * @param {CardNavigationOriginRecord | Record<string, unknown> | null | undefined}
     * record
     * @returns {SourceRouteRecord | null}
     */
    static freshRoute(record) {
      const age = Date.now() - Number(record?.createdAt);
      if (
        typeof record?.targetRouteKey !== "string" ||
        !record.targetRouteKey ||
        !Number.isFinite(age) ||
        age < 0 ||
        age > CARD_NAVIGATION_ORIGIN_TTL_MS
      ) {
        return null;
      }
      return SourceRoute.normalize(record);
    }

    /**
     * Returns true when an origin record is valid for the current tab.
     *
     * @param {CardNavigationOriginRecord | Record<string, unknown> | null | undefined} record
     * @returns {boolean}
     */
    static isFresh(record) {
      return Boolean(CardNavigationOriginStore.freshRoute(record));
    }

    /**
     * Clears the pending tab-scoped origin route.
     */
    static clear() {
      try {
        window.sessionStorage.removeItem(CARD_NAVIGATION_ORIGIN_STORAGE_KEY);
      } catch (_error) {
        return;
      }
    }
  }

  /**
   * Stores the tab-scoped source route for the current watch route.
   */
  class SourceRouteStateStore {
    /**
     * Persists the selected source route for one watch route.
     *
     * @param {string | null} pageRouteKey
     * @param {SourceRouteState} state
     */
    static write(pageRouteKey, state) {
      const route = SourceRoute.normalize(state);
      if (
        !pageRouteKey ||
        !route ||
        typeof state?.isRailOpen !== "boolean"
      ) {
        return;
      }

      try {
        const record = {
          pageRouteKey,
          ...route,
          isRailOpen: state.isRailOpen
        };
        window.sessionStorage.setItem(
          SOURCE_ROUTE_STATE_STORAGE_KEY,
          JSON.stringify(record)
        );
      } catch (_error) {
        return;
      }
    }

    /**
     * Reads the source route state for the current watch route.
     *
     * @param {string | null} pageRouteKey
     * @returns {SourceRouteState | null}
     */
    static read(pageRouteKey) {
      if (!pageRouteKey) {
        return null;
      }

      try {
        const raw = window.sessionStorage.getItem(
          SOURCE_ROUTE_STATE_STORAGE_KEY
        );

        if (!raw) {
          return null;
        }

        const record = JSON.parse(raw);
        const route = record?.pageRouteKey === pageRouteKey && typeof record?.isRailOpen === "boolean"
          ? SourceRoute.normalize(record)
          : null;

        if (!route) {
          return null;
        }

        return {
          ...route,
          isRailOpen: record.isRailOpen
        };
      } catch (_error) {
        return null;
      }
    }
  }

  /**
   * @typedef {object} StorageStateConfig
   * @property {string[]} [sourceOrder] Closed source kind order.
   * @property {string} [favoritesKind] Source kind that carries a folder identity.
   * @property {Record<string, boolean>} [actionDefaults] Default placement for each action kind.
   * @property {number} [commentPaneMinWidth] Minimum stored comment pane width.
   * @property {number} [commentPaneMaxWidth] Maximum stored comment pane width.
   */

  /**
   * @typedef {object} CardNavigationOriginRecord
   * @property {string} sourceKind Closed source kind to select on arrival.
   * @property {string} [folderId] Favorite folder to select on arrival.
   * @property {string} targetRouteKey Watch route key the click opened.
   * @property {number} createdAt Milliseconds since epoch when recorded.
   * @property {NavigationGeometry | null} [geometry] Previous layout dimensions.
   */

  /**
   * @typedef {object} NavigationGeometry
   * @property {number} commentWidth Visible comment column width, or zero.
   * @property {number} dockHeight Visible dock height, or zero.
   */

  /**
   * @typedef {object} SourceRouteState
   * @property {string} sourceKind Closed source kind selected in the rail.
   * @property {string} [folderId] Selected favorite folder.
   * @property {boolean} isRailOpen Whether the selected route is expanded.
   */

  /**
   * @typedef {object} SettingsPreferenceRecord
   * @property {string} viewMode Closed SettingsViewMode controlling settings visibility.
   * @property {string | null} language Supported UI language; null uses automatic detection.
   * @property {number} operationHistoryLimit Maximum retained operations; one of OPERATION_HISTORY_LIMITS.
   * @property {string} railOpening Closed RailOpening applied to automatically chosen routes.
   * @property {{ description: boolean, thumbnails: boolean, inPageNavigation: boolean, favoriteToSelectedFolder: boolean, refreshRailOnStart: boolean, silentRailLoading: boolean, moreButton: boolean, localCache: boolean, operationHistory: boolean, performance: boolean }} features Optional presentations, video switching, rail continuation, local cache, recording, and action behavior.
   * @property {Record<string, boolean>} sources Enabled source kinds.
   * @property {string[]} sourceOrder Every source kind once, in source bar and default-route order.
   * @property {Record<string, boolean>} pinnedActions True places an action on the bar; false uses More.
   * @property {{ quality: string, container: string, subtitles: boolean, cover: boolean, concurrency: number }} cache Default local cache preferences.
   */

  /**
   * Stable storage helpers loaded before the main content-script runtime.
   */
  window.__bibililiStorageState = Object.freeze({
    ActivationPreference,
    CardNavigationOriginStore,
    CommentPaneWidthPreference,
    FavoriteFolderPreference,
    SourceRoute,
    SourceRouteStateStore,
    SettingsPreference,
    SettingsViewMode,
    SettingsTab,
    RailOpening,
    CacheQuality,
    CacheContainer,
    CACHE_CONCURRENCIES,
    SettingsTabPreference,
    OPERATION_HISTORY_LIMITS,
    DEFAULT_OPERATION_HISTORY_LIMIT,
    configure
  });
})();
