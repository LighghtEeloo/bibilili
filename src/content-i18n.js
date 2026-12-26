(() => {
  "use strict";

  const { DomProbe } = window.__bibililiDom;

  /**
   * Closed UI languages rendered by extension-owned controls.
   */
  const UiLanguage = Object.freeze({
    ENGLISH: "en",
    SIMPLIFIED_CHINESE: "zh-Hans",
    TRADITIONAL_CHINESE: "zh-Hant"
  });

  const DEFAULT_UI_LANGUAGE = UiLanguage.ENGLISH;

  /**
   * Extension i18n message names used by extension-owned UI surfaces.
   */
  const UiMessage = Object.freeze({
    EXTENSION_NAME: "extensionName",
    SETTINGS_LABEL: "settingsLabel",
    SETTINGS_VIEW_LABEL: "settingsViewLabel",
    SETTINGS_VIEW_HINT: "settingsViewHint",
    SETTINGS_VIEW_CONCISE: "settingsViewConcise",
    SETTINGS_VIEW_FULLY_FLEDGED: "settingsViewFullyFledged",
    SETTINGS_VIEW_ADVANCED: "settingsViewAdvanced",
    OPERATION_HISTORY_LABEL: "operationHistoryLabel",
    OPERATION_HISTORY_HINT: "operationHistoryHint",
    OPERATION_HISTORY_SIZE: "operationHistorySize",
    OPERATION_HISTORY_CLEAR: "operationHistoryClear",
    OPERATION_HISTORY_EMPTY: "operationHistoryEmpty",
    OPERATION_HISTORY_FILTER_LABEL: "operationHistoryFilterLabel",
    OPERATION_HISTORY_FILTER_ALL: "operationHistoryFilterAll",
    OPERATION_HISTORY_FILTER_VISIT: "operationHistoryFilterVisit",
    OPERATION_HISTORY_FILTER_FAVORITE: "operationHistoryFilterFavorite",
    OPERATION_HISTORY_FILTER_REMOVE: "operationHistoryFilterRemove",
    OPERATION_HISTORY_FILTER_EMPTY: "operationHistoryFilterEmpty",
    OPERATION_HISTORY_VISIT: "operationHistoryVisit",
    OPERATION_HISTORY_FAVORITE: "operationHistoryFavorite",
    OPERATION_HISTORY_REMOVE: "operationHistoryRemove",
    OPERATION_HISTORY_UNDO: "operationHistoryUndo",
    OPERATION_HISTORY_REDO: "operationHistoryRedo",
    OPERATION_HISTORY_UNDONE: "operationHistoryUndone",
    OPERATION_HISTORY_REDONE: "operationHistoryRedone",
    OPERATION_HISTORY_FAILED: "operationHistoryFailed",
    OPERATION_HISTORY_ACCOUNT_CHANGED: "operationHistoryAccountChanged",
    OPERATION_HISTORY_DISABLED: "operationHistoryDisabled",
    PERFORMANCE_LABEL: "performanceLabel",
    PERFORMANCE_TOGGLE: "performanceToggle",
    PERFORMANCE_TOGGLE_HINT: "performanceToggleHint",
    PERFORMANCE_HINT: "performanceHint",
    PERFORMANCE_WIDGET_QUIET: "performanceWidgetQuiet",
    PERFORMANCE_WIDGET_WARNING: "performanceWidgetWarning",
    PERFORMANCE_WIDGET_SEVERE: "performanceWidgetSevere",
    PERFORMANCE_WIDGET_COPIED: "performanceWidgetCopied",
    PERFORMANCE_WIDGET_COPY_FAILED: "performanceWidgetCopyFailed",
    PERFORMANCE_ALERT_WORK: "performanceAlertWork",
    PERFORMANCE_ALERT_STALL: "performanceAlertStall",
    PERFORMANCE_ALERT_BUFFERING: "performanceAlertBuffering",
    PERFORMANCE_ALERT_MEDIA: "performanceAlertMedia",
    PERFORMANCE_ALERT_API: "performanceAlertApi",
    PERFORMANCE_ALERT_NAVIGATION: "performanceAlertNavigation",
    PERFORMANCE_ALERT_PLAYER: "performanceAlertPlayer",
    PERFORMANCE_VISIBLE: "performanceVisible",
    PERFORMANCE_HIDDEN: "performanceHidden",
    PERFORMANCE_OFF: "performanceOff",
    PERFORMANCE_RECORDING: "performanceRecording",
    PERFORMANCE_PAUSED: "performancePaused",
    PERFORMANCE_REFRESH: "performanceRefresh",
    PERFORMANCE_RESET: "performanceReset",
    PERFORMANCE_COPY: "performanceCopy",
    PERFORMANCE_COPIED: "performanceCopied",
    PERFORMANCE_COPY_FAILED: "performanceCopyFailed",
    PERFORMANCE_TIMESTAMP: "performanceTimestamp",
    PERFORMANCE_ACTIVITY: "performanceActivity",
    PERFORMANCE_METRIC: "performanceMetric",
    PERFORMANCE_ELAPSED: "performanceElapsed",
    PERFORMANCE_RECONCILE: "performanceReconcile",
    PERFORMANCE_RECONCILE_TIME: "performanceReconcileTime",
    PERFORMANCE_REQUESTS: "performanceRequests",
    PERFORMANCE_MUTATIONS: "performanceMutations",
    PERFORMANCE_NAVIGATION: "performanceNavigation",
    PERFORMANCE_LOADING: "performanceLoading",
    PERFORMANCE_API: "performanceApi",
    PERFORMANCE_API_ERRORS: "performanceApiErrors",
    PERFORMANCE_API_ABORTS: "performanceApiAborts",
    PERFORMANCE_CACHE: "performanceCache",
    PERFORMANCE_STATE_HINT: "performanceStateHint",
    PERFORMANCE_TIMINGS: "performanceTimings",
    PERFORMANCE_TIMING_HINT: "performanceTimingHint",
    PERFORMANCE_COUNT: "performanceCount",
    PERFORMANCE_TOTAL: "performanceTotal",
    PERFORMANCE_MAX: "performanceMax",
    PERFORMANCE_DISCOVERY: "performanceDiscovery",
    PERFORMANCE_LAYOUT: "performanceLayout",
    PERFORMANCE_RAIL: "performanceRail",
    PERFORMANCE_CAUSES: "performanceCauses",
    PERFORMANCE_CAUSE_HINT: "performanceCauseHint",
    PERFORMANCE_CAUSE_PAGE: "performanceCausePage",
    PERFORMANCE_CAUSE_SETTLING: "performanceCauseSettling",
    PERFORMANCE_CAUSE_ACCOUNT: "performanceCauseAccount",
    PERFORMANCE_CAUSE_VISIBILITY: "performanceCauseVisibility",
    PERFORMANCE_CAUSE_THEME: "performanceCauseTheme",
    PERFORMANCE_CAUSE_RECOVERY: "performanceCauseRecovery",
    PERFORMANCE_CAUSE_CATALOG: "performanceCauseCatalog",
    PERFORMANCE_CAUSE_ACTION: "performanceCauseAction",
    PERFORMANCE_CAUSE_MEDIA: "performanceCauseMedia",
    PERFORMANCE_RESOURCES: "performanceResources",
    PERFORMANCE_OBSERVER: "performanceObserver",
    PERFORMANCE_ACTIVE: "performanceActive",
    PERFORMANCE_STOPPED: "performanceStopped",
    PERFORMANCE_RENDERED: "performanceRendered",
    PERFORMANCE_ITEMS: "performanceItems",
    PERFORMANCE_PREVIEW_REQUESTS: "performancePreviewRequests",
    PERFORMANCE_PREVIEW_QUEUE: "performancePreviewQueue",
    PERFORMANCE_PREVIEW_RECORDS: "performancePreviewRecords",
    SETTINGS_HELP_LABEL: "settingsHelpLabel",
    SETTINGS_LANGUAGE_LABEL: "settingsLanguageLabel",
    SETTINGS_LANGUAGE_AUTOMATIC_LABEL: "settingsLanguageAutomaticLabel",
    LANGUAGE_NAME: "languageName",
    CLOSE_LABEL: "closeLabel",
    MORE_ACTIONS_LABEL: "moreActionsLabel",
    SETTINGS_ENABLED_LABEL: "settingsEnabledLabel",
    SETTINGS_FEATURES_LABEL: "settingsFeaturesLabel",
    SETTINGS_RAIL_LABEL: "settingsRailLabel",
    SETTINGS_RAIL_OPENING_LABEL: "settingsRailOpeningLabel",
    SETTINGS_RAIL_OPENING_HINT: "settingsRailOpeningHint",
    SETTINGS_RAIL_OPENING_ALWAYS: "settingsRailOpeningAlways",
    SETTINGS_RAIL_OPENING_CONTEXTUAL: "settingsRailOpeningContextual",
    SETTINGS_RAIL_OPENING_NEVER: "settingsRailOpeningNever",
    SETTINGS_ACTION_BAR_LABEL: "settingsActionBarLabel",
    SETTINGS_MORE_BUTTON_LABEL: "settingsMoreButtonLabel",
    SETTINGS_WATCH_PAGE_LABEL: "settingsWatchPageLabel",
    SETTINGS_DESCRIPTION_LABEL: "settingsDescriptionLabel",
    SETTINGS_THUMBNAILS_LABEL: "settingsThumbnailsLabel",
    SETTINGS_IN_PAGE_NAVIGATION_LABEL: "settingsInPageNavigationLabel",
    SETTINGS_IN_PAGE_NAVIGATION_HINT: "settingsInPageNavigationHint",
    SETTINGS_FAVORITE_FOLDER_LABEL: "settingsFavoriteFolderLabel",
    SETTINGS_FAVORITE_FOLDER_HINT: "settingsFavoriteFolderHint",
    SETTINGS_REFRESH_RAIL_ON_START_LABEL: "settingsRefreshRailOnStartLabel",
    SETTINGS_SILENT_RAIL_LOADING_LABEL: "settingsSilentRailLoadingLabel",
    SETTINGS_SILENT_RAIL_LOADING_HINT: "settingsSilentRailLoadingHint",
    SETTINGS_SOURCES_LABEL: "settingsSourcesLabel",
    SETTINGS_SOURCES_HINT: "settingsSourcesHint",
    SETTINGS_SOURCES_SHOWN_LABEL: "settingsSourcesShownLabel",
    SETTINGS_SOURCES_HIDDEN_LABEL: "settingsSourcesHiddenLabel",
    SETTINGS_SOURCES_SHOWN_EMPTY: "settingsSourcesShownEmpty",
    SETTINGS_SOURCES_HIDDEN_EMPTY: "settingsSourcesHiddenEmpty",
    SETTINGS_SOURCES_RESET_LABEL: "settingsSourcesResetLabel",
    SETTINGS_FIXED_HINT: "settingsFixedHint",
    SETTINGS_ON_BAR_LABEL: "settingsOnBarLabel",
    SETTINGS_IN_MORE_LABEL: "settingsInMoreLabel",
    SETTINGS_RESTORE_LABEL: "settingsRestoreLabel",
    SETTINGS_AUTOSAVE_LABEL: "settingsAutosaveLabel",
    SETTINGS_SAVED_LABEL: "settingsSavedLabel",
    SETTINGS_PAGE_ONLY_LABEL: "settingsPageOnlyLabel",

    LAYOUT_LABEL: "layoutLabel",
    LAYOUT_LOADING_LABEL: "layoutLoadingLabel",
    PLAYER_LABEL: "playerLabel",
    COMMENTS_LABEL: "commentsLabel",
    VIDEO_DESCRIPTION_LABEL: "videoDescriptionLabel",
    VIDEO_LISTS_LABEL: "videoListsLabel",
    BROWSE_ITEM_COUNT_LABEL: "browseItemCountLabel",
    BROWSE_SEARCH_LABEL: "browseSearchLabel",
    BROWSE_SEARCH_EMPTY: "browseSearchEmpty",
    BROWSE_SEARCH_EMPTY_HINT: "browseSearchEmptyHint",
    BROWSE_SEARCH_CLEAR_ALL: "browseSearchClearAll",
    BROWSE_SCAN_PROGRESS: "browseScanProgress",
    BROWSE_SCAN_RETRY: "browseScanRetry",
    BROWSE_FILTER_STATUS_LABEL: "browseFilterStatusLabel",
    BROWSE_FILTER_STATUS_UNFINISHED: "browseFilterStatusUnfinished",
    BROWSE_FILTER_STATUS_FINISHED: "browseFilterStatusFinished",
    BROWSE_FILTER_DURATION_LABEL: "browseFilterDurationLabel",
    BROWSE_FILTER_DURATION_ALL: "browseFilterDurationAll",
    BROWSE_FILTER_DURATION_SHORT: "browseFilterDurationShort",
    BROWSE_FILTER_DURATION_MEDIUM: "browseFilterDurationMedium",
    BROWSE_FILTER_DURATION_LONG: "browseFilterDurationLong",
    BROWSE_FILTER_DURATION_EXTENDED: "browseFilterDurationExtended",
    BROWSE_FILTER_AUTHOR_LABEL: "browseFilterAuthorLabel",
    BROWSE_FILTER_AUTHOR_ALL: "browseFilterAuthorAll",
    BROWSE_FILTER_CLEAR: "browseFilterClear",
    BROWSE_FILTERS_LABEL: "browseFiltersLabel",
    BROWSE_FILTER_FACET_VALUE: "browseFilterFacetValue",
    BROWSE_FILTER_REMOVE: "browseFilterRemove",
    BROWSE_FILTER_AUTHOR_SEARCH: "browseFilterAuthorSearch",
    BROWSE_FILTER_AUTHOR_EMPTY: "browseFilterAuthorEmpty",
    BROWSE_ALL_ITEMS_LABEL: "browseAllItemsLabel",
    BROWSE_TODAY_LABEL: "browseTodayLabel",
    BROWSE_YESTERDAY_LABEL: "browseYesterdayLabel",
    BROWSE_SCOPE_LABEL: "browseScopeLabel",
    BROWSE_SITE_SCOPE_LABEL: "browseSiteScopeLabel",
    BROWSE_SITE_SEARCH_LABEL: "browseSiteSearchLabel",
    BROWSE_SITE_TITLE: "browseSiteTitle",
    BROWSE_SITE_PROMPT: "browseSitePrompt",
    BROWSE_SITE_PROMPT_HINT: "browseSitePromptHint",
    BROWSE_SITE_EMPTY_HINT: "browseSiteEmptyHint",
    BROWSE_SITE_SEARCH_FOR: "browseSiteSearchFor",
    BROWSE_SITE_BLOCKED: "browseSiteBlocked",
    BROWSE_SITE_HOME_LABEL: "browseSiteHomeLabel",
    BROWSE_SITE_HOME_ACTION: "browseSiteHomeAction",
    BROWSE_SITE_HOME_EMPTY: "browseSiteHomeEmpty",
    BROWSE_SITE_HOME_EMPTY_HINT: "browseSiteHomeEmptyHint",
    BROWSE_SITE_HOME_BLOCKED: "browseSiteHomeBlocked",
    RAIL_LOCATE_LABEL: "railLocateLabel",
    RAIL_START_LABEL: "railStartLabel",
    RAIL_ACTIONS_LABEL: "railActionsLabel",
    RAIL_REFRESH_LABEL: "railRefreshLabel",
    RAIL_SEARCH_LABEL: "railSearchLabel",
    FAVORITES_SOURCE_LABEL: "favoritesSourceLabel",
    FAVORITES_FOLDERS_LABEL: "favoritesFoldersLabel",
    FAVORITES_CHOOSE_LABEL: "favoritesChooseLabel",
    FAVORITES_SEARCH_LABEL: "favoritesSearchLabel",
    FAVORITES_REFRESH_LABEL: "favoritesRefreshLabel",
    FAVORITES_SIGN_IN_LABEL: "favoritesSignInLabel",
    FAVORITES_SIGN_IN_MESSAGE: "favoritesSignInMessage",
    FAVORITES_ERROR_MESSAGE: "favoritesErrorMessage",
    FAVORITES_REFRESH_ERROR_MESSAGE: "favoritesRefreshErrorMessage",
    FAVORITES_NO_FOLDERS_MESSAGE: "favoritesNoFoldersMessage",
    FAVORITES_NO_MATCHES_MESSAGE: "favoritesNoMatchesMessage",
    FAVORITES_EMPTY_MESSAGE: "favoritesEmptyMessage",
    FAVORITES_DEFAULT_TAG: "favoritesDefaultTag",
    FAVORITES_SAVE_HINT: "favoritesSaveHint",
    SOURCE_MORE_LABEL: "sourceMoreLabel",
    SOURCE_MORE_LOADING_LABEL: "sourceMoreLoadingLabel",
    SOURCE_MORE_RETRY_LABEL: "sourceMoreRetryLabel",
    SOURCE_MORE_BUTTON_LABEL: "sourceMoreButtonLabel",
    TURN_ON_LABEL: "turnOnLabel",
    TURN_OFF_LABEL: "turnOffLabel",
    WATCH_ACTIONS_LABEL: "watchActionsLabel",
    WATCH_ACTION_COUNT_LABEL: "watchActionCountLabel",
    WATCH_ACTION_LIKE_LABEL: "watchActionLikeLabel",
    WATCH_ACTION_COIN_LABEL: "watchActionCoinLabel",
    WATCH_ACTION_FAVORITE_LABEL: "watchActionFavoriteLabel",
    WATCH_ACTION_SHARE_LABEL: "watchActionShareLabel",
    WATCH_ACTION_COPY_LINK_LABEL: "watchActionCopyLinkLabel",
    WATCH_ACTION_COPY_TIMESTAMP_LABEL: "watchActionCopyTimestampLabel",
    WATCH_ACTION_CACHE_LABEL: "watchActionCacheLabel",
    CACHE_LABEL: "cacheLabel",
    LOCAL_CACHE_LABEL: "localCacheLabel",
    LOCAL_CACHE_HINT: "localCacheHint",
    CACHE_STATUS_LABEL: "cacheStatusLabel",
    CACHE_READY_LABEL: "cacheReadyLabel",
    CACHE_DISCONNECTED_LABEL: "cacheDisconnectedLabel",
    CACHE_DISCONNECTED_REMEDY: "cacheDisconnectedRemedy",
    CACHE_DOWNLOAD_LINK_LABEL: "cacheDownloadLinkLabel",
    CACHE_UNAUTHORIZED_LABEL: "cacheUnauthorizedLabel",
    CACHE_UNAUTHORIZED_REMEDY: "cacheUnauthorizedRemedy",
    CACHE_MISSING_DOWNLOADER_LABEL: "cacheMissingDownloaderLabel",
    CACHE_MISSING_DOWNLOADER_REMEDY: "cacheMissingDownloaderRemedy",
    CACHE_MISSING_FFMPEG_LABEL: "cacheMissingFfmpegLabel",
    CACHE_MISSING_FFMPEG_REMEDY: "cacheMissingFfmpegRemedy",
    CACHE_FOLDER_UNAVAILABLE_LABEL: "cacheFolderUnavailableLabel",
    CACHE_FOLDER_UNAVAILABLE_REMEDY: "cacheFolderUnavailableRemedy",
    CACHE_CHECKING_LABEL: "cacheCheckingLabel",
    CACHE_QUALITY_LABEL: "cacheQualityLabel",
    CACHE_DEFAULT_QUALITY_LABEL: "cacheDefaultQualityLabel",
    CACHE_QUALITY_BEST: "cacheQualityBest",
    CACHE_QUALITY_1080P: "cacheQuality1080p",
    CACHE_QUALITY_720P: "cacheQuality720p",
    CACHE_QUALITY_480P: "cacheQuality480p",
    CACHE_QUALITY_AUDIO: "cacheQualityAudio",
    CACHE_CONTAINER_LABEL: "cacheContainerLabel",
    CACHE_CONTAINER_AUTO: "cacheContainerAuto",
    CACHE_CONTAINER_MP4: "cacheContainerMp4",
    CACHE_CONTAINER_MKV: "cacheContainerMkv",
    CACHE_SCOPE_LABEL: "cacheScopeLabel",
    CACHE_SCOPE_CURRENT_PART: "cacheScopeCurrentPart",
    CACHE_SCOPE_ALL_PARTS: "cacheScopeAllParts",
    CACHE_SCOPE_COLLECTION: "cacheScopeCollection",
    CACHE_SCOPE_COUNT: "cacheScopeCount",
    CACHE_SUBTITLES_LABEL: "cacheSubtitlesLabel",
    CACHE_COVER_LABEL: "cacheCoverLabel",
    CACHE_CONCURRENCY_LABEL: "cacheConcurrencyLabel",
    CACHE_JOB_QUEUED: "cacheJobQueued",
    CACHE_JOB_DOWNLOADING: "cacheJobDownloading",
    CACHE_JOB_MERGING: "cacheJobMerging",
    CACHE_JOB_COMPLETED: "cacheJobCompleted",
    CACHE_JOB_FAILED: "cacheJobFailed",
    CACHE_JOB_CANCELED: "cacheJobCanceled",
    CACHE_CACHED_LABEL: "cacheCachedLabel",
    CACHE_CACHED_SUMMARY: "cacheCachedSummary",
    CACHE_START_BUTTON: "cacheStartButton",
    CACHE_START_COUNT_BUTTON: "cacheStartCountButton",
    CACHE_RECACHE_BUTTON: "cacheRecacheButton",
    CACHE_OPEN_BUTTON: "cacheOpenButton",
    CACHE_REVEAL_BUTTON: "cacheRevealButton",
    CACHE_CANCEL_BUTTON: "cacheCancelButton",
    CACHE_RETRY_BUTTON: "cacheRetryButton",
    CACHE_RETEST_BUTTON: "cacheRetestButton",
    CACHE_OPEN_PANEL_BUTTON: "cacheOpenPanelButton",
    CACHE_OPEN_FOLDER_BUTTON: "cacheOpenFolderButton",
    CACHE_CLEAR_TEMP_BUTTON: "cacheClearTempButton",
    CACHE_TEMP_CLEARED: "cacheTempCleared",
    CACHE_QUEUE_LABEL: "cacheQueueLabel",
    CACHE_QUEUE_EMPTY: "cacheQueueEmpty",
    CACHE_CONFIRM_BATCH: "cacheConfirmBatch",
    CACHE_CONFIRM_BUTTON: "cacheConfirmButton",
    CACHE_ERROR_DETAIL_LABEL: "cacheErrorDetailLabel",
    CACHE_ETA_LABEL: "cacheEtaLabel",
    CACHE_SERVICE_SECTION: "cacheServiceSection",
    CACHE_SERVICE_VERSION_LABEL: "cacheServiceVersionLabel",
    CACHE_PAIRING_SECTION: "cachePairingSection",
    CACHE_PAIRING_TOKEN_LABEL: "cachePairingTokenLabel",
    CACHE_PAIRING_TOKEN_PLACEHOLDER: "cachePairingTokenPlaceholder",
    CACHE_PAIRING_SAVED_PLACEHOLDER: "cachePairingSavedPlaceholder",
    CACHE_PORT_LABEL: "cachePortLabel",
    CACHE_PAIRING_SAVE_BUTTON: "cachePairingSaveButton",
    CACHE_PAIRING_REPAIR_BUTTON: "cachePairingRepairButton",
    CACHE_PAIRING_SAVED_STATUS: "cachePairingSavedStatus",
    CACHE_LOGIN_SECTION: "cacheLoginSection",
    CACHE_LOGIN_MODE_LABEL: "cacheLoginModeLabel",
    CACHE_LOGIN_MODE_NONE: "cacheLoginModeNone",
    CACHE_LOGIN_MODE_BROWSER: "cacheLoginModeBrowser",
    CACHE_LOGIN_MODE_COOKIES_FILE: "cacheLoginModeCookiesFile",
    CACHE_LOGIN_BROWSER_SELECT: "cacheLoginBrowserSelect",
    CACHE_LOGIN_BROWSER_PROMPT: "cacheLoginBrowserPrompt",
    CACHE_LOGIN_PROFILE_LABEL: "cacheLoginProfileLabel",
    CACHE_LOGIN_BROWSER_CURRENT: "cacheLoginBrowserCurrent",
    CACHE_LOGIN_PROFILE_AUTO: "cacheLoginProfileAuto",
    CACHE_LOGIN_AUTO_HINT: "cacheLoginAutoHint",
    CACHE_LOGIN_MANUAL: "cacheLoginManual",
    CACHE_LOGIN_SCANNING: "cacheLoginScanning",
    CACHE_LOGIN_NO_PROFILES: "cacheLoginNoProfiles",
    CACHE_LOGIN_SCAN_FAILED: "cacheLoginScanFailed",
    CACHE_LOGIN_BROWSER_LABEL: "cacheLoginBrowserLabel",
    CACHE_LOGIN_BROWSER_PLACEHOLDER: "cacheLoginBrowserPlaceholder",
    CACHE_LOGIN_COOKIES_FILE_LABEL: "cacheLoginCookiesFileLabel",
    CACHE_LOGIN_COOKIES_FILE_PLACEHOLDER: "cacheLoginCookiesFilePlaceholder",
    CACHE_LOGIN_SAVE_BUTTON: "cacheLoginSaveButton",
    CACHE_LOGIN_HINT: "cacheLoginHint",
    CACHE_TOOLS_SECTION: "cacheToolsSection",
    CACHE_TOOL_AVAILABLE: "cacheToolAvailable",
    CACHE_TOOL_AVAILABLE_NO_VERSION: "cacheToolAvailableNoVersion",
    CACHE_TOOL_MISSING: "cacheToolMissing",
    CACHE_INSTALL_YTDLP_HINT: "cacheInstallYtdlpHint",
    CACHE_INSTALL_FFMPEG_HINT: "cacheInstallFfmpegHint",
    CACHE_DEFAULTS_SECTION: "cacheDefaultsSection",
    CACHE_FOLDER_SECTION: "cacheFolderSection",
    CACHE_FOLDER_PATH_LABEL: "cacheFolderPathLabel",
    CACHE_FOLDER_PATH_PLACEHOLDER: "cacheFolderPathPlaceholder",
    CACHE_FOLDER_SAVE_BUTTON: "cacheFolderSaveButton",
    CACHE_FOLDER_UNKNOWN: "cacheFolderUnknown",
    CACHE_CONFIG_SAVED: "cacheConfigSaved",
    CACHE_ERROR_DISCONNECTED: "cacheErrorDisconnected",
    CACHE_ERROR_UNAUTHORIZED: "cacheErrorUnauthorized",
    CACHE_ERROR_MISSING_DOWNLOADER: "cacheErrorMissingDownloader",
    CACHE_ERROR_MISSING_FFMPEG: "cacheErrorMissingFfmpeg",
    CACHE_ERROR_CACHE_FOLDER_UNAVAILABLE: "cacheErrorCacheFolderUnavailable",
    CACHE_ERROR_INVALID_REQUEST: "cacheErrorInvalidRequest",
    CACHE_ERROR_INVALID_WATCH_IDENTITY: "cacheErrorInvalidWatchIdentity",
    CACHE_ERROR_COOKIE_SOURCE_ERROR: "cacheErrorCookieSourceError",
    CACHE_ERROR_LOGIN_REQUIRED: "cacheErrorLoginRequired",
    CACHE_ERROR_DOWNLOADER_FAILED: "cacheErrorDownloaderFailed",
    CACHE_ERROR_MERGE_FAILED: "cacheErrorMergeFailed",
    CACHE_ERROR_ENTRY_NOT_FOUND: "cacheErrorEntryNotFound",
    CACHE_ERROR_JOB_NOT_FOUND: "cacheErrorJobNotFound",
    CACHE_ERROR_FILE_ACTION_FAILED: "cacheErrorFileActionFailed",
    CACHE_ERROR_PERMISSION_REQUIRED: "cacheErrorPermissionRequired",
    CACHE_ERROR_INTERNAL_ERROR: "cacheErrorInternalError",
    CACHE_PANEL_TITLE: "cachePanelTitle",
    CACHE_PANEL_SEARCH_LABEL: "cachePanelSearchLabel",
    CACHE_PANEL_EMPTY: "cachePanelEmpty",
    CACHE_PANEL_NO_MATCHES: "cachePanelNoMatches",
    CACHE_PANEL_CLEAR_SEARCH: "cachePanelClearSearch",
    CACHE_PANEL_REFRESH_BUTTON: "cachePanelRefreshButton",
    CACHE_LOCAL_FILE_BADGE: "cacheLocalFileBadge",
    CACHE_COPY_PATH_BUTTON: "cacheCopyPathButton",
    CACHE_PATH_COPIED: "cachePathCopied",
    CACHE_DELETE_BUTTON: "cacheDeleteButton",
    CACHE_DELETE_CONFIRM: "cacheDeleteConfirm",
    CACHE_COUNT_FILTERED: "cacheCountFiltered",
    CACHE_RECACHE_QUEUED: "cacheRecacheQueued",
    CACHE_REMOVE_JOB_BUTTON: "cacheRemoveJobButton",
    CACHE_CLEAR_FINISHED_BUTTON: "cacheClearFinishedButton",
    CACHE_OPEN_SETTINGS_BUTTON: "cacheOpenSettingsButton",
    CACHE_OPEN_VIDEO_BUTTON: "cacheOpenVideoButton",
    CACHE_QUALITY_NOTE_BELOW_NO_LOGIN: "cacheQualityNoteBelowNoLogin",
    CACHE_QUALITY_NOTE_BELOW_UNAVAILABLE: "cacheQualityNoteBelowUnavailable",
    CACHE_QUALITY_NOTE_BEST_NO_LOGIN: "cacheQualityNoteBestNoLogin",
    CACHE_UNSAVED_HINT: "cacheUnsavedHint",
    CACHE_SETUP_PAIRING_PROMPT: "cacheSetupPairingPrompt",
    UPLOADER_LABEL: "uploaderLabel",
    WATCH_LATER_ADD_LABEL: "watchLaterAddLabel",
    WATCH_LATER_REMOVE_LABEL: "watchLaterRemoveLabel",
    COMMENT_RESIZE_LABEL: "commentResizeLabel",
    FIT_VIDEO_LABEL: "fitVideoLabel",
    COMMENT_RETRY_MESSAGE: "commentRetryMessage",
    COMMENT_LOADING_LABEL: "commentLoadingLabel",
    COMMENT_RELOAD_LABEL: "commentReloadLabel",
    VIEW_COUNT: "viewCount",
    FINISHED_PROGRESS: "finishedProgress",
    WATCHED_PROGRESS: "watchedProgress"
  });

  const I18N_MESSAGE_DIRECTORIES = Object.freeze({
    [UiLanguage.ENGLISH]: "en",
    [UiLanguage.SIMPLIFIED_CHINESE]: "zh_CN",
    [UiLanguage.TRADITIONAL_CHINESE]: "zh_TW"
  });

  const I18N_NUMBER_LOCALES = Object.freeze({
    [UiLanguage.ENGLISH]: "en",
    [UiLanguage.SIMPLIFIED_CHINESE]: "zh-CN",
    [UiLanguage.TRADITIONAL_CHINESE]: "zh-TW"
  });

  const I18N_CATALOGS = new Map();
  const I18N_LOADS = new Map();
  let i18nConfig = Object.freeze({
    sourceLabelMessageNames: Object.freeze({}),
    watchActionLabelMessageNames: Object.freeze({}),
    shareActionKind: ""
  });

  /**
   * Provides localized text from extension i18n message catalogs.
   */
  class UiStrings {
    /**
     * Configures labels that depend on runtime-owned closed kind constants.
     *
     * @param {I18nRuntimeConfig} config
     */
    static configure(config) {
      i18nConfig = Object.freeze({
        sourceLabelMessageNames: Object.freeze({
          ...(config.sourceLabelMessageNames ?? {})
        }),
        watchActionLabelMessageNames: Object.freeze({
          ...(config.watchActionLabelMessageNames ?? {})
        }),
        shareActionKind: config.shareActionKind ?? ""
      });
    }

    /**
     * Returns a supported UI language or the default language.
     *
     * @param {string | null | undefined} language
     * @returns {string}
     */
    static normalizeLanguage(language) {
      return I18N_MESSAGE_DIRECTORIES[language] ? language : DEFAULT_UI_LANGUAGE;
    }

    /**
     * Loads all packaged message catalogs used by the content script.
     *
     * @returns {Promise<void>}
     */
    static async loadSupported() {
      await Promise.all(
        Object.values(UiLanguage).map((language) => UiStrings.load(language))
      );
    }

    /**
     * Loads one packaged message catalog.
     *
     * @param {string | null | undefined} language
     * @returns {Promise<void>}
     */
    static load(language) {
      const normalizedLanguage = UiStrings.normalizeLanguage(language);

      if (I18N_CATALOGS.has(normalizedLanguage)) {
        return Promise.resolve();
      }

      if (I18N_LOADS.has(normalizedLanguage)) {
        return I18N_LOADS.get(normalizedLanguage);
      }

      const load = fetch(UiStrings.catalogUrl(normalizedLanguage))
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          return response.json();
        })
        .then((catalog) => {
          I18N_CATALOGS.set(normalizedLanguage, catalog);
        })
        .catch(() => {
          I18N_CATALOGS.set(normalizedLanguage, null);
        })
        .finally(() => {
          I18N_LOADS.delete(normalizedLanguage);
        });

      I18N_LOADS.set(normalizedLanguage, load);
      return load;
    }

    /**
     * Returns the localized label for a closed source kind.
     *
     * @param {string} kind
     * @param {string} language
     * @returns {string}
     */
    static sourceLabel(kind, language) {
      const messageName = i18nConfig.sourceLabelMessageNames[kind];

      return messageName ? UiStrings.message(messageName, language) : kind;
    }

    /**
     * Returns the localized label for a closed watch action kind.
     *
     * @param {string} kind
     * @param {string} language
     * @returns {string}
     */
    static watchActionLabel(kind, language) {
      const messageName = i18nConfig.watchActionLabelMessageNames[kind];

      return messageName ? UiStrings.message(messageName, language) : kind;
    }

    /**
     * Returns the accessible label for one mirrored watch action button.
     *
     * @param {string} kind
     * @param {string | null} countText
     * @param {string} language
     * @returns {string}
     */
    static watchActionButtonLabel(kind, countText, language) {
      const label =
        kind === i18nConfig.shareActionKind
          ? UiStrings.message(UiMessage.WATCH_ACTION_COPY_LINK_LABEL, language)
          : UiStrings.watchActionLabel(kind, language);

      if (!countText) {
        return label;
      }

      return UiStrings.message(
        UiMessage.WATCH_ACTION_COUNT_LABEL,
        language,
        [label, countText]
      );
    }

    /**
     * Returns the accessible label for the dock uploader summary.
     *
     * @param {string} name
     * @param {string} language
     * @returns {string}
     */
    static uploaderLabel(name, language) {
      return UiStrings.message(UiMessage.UPLOADER_LABEL, language, [name]);
    }

    /**
     * Returns the accessible label for removing one watch-later card.
     *
     * @param {string} language
     * @returns {string}
     */
    static watchLaterRemoveLabel(language) {
      return UiStrings.message(UiMessage.WATCH_LATER_REMOVE_LABEL, language);
    }

    /**
     * Returns the accessible label for adding one card to watch later.
     *
     * @param {string} language
     * @returns {string}
     */
    static watchLaterAddLabel(language) {
      return UiStrings.message(UiMessage.WATCH_LATER_ADD_LABEL, language);
    }

    /**
     * Formats a Bilibili account view count in the current UI language.
     *
     * @param {string} count
     * @param {string} language
     * @returns {string}
     */
    static viewCount(count, language) {
      return UiStrings.message(UiMessage.VIEW_COUNT, language, [count]);
    }

    /**
     * Formats a completed account progress label in the current UI language.
     *
     * @param {string} language
     * @returns {string}
     */
    static finishedProgress(language) {
      return UiStrings.message(UiMessage.FINISHED_PROGRESS, language);
    }

    /**
     * Formats a partial account progress label in the current UI language.
     *
     * @param {string} duration
     * @param {string} language
     * @returns {string}
     */
    static watchedProgress(duration, language) {
      return UiStrings.message(UiMessage.WATCHED_PROGRESS, language, [duration]);
    }

    /**
     * Returns the Intl locale used for compact numeric account labels.
     *
     * @param {string} language
     * @returns {string}
     */
    static numberLocale(language) {
      return I18N_NUMBER_LOCALES[UiStrings.normalizeLanguage(language)];
    }

    /**
     * Normalizes text for case-insensitive Unicode substring matching.
     *
     * @param {unknown} value
     * @returns {string}
     */
    static normalizeSearch(value) {
      return String(value ?? "").normalize("NFKC").toLowerCase();
    }

    /**
     * Formats seconds as `m:ss` or `h:mm:ss`, returning null when non-positive.
     *
     * @param {number | null | undefined} seconds
     * @param {{ round?: boolean }} [options]
     * @returns {string | null}
     */
    static formatDuration(seconds, { round = false } = {}) {
      if (!Number.isFinite(seconds) || seconds <= 0) return null;
      const total = round ? Math.round(seconds) : Math.floor(seconds);
      if (total <= 0) return null;
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const remainder = String(total % 60).padStart(2, "0");
      return hours > 0
        ? `${hours}:${String(minutes).padStart(2, "0")}:${remainder}`
        : `${minutes}:${remainder}`;
    }

    /**
     * Formats a number compactly for the active UI language.
     *
     * @param {number} value
     * @param {string} language
     * @returns {string}
     */
    static compactNumber(value, language) {
      try {
        return new Intl.NumberFormat(UiStrings.numberLocale(language), {
          maximumFractionDigits: 1,
          notation: "compact"
        }).format(value);
      } catch (_error) {
        return String(value);
      }
    }

    /**
     * Formats a positive numeric view count in the active UI language.
     *
     * @param {unknown} value
     * @param {string} language
     * @returns {string | null}
     */
    static compactViewCount(value, language) {
      const count = Number(value);
      if (!Number.isFinite(count) || count <= 0) return null;
      return UiStrings.viewCount(UiStrings.compactNumber(count, language), language);
    }

    /**
     * Returns one localized message with optional substitutions.
     *
     * @param {string} name
     * @param {string} language
     * @param {string[]} [substitutions]
     * @returns {string}
     */
    static message(name, language, substitutions = []) {
      return (
        UiStrings.catalogMessage(name, language, substitutions) ||
        UiStrings.extensionMessage(name, substitutions) ||
        name
      );
    }

    /**
     * Reads one message through the browser i18n API when catalogs are absent.
     *
     * @param {string} name
     * @param {string[]} substitutions
     * @returns {string}
     */
    static extensionMessage(name, substitutions) {
      const i18n = UiStrings.extensionI18n();

      if (!i18n) {
        return "";
      }

      try {
        return (
          i18n.getMessage(
            name,
            substitutions.length > 0 ? substitutions : undefined
          ) || ""
        );
      } catch (_error) {
        return "";
      }
    }

    /**
     * Reads and interpolates one message from a loaded catalog.
     *
     * @param {string} name
     * @param {string} language
     * @param {string[]} substitutions
     * @returns {string}
     */
    static catalogMessage(name, language, substitutions) {
      const catalog = I18N_CATALOGS.get(UiStrings.normalizeLanguage(language));
      const record = catalog?.[name];

      if (!record || typeof record.message !== "string") {
        return "";
      }

      return UiStrings.interpolate(record, substitutions);
    }

    /**
     * Applies Chrome i18n-style placeholder substitutions to a catalog record.
     *
     * @param {I18nMessageRecord} record
     * @param {string[]} substitutions
     * @returns {string}
     */
    static interpolate(record, substitutions) {
      let message = record.message;
      const placeholders = record.placeholders ?? {};

      for (const [name, placeholder] of Object.entries(placeholders)) {
        const value = UiStrings.placeholderValue(placeholder, substitutions);
        const pattern = new RegExp(`\\$${UiStrings.escapeRegExp(name)}\\$`, "gi");
        message = message.replace(pattern, value);
      }

      substitutions.forEach((value, index) => {
        message = message.replace(new RegExp(`\\$${index + 1}`, "g"), value);
      });

      return message.replace(/\$\$/g, "$");
    }

    /**
     * Resolves one catalog placeholder content value.
     *
     * @param {{ content?: string }} placeholder
     * @param {string[]} substitutions
     * @returns {string}
     */
    static placeholderValue(placeholder, substitutions) {
      const content = placeholder.content ?? "";
      const match = content.match(/^\$(\d+)$/u);

      if (!match) {
        return content;
      }

      return substitutions[Number(match[1]) - 1] ?? "";
    }

    /**
     * Returns the packaged URL for one locale messages file.
     *
     * @param {string} language
     * @returns {string}
     */
    static catalogUrl(language) {
      const directory = I18N_MESSAGE_DIRECTORIES[language];
      const path = `_locales/${directory}/messages.json`;
      const runtime = UiStrings.extensionRuntime();

      return runtime?.getURL ? runtime.getURL(path) : path;
    }

    /**
     * Returns the extension runtime namespace when the browser exposes one.
     *
     * @returns {{ getURL?: (path: string) => string } | null}
     */
    static extensionRuntime() {
      if (typeof chrome !== "undefined" && chrome.runtime) {
        return chrome.runtime;
      }

      if (typeof browser !== "undefined" && browser.runtime) {
        return browser.runtime;
      }

      return null;
    }

    /**
     * Returns the extension i18n namespace when the browser exposes one.
     *
     * @returns {{ getMessage: (name: string, substitutions?: string | string[]) => string, getUILanguage?: () => string } | null}
     */
    static extensionI18n() {
      if (typeof chrome !== "undefined" && chrome.i18n?.getMessage) {
        return chrome.i18n;
      }

      if (typeof browser !== "undefined" && browser.i18n?.getMessage) {
        return browser.i18n;
      }

      return null;
    }

    /**
     * Escapes a string for literal use inside a regular expression.
     *
     * @param {string} value
     * @returns {string}
     */
    static escapeRegExp(value) {
      return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }

  /**
   * Resolves extension UI language from an explicit preference or Bilibili state.
   */
  class LanguageResolver {
    /**
     * Returns the current UI language for extension-owned controls.
     *
     * @param {Document} document
     * @param {string | null} [preference] Supported language, or null for automatic detection.
     * @returns {string}
     */
    static resolve(document, preference = null) {
      if (Object.values(UiLanguage).includes(preference)) return preference;

      return (
        LanguageResolver.documentLanguage(document) ??
        LanguageResolver.storedLanguage("localStorage") ??
        LanguageResolver.storedLanguage("sessionStorage") ??
        LanguageResolver.cookieLanguage(document.cookie) ??
        LanguageResolver.pageChromeLanguage(document) ??
        LanguageResolver.extensionLanguage() ??
        LanguageResolver.browserLanguage() ??
        DEFAULT_UI_LANGUAGE
      );
    }

    /**
     * Reads language tokens exposed by the Bilibili document.
     *
     * @param {Document} document
     * @returns {string | null}
     */
    static documentLanguage(document) {
      const roots = [document.documentElement, document.body].filter(Boolean);

      for (const root of roots) {
        const language = LanguageResolver.languageToken(
          [
            root.getAttribute("lang"),
            root.getAttribute("xml:lang"),
            root.getAttribute("data-locale"),
            root.getAttribute("data-language"),
            root.getAttribute("data-lang"),
            root.getAttribute("data-i18n-locale")
          ]
            .filter(Boolean)
            .join(" ")
        );

        if (language) {
          return language;
        }
      }

      const meta = document.querySelector(
        "meta[http-equiv='content-language'], meta[name='language'], meta[name='locale'], meta[property='og:locale']"
      );

      if (
        typeof HTMLMetaElement !== "undefined" &&
        meta instanceof HTMLMetaElement
      ) {
        return LanguageResolver.languageToken(meta.content);
      }

      return null;
    }

    /**
     * Reads locale-like values from web storage.
     *
     * Note: Bilibili has used different frontend stacks over time, so language
     * preference keys are treated as probes instead of a single contract.
     *
     * @param {"localStorage" | "sessionStorage"} storageName
     * @returns {string | null}
     */
    static storedLanguage(storageName) {
      try {
        const storage = window[storageName];

        for (let index = 0; index < storage.length; index += 1) {
          const key = storage.key(index) ?? "";

          if (!/(?:locale|lang|language|i18n)/i.test(key)) {
            continue;
          }

          const language = LanguageResolver.languageToken(storage.getItem(key));

          if (language) {
            return language;
          }
        }
      } catch (_error) {
        return null;
      }

      return null;
    }

    /**
     * Reads locale-like values from Bilibili cookies.
     *
     * @param {string} cookieText
     * @returns {string | null}
     */
    static cookieLanguage(cookieText) {
      for (const cookie of cookieText.split(";")) {
        const separator = cookie.indexOf("=");
        const name = separator === -1 ? cookie : cookie.slice(0, separator);

        if (!/(?:locale|lang|language|i18n)/i.test(name)) {
          continue;
        }

        const value = separator === -1 ? "" : cookie.slice(separator + 1);
        const language = LanguageResolver.languageToken(
          LanguageResolver.decodeCookieValue(value)
        );

        if (language) {
          return language;
        }
      }

      return null;
    }

    /**
     * Infers language from stable Bilibili navigation and sidebar chrome.
     *
     * Note: This is a fallback for pages that render localized UI text without
     * updating the document language attribute.
     *
     * @param {Document} document
     * @returns {string | null}
     */
    static pageChromeLanguage(document) {
      const selectors = [
        "header",
        "nav",
        ".bili-header",
        ".international-header",
        ".mini-header",
        ".right-container",
        "#right-container",
        "aside"
      ];
      const text = DomProbe.unique(
        selectors.flatMap((selector) => DomProbe.queryAll(document, selector))
      )
        .filter((element) => !DomProbe.isOwned(element))
        .map((element) => DomProbe.compactText(element).slice(0, 600))
        .join(" ")
        .slice(0, 5000);

      if (!text) {
        return null;
      }

      if (/(?:繁體|傳統|稍後再看|歷史|推薦|觀看|評論|關閉|開啟)/u.test(text)) {
        return UiLanguage.TRADITIONAL_CHINESE;
      }

      if (/(?:简体|稍后再看|历史|推荐|观看|评论|关闭|开启)/u.test(text)) {
        return UiLanguage.SIMPLIFIED_CHINESE;
      }

      if (/\b(?:watch later|history|recommendations?|comments?|language|queue|collection)\b/i.test(text)) {
        return UiLanguage.ENGLISH;
      }

      return null;
    }

    /**
     * Returns the extension UI language when the i18n API exposes one.
     *
     * @returns {string | null}
     */
    static extensionLanguage() {
      const i18n = UiStrings.extensionI18n();

      if (typeof i18n?.getUILanguage !== "function") {
        return null;
      }

      return LanguageResolver.languageToken(i18n.getUILanguage());
    }

    /**
     * Returns the browser language only after Bilibili page signals are absent.
     *
     * @returns {string | null}
     */
    static browserLanguage() {
      const languages = navigator.languages?.length
        ? navigator.languages
        : [navigator.language];

      for (const language of languages) {
        const resolved = LanguageResolver.languageToken(language);

        if (resolved) {
          return resolved;
        }
      }

      return null;
    }

    /**
     * Maps a locale token to a supported UI language.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static languageToken(value) {
      const text = (value ?? "").trim().toLowerCase().replace(/_/g, "-");

      if (!text) {
        return null;
      }

      if (/(?:zh-hant|zh-tw|zh-hk|zh-mo|繁體|繁体|traditional)/u.test(text)) {
        return UiLanguage.TRADITIONAL_CHINESE;
      }

      if (/(?:zh-hans|zh-cn|zh-sg|\bzh\b|简体|簡體|中文|chinese)/u.test(text)) {
        return UiLanguage.SIMPLIFIED_CHINESE;
      }

      if (/(?:^|[^a-z])en(?:-[a-z]+)?(?:$|[^a-z])|english/u.test(text)) {
        return UiLanguage.ENGLISH;
      }

      return null;
    }

    /**
     * Decodes a cookie value without letting malformed values break discovery.
     *
     * @param {string} value
     * @returns {string}
     */
    static decodeCookieValue(value) {
      try {
        return decodeURIComponent(value);
      } catch (_error) {
        return value;
      }
    }
  }

  /**
   * @typedef {object} I18nRuntimeConfig
   * @property {Record<string, string>} [sourceLabelMessageNames]
   * Message names keyed by closed source kind.
   * @property {Record<string, string>} [watchActionLabelMessageNames]
   * Message names keyed by closed watch action kind.
   * @property {string} [shareActionKind] Closed watch action kind for share.
   */

  /**
   * @typedef {object} I18nMessageRecord
   * @property {string} message Localized message text.
   * @property {Record<string, { content?: string }>} [placeholders]
   */

  /**
   * Stable i18n helpers loaded before the main content-script runtime.
   *
   * The main runtime treats this namespace as required startup state so a
   * manifest ordering error fails visibly during development.
   */
  window.__bibililiI18n = Object.freeze({
    DEFAULT_UI_LANGUAGE,
    LanguageResolver,
    UiLanguage,
    UiMessage,
    UiStrings
  });
})();
