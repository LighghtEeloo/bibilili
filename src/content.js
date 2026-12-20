(() => {
  "use strict";

  const { DomProbe } = window.__bibililiDom;
  const { UiControl, PopupPanel } = window.__bibililiControls;
  const { CacheJobState, CacheTarget } = window.__bibililiCacheClient;
  const { CACHE_POPUP_ID, CacheController, CachePopupView } = window.__bibililiCache;
  const { CachePanel } = window.__bibililiCachePanel;
  const { SettingsView } = window.__bibililiSettings;
  const { OperationHistory, OperationKind } = window.__bibililiOperationHistory;
  const { RuntimePerformance, PerformanceCounter, PerformanceWork, ReconcileCause, DiscoveryStep, DiscoveryProfile } =
    window.__bibililiPerformance;
  const { PerformanceMonitor } = window.__bibililiPerformanceMonitor;
  const { FavoritesView } = window.__bibililiFavorites;
  const { SITE_SEARCH_KIND, SiteSearchAdapter, SiteSearchOutcome, WbiSigner } =
    window.__bibililiSearch;
  const { MovedPageNodeStore, SourceRootMarker } =
    window.__bibililiLayoutState;
  const { BILIBILI_WEB_ORIGIN, BilibiliRoute } = window.__bibililiRoute;
  const { DEFAULT_UI_LANGUAGE, LanguageResolver, UiMessage, UiStrings } =
    window.__bibililiI18n;
  const {
    BILIBILI_DARK_PAGE_ATTR,
    BILIBILI_LEGACY_DARK_COMMON_ATTR,
    BROWSER_DARK_SCHEME_QUERY,
    BilibiliThemeSync
  } = window.__bibililiTheme;
  const { ReconcilePriority, ReconcileScheduler } =
    window.__bibililiScheduler;
  const { NativeVideoNavigation } = window.__bibililiNavigation;
  const {
    ActivationPreference,
    CardNavigationOriginStore,
    CommentPaneWidthPreference,
    FavoriteFolderPreference,
    SourceRoute,
    SourceRouteStateStore,
    SettingsPreference,
    RailOpening,
    configure: configureStorageState
  } = window.__bibililiStorageState;

  const OWNED_ROOT_ID = "bibilili-layout-root";
  const FLOATING_TOGGLE_ROOT_ID = "bibilili-toggle-root";
  const LOADING_COVER_ID = "bibilili-loading-cover";
  const LIST_RAIL_ID = "bibilili-list-rail";
  const SHARE_POPOVER_ID = "bibilili-share-options";
  const SHARE_POPOVER_CLOSE_DELAY_MS = 160;
  const BROWSE_PANEL_ID = "bibilili-browse-panel";
  const BROWSE_SEARCH_INPUT_ID = "bibilili-browse-search-input";
  const BROWSE_GRID_ID = "bibilili-browse-grid";
  const BROWSE_HEADER_ROW_HEIGHT = 46;
  const BROWSE_EMPTY_ROW_HEIGHT = 240;
  const BROWSE_TAIL_ROW_HEIGHT = 56;
  const BROWSE_SCAN_DEBOUNCE_MS = 250;
  const BROWSE_SCAN_WAIT_MS = 5000;
  const BROWSE_SCAN_MAX_STEPS = 500;
  const BROWSE_CARD_MIN_WIDTH = 220;
  const BROWSE_CARD_THUMB_RATIO = 9 / 16;
  const BROWSE_CARD_TEXT_HEIGHT = 72;
  const BROWSE_CARD_WIDTH_FALLBACK = BROWSE_CARD_MIN_WIDTH;
  const BROWSE_CARD_HEIGHT_FALLBACK =
    Math.round(BROWSE_CARD_MIN_WIDTH * BROWSE_CARD_THUMB_RATIO) + BROWSE_CARD_TEXT_HEIGHT;
  const BROWSE_CARD_GAP_FALLBACK = 12;
  /** Uploader menus with at least this many uploaders show a lookup field. */
  const BROWSE_FACET_LOOKUP_MIN = 8;
  const BROWSE_FACET_MENU_GAP = 6;
  const BROWSE_FACET_MENU_INSET = 12;
  const BROWSE_FACET_MENU_MIN_HEIGHT = 160;
  const BROWSE_FACET_MENU_MAX_HEIGHT = 360;
  const SOURCE_ROOT_ATTR = "data-bibilili-source-kind";
  const NATIVE_OVERLAY_ATTR = "data-bibilili-native-overlay";
  const NATIVE_OVERLAY_POSITION_ATTR =
    "data-bibilili-native-overlay-positioned";
  const HTML_MOUNTED_CLASS = "bibilili-mounted";
  const LOADING_COVER_TIMEOUT_MS = 5000;
  const LOADING_FADE_MS = 240;
  const PLAYER_RECOVERY_TIMEOUT_MS = 5000;
  const VIDEO_LOADING_CHECK_INTERVAL_MS = 100;
  const VIDEO_LOADING_FAST_CHECK_TIMEOUT_MS = 10000;
  const VIDEO_LOADING_CLASS = "bibilili-video-loading";
  const VIDEO_LOADING_PAUSED_CLASS = "bibilili-video-loading-paused";
  const PLAYER_MEDIA_SELECTOR = "video, bwp-video";
  const PLAYER_LOAD_EVENTS = ["loadstart", "loadeddata", "canplay", "error"];
  const LOGO_ASSET_PATH = "assets/bibilili-logo-white.svg";
  const VIDEO_POD_SELECTOR = ".video-pod";
  const PAGE_LAZY_PRIME_DELAY_MS = 650;
  const URL_POLL_INTERVAL_MS = 500;
  const MAX_ITEMS_PER_SOURCE = 80;
  const ACCOUNT_FAVORITES_PAGE_SIZE = 20;
  const FAVORITE_CUSTOM_FOLDER_FLAG = 2;
  const FAVORITE_ARCHIVE_TYPE = 2;
  const FAVORITE_UNAVAILABLE_FLAG = 1;
  const FAVORITE_DOUBLE_CLICK_DELAY_MS = 500;
  const ACCOUNT_HISTORY_PAGE_SIZE = 30;
  const ACCOUNT_WATCH_LATER_INITIAL_SIZE = 80;
  const ACCOUNT_MORE_BATCH_SIZE = 30;
  const MAX_CONCURRENT_VIDEO_PREVIEW_FETCHES = 4;
  const RAIL_WINDOW_BUFFER = 3;
  /** Number of trailing cards that may remain before continuation starts. */
  const RAIL_PREFETCH_CARDS = 2;
  const RAIL_WHEEL_LINE_PX = 16;
  /** Matches --bibilili-rail-slide-duration for the deferred rail release. */
  const RAIL_SLIDE_MS = 250;
  const SOURCE_TAIL_CLASS = "bibilili-source-tail";
  const SOURCE_TAIL_SELECTOR = ".bibilili-source-tail";
  const SOURCE_TAIL_SKELETON_CLASS = "bibilili-source-tail-skeleton";
  const SOURCE_TAIL_SKELETON_SELECTOR = ".bibilili-source-tail-skeleton";
  const SOURCE_MORE_BUTTON_CLASS = "bibilili-source-more-button";
  const SOURCE_MORE_SELECTOR = ".bibilili-source-more-button";
  /** Closed visual states for the account-source continuation tail. */
  const SourceTailState = Object.freeze({
    READY: "ready", LOADING: "loading", ERROR: "error"
  });
  const COMMENT_PANE_WIDTH_PROPERTY = "--bibilili-comment-pane-width";
  const COMMENT_PANE_MIN_WIDTH = 240;
  const COMMENT_PANE_MAX_WIDTH = 640;
  const COMMENT_PANE_MAX_STAGE_RATIO = 0.5;
  const COMMENT_PANE_KEYBOARD_STEP = 24;
  const COMMENT_PANE_RESIZING_CLASS = "bibilili-is-resizing-comment-pane";
  const HAS_VIDEO_HEADER_CLASS = "bibilili-has-video-header";
  const LAZY_SETTLING_RECONCILE_DELAYS_MS = Object.freeze([
    400,
    1200,
    2600,
    5000
  ]);
  const ACCOUNT_NAV_URL = "https://api.bilibili.com/x/web-interface/nav";
  const FAVORITE_FOLDERS_URL = "https://api.bilibili.com/x/v3/fav/folder/created/list-all";
  const FAVORITES_SOURCE_URL = "https://api.bilibili.com/x/v3/fav/resource/list";
  const FAVORITE_ADD_URL = "https://api.bilibili.com/x/v3/fav/resource/deal";
  const FAVORITE_STATUS_URL = "https://api.bilibili.com/x/v2/fav/video/favoured";
  const HISTORY_SOURCE_URL =
    `https://api.bilibili.com/x/web-interface/history/cursor?type=archive&ps=${ACCOUNT_HISTORY_PAGE_SIZE}`;
  const WATCH_LATER_SOURCE_URL = "https://api.bilibili.com/x/v2/history/toview";
  const WATCH_LATER_ADD_URL =
    "https://api.bilibili.com/x/v2/history/toview/add";
  const WATCH_LATER_DELETE_URL =
    "https://api.bilibili.com/x/v2/history/toview/del";
  const VIDEO_INFO_SOURCE_URL =
    "https://api.bilibili.com/x/web-interface/view";
  const BILIBILI_CSRF_COOKIE_NAME = "bili_jct";
  const SVG_NS = "http://www.w3.org/2000/svg";

  const PLAYER_SELECTORS = [
    "#bilibili-player",
    "#playerWrap",
    ".player-wrap",
    ".bpx-player-container",
    ".bpx-player-primary-area",
    "[class*='player-wrap']"
  ];

  const COMMENT_SELECTORS = [
    "#comment",
    "#commentapp",
    "#bili-comments",
    "bili-comments",
    ".comment",
    ".bili-comment",
    ".comment-container",
    ".reply-warp",
    ".reply-box",
    ".comment-m",
    "[class*='comment-container']",
    "[class*='reply-warp']"
  ];

  const COMMENT_PRIME_SELECTORS = [
    "#comment",
    "#commentapp",
    "#bili-comments",
    "bili-comments",
    ".comment"
  ];

  const COMMENT_USABLE_CONTENT_SELECTOR = [
    "textarea",
    "[contenteditable='true']",
    "button",
    "[role='button']",
    ".reply-list",
    ".reply-item",
    ".comment-list",
    ".comment-item",
    ".bili-comment-list",
    ".bili-comment-card",
    "[class*='reply-item']",
    "[class*='reply-content']",
    "[class*='comment-item']",
    "[class*='comment-list']",
    "[class*='comment-card']",
    "[class*='comment-renderer']",
    "[class*='CommentItem']",
    "[class*='CommentList']",
    "[class*='empty']",
    "[class*='Empty']"
  ].join(",");

  const COMMENT_RENDERED_SURFACE_SELECTOR = [
    "#bili-comments",
    "bili-comments",
    ".bili-comment",
    ".comment-container",
    ".reply-warp",
    ".reply-box",
    ".comment-m",
    "[class*='comment-container']",
    "[class*='reply-warp']",
    "[class*='Comment']",
    "[class*='comment']"
  ].join(",");

  const COMMENT_USABLE_TEXT_PATTERN =
    /(?:暂无评论|还没有评论|no comments|全部评论|评论区|发表评论|发一条友善的评论|reply|sort by)/i;
  const COMMENT_MIN_USABLE_TEXT_LENGTH = 12;
  const COMMENT_MIN_RENDERED_SURFACE_HEIGHT = 120;

  const WATCH_TITLE_SELECTORS = [
    "#viewbox_report h1",
    ".video-info-title",
    ".video-title",
    "h1.video-title",
    ".left-container h1",
    "h1[title]"
  ];

  const VIDEO_DESCRIPTION_SELECTORS = [
    "#v_desc",
    ".video-desc-container",
    ".video-desc",
    ".video-info-detail-list .item-desc",
    "[class*='video-desc']",
    "[class*='VideoDesc']",
    "#v_desc .desc-info",
    "#v_desc .desc-info-text",
    ".video-desc-container .basic-desc-info",
    ".video-desc-container .desc-info",
    ".video-desc .desc-info"
  ];
  const VIDEO_DESCRIPTION_CONTROL_TEXT_PATTERN =
    /^(?:展开更多|收起|展开|更多|show\s*more|show\s*less|more|less)$/iu;
  const VIDEO_DESCRIPTION_MAX_LENGTH = 4000;
  const VIDEO_TAGS_SELECTORS = [
    "#v_tag",
    ".video-tag-container",
    ".tag-panel",
    ".video-tags",
    ".tag-container",
    "[class*='video-tag']",
    "[class*='VideoTag']"
  ];
  /**
   * Note: Newer Bilibili watch pages nest the description and tag modules
   * inside the right-column list container, so named module roots are trusted
   * wherever they render; broad probes stay bounded by source-root exclusion.
   */
  const VIDEO_DESCRIPTION_ROOT_SELECTOR = [
    "#v_desc",
    ".video-desc-container",
    ".video-desc"
  ].join(",");
  const VIDEO_TAGS_ROOT_SELECTOR = ["#v_tag", ".video-tag-container"].join(",");
  const VIDEO_TAG_LINK_SELECTOR = [
    "a.tag-link[href]",
    "a[href*='from_source=video_tag']",
    "a[href*='search.bilibili.com/all?keyword=']"
  ].join(",");
  const VIDEO_TAG_MAX_COUNT = 32;
  const VIDEO_PUBLISH_DATE_SELECTORS = [
    "[class*='pubdate']",
    "[class*='Pubdate']",
    ".video-data",
    "[class*='video-data']",
    ".video-info-detail",
    ".video-info-detail-list .item"
  ];
  const VIDEO_PUBLISH_DATE_ROOT_SELECTOR =
    "[class*='pubdate'],[class*='Pubdate']";
  /**
   * Note: Recommendation cards expose month-day timestamps, so a full
   * year-month-day prefix identifies the current video's publish time.
   */
  const VIDEO_PUBLISH_DATE_TEXT_PATTERN =
    /\d{4}-\d{2}-\d{2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?/u;

  const VIDEO_LINK_SELECTOR = "a[href]";

  const VIDEO_TARGET_DATA_SELECTOR = [
    "[data-bvid]",
    "[data-bv-id]",
    "[data-bv]",
    "[data-aid]",
    "[data-avid]",
    "[data-url]",
    "[data-href]",
    "[data-link]",
    "[data-arcurl]",
    "[data-key]"
  ].join(",");

  const VIDEO_POD_ITEM_CLASS_SELECTOR = [
    ".video-pod__item",
    "[class*='video-pod__item']",
    ".video-pod-item",
    "[class*='video-pod-item']",
    ".pod-item",
    "[class*='pod-item']",
    ".simple-base-item",
    "[class*='simple-base-item']",
    ".normal-base-item",
    "[class*='normal-base-item']",
    ".page-item",
    "[class*='page-item']",
    ".singlep-list-item-inner",
    ".multip-list-item"
  ].join(",");

  const VIDEO_POD_ITEM_SELECTOR = [
    VIDEO_POD_ITEM_CLASS_SELECTOR,
    "li"
  ].join(",");

  const VIDEO_POD_ARCHIVE_ITEM_SELECTOR = [
    ".video-pod__item",
    "[class*='video-pod__item']",
    ".video-pod-item",
    "[class*='video-pod-item']",
    ".pod-item",
    "[class*='pod-item']"
  ].join(",");

  const VIDEO_PART_ITEM_SELECTOR = [
    ".page-item",
    "[class*='page-item']",
    ".singlep-list-item-inner",
    ".multip-list-item"
  ].join(",");

  const VIDEO_POD_MULTIPART_LIST_SELECTOR = ".video-pod__list.multip";

  const CURRENT_SOURCE_ITEM_ATTR_SELECTOR = [
    "[aria-current='page']",
    "[aria-current='true']",
    "[aria-selected='true']",
    "[data-current='true']",
    "[data-active='true']",
    "[data-selected='true']"
  ].join(",");

  const VIDEO_URL_DATA_ATTRS = [
    "data-url",
    "data-href",
    "data-link",
    "data-arcurl"
  ];
  const BVID_DATA_ATTRS = ["data-bvid", "data-bv-id", "data-bv", "data-key"];
  const AID_DATA_ATTRS = ["data-aid", "data-avid"];
  const PAGE_DATA_ATTRS = ["data-page", "data-p", "data-part"];
  const THUMBNAIL_IMAGE_URL_ATTRS = Object.freeze([
    "data-cover",
    "data-lazyload-src",
    "data-src",
    "data-original",
    "data-lazy-src",
    "src"
  ]);
  const THUMBNAIL_IMAGE_SRCSET_ATTRS = Object.freeze(["srcset"]);
  const THUMBNAIL_ATTRIBUTE_SELECTOR = [
    "img",
    ...THUMBNAIL_IMAGE_URL_ATTRS.map((attribute) => `[${attribute}]`),
    ...THUMBNAIL_IMAGE_SRCSET_ATTRS.map((attribute) => `[${attribute}]`)
  ].join(",");
  const THUMBNAIL_BACKGROUND_SELECTOR = [
    "[style*='background']",
    "[class*='Cover']",
    "[class*='Image']",
    "[class*='Pic']",
    "[class*='Poster']",
    "[class*='Thumb']",
    "[class*='cover']",
    "[class*='image']",
    "[class*='pic']",
    "[class*='poster']",
    "[class*='thumb']"
  ].join(",");
  const THUMBNAIL_PLACEHOLDER_NAME_PATTERN =
    /(?:^|[._-])(?:blank|default(?:[._-]?(?:cover|image|pic))?|empty|gray|grey|lazyload|loading|no[._-]?(?:cover|image|pic)|placeholder|spacer|transparent)(?:[._-]|$)/i;

  const LAZY_MUTATION_ATTRIBUTE_FILTER = Object.freeze([
    "id",
    "class",
    "lang",
    BILIBILI_DARK_PAGE_ATTR,
    BILIBILI_LEGACY_DARK_COMMON_ATTR,
    "data-theme",
    "data-color-mode",
    "data-prefers-color-scheme",
    "data-dark",
    "data-locale",
    "data-language",
    "data-lang",
    "data-i18n-locale",
    "style",
    "href",
    "src",
    "srcset",
    "data-src",
    "data-original",
    "data-lazy-src",
    "data-lazyload-src",
    "data-cover",
    "data-url",
    "data-href",
    "data-link",
    "data-arcurl",
    "data-key",
    "data-bvid",
    "data-bv-id",
    "data-bv",
    "data-aid",
    "data-avid",
    "data-page",
    "data-p",
    "data-part",
    "title",
    "alt",
    "aria-label",
    "aria-current",
    "aria-selected",
    "aria-valuenow",
    "data-current",
    "data-active",
    "data-selected"
  ]);

  const TITLE_SELECTORS = [
    ".title-txt",
    ".title",
    ".info-title",
    ".video-title",
    ".bili-video-card__info--tit",
    ".bili-video-card__info--title",
    "[class*='title']",
    "[class*='Title']"
  ];

  const CARD_SELECTORS = [
    ".video-page-card-small",
    ".bili-video-card",
    ".video-card",
    ".card-box",
    ".video-episode-card",
    "[class*='video-card']",
    "[class*='VideoCard']",
    "[class*='card']",
    "[class*='item']",
    "li"
  ];

  const SOURCE_BOUNDARY_SELECTOR = [
    "#multi_page",
    "#reco_list",
    ".anthology-list",
    ".base-video-sections",
    ".player-auxiliary-playlist",
    ".player-auxiliary-playlist-list",
    ".playlist-container",
    ".video-queue",
    ".recommend-list",
    ".recommend-list-v1",
    ".recommend-video-card-list",
    VIDEO_POD_SELECTOR,
    ".video-sections",
    ".video-sections-content-list",
    ".watch-later-list",
    ".watchlater-list"
  ].join(",");

  const SOURCE_HEADING_SELECTOR = [
    "h1", "h2", "h3", "h4", "h5", "h6", "[role='heading']",
    ".title", ".head", ".header"
  ].join(",");

  const SOURCE_HEADING_ITEM_SELECTOR = [
    "a", ...CARD_SELECTORS, VIDEO_POD_ITEM_SELECTOR, VIDEO_TARGET_DATA_SELECTOR
  ].join(",");

  const SIDEBAR_BOUNDARY_SELECTOR = [
    ".right-container",
    "#right-container",
    "aside",
    "[class*='right-container']",
    "[class*='sidebar']"
  ].join(",");

  const PAGE_LAZY_PRIME_TARGET_SELECTORS = Object.freeze([
    ...COMMENT_PRIME_SELECTORS,
    SOURCE_BOUNDARY_SELECTOR,
    SIDEBAR_BOUNDARY_SELECTOR
  ]);

  const METADATA_SELECTORS = {
    author: [
      ".up-name",
      ".author",
      ".name",
      "[class*='author']",
      "[class*='up-name']"
    ],
    viewCount: [
      ".play",
      ".view",
      ".views",
      "[class*='view']",
      "[class*='play']"
    ],
    duration: [
      ".duration",
      ".length",
      ".time",
      "[class*='duration']",
      "[class*='length']",
      "[class*='time']"
    ]
  };

  const WATCH_ACTION_CONTEXT_SELECTOR = [
    "#arc_toolbar_report",
    ".video-toolbar",
    ".video-toolbar-left",
    ".video-toolbar-left-main",
    ".toolbar-left",
    ".ops",
    "[class*='video-toolbar']",
    "[class*='toolbar-left']"
  ].join(",");

  const WATCH_ACTION_TRIGGER_SELECTOR = [
    "button",
    "a[href]",
    "[role='button']",
    ".video-toolbar-left-item",
    ".video-toolbar-left-item-wrap",
    ".video-toolbar-item",
    ".video-like",
    ".video-coin",
    ".video-fav",
    ".video-favorite",
    ".video-share",
    ".video-watch-later",
    ".video-watchlater",
    ".watch-later",
    ".watchlater"
  ].join(",");

  const WATCH_ACTION_ACTIVE_SELECTOR = [
    "[aria-pressed='true']",
    "[aria-selected='true']",
    "[data-selected='true']",
    "[data-active='true']",
    ".on",
    ".active",
    ".is-active",
    ".selected"
  ].join(",");

  const WATCH_ACTION_COUNT_TEXT_LIMIT = 18;
  const WATCH_LATER_DELETE_LOCAL_ICON_KEY =
    "bibilili-local-watch-later-delete-icon";
  const UPLOADER_PROFILE_LINK_SELECTOR = "a[href*='space.bilibili.com']";
  const UPLOADER_PROFILE_HOME_PATH_PATTERN = /^\/\d+\/?$/u;
  const UPLOADER_META_TEXT_LIMIT = 64;
  /**
   * Global header surfaces that never contain current-video uploader data.
   *
   * Note: Logged-in Bilibili headers link the viewer's own space pages
   * (avatar, favorites, history), so header nodes cannot become uploader
   * candidates. Roots mirror the account-control header probes.
   */
  const HEADER_SURFACE_SELECTOR = [
    "#i_cecream",
    "#biliMainHeader",
    ".bili-header",
    ".international-header",
    ".mini-header"
  ].join(",");
  /**
   * Static uploader discovery configuration.
   *
   * Note: Bilibili has moved the current-video uploader panel between several
   * watch-page generations and now nests it inside the right-column list
   * container. Named panel roots are trusted wherever they render; broad
   * class-name probes stay bounded by source-root exclusion so
   * recommendation-card authors do not become page metadata.
   */
  const UPLOADER_CONTEXT_ROOT_SELECTORS = [
    "#v_upinfo",
    ".up-panel-container",
    ".up-info-container",
    ".up-info",
    ".up-info--left",
    ".video-owner",
    ".owner-card",
    ".uploader"
  ];
  const UPLOADER_CONTEXT_FALLBACK_SELECTORS = [
    "[class*='up-panel']",
    "[class*='up_info']",
    "[class*='up-info']",
    "[class*='UpInfo']",
    "[class*='upInfo']"
  ];
  const UPLOADER_CONTEXT_ROOT_SELECTOR =
    UPLOADER_CONTEXT_ROOT_SELECTORS.join(",");
  const UPLOADER_CONTEXT_FALLBACK_SELECTOR =
    UPLOADER_CONTEXT_FALLBACK_SELECTORS.join(",");
  const UPLOADER_CONTEXT_SELECTOR = [
    UPLOADER_CONTEXT_ROOT_SELECTOR,
    UPLOADER_CONTEXT_FALLBACK_SELECTOR
  ].join(",");
  const UPLOADER_NAME_SELECTORS = [
    ".up-name",
    ".up-name__text",
    ".up-info__name",
    ".username",
    ".user-name",
    ".name",
    "[class*='up-name']",
    "[class*='upName']",
    "[class*='UpName']",
    "[class*='user-name']",
    "[class*='UserName']",
    UPLOADER_PROFILE_LINK_SELECTOR
  ];
  const UPLOADER_META_SELECTORS = [
    ".up-description",
    ".up-info__desc",
    ".up-info__subtitle",
    ".up-info__fans",
    ".desc",
    ".subtitle",
    ".fans",
    "[class*='desc']",
    "[class*='Desc']",
    "[class*='subtitle']",
    "[class*='Subtitle']",
    "[class*='fans']",
    "[class*='Fans']"
  ];
  const UPLOADER_AVATAR_SELECTORS = [
    ".up-avatar img",
    ".up-face img",
    ".avatar img",
    ".bili-avatar-img",
    "img[class*='avatar']",
    "picture img",
    "img"
  ];
  const WATCH_ACTION_CLONE_REMOVED_ATTRIBUTES = new Set([
    "id",
    "tabindex",
    "role",
    "href",
    "target",
    "rel",
    "download",
    "type",
    "name",
    "value",
    "form",
    "formaction",
    "formenctype",
    "formmethod",
    "formnovalidate",
    "formtarget",
    "for"
  ]);
  const WATCH_ACTION_CLONE_INTERACTIVE_TAGS = new Set([
    "a",
    "button",
    "input",
    "label",
    "option",
    "select",
    "textarea"
  ]);

  /**
   * Static account-control and comment-composer discovery configuration.
   *
   * Note: Bilibili has multiple header and comment generations. These probes
   * stay scoped to native header roots and comment composer roots so ordinary
   * commenter avatars remain under page ownership.
   */
  const ACCOUNT_CONTROL_SELECTORS = [
    "#i_cecream .right-entry .header-avatar-wrap",
    "#i_cecream [class*='BiliHeader'] .header-avatar-wrap",
    ".bili-header .right-entry .header-avatar-wrap",
    ".international-header .header-avatar-wrap",
    ".mini-header .header-avatar-wrap",
    ".right-entry .header-avatar-wrap"
  ];
  const ACCOUNT_POPOVER_SELECTOR = [
    ".v-popover",
    ".avatar-panel-popover",
    "[class*='avatar-panel']",
    "[class*='AvatarPanel']"
  ].join(",");
  const COMMENT_COMPOSER_SELECTOR = [
    ".reply-box-wrap",
    ".reply-box",
    ".comment-send",
    ".comment-send-container",
    ".bili-comment-send",
    ".bili-comment-box",
    "[class*='reply-box']",
    "[class*='ReplyBox']",
    "[class*='comment-send']",
    "[class*='CommentSend']",
    "[class*='comment-box']",
    "[class*='CommentBox']"
  ].join(",");
  const COMMENT_COMPOSER_NON_AVATAR_SELECTOR = [
    "textarea",
    "[contenteditable='true']",
    "button",
    "[role='button']"
  ].join(",");
  const COMMENT_PROFILE_LINK_SELECTOR = "a[href*='space.bilibili.com']";
  const COMMENT_ROW_SELECTOR = [
    ".reply-item",
    ".comment-item",
    ".bili-comment-card",
    "[class*='reply-item']",
    "[class*='ReplyItem']",
    "[class*='comment-item']",
    "[class*='CommentItem']",
    "[class*='comment-card']",
    "[class*='CommentCard']"
  ].join(",");
  const FAVORITE_DIALOG_CONTENT_SELECTOR = [
    ".collection-m-exp",
    ".collection-m",
    "[class*='collection-m']",
    "[class*='Collection']"
  ].join(",");
  const COIN_DIALOG_CONTENT_SELECTOR = [
    ".coin-operated-m-exp",
    ".coin-operated-m",
    ".coin-dialog-mask",
    "[class*='coin-operated']"
  ].join(",");
  const WATCH_ACTION_DIALOG_ROOT_SELECTOR = [
    ".bili-dialog-m",
    ".coin-dialog-mask"
  ].join(",");
  const COMMENT_IMAGE_PREVIEW_SELECTOR = [
    ".pswp",
    ".pswp__scroll-wrap",
    ".pswp__container",
    ".pswp__item",
    "img.pswp__img",
    ".bili-comment-image-preview",
    ".bili-comment-img-preview",
    ".bili-comment-picture-preview",
    ".reply-image-preview",
    ".reply-img-preview",
    ".reply-picture-preview",
    "[class*='comment'][class*='image'][class*='preview']",
    "[class*='comment'][class*='Image'][class*='Preview']",
    "[class*='reply'][class*='image'][class*='preview']",
    "[class*='reply'][class*='Image'][class*='Preview']",
    "[class*='preview'][class*='image']",
    "[class*='Preview'][class*='Image']",
    "[class*='picture'][class*='preview']",
    "[class*='Picture'][class*='Preview']",
    "[class*='album'][class*='preview']",
    "[class*='Album'][class*='Preview']",
    "[class*='image'][class*='viewer']",
    "[class*='Image'][class*='Viewer']",
    ".bili-dialog-m",
    ".bili-dialog-bomb",
    "[class*='modal']",
    "[class*='Modal']"
  ].join(",");
  const COMMENT_IMAGE_PREVIEW_URL_PATTERN = /\/bfs\/(?:new_dyn|reply)\//u;
  const NATIVE_OVERLAY_SETTLE_DELAYS_MS = Object.freeze([80, 240, 600]);
  const COMMENT_ACCOUNT_AVATAR_FALLBACK_WIDTH = 92;
  const COMMENT_ACCOUNT_AVATAR_FALLBACK_HEIGHT = 128;

  /**
   * Closed source kinds used by discovery, state, rendering, and DOM markers.
   */
  const SourceKind = Object.freeze({
    PARTS: "parts",
    COLLECTION: "collection",
    RECOMMENDATIONS: "recommendations",
    FAVORITES: "favorites",
    WATCH_LATER: "watch_later",
    HISTORY: "history"
  });

  /**
   * Closed card actions that mutate the account watch-later list.
   */
  const WatchLaterCardAction = Object.freeze({
    ADD: "add",
    DELETE: "delete"
  });

  /**
   * Closed watch action kinds rendered by the bottom dock.
   */
  const WatchActionKind = Object.freeze({
    LIKE: "like",
    COIN: "coin",
    FAVORITE: "favorite",
    SHARE: "share",
    WATCH_LATER: "watch_later",
    CACHE: "cache"
  });

  const SOURCE_LABEL_MESSAGE_NAMES = Object.freeze({
    [SourceKind.PARTS]: "sourcePartsLabel",
    [SourceKind.COLLECTION]: "sourceCollectionLabel",
    [SourceKind.RECOMMENDATIONS]: "sourceRecommendationsLabel",
    [SourceKind.FAVORITES]: "sourceFavoritesLabel",
    [SourceKind.WATCH_LATER]: "sourceWatchLaterLabel",
    [SourceKind.HISTORY]: "sourceHistoryLabel",
    // Site search results name their continuation controls like a source.
    [SITE_SEARCH_KIND]: "browseSiteScopeLabel"
  });

  const WATCH_ACTION_LABEL_MESSAGE_NAMES = Object.freeze({
    [WatchActionKind.LIKE]: UiMessage.WATCH_ACTION_LIKE_LABEL,
    [WatchActionKind.COIN]: UiMessage.WATCH_ACTION_COIN_LABEL,
    [WatchActionKind.FAVORITE]: UiMessage.WATCH_ACTION_FAVORITE_LABEL,
    [WatchActionKind.SHARE]: UiMessage.WATCH_ACTION_SHARE_LABEL,
    [WatchActionKind.WATCH_LATER]: UiMessage.WATCH_LATER_ADD_LABEL,
    [WatchActionKind.CACHE]: UiMessage.WATCH_ACTION_CACHE_LABEL
  });

  UiStrings.configure({
    sourceLabelMessageNames: SOURCE_LABEL_MESSAGE_NAMES,
    watchActionLabelMessageNames: WATCH_ACTION_LABEL_MESSAGE_NAMES,
    shareActionKind: WatchActionKind.SHARE
  });

  /**
   * Closed comment pane states used by discovery and layout reconciliation.
   */
  const CommentPaneState = Object.freeze({
    LOADED: "loaded",
    RETRY: "retry"
  });

  const SOURCE_ORDER = Object.freeze([
    SourceKind.PARTS,
    SourceKind.COLLECTION,
    SourceKind.RECOMMENDATIONS,
    SourceKind.FAVORITES,
    SourceKind.WATCH_LATER,
    SourceKind.HISTORY
  ]);

  const ACCOUNT_SOURCE_ORDER = Object.freeze([
    SourceKind.FAVORITES,
    SourceKind.WATCH_LATER,
    SourceKind.HISTORY
  ]);

  /**
   * Closed loading states for account-source pagination controls.
   */
  const AccountSourceStatus = Object.freeze({
    READY: "ready",
    LOADING: "loading",
    ERROR: "error",
    SIGNED_OUT: "signed_out"
  });

  /**
   * Closed whole-video watch states read from account progress records. A
   * multipart archive is finished only when its last part is finished.
   */
  const WatchState = Object.freeze({
    UNWATCHED: "unwatched",
    PARTIAL: "partial",
    FINISHED: "finished"
  });

  /**
   * Closed browse panel scopes. Source scope searches the selected source;
   * site scope searches Bilibili's video catalog.
   */
  const BrowseScope = Object.freeze({
    SOURCE: "source",
    SITE: "site"
  });

  const BROWSE_SCOPE_ORDER = Object.freeze([BrowseScope.SOURCE, BrowseScope.SITE]);
  const BROWSE_SCOPE_ARROW_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

  /**
   * Closed modes of the browse panel's site scope.
   */
  const SiteMode = Object.freeze({
    IDLE: "idle",
    SEARCH: "search",
    HOME: "home"
  });

  /**
   * Closed browse grid empty states.
   */
  const BrowseEmptyState = Object.freeze({
    NO_MATCHES: "no_matches",
    SITE_PROMPT: "site_prompt",
    SITE_NO_RESULTS: "site_no_results",
    SITE_HOME_EMPTY: "site_home_empty"
  });

  /**
   * Closed browse panel status facet values.
   */
  const BrowseStatusFilter = Object.freeze({
    ALL: "all",
    UNFINISHED: "unfinished",
    FINISHED: "finished"
  });

  /**
   * Closed browse panel duration facet values.
   */
  const BrowseDurationFilter = Object.freeze({
    ALL: "all",
    SHORT: "short",
    MEDIUM: "medium",
    LONG: "long",
    EXTENDED: "extended"
  });

  /**
   * Closed browse panel facets presented as chip menus. Watch status uses
   * toggle chips instead.
   */
  const BrowseFacetKind = Object.freeze({
    DURATION: "duration",
    AUTHOR: "author"
  });

  /**
   * Status values offered as toggle chips. ALL is the unpressed state, so it
   * has no chip of its own.
   */
  const BROWSE_STATUS_CHIPS = Object.freeze([
    BrowseStatusFilter.UNFINISHED,
    BrowseStatusFilter.FINISHED
  ]);

  const BROWSE_STATUS_MESSAGES = Object.freeze({
    [BrowseStatusFilter.UNFINISHED]: UiMessage.BROWSE_FILTER_STATUS_UNFINISHED,
    [BrowseStatusFilter.FINISHED]: UiMessage.BROWSE_FILTER_STATUS_FINISHED
  });

  const BROWSE_DURATION_MESSAGES = Object.freeze({
    [BrowseDurationFilter.ALL]: UiMessage.BROWSE_FILTER_DURATION_ALL,
    [BrowseDurationFilter.SHORT]: UiMessage.BROWSE_FILTER_DURATION_SHORT,
    [BrowseDurationFilter.MEDIUM]: UiMessage.BROWSE_FILTER_DURATION_MEDIUM,
    [BrowseDurationFilter.LONG]: UiMessage.BROWSE_FILTER_DURATION_LONG,
    [BrowseDurationFilter.EXTENDED]: UiMessage.BROWSE_FILTER_DURATION_EXTENDED
  });

  /** Duration bucket bounds in seconds: inclusive minimum, exclusive maximum. */
  const BROWSE_DURATION_BOUNDS = Object.freeze([
    [BrowseDurationFilter.SHORT, 0, 300],
    [BrowseDurationFilter.MEDIUM, 300, 1200],
    [BrowseDurationFilter.LONG, 1200, 3600],
    [BrowseDurationFilter.EXTENDED, 3600, Infinity]
  ]);

  const WATCH_ACTION_ORDER = Object.freeze([
    WatchActionKind.LIKE,
    WatchActionKind.COIN,
    WatchActionKind.FAVORITE,
    WatchActionKind.SHARE,
    WatchActionKind.WATCH_LATER,
    WatchActionKind.CACHE
  ]);

  /** Closed list-tool actions sharing placement preferences with watch actions. */
  const RailActionKind = Object.freeze({
    LOCATE: "locate", START: "start", REFRESH: "refresh", SEARCH: "search"
  });
  const RAIL_ACTION_MESSAGES = Object.freeze({
    [RailActionKind.LOCATE]: UiMessage.RAIL_LOCATE_LABEL,
    [RailActionKind.START]: UiMessage.RAIL_START_LABEL,
    [RailActionKind.REFRESH]: UiMessage.RAIL_REFRESH_LABEL,
    [RailActionKind.SEARCH]: UiMessage.RAIL_SEARCH_LABEL
  });
  const RAIL_ACTION_ORDER = Object.freeze(Object.values(RailActionKind));

  configureStorageState({
    sourceOrder: SOURCE_ORDER,
    favoritesKind: SourceKind.FAVORITES,
    actionDefaults: Object.fromEntries([...WATCH_ACTION_ORDER, ...RAIL_ACTION_ORDER]
      .map((kind) => [kind, true])),
    commentPaneMinWidth: COMMENT_PANE_MIN_WIDTH,
    commentPaneMaxWidth: COMMENT_PANE_MAX_WIDTH
  });

  const WATCH_ACTION_STATEFUL_KINDS = new Set([
    WatchActionKind.LIKE,
    WatchActionKind.COIN,
    WatchActionKind.FAVORITE
  ]);

  /**
   * Static source adapter configuration.
   *
   * Note: Bilibili uses several markup families across old, new, and lazy
   * watch page surfaces. The selectors prefer stable container names first and
   * keep broad class-name probes as fallbacks.
   */
  const SOURCE_DEFINITIONS = Object.freeze([
    {
      kind: SourceKind.PARTS,
      selectors: [
        "#multi_page",
        // Note: Bilibili uses video-pod for both flat and nested part rows.
        VIDEO_POD_SELECTOR
      ],
      pattern: /(?:\u5206P|\u5206\u96c6|\u9009\u96c6|parts?)/i
    },
    {
      kind: SourceKind.COLLECTION,
      selectors: [
        // Note: Bilibili renders collection archives and their parts together.
        VIDEO_POD_SELECTOR,
        ".player-auxiliary-playlist",
        ".player-auxiliary-playlist-list",
        ".player-auxiliary-playlist .playlist-container",
        ".video-queue",
        ".base-video-sections",
        ".video-sections",
        ".video-sections-content-list",
        ".anthology-list",
        "[class*='video-section']",
        "[class*='anthology']"
      ],
      pattern:
        /(?:\u5408\u96c6|\u89c6\u9891\u9009\u96c6|\u961f\u5217|collection|section|anthology|queue|playlist)/i
    },
    {
      kind: SourceKind.WATCH_LATER,
      selectors: [
        ".watch-later-list",
        ".watchlater-list",
        "[class*='watch-later']",
        "[class*='watchlater']",
        "[class*='watch_later']"
      ],
      pattern: /(?:\u7a0d\u540e\u518d\u770b|watch\s*later)/i
    },
    {
      kind: SourceKind.RECOMMENDATIONS,
      selectors: [
        "#reco_list",
        ".recommend-list-v1",
        ".recommend-list",
        ".recommend-video-card-list",
        "[data-loc-id*='related']",
        "[class*='recommend']"
      ],
      pattern:
        /(?:\u63a8\u8350|\u76f8\u5173\u89c6\u9891|related|recommend)/i
    }
  ]);

  /**
   * Static watch-action discovery configuration.
   *
   * Note: Bilibili has used several toolbar generations. The selectors prefer
   * named action classes and use title or accessible-name fallbacks only after
   * checking that the candidate belongs to a watch toolbar context.
   */
  const WATCH_ACTION_DEFINITIONS = Object.freeze([
    {
      kind: WatchActionKind.LIKE,
      selectors: [
        "#arc_toolbar_report .video-like",
        ".video-toolbar .video-like",
        ".video-toolbar-left .video-like",
        ".video-toolbar-left-main .video-like",
        ".ops .like",
        ".video-like",
        "[class*='video-like']",
        "[title*='点赞']",
        "[aria-label*='点赞']",
        "[title*='Like']",
        "[aria-label*='Like']",
        "[title*='like']",
        "[aria-label*='like']"
      ],
      countSelectors: [
        ".video-like-info",
        "[class*='like-info']",
        ".video-toolbar-item-text",
        ".video-toolbar-left-item-text",
        ".toolbar-left-item-text",
        "[class*='count']",
        "span"
      ],
      labelPattern: /(?:点赞|已点赞|取消点赞|like|liked)/iu,
      activePattern: /(?:\bon\b|\bactive\b|\bis-active\b|\bselected\b|\bliked\b|已点赞)/iu
    },
    {
      kind: WatchActionKind.COIN,
      selectors: [
        "#arc_toolbar_report .video-coin",
        ".video-toolbar .video-coin",
        ".video-toolbar-left .video-coin",
        ".video-toolbar-left-main .video-coin",
        ".ops .coin",
        ".video-coin",
        "[class*='video-coin']",
        "[title*='投币']",
        "[aria-label*='投币']",
        "[title*='Coin']",
        "[aria-label*='Coin']",
        "[title*='coin']",
        "[aria-label*='coin']"
      ],
      countSelectors: [
        ".video-coin-info",
        "[class*='coin-info']",
        ".video-toolbar-item-text",
        ".video-toolbar-left-item-text",
        ".toolbar-left-item-text",
        "[class*='count']",
        "span"
      ],
      labelPattern: /(?:投币|已投币|coin|coins?)/iu,
      activePattern: /(?:\bon\b|\bactive\b|\bis-active\b|\bselected\b|已投币)/iu
    },
    {
      kind: WatchActionKind.FAVORITE,
      selectors: [
        "#arc_toolbar_report .video-fav",
        "#arc_toolbar_report .video-favorite",
        ".video-toolbar .video-fav",
        ".video-toolbar .video-favorite",
        ".video-toolbar-left .video-fav",
        ".video-toolbar-left .video-favorite",
        ".video-toolbar-left-main .video-fav",
        ".video-toolbar-left-main .video-favorite",
        ".ops .collect",
        ".video-fav",
        ".video-favorite",
        "[class*='video-fav']",
        "[class*='video-favorite']",
        "[title*='收藏']",
        "[aria-label*='收藏']",
        "[title*='Favorite']",
        "[aria-label*='Favorite']",
        "[title*='Favourite']",
        "[aria-label*='Favourite']",
        "[title*='favorite']",
        "[aria-label*='favorite']"
      ],
      countSelectors: [
        ".video-fav-info",
        ".video-favorite-info",
        "[class*='fav-info']",
        "[class*='favorite-info']",
        ".video-toolbar-item-text",
        ".video-toolbar-left-item-text",
        ".toolbar-left-item-text",
        "[class*='count']",
        "span"
      ],
      labelPattern: /(?:收藏|已收藏|取消收藏|favorite|favourite|favou?rites?|collect(?:ed)?)/iu,
      activePattern: /(?:\bon\b|\bactive\b|\bis-active\b|\bselected\b|\bfavou?rited\b|\bcollected\b|已收藏)/iu
    },
    {
      kind: WatchActionKind.SHARE,
      selectors: [
        "#arc_toolbar_report .video-share",
        ".video-toolbar .video-share",
        ".video-toolbar-left .video-share",
        ".video-toolbar-left-main .video-share",
        ".ops .share",
        ".video-share",
        "[class*='video-share']",
        "[title*='分享']",
        "[aria-label*='分享']",
        "[title*='Share']",
        "[aria-label*='Share']",
        "[title*='share']",
        "[aria-label*='share']"
      ],
      countSelectors: [
        ".video-share-info",
        "[class*='share-info']",
        ".video-toolbar-item-text",
        ".video-toolbar-left-item-text",
        ".toolbar-left-item-text",
        "[class*='count']",
        "span"
      ],
      labelPattern: /(?:分享|share|shared)/iu,
      activePattern: /$^/u
    },
    {
      kind: WatchActionKind.WATCH_LATER,
      selectors: [
        "#arc_toolbar_report .video-watch-later",
        "#arc_toolbar_report .video-watchlater",
        ".video-toolbar .video-watch-later",
        ".video-toolbar .video-watchlater",
        ".video-toolbar-left .video-watch-later",
        ".video-toolbar-left .video-watchlater",
        ".video-toolbar-left-main .video-watch-later",
        ".video-toolbar-left-main .video-watchlater",
        ".ops .watch-later",
        ".ops .watchlater",
        ".video-watch-later",
        ".video-watchlater",
        "[class*='video-watch-later']",
        "[class*='video-watchlater']",
        "[title*='稍后']",
        "[aria-label*='稍后']",
        "[title*='稍後']",
        "[aria-label*='稍後']",
        "[title*='Watch later']",
        "[aria-label*='Watch later']",
        "[title*='watch later']",
        "[aria-label*='watch later']"
      ],
      countSelectors: [
        ".video-watch-later-info",
        ".video-watchlater-info",
        "[class*='watch-later-info']",
        "[class*='watchlater-info']",
        ".video-toolbar-item-text",
        ".video-toolbar-left-item-text",
        ".toolbar-left-item-text",
        "[class*='count']",
        "span"
      ],
      labelPattern: /(?:稍后再看|稍後再看|watch\s*later)/iu,
      activePattern: /(?:\bon\b|\bactive\b|\bis-active\b|\bselected\b|已添加|已加入)/iu
    }
  ]);

  /**
   * Shared loading presentation for startup, comments, counted actions, and operation history.
   * Callers supply text slots and placement; one indicator owns bar markup.
   */
  class LoadingView {
    /**
     * Creates a loading view with optional content before its decorative bar.
     * Status announcements and busy state belong to the containing surface.
     *
     * @param {Document} document
     * @param {{ className?: string, content?: Node[], inline?: boolean }} options
     * @returns {HTMLElement}
     */
    static create(document, { className = "", content = [], inline = false } = {}) {
      const view = document.createElement(inline ? "span" : "div");
      view.className = `bibilili-loading-view ${className}`.trim();
      const indicator = document.createElement("span");
      indicator.className = "bibilili-loading-indicator";
      indicator.setAttribute("aria-hidden", "true");
      view.append(...content, indicator);
      return view;
    }

    /**
     * Shares fade timing between CSS surfaces and startup-cover removal.
     *
     * @param {HTMLElement} surface
     */
    static prepareSurface(surface) {
      surface.style.setProperty("--bibilili-loading-fade-duration", `${LOADING_FADE_MS}ms`);
    }
  }

  /**
   * Covers the viewport until the transformed layout is ready to paint.
   *
   * Note: The cover mounts under the document root because Bilibili can paint
   * before DOMContentLoaded and replace or scroll its body during hydration.
   * Native geometry stays available beneath it. Metadata reads are coalesced
   * per frame and stop with the cover; loading never issues metadata requests.
   */
  class LoadingCover {
    /**
     * @param {Document} document
     * @param {RegionDiscovery} discovery
     * @param {() => string} resolveLanguage Current controller language preference and page signals.
     */
    constructor(document, discovery, resolveLanguage) {
      this.document = document;
      this.discovery = discovery;
      this.resolveLanguage = resolveLanguage;
      this.root = null;
      this.title = null;
      this.uploader = null;
      this.timer = null;
      this.fadeTimer = null;
      this.updateFrame = null;
      this.revealFrame = null;
      this.observer = null;
      this.pageKey = null;
      this.lastTitle = null;
      this.previousTitle = null;
      this.geometry = null;
    }

    /**
     * Covers one page handoff without extending an active page's deadline.
     *
     * @param {string} pageKey
     */
    start(pageKey) {
      if (this.timer !== null && this.pageKey === pageKey) {
        return;
      }

      // Note: Same-document navigation can leave the previous video's title
      // in native markup until hydration catches up with the URL.
      this.previousTitle = this.pageKey && this.pageKey !== pageKey
        ? this.lastTitle : null;
      this.stop();
      this.pageKey = pageKey;
      const origin = CardNavigationOriginStore.read();
      this.geometry = origin?.targetRouteKey === pageKey ? origin.geometry : null;
      this.timer = window.setTimeout(() => this.stop(), LOADING_COVER_TIMEOUT_MS);
      this.observer = new MutationObserver((mutations) => {
        if (mutations.some((mutation) => !DomProbe.isOwned(mutation.target))) {
          this.scheduleUpdate();
        }
      });
      this.observer.observe(this.document, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["content", "title", "lang"]
      });
      this.update();
    }

    /**
     * Creates the cover as soon as the document root exists.
     *
     * @returns {boolean}
     */
    ensure() {
      const documentRoot = this.document.documentElement;
      if (!documentRoot) {
        return false;
      }

      if (!this.root) {
        this.root = this.document.createElement("div");
        this.root.id = LOADING_COVER_ID;
        this.root.setAttribute("role", "status");
        this.root.setAttribute("aria-live", "polite");
        this.root.setAttribute("aria-atomic", "true");
        LoadingView.prepareSurface(this.root);
        const brand = this.document.createElement("div");
        brand.className = "bibilili-loading-brand";
        brand.textContent = "bibilili";
        brand.setAttribute("aria-hidden", "true");
        this.title = this.document.createElement("div");
        this.title.className = "bibilili-loading-title";
        this.uploader = this.document.createElement("div");
        this.uploader.className = "bibilili-loading-uploader";
        const content = LoadingView.create(this.document, {
          className: "bibilili-loading-content",
          content: [brand, this.title, this.uploader]
        });
        if (this.geometry) {
          this.mountShell(content);
        } else {
          this.root.append(content);
        }
      }

      if (this.root.parentElement !== documentRoot) {
        documentRoot.append(this.root);
      }
      return true;
    }

    /**
     * Reserves the previous panes across a document navigation.
     *
     * Only dimensions cross the document boundary; native player and comment
     * trees are created by Bilibili in the destination document.
     *
     * @param {HTMLElement} content Loading status and destination metadata.
     */
    mountShell(content) {
      this.root.className = "bibilili-loading-shell";
      this.root.style.setProperty(
        "--bibilili-loading-comment-width", `${this.geometry.commentWidth}px`
      );
      this.root.style.setProperty(
        "--bibilili-loading-dock-height", `${this.geometry.dockHeight}px`
      );
      this.root.style.setProperty(
        "--bibilili-loading-divider-width", this.geometry.commentWidth > 0 ? "8px" : "0px"
      );
      const player = this.document.createElement("div");
      player.className = "bibilili-loading-player";
      const comments = this.document.createElement("div");
      comments.className = "bibilili-loading-comments";
      const dock = this.document.createElement("div");
      dock.className = "bibilili-loading-dock";
      dock.setAttribute("aria-hidden", "true");
      (this.geometry.commentWidth > 0 ? comments : player).append(content);
      this.root.append(player, comments, dock);
    }

    /** Coalesces native metadata mutations into one update per frame. */
    scheduleUpdate() {
      if (this.updateFrame !== null) {
        return;
      }
      this.updateFrame = window.requestAnimationFrame(() => {
        this.updateFrame = null;
        this.update();
      });
    }

    /** Updates the title and uploader from metadata already in the page. */
    update() {
      if (this.timer === null || this.fadeTimer !== null || !this.ensure()) {
        return;
      }

      const language = this.resolveLanguage();
      const loadingLabel = UiStrings.message(UiMessage.LAYOUT_LOADING_LABEL, language);
      const candidate = this.discovery.findWatchTitle();
      const title = candidate !== this.previousTitle ? candidate : null;
      const uploader = title ? this.discovery.findUploaderInfo()?.name ?? "" : "";
      if (title) {
        this.lastTitle = title;
      }
      this.root.lang = language;
      this.root.setAttribute("aria-label", loadingLabel);
      if (this.title.textContent !== (title || loadingLabel)) {
        this.title.textContent = title || loadingLabel;
      }
      if (this.uploader.textContent !== uploader) {
        this.uploader.textContent = uploader;
      }
    }

    /**
     * Fades after two animation frames if the rendered layout is still ready.
     *
     * @param {() => boolean} isReady Checks mounted nodes and native priming.
     */
    finish(isReady) {
      if (this.timer === null || this.revealFrame !== null || this.fadeTimer !== null) {
        return;
      }

      this.revealFrame = window.requestAnimationFrame(() => {
        this.revealFrame = window.requestAnimationFrame(() => {
          this.revealFrame = null;
          if (!isReady()) {
            return;
          }
          this.update();
          this.stopObserving();
          this.root.dataset.bibililiLoadingState = "leaving";
          this.root.setAttribute("aria-hidden", "true");
          this.fadeTimer = window.setTimeout(() => this.stop(), LOADING_FADE_MS);
        });
      });
    }

    /** Releases metadata observation and its pending frame. */
    stopObserving() {
      this.observer?.disconnect();
      this.observer = null;
      if (this.updateFrame !== null) {
        window.cancelAnimationFrame(this.updateFrame);
      }
      this.updateFrame = null;
    }

    /** Removes the cover immediately and cancels every pending callback. */
    stop() {
      window.clearTimeout(this.timer);
      window.clearTimeout(this.fadeTimer);
      this.timer = null;
      this.fadeTimer = null;
      if (this.revealFrame !== null) {
        window.cancelAnimationFrame(this.revealFrame);
      }
      this.revealFrame = null;
      this.stopObserving();
      this.root?.remove();
      this.root = null;
      this.title = null;
      this.uploader = null;
    }
  }

  /**
   * Covers stale comments and counted watch actions during a video switch.
   * Destination playback and comments must be ready before refreshed data paints.
   * Native media events also cover player recommendations and browser history.
   */
  class VideoLoadingState {
    /**
     * @param {Document} document
     * @param {LayoutRoot} layout
     * @param {NativeVideoNavigation} navigation Reads native comment readiness.
     * @param {() => void} onReady Reconciles metadata and actions before reveal.
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    constructor(document, layout, navigation, onReady, recorder = null) {
      this.performance = recorder;
      this.document = document;
      this.layout = layout;
      this.navigation = navigation;
      this.onReady = onReady;
      this.active = false;
      this.targetRouteKey = null;
      this.readyRouteKey = null;
      this.readyMedia = null;
      this.timer = null;
      this.checkDeadline = 0;
      this.frame = null;
      this.handler = null;
    }

    /** Observes native media loading without changing playback behavior. */
    start() {
      if (this.handler) return;
      this.handler = (event) => this.handleMediaEvent(event);
      for (const name of PLAYER_LOAD_EVENTS) {
        // Note: Native media load events do not bubble through the moved player.
        this.document.addEventListener(name, this.handler, true);
      }
    }

    /**
     * Starts immediately on a card click, before Bilibili changes the URL or media.
     *
     * @param {string | null} [targetRouteKey]
     */
    begin(targetRouteKey = null) {
      if (!this.layout.root?.isConnected || !this.layout.commentPane) return;
      this.cancel();
      this.active = true;
      this.targetRouteKey = targetRouteKey;
      this.readyRouteKey = null;
      this.readyMedia = null;
      this.layout.setVideoLoading(true);
      this.startChecks();
    }

    /**
     * Observes only the mounted player's new media, not ordinary buffering.
     *
     * @param {Event} event
     */
    handleMediaEvent(event) {
      const media = event.target;
      if (!media?.matches?.(PLAYER_MEDIA_SELECTOR) || !this.layout.playerNode?.contains(media)) return;
      if (event.type === "loadstart") {
        if (!this.active) this.begin();
        else this.startChecks();
        this.readyMedia = null;
        this.readyRouteKey = null;
        this.cancelReveal();
      } else {
        this.readyMedia = media;
        this.readyRouteKey = SourceAdapter.currentWatchRouteKey();
        this.revealWhenReady();
      }
    }

    /**
     * Covers URL changes arriving before or after the native media load event.
     *
     * @param {string} routeKey
     */
    followRoute(routeKey) {
      if (!this.active && this.readyRouteKey !== routeKey) this.begin(routeKey);
      if (this.readyMedia && (!this.targetRouteKey || this.targetRouteKey === routeKey)) {
        // Note: Bilibili can commit its URL after the media event. The page
        // bridge must still confirm that player and comments match this route.
        this.readyRouteKey = routeKey;
      }
      this.revealWhenReady();
    }

    /**
     * Applies the native handoff's confirmed route, including AV-to-BV redirects.
     *
     * @param {string} landedUrl
     */
    confirm(landedUrl) {
      if (!this.active) return;
      this.targetRouteKey = SourceAdapter.watchRouteKeyForUrl(landedUrl);
      const media = this.layout.playerNode?.querySelector(PLAYER_MEDIA_SELECTOR);
      if (media?.readyState >= 2) {
        this.readyMedia = media;
        this.readyRouteKey = this.targetRouteKey;
      }
      this.revealWhenReady();
    }

    /**
     * Gives a new media load a bounded interval of responsive readiness checks.
     */
    startChecks() {
      this.checkDeadline = performance.now() + VIDEO_LOADING_FAST_CHECK_TIMEOUT_MS;
      this.layout.setVideoLoadingPaused(Boolean(this.document.hidden));
      this.scheduleCheck();
    }

    /**
     * Checks readiness quickly until the deadline, then uses the navigation tick.
     * Note: Native comment shadow-DOM updates escape document observation.
     */
    scheduleCheck() {
      if (!this.active || this.document.hidden || this.timer !== null) return;
      const remaining = this.checkDeadline - performance.now();
      this.layout.setVideoLoadingPaused(remaining <= 0);
      if (remaining <= 0) return;
      this.timer = window.setTimeout(() => {
        this.timer = null;
        this.performance?.count(PerformanceCounter.LOADING);
        this.revealWhenReady();
      }, Math.min(VIDEO_LOADING_CHECK_INTERVAL_MS, remaining));
    }

    /**
     * Requires the destination thread as well as a video frame or playback error.
     * A missing comment tree may reveal the layout's existing retry control.
     *
     * @param {string} routeKey
     * @returns {boolean}
     */
    isReady(routeKey) {
      if (
        !this.active || !this.readyMedia?.isConnected ||
        (this.readyMedia.readyState < 2 && !this.readyMedia.error) ||
        this.readyRouteKey !== routeKey ||
        (this.targetRouteKey && this.targetRouteKey !== routeKey)
      ) return false;
      const comments = this.layout.commentNode;
      return !comments?.isConnected || this.navigation.commentsReady(comments);
    }

    /**
     * Reconciles the destination and rechecks before revealing it.
     * Visible pages wait for paint; hidden pages finish without animation frames.
     */
    revealWhenReady() {
      if (!this.active || this.frame !== null) return;
      const routeKey = SourceAdapter.currentWatchRouteKey();
      if (!this.isReady(routeKey)) {
        this.scheduleCheck();
        return;
      }
      window.clearTimeout(this.timer);
      this.timer = null;
      this.onReady();
      if (this.document.hidden) {
        this.finishReveal(routeKey);
        return;
      }
      this.frame = window.requestAnimationFrame(() => {
        this.frame = window.requestAnimationFrame(() => {
          this.frame = null;
          this.finishReveal(routeKey);
        });
      });
    }

    /** Completes only while the reconciled route and native readiness still match. */
    finishReveal(routeKey) {
      if (SourceAdapter.currentWatchRouteKey() === routeKey && this.isReady(routeKey)) {
        this.cancel();
      } else {
        this.scheduleCheck();
      }
    }

    /** Cancels a queued reveal when another video begins loading. */
    cancelReveal() {
      if (this.frame !== null) window.cancelAnimationFrame(this.frame);
      this.frame = null;
    }

    /** Pauses fast checks and queued paint while media events and URL polling continue. */
    pause() {
      window.clearTimeout(this.timer);
      this.timer = null;
      this.cancelReveal();
      if (this.active) this.layout.setVideoLoadingPaused(true);
    }

    /** Restores covered controls after completion or cancellation. */
    cancel() {
      window.clearTimeout(this.timer);
      this.timer = null;
      this.cancelReveal();
      this.active = false;
      this.checkDeadline = 0;
      this.targetRouteKey = null;
      this.layout.setVideoLoading(false);
    }

    /** Removes all media listeners and pending presentation work. */
    stop() {
      this.cancel();
      if (this.handler) {
        for (const name of PLAYER_LOAD_EVENTS) {
          this.document.removeEventListener(name, this.handler, true);
        }
      }
      this.handler = null;
    }
  }

  /**
   * Owns the global button that enables and disables the transformed layout.
   */
  class ActivationControl {
    /**
     * Creates the activation control.
     *
     * @param {Document} document
     * @param {(enabled: boolean) => void} onToggle
     */
    constructor(document, onToggle) {
      this.document = document;
      this.onToggle = onToggle;
      this.button = null;
      this.floatingRoot = null;
      this.language = DEFAULT_UI_LANGUAGE;
    }

    /**
     * Places the activation button as a floating page control.
     *
     * @param {string} language
     */
    mountFloating(language) {
      this.setLanguage(language);
      this.ensureFloatingRoot();
      this.setEnabled(false);
      const button = this.ensureButton();

      if (button.parentElement !== this.floatingRoot) {
        this.floatingRoot.replaceChildren(button);
      }
    }

    /**
     * Places the activation button as the leftmost bottom dock control.
     *
     * @param {Element} container
     * @param {boolean} enabled
     * @param {string} language
     * @returns {HTMLButtonElement}
     */
    mountDocked(container, enabled, language) {
      this.setLanguage(language);
      const button = this.ensureButton();
      this.setEnabled(enabled);

      if (button.parentElement !== container || container.firstElementChild !== button) {
        container.insertBefore(button, container.firstChild);
      }

      if (this.floatingRoot?.isConnected) {
        this.floatingRoot.remove();
      }

      return button;
    }

    /**
     * Updates the language used by activation-control labels.
     *
     * @param {string} language
     */
    setLanguage(language) {
      this.language = UiStrings.normalizeLanguage(language);
    }

    /**
     * Removes all activation-control DOM.
     */
    destroy() {
      this.button?.remove();
      this.floatingRoot?.remove();
      this.button = null;
      this.floatingRoot = null;
    }

    /**
     * Ensures the floating host exists.
     */
    ensureFloatingRoot() {
      if (!this.floatingRoot?.isConnected) {
        const existing = this.document.getElementById(FLOATING_TOGGLE_ROOT_ID);
        if (existing) {
          existing.remove();
        }

        this.floatingRoot = this.document.createElement("div");
        this.floatingRoot.id = FLOATING_TOGGLE_ROOT_ID;
        this.document.body.append(this.floatingRoot);
      }
    }

    /**
     * Ensures the activation button exists.
     *
     * @returns {HTMLButtonElement}
     */
    ensureButton() {
      if (this.button) {
        return this.button;
      }

      this.button = UiControl.button(
        this.document,
        "bibilili-toggle-button",
        () => {
          const nextEnabled =
            this.button.getAttribute("aria-pressed") !== "true";
          this.onToggle(nextEnabled);
        }
      );
      this.button.append(ActivationControl.logoMark(this.document));

      return this.button;
    }

    /**
     * Creates the extension logo image used by the activation button.
     *
     * @param {Document} document
     * @returns {HTMLImageElement}
     */
    static logoMark(document) {
      const logo = document.createElement("img");
      logo.className = "bibilili-logo";
      logo.src = ActivationControl.logoAssetUrl();
      logo.decoding = "async";
      logo.draggable = false;
      logo.alt = "";
      logo.setAttribute("aria-hidden", "true");
      return logo;
    }

    /**
     * Returns the browser URL for the packaged logo asset.
     *
     * @returns {string}
     */
    static logoAssetUrl() {
      const runtime = UiStrings.extensionRuntime();

      if (runtime?.getURL) {
        return runtime.getURL(LOGO_ASSET_PATH);
      }

      return LOGO_ASSET_PATH;
    }

    /**
     * Updates button state, accessible name, and pressed state.
     *
     * @param {boolean} enabled
     */
    setEnabled(enabled) {
      const button = this.ensureButton();
      const label = UiStrings.message(
        enabled ? UiMessage.TURN_OFF_LABEL : UiMessage.TURN_ON_LABEL,
        this.language
      );

      UiControl.setLabel(button, label);
      button.setAttribute("aria-pressed", String(enabled));
    }
  }

  /**
   * Opens native page positions so Bilibili can hydrate lazy page regions.
   */
  class PageLazyPrimer {
    /**
     * Creates a primer for one document.
     *
     * @param {Document} document
     */
    constructor(document) {
      this.document = document;
      this.primedPageKeys = new Set();
      this.timer = null;
      this.restoreScrollPosition = null;
      this.restoreMountedClass = false;
    }

    /**
     * Requests one native scroll pass for comments, sidebar lists, and previews.
     *
     * Note: Bilibili can gate comments, list metadata, and thumbnail attributes
     * behind native document scroll or page-owned IntersectionObservers.
     * Forced retries ignore the per-page guard and release the transformed
     * scroll lock while the native document is being primed.
     *
     * @param {string} pageKey
     * @param {() => void} afterPrime
     * @param {{ force?: boolean }} [options]
     * @returns {boolean} true when a prime pass was scheduled
     */
    prime(pageKey, afterPrime, options = {}) {
      const force = Boolean(options.force);

      if (!force && this.primedPageKeys.has(pageKey)) {
        return false;
      }

      const hadMountedClass =
        force &&
        this.document.documentElement.classList.contains(HTML_MOUNTED_CLASS);

      if (hadMountedClass) {
        this.document.documentElement.classList.toggle(HTML_MOUNTED_CLASS, false);
      }

      if (this.timer) {
        this.stop();
      }

      const restoreMountedClass =
        force &&
        (hadMountedClass ||
          this.document.documentElement.classList.contains(HTML_MOUNTED_CLASS));

      if (restoreMountedClass) {
        this.document.documentElement.classList.toggle(HTML_MOUNTED_CLASS, false);
      }

      const startX = window.scrollX;
      const startY = window.scrollY;
      const target = this.targetElement();
      const maxY = Math.max(
        0,
        this.document.documentElement.scrollHeight - window.innerHeight
      );

      if (!this.scrollToPrimeTarget(target, startX, startY, maxY, force)) {
        if (restoreMountedClass) {
          this.document.documentElement.classList.toggle(HTML_MOUNTED_CLASS, true);
        }

        return false;
      }

      this.signalNativeLazyObservers();
      window.requestAnimationFrame(() => {
        this.signalNativeLazyObservers();
      });
      this.primedPageKeys.add(pageKey);
      this.restoreScrollPosition = { left: startX, top: startY };
      this.restoreMountedClass = restoreMountedClass;
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.timer = null;
        this.restoreNativeScroll();
        this.restoreMountLock();
        afterPrime();
      }, PAGE_LAZY_PRIME_DELAY_MS);

      return true;
    }

    /**
     * Clears pending native scroll restoration.
     *
     * @param {boolean} [restoreScroll]
     */
    stop(restoreScroll = true) {
      if (this.timer) {
        window.clearTimeout(this.timer);
        this.timer = null;
      }

      if (restoreScroll) {
        this.restoreNativeScroll();
        this.restoreMountLock();
      } else {
        this.restoreScrollPosition = null;
        this.restoreMountedClass = false;
      }
    }

    /**
     * Moves the native document near a lazy target or a lower page position.
     *
     * @param {Element | null} target
     * @param {number} startX
     * @param {number} startY
     * @param {number} maxY
     * @param {boolean} force
     * @returns {boolean}
     */
    scrollToPrimeTarget(target, startX, startY, maxY, force) {
      if (force && target) {
        target.scrollIntoView({ block: "center", inline: "nearest" });
        return true;
      }

      if (target && PageLazyPrimer.isBelowViewportCenter(target, startY)) {
        target.scrollIntoView({ block: "center", inline: "nearest" });
        return true;
      }

      if (this.scrollToLowerPagePosition(startX, maxY)) {
        return true;
      }

      return force;
    }

    /**
     * Dispatches native viewport signals used by Bilibili lazy observers.
     */
    signalNativeLazyObservers() {
      window.dispatchEvent(new Event("scroll"));
      this.document.dispatchEvent(new Event("scroll", { bubbles: true }));
      window.dispatchEvent(new Event("resize"));
    }

    /**
     * Moves the native document toward lower lazy regions when no target is low.
     *
     * @param {number} startX
     * @param {number} maxY
     * @returns {boolean}
     */
    scrollToLowerPagePosition(startX, maxY) {
      if (maxY <= 0) {
        return false;
      }

      window.scrollTo({
        left: startX,
        top: Math.min(maxY, Math.max(window.innerHeight, maxY * 0.6))
      });

      return true;
    }

    /**
     * Returns true when a target is far enough down to prime directly.
     *
     * @param {Element} target
     * @param {number} startY
     * @returns {boolean}
     */
    static isBelowViewportCenter(target, startY) {
      const targetTop = target.getBoundingClientRect().top + startY;

      return targetTop > startY + window.innerHeight * 0.5;
    }

    /**
     * Restores the native document scroll position captured before priming.
     */
    restoreNativeScroll() {
      if (!this.restoreScrollPosition) {
        return;
      }

      const { left, top } = this.restoreScrollPosition;
      this.restoreScrollPosition = null;
      window.scrollTo({ left, top });
    }

    /**
     * Restores the transformed scroll lock released for a manual retry.
     */
    restoreMountLock() {
      if (!this.restoreMountedClass) {
        return;
      }

      this.restoreMountedClass = false;
      this.document.documentElement.classList.toggle(HTML_MOUNTED_CLASS, true);
    }

    /**
     * Finds the best native element to bring near the viewport.
     *
     * @returns {Element | null}
     */
    targetElement() {
      for (const selector of PAGE_LAZY_PRIME_TARGET_SELECTORS) {
        for (const element of DomProbe.queryAll(this.document, selector)) {
          if (this.isPrimeTarget(element)) {
            return element;
          }
        }
      }

      return null;
    }

    /**
     * Returns true when an element belongs to the native page surface.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    isPrimeTarget(element) {
      return (
        element.isConnected &&
        element !== this.document.body &&
        element !== this.document.documentElement &&
        !DomProbe.isOwned(element)
      );
    }
  }

  /**
   * Collects valid video items from ordered source records.
   */
  class VideoItemCollector {
    /**
     * Builds de-duplicated video items until the requested item limit is met.
     *
     * @template T
     * @param {T[]} records
     * @param {(record: T, index: number) => VideoItem | null} itemFromRecord
     * @param {(item: VideoItem) => string} keyForItem
     * @param {number} itemLimit
     * @returns {VideoItem[]}
     */
    static collect(records, itemFromRecord, keyForItem, itemLimit) {
      const items = [];
      const seen = new Set();

      for (let index = 0; index < records.length; index += 1) {
        const item = itemFromRecord(records[index], index);

        if (!item) {
          continue;
        }

        const key = keyForItem(item);
        if (seen.has(key)) {
          continue;
        }

        seen.add(key);
        items.push(item);

        if (items.length >= itemLimit) {
          break;
        }
      }

      return items;
    }
  }

  /**
   * Extracts uniform video items from a page-owned source root.
   */
  class SourceAdapter {
    /**
     * Creates an adapter for one source root.
     *
     * @param {string} kind
     * @param {Element} root
     */
    constructor(kind, root) {
      this.kind = kind;
      this.root = root;
    }

    /** Maximum retained items for this source kind. @returns {number} */
    get itemLimit() {
      return this.kind === SourceKind.PARTS || this.kind === SourceKind.COLLECTION
        ? Number.POSITIVE_INFINITY
        : MAX_ITEMS_PER_SOURCE;
    }

    /**
     * Extracts valid video items from the source root.
     *
     * @param {SourceDiscoveryPass | null} [scan] Shared reads for one discovery pass.
     * @returns {VideoItem[]}
     */
    extractItems(scan = null) {
      const keyForItem =
        this.kind === SourceKind.PARTS
          ? SourceAdapter.videoPartItemKey
          : SourceAdapter.itemKey;

      return VideoItemCollector.collect(
        scan ? scan.targetsFor(this) : this.videoTargets(),
        (target, index) => this.itemFromTarget(target, index),
        keyForItem,
        this.itemLimit
      );
    }

    /**
     * Finds video target elements that belong to the page-owned source root.
     *
     * @param {SourceDiscoveryPass | null} [scan]
     * @returns {Element[]}
     */
    videoTargets(scan = null) {
      if (this.kind === SourceKind.PARTS) {
        return SourceAdapter.videoPartTargetsIn(this.root, scan);
      }

      if (this.kind === SourceKind.COLLECTION) {
        const videoPod = this.root.matches(VIDEO_POD_SELECTOR)
          ? this.root
          : this.root.querySelector(VIDEO_POD_SELECTOR);

        if (videoPod) {
          // Note: Broad right-column candidates can contain both video-pod and
          // recommendations. Only the nested pod supplies collection archives.
          return scan ? scan.archiveTargetsIn(videoPod) : SourceAdapter.videoPodArchiveTargetsIn(videoPod);
        }
      }

      return scan ? scan.videoTargetsIn(this.root) : SourceAdapter.videoTargetsIn(this.root);
    }

    /**
     * Finds archive-level entries in Bilibili's combined collection and parts
     * surface.
     *
     * @param {Element} root
     * @returns {Element[]}
     */
    static videoPodArchiveTargetsIn(root) {
      const archiveItems = DomProbe.queryAll(
        root,
        VIDEO_POD_ARCHIVE_ITEM_SELECTOR
      ).filter(
        (element) =>
          !element.parentElement?.closest(VIDEO_POD_ARCHIVE_ITEM_SELECTOR)
      );
      const targets = archiveItems.length > 0 ? archiveItems : [
        ...SourceAdapter.dataTargetsIn(root),
        ...SourceAdapter.anchorTargetsIn(root).filter(
          (anchor) => !anchor.closest(VIDEO_PART_ITEM_SELECTOR)
        )
      ];
      return DomProbe.unique(targets)
        .filter((target) => !DomProbe.isOwned(target))
        .filter((target) => Boolean(SourceAdapter.explicitTargetUrlFor(target)));
    }

    /**
     * Finds part rows for the current multipart archive.
     *
     * @param {Element} root
     * @param {SourceDiscoveryPass | null} [scan]
     * @returns {Element[]}
     */
    static videoPartTargetsIn(root, scan = null) {
      if (root.matches(VIDEO_POD_SELECTOR)) {
        return SourceAdapter.videoPodPartTargetsIn(root, scan);
      }

      const currentIdentity = SourceAdapter.playableIdentityForUrl(
        window.location.href
      );

      const targets = scan ? scan.videoTargetsIn(root) : SourceAdapter.videoTargetsIn(root);
      return targets.filter((target, index) => {
        const targetUrl = SourceAdapter.targetUrlFor(target, index);

        return Boolean(
          currentIdentity &&
            targetUrl &&
            SourceAdapter.playableIdentityForUrl(targetUrl) === currentIdentity
        );
      });
    }

    /**
     * Finds the current archive's flat or nested page rows in a video-pod.
     *
     * Note: Standalone multipart videos use a flat multip list with CID data
     * keys. Collections nest page rows below an archive carrying the BV id.
     *
     * @param {Element} root
     * @param {SourceDiscoveryPass | null} [scan]
     * @returns {Element[]}
     */
    static videoPodPartTargetsIn(root, scan = null) {
      const archive = SourceAdapter.currentVideoPodArchiveTarget(root, scan);

      if (!archive) {
        return SourceAdapter.flatVideoPodPartTargetsIn(root);
      }

      return DomProbe.queryAll(archive, VIDEO_PART_ITEM_SELECTOR)
        .filter((target) => !DomProbe.isOwned(target))
        .filter((target) => !target.querySelector(VIDEO_PART_ITEM_SELECTOR))
        .filter((target) => Boolean(DomProbe.compactText(target)));
    }

    /**
     * Reads standalone multipart rows in native page order.
     *
     * Note: Numeric data-key values here are CIDs, not archive ids or page
     * numbers. The row index supplies the one-based p route. The multip marker
     * distinguishes these rows from collection archives with similar classes.
     *
     * @param {Element} root
     * @returns {Element[]}
     */
    static flatVideoPodPartTargetsIn(root) {
      return DomProbe.queryAll(root, VIDEO_POD_MULTIPART_LIST_SELECTOR)
        .filter((list) => !list.closest(VIDEO_POD_ARCHIVE_ITEM_SELECTOR))
        .flatMap((list) => Array.from(list.children))
        .filter((target) => target.matches(VIDEO_POD_ARCHIVE_ITEM_SELECTOR))
        .filter((target) => !DomProbe.isOwned(target))
        .filter((target) => !SourceAdapter.hasNestedVideoPodItem(target))
        .filter((target) => Boolean(DomProbe.compactText(target)));
    }

    /**
     * Finds the video-pod archive entry representing the current BV or AV.
     *
     * @param {Element} root
     * @param {SourceDiscoveryPass | null} [scan]
     * @returns {Element | null}
     */
    static currentVideoPodArchiveTarget(root, scan = null) {
      const archives = scan ? scan.archiveTargetsIn(root) : SourceAdapter.videoPodArchiveTargetsIn(root);
      const currentIdentity = SourceAdapter.playableIdentityForUrl(
        window.location.href
      );
      const matchingArchive = archives.find((archive) => {
        const targetUrl = SourceAdapter.explicitTargetUrlFor(archive);

        return Boolean(
          currentIdentity &&
            targetUrl &&
            SourceAdapter.playableIdentityForUrl(targetUrl) === currentIdentity
        );
      });

      if (matchingArchive) {
        return matchingArchive;
      }

      return archives.length === 1 ? archives[0] : null;
    }

    /**
     * Finds video target elements below an arbitrary page-owned source root.
     *
     * @param {Element} root
     * @returns {Element[]}
     */
    static videoTargetsIn(root) {
      const targets = [
        ...SourceAdapter.anchorTargetsIn(root),
        ...SourceAdapter.dataTargetsIn(root),
        ...SourceAdapter.videoPodItemTargetsIn(root)
      ];

      return DomProbe.unique(targets)
        .filter((target) => !DomProbe.isOwned(target))
        .filter((target, index) =>
          Boolean(SourceAdapter.targetUrlFor(target, index))
        );
    }

    /**
     * Finds playable anchor targets under a source root.
     *
     * @param {Element} root
     * @returns {Element[]}
     */
    static anchorTargetsIn(root) {
      return DomProbe.queryAll(root, VIDEO_LINK_SELECTOR)
        .filter((element) => element instanceof HTMLAnchorElement)
        .filter((anchor) => Boolean(SourceAdapter.normalizedUrl(anchor)));
    }

    /**
     * Finds row or card targets that expose a Bilibili URL or video id in data.
     *
     * Note: Bilibili video-pod rows can store either a BV id or a numeric
     * internal key in `data-key`. Invalid id values fall through to the
     * click-only video-pod page route.
     *
     * @param {Element} root
     * @returns {Element[]}
     */
    static dataTargetsIn(root) {
      return DomProbe.queryAll(root, VIDEO_TARGET_DATA_SELECTOR)
        .filter((element) => !SourceAdapter.hasPlayableAnchorAncestor(element))
        .filter((element) => Boolean(SourceAdapter.targetUrlFor(element)));
    }

    /**
     * Finds click-only rows in Bilibili's video-pod surface.
     *
     * Note: Some video-pod rows are page-owned click targets without stable
     * anchors. The adapter treats them as collection entries and derives a
     * route when no explicit URL or video id is present.
     *
     * @param {Element} root
     * @returns {Element[]}
     */
    static videoPodItemTargetsIn(root) {
      if (!root.matches(VIDEO_POD_SELECTOR)) {
        return [];
      }

      return DomProbe.queryAll(root, VIDEO_POD_ITEM_SELECTOR)
        .filter((element) => !SourceAdapter.hasPlayableAnchorAncestor(element))
        .filter((element) => !element.closest(VIDEO_TARGET_DATA_SELECTOR))
        .filter((element) => SourceAdapter.isVideoPodItemElement(element))
        .filter((element) => !SourceAdapter.hasNestedVideoPodItem(element))
        .filter((element) => Boolean(DomProbe.compactText(element)));
    }

    /**
     * Tests whether an element has the shape of one video-pod row.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    static isVideoPodItemElement(element) {
      return (
        element.matches(VIDEO_POD_ITEM_SELECTOR) &&
        Boolean(
          element.matches(VIDEO_POD_ITEM_CLASS_SELECTOR) ||
            SourceAdapter.textsFromSelectors(element, TITLE_SELECTORS).next().value ||
            SourceAdapter.durationToken(DomProbe.compactText(element))
        )
      );
    }

    /**
     * Returns true when a candidate contains more specific pod item rows.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    static hasNestedVideoPodItem(element) {
      return DomProbe.queryAll(element, VIDEO_POD_ITEM_SELECTOR).some(
        (child) =>
          child !== element && SourceAdapter.isVideoPodItemElement(child)
      );
    }

    /**
     * Converts one target element and its closest card-like ancestor to a video
     * item.
     *
     * @param {Element} target
     * @param {number} index
     * @returns {VideoItem | null}
     */
    itemFromTarget(target, index) {
      const targetUrl = SourceAdapter.targetUrlFor(target, index);
      if (!targetUrl) {
        return null;
      }

      if (
        this.kind === SourceKind.RECOMMENDATIONS &&
        SourceAdapter.isCurrentWatchUrl(targetUrl)
      ) {
        return null;
      }

      const card = SourceAdapter.cardForTarget(target);
      const title =
        this.kind === SourceKind.PARTS
          ? SourceAdapter.videoPartTitleFor(target, card)
          : SourceAdapter.titleFor(target, card);

      if (!title) {
        return null;
      }

      const item = {
        targetUrl,
        title,
        thumbnailUrl: SourceAdapter.thumbnailFor(target, card),
        sourceKind: this.kind,
        isCurrent:
          this.kind === SourceKind.COLLECTION &&
          (SourceAdapter.isCurrentSourceTarget(target, card) ||
            SourceAdapter.isCurrentWatchUrl(targetUrl)),
        duration: SourceAdapter.durationFor(card),
        author: SourceAdapter.metadataFor(card, "author"),
        viewCount: SourceAdapter.metadataFor(card, "viewCount"),
        progress: SourceAdapter.progressFor(card)
      };
      const durationSeconds = SourceAdapter.durationSeconds(item.duration);

      if (durationSeconds !== null) {
        item.durationSeconds = durationSeconds;
      }

      return item;
    }

    /**
     * Finds the nearest card-like element for a source target.
     *
     * @param {Element} target
     * @returns {Element}
     */
    static cardForTarget(target) {
      for (const selector of CARD_SELECTORS) {
        const card = target.closest(selector);
        if (card && !DomProbe.isOwned(card)) {
          return card;
        }
      }

      return target;
    }

    /**
     * Returns the normalized URL for a source target.
     *
     * @param {Element} target
     * @param {number} [index]
     * @returns {string | null}
     */
    static targetUrlFor(target, index = 0) {
      return (
        SourceAdapter.explicitTargetUrlFor(target) ??
        SourceAdapter.videoPodPageUrl(target, index)
      );
    }

    /**
     * Returns an explicit playable URL from anchors or data without deriving a
     * click-only video-pod page route.
     *
     * @param {Element} target
     * @returns {string | null}
     */
    static explicitTargetUrlFor(target) {
      for (const anchor of SourceAdapter.anchorsForTarget(target)) {
        const url = SourceAdapter.normalizedUrl(anchor);

        if (url) {
          return url;
        }
      }

      for (const value of SourceAdapter.dataValues(target, VIDEO_URL_DATA_ATTRS)) {
        const url = SourceAdapter.normalizedVideoUrl(value);

        if (url) {
          return url;
        }
      }

      const bvid = SourceAdapter.firstDataValue(target, BVID_DATA_ATTRS);
      if (bvid) {
        const url = SourceAdapter.videoUrl({
          bvid,
          page: SourceAdapter.pageFor(target)
        });

        if (url) {
          return url;
        }
      }

      const aid = SourceAdapter.firstDataValue(target, AID_DATA_ATTRS);
      if (aid) {
        const url = SourceAdapter.videoUrl({
          aid,
          page: SourceAdapter.pageFor(target)
        });

        if (url) {
          return url;
        }
      }

      return null;
    }

    /**
     * Returns candidate anchors from a target without requiring them to be
     * playable.
     *
     * @param {Element} target
     * @returns {HTMLAnchorElement[]}
     */
    static anchorsForTarget(target) {
      const anchors =
        target instanceof HTMLAnchorElement
          ? [target]
          : DomProbe.queryAll(target, VIDEO_LINK_SELECTOR);

      return anchors.filter((anchor) => anchor instanceof HTMLAnchorElement);
    }

    /**
     * Returns true when an element is inside a playable anchor target.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    static hasPlayableAnchorAncestor(element) {
      const anchor = element.closest(VIDEO_LINK_SELECTOR);

      return (
        anchor instanceof HTMLAnchorElement &&
        Boolean(SourceAdapter.normalizedUrl(anchor))
      );
    }

    /**
     * Returns the normalized URL from a video anchor.
     *
     * @param {HTMLAnchorElement} anchor
     * @returns {string | null}
     */
    static normalizedUrl(anchor) {
      const rawHref = anchor.getAttribute("href") || anchor.href;

      return SourceAdapter.normalizedVideoUrl(rawHref);
    }

    /**
     * Returns the normalized playable URL from raw URL-like text.
     *
     * @param {string | null | undefined} rawHref
     * @returns {string | null}
     */
    static normalizedVideoUrl(rawHref) {
      return BilibiliRoute.normalizedVideoUrl(rawHref, window.location.href);
    }

    /**
     * Builds a canonical Bilibili archive URL.
     *
     * @param {{ bvid?: string, aid?: string, page?: number | null }} params
     * @returns {string | null}
     */
    static videoUrl(params) {
      return BilibiliRoute.videoUrl(params);
    }

    /**
     * Builds a same-video page URL for click-only video-pod rows.
     *
     * @param {Element} target
     * @param {number} index
     * @returns {string | null}
     */
    static videoPodPageUrl(target, index) {
      if (!target.closest(VIDEO_POD_SELECTOR)) {
        return null;
      }

      const identity = SourceAdapter.playableIdentityForUrl(window.location.href);
      if (!identity?.startsWith("video:")) {
        return null;
      }

      const page = SourceAdapter.pageFor(target) ?? index + 1;
      const url = new URL(window.location.href);
      url.searchParams.set("p", String(page));

      return url.href;
    }

    /**
     * Reads candidate data attribute values from a target and its descendants.
     *
     * @param {Element} target
     * @param {string[]} attributes
     * @returns {string[]}
     */
    static dataValues(target, attributes) {
      const values = [];
      const holders = [
        target,
        ...DomProbe.queryAll(
          target,
          attributes.map((attribute) => `[${attribute}]`).join(",")
        )
      ];

      for (const holder of holders) {
        for (const attribute of attributes) {
          const value = holder.getAttribute(attribute);

          if (value) {
            values.push(value);
          }
        }
      }

      return values;
    }

    /**
     * Returns the first matching data attribute value.
     *
     * @param {Element} target
     * @param {string[]} attributes
     * @returns {string | null}
     */
    static firstDataValue(target, attributes) {
      return SourceAdapter.dataValues(target, attributes)[0] ?? null;
    }

    /**
     * Reads a one-based video page number from a target.
     *
     * @param {Element} target
     * @returns {number | null}
     */
    static pageFor(target) {
      for (const value of SourceAdapter.dataValues(target, PAGE_DATA_ATTRS)) {
        const page = Number.parseInt(value, 10);

        if (Number.isSafeInteger(page) && page > 0) {
          return page;
        }
      }

      return null;
    }

    /**
     * Normalizes Bilibili BV ids from data attributes.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanBvid(value) {
      return BilibiliRoute.cleanBvid(value);
    }

    /**
     * Normalizes Bilibili numeric archive ids from data attributes.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanAid(value) {
      return BilibiliRoute.cleanAid(value);
    }

    /**
     * Returns true for Bilibili routes that open a playable watch target.
     *
     * Note: Bilibili sidebars can include account or profile links with
     * "video" in their path. Those links are navigation chrome, not video
     * items for the bottom dock.
     *
     * @param {URL} url
     * @returns {boolean}
     */
    static isPlayableUrl(url) {
      return BilibiliRoute.isPlayableUrl(url, window.location.href);
    }

    /**
     * Returns a stable identity for a playable Bilibili URL.
     *
     * @param {string | URL} value
     * @returns {string | null}
     */
    static playableIdentityForUrl(value) {
      return BilibiliRoute.playableIdentityForUrl(value, window.location.href);
    }

    /**
     * Returns the Bilibili archive identity needed for video-info cover fetches.
     *
     * @param {string | URL} value
     * @returns {ArchiveVideoIdentity | null}
     */
    static archiveIdentityForUrl(value) {
      return BilibiliRoute.archiveIdentityForUrl(value, window.location.href);
    }

    /**
     * Returns true when a target points at the current watch route.
     *
     * Note: Bilibili can surface the current video inside recommendation
     * markup during lazy sidebar updates. Recommendations omit that duplicate.
     *
     * @param {string} targetUrl
     * @returns {boolean}
     */
    static isCurrentWatchUrl(targetUrl) {
      const currentIdentity = SourceAdapter.playableIdentityForUrl(
        window.location.href
      );
      const targetIdentity = SourceAdapter.playableIdentityForUrl(targetUrl);

      return Boolean(
        currentIdentity && targetIdentity && currentIdentity === targetIdentity
      );
    }

    /**
     * Returns true when Bilibili marks a source target as the active video row.
     *
     * Note: Bilibili collection rows can expose the current video through
     * active row state even when their extracted target URL does not normalize
     * to the browser's current watch route.
     *
     * @param {Element} target
     * @param {Element} card
     * @returns {boolean}
     */
    static isCurrentSourceTarget(target, card) {
      return (
        SourceAdapter.hasCurrentSourceMarker(target) ||
        SourceAdapter.hasCurrentSourceMarker(card)
      );
    }

    /**
     * Returns true when an element carries active/current source-row state.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    static hasCurrentSourceMarker(element) {
      return (
        element.matches(CURRENT_SOURCE_ITEM_ATTR_SELECTOR) ||
        SourceAdapter.hasCurrentSourceClass(element)
      );
    }

    /**
     * Returns true when an element has a current-looking class token.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    static hasCurrentSourceClass(element) {
      return Array.from(element.classList).some((className) =>
        /(?:^|[-_])(?:active|current|selected|playing|cur)(?:$|[-_])/iu.test(
          className
        )
      );
    }

    /**
     * Returns the current watch route key used to locate page-owned cards.
     *
     * @returns {string | null}
     */
    static currentWatchRouteKey() {
      return SourceAdapter.watchRouteKeyForUrl(window.location.href);
    }

    /**
     * Returns a watch route key that distinguishes archive pages within one BV.
     *
     * @param {string | URL} value
     * @returns {string | null}
     */
    static watchRouteKeyForUrl(value) {
      return BilibiliRoute.watchRouteKeyForUrl(value, window.location.href);
    }

    /**
     * Returns the stable card match key for one source kind.
     *
     * Note: Bilibili watch-later records are archive-level and carry one page,
     * so watch later matches the archive identity. Other focusable sources
     * match the full watch route, including its page number.
     *
     * @param {string} sourceKind
     * @param {string | URL | null | undefined} value
     * @returns {string | null}
     */
    static matchKeyForUrl(sourceKind, value) {
      return sourceKind === SourceKind.WATCH_LATER
        ? SourceAdapter.playableIdentityForUrl(value)
        : SourceAdapter.watchRouteKeyForUrl(value);
    }

    /**
     * Reads the one-based archive page number from a Bilibili watch URL.
     *
     * @param {URL} url
     * @returns {number}
     */
    static videoPageForUrl(url) {
      return BilibiliRoute.videoPageForUrl(url);
    }

    /**
     * Builds a de-duplication key for extracted page-owned video items.
     *
     * @param {VideoItem} item
     * @returns {string}
     */
    static itemKey(item) {
      const identity = SourceAdapter.playableIdentityForUrl(item.targetUrl);
      return `${identity ?? item.targetUrl}\n${item.title}`;
    }

    /**
     * Builds a part key that preserves distinct page routes even when their
     * displayed titles repeat.
     *
     * @param {VideoItem} item
     * @returns {string}
     */
    static videoPartItemKey(item) {
      return (
        SourceAdapter.watchRouteKeyForUrl(item.targetUrl) ??
        `${item.targetUrl}\n${item.title}`
      );
    }

    /**
     * Extracts a required video title.
     *
     * @param {Element} target
     * @param {Element} card
     * @returns {string | null}
     */
    static titleFor(target, card) {
      for (const candidate of SourceAdapter.titleCandidates(target, card, true)) {
        const title = SourceAdapter.cleanTitle(candidate);

        if (title) {
          return title;
        }
      }

      return null;
    }

    /**
     * Extracts a part label while allowing short native labels such as `1`.
     *
     * @param {Element} target
     * @param {Element} card
     * @returns {string | null}
     */
    static videoPartTitleFor(target, card) {
      for (const candidate of SourceAdapter.titleCandidates(target, card, false)) {
        const text = SourceAdapter.cleanMetadata(candidate);

        if (!text) {
          continue;
        }

        const duration = SourceAdapter.durationToken(text);
        const title = SourceAdapter.cleanMetadata(
          duration ? text.replace(duration, "") : text
        );

        if (title) {
          return title;
        }
      }

      return null;
    }

    /**
     * Reads title fallbacks in priority order until the caller accepts one.
     *
     * @param {Element} target
     * @param {Element} card
     * @param {boolean} includeImageAlt Whether image alt text supplies a title.
     * @returns {Generator<string | null>}
     */
    static *titleCandidates(target, card, includeImageAlt) {
      yield target.getAttribute("title");
      yield target.getAttribute("aria-label");
      yield* SourceAdapter.textsFromSelectors(target, TITLE_SELECTORS);
      if (card !== target) yield* SourceAdapter.textsFromSelectors(card, TITLE_SELECTORS);
      if (includeImageAlt) yield SourceAdapter.imageAltFor(target);
      yield DomProbe.compactText(target);
    }

    /**
     * Finds a thumbnail URL from images or CSS background images.
     *
     * @param {Element} target
     * @param {Element} card
     * @returns {string | null}
     */
    static thumbnailFor(target, card) {
      const elements = card === target ? [card] : [card, target];
      for (const element of elements) {
        const imageUrl = SourceAdapter.thumbnailAttributeUrl(element);
        if (imageUrl) return imageUrl;
      }

      for (const element of elements) {
        const imageUrl = SourceAdapter.backgroundImageUrl(element);
        if (imageUrl) return imageUrl;
      }
      return null;
    }

    /**
     * Extracts a metadata field by known selector probes.
     *
     * @param {Element} card
     * @param {"author" | "viewCount"} field
     * @returns {string | null}
     */
    static metadataFor(card, field) {
      for (const text of SourceAdapter.textsFromSelectors(card, METADATA_SELECTORS[field])) {
        const clean = SourceAdapter.cleanMetadata(text);

        if (clean) {
          return clean;
        }
      }

      return null;
    }

    /**
     * Extracts the duration from explicit fields or a time-looking token.
     *
     * @param {Element} card
     * @returns {string | null}
     */
    static durationFor(card) {
      for (const text of SourceAdapter.textsFromSelectors(card, METADATA_SELECTORS.duration)) {
        const duration = SourceAdapter.durationToken(text);

        if (duration) {
          return duration;
        }
      }

      return SourceAdapter.durationToken(DomProbe.compactText(card));
    }

    /**
     * Extracts coarse playback progress when Bilibili exposes it in markup.
     *
     * @param {Element} card
     * @returns {string | null}
     */
    static progressFor(card) {
      const progress = card.querySelector(
        "[aria-valuenow], [class*='progress'], [class*='Progress']"
      );

      if (!progress) {
        return null;
      }

      const ariaValue = progress.getAttribute("aria-valuenow");
      if (ariaValue) {
        return `${ariaValue}%`;
      }

      const styleWidth = progress.getAttribute("style")?.match(/width:\s*([^;]+)/i)?.[1];
      return SourceAdapter.cleanMetadata(styleWidth ?? null);
    }

    /**
     * Yields non-empty text in selector priority order, querying on demand.
     *
     * @param {ParentNode} root
     * @param {string[]} selectors
     * @returns {Generator<string>}
     */
    static *textsFromSelectors(root, selectors) {
      for (const selector of selectors) {
        for (const element of DomProbe.queryAll(root, selector)) {
          const text = DomProbe.compactText(element);

          if (text) {
            yield text;
          }
        }
      }
    }

    /**
     * Returns the first image alt text below a target element.
     *
     * @param {Element} target
     * @returns {string | null}
     */
    static imageAltFor(target) {
      const image = target.querySelector("img");
      return image?.getAttribute("alt") ?? null;
    }

    /**
     * Normalizes title text and rejects metadata-only strings.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanTitle(value) {
      const text = SourceAdapter.cleanMetadata(value);

      if (!text || text.length < 2 || SourceAdapter.durationToken(text) === text) {
        return null;
      }

      return text;
    }

    /**
     * Normalizes compact metadata text.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanMetadata(value) {
      const text = (value ?? "").replace(/\s+/g, " ").trim();
      return text || null;
    }

    /**
     * Extracts a duration-looking token from text.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static durationToken(value) {
      return value?.match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/)?.[0] ?? null;
    }

    /**
     * Converts a compact `m:ss` or `h:mm:ss` duration token into seconds.
     *
     * @param {string | null | undefined} token
     * @returns {number | null}
     */
    static durationSeconds(token) {
      const parts = token?.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);

      if (!parts) {
        return null;
      }

      const [first, second, third] = parts.slice(1).map((part) =>
        part === undefined ? null : Number(part)
      );
      const seconds = third === null
        ? first * 60 + second
        : first * 3600 + second * 60 + third;

      return seconds > 0 ? seconds : null;
    }

    /**
     * Normalizes image URLs from lazy attributes and protocol-relative values.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static assetUrl(value) {
      const raw = value?.trim();

      if (!raw || raw.startsWith("data:")) {
        return null;
      }

      try {
        return new URL(raw, window.location.href).href;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Normalizes an image URL and upgrades plain HTTP to HTTPS.
     *
     * Note: Bilibili image CDNs can expose HTTP thumbnail URLs on HTTPS watch
     * pages. Extension-owned image nodes use HTTPS to avoid mixed-content
     * upgrade warnings.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static secureAssetUrl(value) {
      const assetUrl = SourceAdapter.assetUrl(value);

      if (!assetUrl) {
        return null;
      }

      const url = new URL(assetUrl);

      if (url.protocol === "http:") {
        url.protocol = "https:";
      }

      return url.href;
    }

    /**
     * Returns a secure thumbnail URL only when it is a real content image.
     *
     * Note: Bilibili lazy lists can expose loading or static placeholder assets
     * before mutating a card with the real cover URL.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static usableThumbnailUrl(value) {
      const assetUrl = SourceAdapter.secureAssetUrl(value);

      if (!assetUrl || SourceAdapter.isPlaceholderThumbnailUrl(assetUrl)) {
        return null;
      }

      return assetUrl;
    }

    /**
     * Tests whether a normalized thumbnail URL points at a placeholder asset.
     *
     * @param {string} assetUrl
     * @returns {boolean}
     */
    static isPlaceholderThumbnailUrl(assetUrl) {
      const url = new URL(assetUrl);
      const pathname = url.pathname.toLowerCase();
      const filename = pathname.split("/").pop() ?? "";

      return (
        !filename ||
        pathname.includes("/bfs/static/") ||
        THUMBNAIL_PLACEHOLDER_NAME_PATTERN.test(filename)
      );
    }

    /**
     * Finds a usable thumbnail URL in image and lazy image attributes.
     *
     * @param {Element} element
     * @returns {string | null}
     */
    static thumbnailAttributeUrl(element) {
      const candidates = SourceAdapter.thumbnailAttributeCandidates(element);

      for (const candidate of candidates) {
        for (const value of SourceAdapter.thumbnailAttributeValues(candidate)) {
          const thumbnailUrl = SourceAdapter.usableThumbnailUrl(value);

          if (thumbnailUrl) {
            return thumbnailUrl;
          }
        }
      }

      return null;
    }

    /**
     * Returns candidate elements that may hold a native thumbnail URL.
     *
     * @param {Element} element
     * @returns {Element[]}
     */
    static thumbnailAttributeCandidates(element) {
      const candidates = element.matches(THUMBNAIL_ATTRIBUTE_SELECTOR)
        ? [element]
        : [];

      candidates.push(...DomProbe.queryAll(element, THUMBNAIL_ATTRIBUTE_SELECTOR));

      return DomProbe.unique(candidates);
    }

    /**
     * Returns possible image URLs from one thumbnail candidate.
     *
     * @param {Element} element
     * @returns {string[]}
     */
    static thumbnailAttributeValues(element) {
      const values = [];

      if (element instanceof HTMLImageElement) {
        values.push(element.currentSrc);
      }

      for (const attribute of THUMBNAIL_IMAGE_URL_ATTRS) {
        values.push(element.getAttribute(attribute));
      }

      for (const attribute of THUMBNAIL_IMAGE_SRCSET_ATTRS) {
        values.push(
          ...SourceAdapter.imageUrlsFromSrcset(element.getAttribute(attribute))
        );
      }

      return values.filter(Boolean);
    }

    /**
     * Extracts URL candidates from a `srcset` attribute.
     *
     * @param {string | null} value
     * @returns {string[]}
     */
    static imageUrlsFromSrcset(value) {
      return (
        value
          ?.split(",")
          .map((candidate) => candidate.trim().split(/\s+/)[0])
          .filter(Boolean) ?? []
      );
    }

    /**
     * Extracts a CSS background image URL when no image node is available.
     *
     * @param {Element} element
     * @returns {string | null}
     */
    static backgroundImageUrl(element) {
      for (const candidate of SourceAdapter.backgroundImageCandidates(element)) {
        const background = window.getComputedStyle(candidate).backgroundImage;
        const match = background.match(/url\(["']?(.+?)["']?\)/);

        if (!match) {
          continue;
        }

        const thumbnailUrl = SourceAdapter.usableThumbnailUrl(match[1]);

        if (thumbnailUrl) {
          return thumbnailUrl;
        }
      }

      return null;
    }

    /**
     * Returns elements whose computed background may carry a thumbnail.
     *
     * @param {Element} element
     * @returns {Element[]}
     */
    static backgroundImageCandidates(element) {
      return DomProbe.unique([
        element,
        ...DomProbe.queryAll(element, THUMBNAIL_BACKGROUND_SELECTOR)
      ]);
    }
  }

  /**
   * Converts Bilibili account-list API records into uniform video items.
   */
  class AccountSourceAdapter {
    /**
     * Converts one successful API payload into a video-list source.
     *
     * @param {string} kind
     * @param {object} payload
     * @param {string} language
     * @returns {VideoListSource | null}
     */
    static sourceFromPayload(kind, payload, language) {
      const items = AccountSourceAdapter.itemsFromEntries(
        kind,
        AccountSourceAdapter.entriesFromPayload(payload),
        language
      );

      if (items.length === 0) {
        return null;
      }

      return {
        kind,
        root: null,
        items
      };
    }

    /**
     * Returns the account-list array from a Bilibili response payload.
     *
     * @param {object} payload
     * @returns {object[]}
     */
    static entriesFromPayload(payload) {
      const list = payload?.data?.medias ?? payload?.data?.list;

      if (!Array.isArray(list)) {
        return [];
      }

      return list.filter((entry) => entry && typeof entry === "object");
    }

    /**
     * Reads the continuation cursor from a nonempty history response.
     *
     * Note: History continuation uses the response cursor even when individual
     * entries cannot become cards. A short page alone does not mark the end.
     *
     * @param {object} payload
     * @returns {HistoryCursor | null}
     */
    static historyCursorFromPayload(payload) {
      const data = payload?.data;
      if (!Array.isArray(data?.list) || data.list.length === 0) {
        return null;
      }

      const max = AccountSourceAdapter.nonNegativeInteger(data.cursor?.max);
      const viewAt = AccountSourceAdapter.nonNegativeInteger(data.cursor?.view_at);

      if (max === null || viewAt === null || (max === 0 && viewAt === 0)) {
        return null;
      }

      return {
        max,
        viewAt,
        business: AccountSourceAdapter.stringValue(data.cursor?.business) ?? ""
      };
    }

    /**
     * Returns the stable match key used to merge account pages.
     *
     * Note: Watch later is archive-level, so every page of one archive shares
     * a key. History and favorites keep the page route.
     *
     * @param {VideoItem} item
     * @returns {string}
     */
    static itemKey(item) {
      return SourceAdapter.matchKeyForUrl(item.sourceKind, item.targetUrl) ??
        item.targetUrl;
    }

    /**
     * Extracts valid account list items while preserving Bilibili order.
     *
     * @param {string} kind
     * @param {object[]} entries
     * @param {string} language
     * @returns {VideoItem[]}
     */
    static itemsFromEntries(kind, entries, language) {
      return VideoItemCollector.collect(
        entries,
        (entry) => AccountSourceAdapter.itemFromEntry(kind, entry, language),
        AccountSourceAdapter.itemKey,
        entries.length
      );
    }

    /**
     * Converts one account list record into a video item.
     *
     * @param {string} kind
     * @param {object} entry
     * @param {string} language
     * @returns {VideoItem | null}
     */
    static itemFromEntry(kind, entry, language) {
      // Note: Favorites can contain audio and unavailable archives alongside videos.
      if (kind === SourceKind.FAVORITES && (
        Number(entry.type) !== FAVORITE_ARCHIVE_TYPE ||
        (Number(entry.attr) & FAVORITE_UNAVAILABLE_FLAG)
      )) {
        return null;
      }
      const targetUrl = AccountSourceAdapter.targetUrlFor(entry);
      const title = AccountSourceAdapter.titleFor(entry);

      if (!targetUrl || !title) {
        return null;
      }

      const item = {
        targetUrl,
        title,
        thumbnailUrl: AccountSourceAdapter.thumbnailFor(entry),
        sourceKind: kind,
        duration: AccountSourceAdapter.durationFor(entry),
        author: AccountSourceAdapter.authorFor(entry),
        viewCount: AccountSourceAdapter.viewCountFor(entry, language),
        progress: AccountSourceAdapter.progressFor(entry, language)
      };
      const timestamp = AccountSourceAdapter.timestampFor(kind, entry);

      if (timestamp !== null) {
        item.timestamp = timestamp;
      }

      const durationSeconds = AccountSourceAdapter.durationSecondsFor(entry);

      if (durationSeconds !== null) {
        item.durationSeconds = durationSeconds;
      }

      const watchState = AccountSourceAdapter.watchStateFor(entry);

      if (watchState !== null) {
        item.watchState = watchState;
      }

      if (kind === SourceKind.WATCH_LATER) {
        const watchLaterAid = AccountSourceAdapter.watchLaterAidFor(entry);

        if (watchLaterAid) {
          item.watchLaterAid = watchLaterAid;
        }
      }

      return item;
    }

    /**
     * Reads the source's ordering time in Unix milliseconds.
     *
     * Note: Bilibili account records expose seconds; video items carry
     * milliseconds for date grouping.
     *
     * @param {string} kind
     * @param {object} entry
     * @returns {number | null}
     */
    static timestampFor(kind, entry) {
      let seconds = null;

      if (kind === SourceKind.HISTORY) {
        seconds = entry.view_at ?? entry.history?.view_at;
      } else if (kind === SourceKind.FAVORITES) {
        seconds = entry.fav_time;
      } else if (kind === SourceKind.WATCH_LATER) {
        seconds = entry.add_time;
      }

      const value = AccountSourceAdapter.nonNegativeInteger(seconds);

      return value === null || value === 0 ? null : value * 1000;
    }

    /**
     * Resolves the best navigation target from Bilibili account record fields.
     *
     * @param {object} entry
     * @returns {string | null}
     */
    static targetUrlFor(entry) {
      const directUrl = SourceAdapter.normalizedVideoUrl(
        AccountSourceAdapter.stringValue(entry.redirect_link) ||
          AccountSourceAdapter.stringValue(entry.redirect_url) ||
          AccountSourceAdapter.stringValue(entry.uri) ||
          AccountSourceAdapter.stringValue(entry.url)
      );

      if (directUrl) {
        return directUrl;
      }

      const page = AccountSourceAdapter.pageNumberFor(entry);
      const bvid = AccountSourceAdapter.stringValue(
        entry.bvid || entry.bv_id || entry.history?.bvid
      );

      if (bvid) {
        return SourceAdapter.videoUrl({ bvid, page });
      }

      const aid = AccountSourceAdapter.archiveAidFor(entry);

      if (aid) {
        return SourceAdapter.videoUrl({ aid: String(aid), page });
      }

      const epid = AccountSourceAdapter.numberValue(
        entry.epid ?? entry.history?.epid ?? entry.bangumi?.ep_id
      );

      if (epid) {
        return `${BILIBILI_WEB_ORIGIN}/bangumi/play/ep${epid}`;
      }

      return null;
    }

    /**
     * Extracts the display title from account record title fields.
     *
     * @param {object} entry
     * @returns {string | null}
     */
    static titleFor(entry) {
      const title = AccountSourceAdapter.cleanText(entry.title || entry.name);
      const subtitle = AccountSourceAdapter.cleanText(
        entry.long_title ||
          entry.show_title ||
          entry.page?.part ||
          entry.history?.part
      );

      if (title && subtitle && title !== subtitle) {
        return `${title} - ${subtitle}`;
      }

      return title || subtitle;
    }

    /**
     * Finds a thumbnail URL from account record image fields.
     *
     * @param {object} entry
     * @returns {string | null}
     */
    static thumbnailFor(entry) {
      const cover = Array.isArray(entry.covers) ? entry.covers[0] : null;
      const candidates = [
        entry.pic,
        entry.cover,
        entry.first_frame,
        cover,
        entry.bangumi?.cover
      ];

      for (const candidate of candidates) {
        const thumbnailUrl = SourceAdapter.usableThumbnailUrl(candidate);

        if (thumbnailUrl) {
          return thumbnailUrl;
        }
      }

      return null;
    }

    /**
     * Extracts the author label from account record owner fields.
     *
     * @param {object} entry
     * @returns {string | null}
     */
    static authorFor(entry) {
      return AccountSourceAdapter.cleanText(
        entry.author_name ||
          entry.owner?.name ||
          entry.upper?.name ||
          entry.author ||
          entry.up_name
      );
    }

    /**
     * Formats the view count when Bilibili includes one.
     *
     * @param {object} entry
     * @param {string} language
     * @returns {string | null}
     */
    static viewCountFor(entry, language) {
      const viewCount = AccountSourceAdapter.numberValue(
        entry.stat?.view ?? entry.cnt_info?.play ?? entry.view ?? entry.play
      );

      if (!viewCount || viewCount <= 0) {
        return null;
      }

      return UiStrings.viewCount(
        AccountSourceAdapter.compactNumber(viewCount, language),
        language
      );
    }

    /**
     * Extracts the duration from account record duration fields.
     *
     * @param {object} entry
     * @returns {string | null}
     */
    static durationFor(entry) {
      return AccountSourceAdapter.formatDuration(
        AccountSourceAdapter.durationSecondsFor(entry)
      );
    }

    /**
     * Reads the duration in whole seconds from account record duration fields.
     *
     * @param {object} entry
     * @returns {number | null}
     */
    static durationSecondsFor(entry) {
      const seconds = AccountSourceAdapter.numberValue(entry.duration ?? entry.page?.duration);

      return seconds && seconds >= 1 ? Math.floor(seconds) : null;
    }

    /**
     * Tests whether account progress marks the last-watched part as finished.
     *
     * Note: Bilibili reports a finished part as progress -1.
     *
     * @param {object} entry
     * @param {number} progress
     * @returns {boolean}
     */
    static isPartFinished(entry, progress) {
      const duration = AccountSourceAdapter.numberValue(entry.duration);

      return progress === -1 || Boolean(duration && progress >= duration);
    }

    /**
     * Classifies whole-video watch state from account progress fields. The
     * progress label describes the last-watched part; this state describes the
     * archive, so a finished part before the last part is partial.
     *
     * @param {object} entry
     * @returns {string | null} Closed WatchState value.
     */
    static watchStateFor(entry) {
      const progress = AccountSourceAdapter.numberValue(entry.progress);

      if (progress === null) {
        return null;
      }

      const partCount = AccountSourceAdapter.numberValue(entry.videos);
      const page = AccountSourceAdapter.pageNumberFor(entry);
      const onLastPart = !partCount || partCount <= 1 || !page || page >= partCount;

      if (AccountSourceAdapter.isPartFinished(entry, progress)) {
        return onLastPart ? WatchState.FINISHED : WatchState.PARTIAL;
      }

      return progress > 0 || (page && page > 1) ? WatchState.PARTIAL : WatchState.UNWATCHED;
    }

    /**
     * Extracts playback progress from account record progress fields.
     *
     * @param {object} entry
     * @param {string} language
     * @returns {string | null}
     */
    static progressFor(entry, language) {
      const progress = AccountSourceAdapter.numberValue(entry.progress);

      if (progress === null) {
        return null;
      }

      if (AccountSourceAdapter.isPartFinished(entry, progress)) {
        return UiStrings.finishedProgress(language);
      }

      const formatted = AccountSourceAdapter.formatDuration(progress);

      return formatted ? UiStrings.watchedProgress(formatted, language) : null;
    }

    /**
     * Reads the last watched page number from account record fields.
     *
     * @param {object} entry
     * @returns {number | null}
     */
    static pageNumberFor(entry) {
      return AccountSourceAdapter.numberValue(
        entry.page?.page ?? entry.history?.page
      );
    }

    /**
     * Reads the archive id used by Bilibili's watch-later deletion endpoint.
     *
     * @param {object} entry
     * @returns {string | null}
     */
    static watchLaterAidFor(entry) {
      const aid = AccountSourceAdapter.archiveAidFor(entry);

      if (!aid || aid <= 0) {
        return null;
      }

      return String(Math.trunc(aid));
    }

    /**
     * Reads the full account watch-later count from a to-view payload.
     *
     * @param {object} payload
     * @returns {number | null}
     */
    static watchLaterCountFromPayload(payload) {
      const candidates = [
        payload?.data?.count,
        payload?.data?.total,
        payload?.data?.page?.count,
        payload?.data?.page?.total,
        payload?.data?.cursor?.count,
        payload?.data?.cursor?.total
      ];

      for (const candidate of candidates) {
        const count = AccountSourceAdapter.nonNegativeInteger(candidate);

        if (count !== null) {
          return count;
        }
      }

      return null;
    }

    /**
     * Reads the archive id from account record id fields.
     *
     * @param {object} entry
     * @returns {number | null}
     */
    static archiveAidFor(entry) {
      return AccountSourceAdapter.numberValue(
        entry.aid ?? entry.kid ?? entry.history?.oid ?? (Number(entry.type) === FAVORITE_ARCHIVE_TYPE ? entry.id : null)
      );
    }

    /**
     * Formats seconds as a compact duration token.
     *
     * @param {number | null} seconds
     * @returns {string | null}
     */
    static formatDuration(seconds) {
      if (!seconds || seconds <= 0) {
        return null;
      }

      const totalSeconds = Math.floor(seconds);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const remainder = totalSeconds % 60;
      const paddedRemainder = String(remainder).padStart(2, "0");

      if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${paddedRemainder}`;
      }

      return `${minutes}:${paddedRemainder}`;
    }

    /**
     * Formats large counts without changing the card layout.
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
     * Converts a numeric value from Bilibili payloads.
     *
     * @param {unknown} value
     * @returns {number | null}
     */
    static numberValue(value) {
      const number = Number(value);

      if (!Number.isFinite(number)) {
        return null;
      }

      return number;
    }

    /**
     * Converts a non-negative integer value from Bilibili payloads.
     *
     * @param {unknown} value
     * @returns {number | null}
     */
    static nonNegativeInteger(value) {
      if (typeof value === "string" && !value.trim()) {
        return null;
      }

      const number = AccountSourceAdapter.numberValue(value);

      if (number === null || number < 0) {
        return null;
      }

      return Math.trunc(number);
    }

    /**
     * Converts a string value from Bilibili payloads.
     *
     * @param {unknown} value
     * @returns {string | null}
     */
    static stringValue(value) {
      return typeof value === "string" ? value.trim() || null : null;
    }

    /**
     * Normalizes compact text from Bilibili payloads.
     *
     * @param {unknown} value
     * @returns {string | null}
     */
    static cleanText(value) {
      return SourceAdapter.cleanMetadata(AccountSourceAdapter.stringValue(value));
    }
  }

  /**
   * Retains account lists, owns per-source pagination, and notifies rendering.
   */
  class AccountSourceStore {
    /**
     * Creates independently loaded account sources.
     *
     * @param {() => void} onChange
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    constructor(onChange, recorder = null) {
      this.performance = recorder;
      this.onChange = onChange;
      /** @type {Map<string, AccountSourceRecord>} */
      this.records = new Map();
      this.enabledKinds = new Set(ACCOUNT_SOURCE_ORDER);
      /** Direct saves retain access to folder metadata when the Favorites source is disabled. */
      this.favoriteActionsEnabled = false;
      /** @type {Map<string, AccountSourceRecord>} Cached records keyed by folder id. */
      this.favoriteRecords = new Map();
      /** @type {FavoriteFolderDirectory | null} Owned folders and directory request state. */
      this.favoriteFolders = null;
      /** @type {PerformanceObserver | null} Current-document watch-later additions. */
      this.watchLaterObserver = null;
      this.language = null;
      this.stop();
    }

    /**
     * Returns revealed account items and their pagination state in source order.
     *
     * @returns {VideoListSource[]}
     */
    currentSources() {
      return ACCOUNT_SOURCE_ORDER.map((kind) => this.currentSource(kind))
        .filter(Boolean);
    }

    /** @returns {string | null} Current folder selection, independent of rail availability. */
    currentFavoriteFolderId() {
      return this.records.get(SourceKind.FAVORITES).folderId;
    }

    /**
     * Returns one account source at its expansion depth or with all retained items.
     *
     * @param {string} kind
     * @param {boolean} [includeAll] Includes retained items beyond the visible budget.
     * @returns {VideoListSource | null}
     */
    currentSource(kind, includeAll = false) {
      const record = this.records.get(kind);
      if (!record) {
        throw new Error("Unknown account source kind");
      }
      if (!this.enabledKinds.has(kind)) return null;
      const items = record.items.slice(0, includeAll ? undefined : record.visibleCount);
      const favorite = kind === SourceKind.FAVORITES;
      const folder = favorite ? this.favoriteFolders.items.find((entry) => entry.id === record.folderId) : null;
      return items.length > 0 || favorite
        ? {
            kind,
            ...(favorite ? {
              folderId: record.folderId,
              title: folder?.title,
              isDefaultFolder: Boolean(folder?.isDefault),
              status: record.folderId ? record.status : this.favoriteFolders.status,
              loaded: record.loaded
            } : {}),
            root: null,
            items,
            pagination: {
              hasMore: !includeAll && AccountSourceStore.hasMore(record),
              status: record.status
            }
          }
        : null;
    }

    /**
     * Reveals the cached watch-later batch containing a target without fetching.
     *
     * Watch later matches the archive identity because one to-view record
     * represents the whole archive, not a specific part.
     *
     * Existing expansion is retained. An absent target leaves the source alone.
     *
     * @param {string} targetUrl
     * @returns {VideoListSource | null} Revealed source, or null for no match.
     */
    revealWatchLaterItem(targetUrl) {
      const matchKey = SourceAdapter.matchKeyForUrl(
        SourceKind.WATCH_LATER,
        targetUrl
      );
      if (!matchKey) {
        return null;
      }
      const record = this.records.get(SourceKind.WATCH_LATER);
      const index = record.items.findIndex(
        (item) => SourceAdapter.matchKeyForUrl(
          SourceKind.WATCH_LATER,
          item.targetUrl
        ) === matchKey
      );
      if (index === -1) {
        return null;
      }

      const missingCount = index + 1 - record.visibleCount;
      if (missingCount > 0) {
        record.visibleCount += Math.ceil(missingCount / ACCOUNT_MORE_BATCH_SIZE) *
          ACCOUNT_MORE_BATCH_SIZE;
        this.onChange();
      }
      return this.currentSource(SourceKind.WATCH_LATER);
    }

    /**
     * Returns the full account watch-later count when available.
     *
     * @returns {number | null}
     */
    currentWatchLaterCount() {
      if (!this.enabledKinds.has(SourceKind.WATCH_LATER)) return null;
      return this.records.get(SourceKind.WATCH_LATER).watchLaterCount;
    }

    /**
     * Cancels disabled source requests while retaining their items and expansion.
     * Re-enabling refreshes the retained source on the next account pass.
     * @param {string[]} kinds Enabled account source kinds.
     */
    setEnabledKinds(kinds) {
      const enabled = new Set(kinds);
      for (const kind of ACCOUNT_SOURCE_ORDER) {
        if (enabled.has(kind) || !this.enabledKinds.has(kind)) continue;
        const records = kind === SourceKind.FAVORITES
          ? [this.records.get(kind), ...this.favoriteRecords.values()]
          : [this.records.get(kind)];
        for (const record of records) {
          record.controller?.abort();
          record.controller = null;
          record.loaded = false;
          record.status = AccountSourceStatus.READY;
        }
        if (kind === SourceKind.FAVORITES && !this.favoriteActionsEnabled) this.cancelFavoriteFolderRequest();
      }
      this.enabledKinds = enabled;
      if (!enabled.has(SourceKind.WATCH_LATER)) this.setWatchLaterObservationActive(false);
    }

    /**
     * Observes new add-request completions while the watch-later source is active.
     * Note: Bilibili's native controls use the same to-view add endpoint as the dock.
     * Resource timing signals possible changes; the list response supplies account state.
     * @param {boolean} active
     */
    setWatchLaterObservationActive(active) {
      if (!active || !this.enabledKinds.has(SourceKind.WATCH_LATER)) {
        this.watchLaterObserver?.disconnect();
        this.watchLaterObserver = null;
        const changes = this.records.get(SourceKind.WATCH_LATER)?.watchLaterChanges;
        if (changes) changes.pendingRefresh = false;
        return;
      }
      if (this.watchLaterObserver ||
          !window.PerformanceObserver?.supportedEntryTypes?.includes("resource")) return;
      const observer = new window.PerformanceObserver((list) => {
        if (this.watchLaterObserver !== observer) return;
        this.handleWatchLaterResources(list.getEntries());
      });
      this.watchLaterObserver = observer;
      observer.observe({ type: "resource" });
    }

    /**
     * Coalesces add completions newer than the latest list request into one refresh.
     * Request timestamps also absorb delayed events from extension-owned additions.
     * @param {PerformanceResourceTiming[]} entries
     */
    handleWatchLaterResources(entries) {
      const record = this.records.get(SourceKind.WATCH_LATER);
      const changes = record.watchLaterChanges;
      if (!entries.some((entry) =>
        (entry.initiatorType === "fetch" || entry.initiatorType === "xmlhttprequest") &&
        entry.name.split(/[?#]/u, 1)[0] === WATCH_LATER_ADD_URL &&
        entry.responseEnd > changes.refreshStartedAt
      )) return;
      changes.pendingRefresh = true;
      void this.refreshPendingWatchLaterChanges(record);
    }

    /**
     * Runs one pending refresh after list loading and extension additions settle.
     * @param {AccountSourceRecord} record
     * @returns {Promise<void>}
     */
    async refreshPendingWatchLaterChanges(record) {
      if (!this.watchLaterObserver || this.records.get(SourceKind.WATCH_LATER) !== record ||
          !record.watchLaterChanges.pendingRefresh || record.watchLaterChanges.pendingAdditions ||
          record.controller) return;
      await this.refreshSource(SourceKind.WATCH_LATER);
    }

    /**
     * Keeps folder metadata available to the star independently of the Favorites source.
     * @param {boolean} enabled
     */
    setFavoriteActionsEnabled(enabled) {
      this.favoriteActionsEnabled = enabled;
      if (!enabled && !this.enabledKinds.has(SourceKind.FAVORITES)) this.cancelFavoriteFolderRequest();
    }

    /** Cancels directory work when neither favorite consumer needs it. */
    cancelFavoriteFolderRequest() {
      this.favoriteFolders.controller?.abort();
      this.favoriteFolders.controller = null;
      this.favoriteFolders.promise = null;
      this.favoriteFolders.loaded = false;
      this.favoriteFolders.status = AccountSourceStatus.READY;
    }

    /**
     * Adds an archive and refreshes watch later at its current expansion depth.
     *
     * @param {string} targetUrl
     * @param {string} language
     * @returns {Promise<void>}
     */
    async addWatchLaterItem(targetUrl, language) {
      const identity = AccountSourceStore.watchLaterAddIdentityForUrl(targetUrl);

      if (!identity) {
        throw new Error("Missing watch-later target identity");
      }

      const records = this.records;
      const record = records.get(SourceKind.WATCH_LATER);
      record.watchLaterChanges.pendingAdditions += 1;
      try {
        await AccountSourceStore.addWatchLaterApiItem(identity, this.performance);

        if (records !== this.records) {
          return;
        }

        if (this.language !== UiStrings.normalizeLanguage(language)) {
          await this.refresh(language);
        } else {
          await this.refreshSource(SourceKind.WATCH_LATER);
        }
      } finally {
        record.watchLaterChanges.pendingAdditions -= 1;
        await this.refreshPendingWatchLaterChanges(record);
      }
    }

    /**
     * Deletes an archive from the account and the retained watch-later items.
     *
     * @param {string} aid
     * @param {() => void} [onRemoved] Runs after removal, before source reconciliation.
     * @returns {Promise<void>}
     */
    async deleteWatchLaterItem(aid, onRemoved) {
      const normalizedAid = AccountSourceStore.normalizeAid(aid);

      if (!normalizedAid) {
        throw new Error("Missing watch-later aid");
      }

      const record = this.records.get(SourceKind.WATCH_LATER);
      await AccountSourceStore.deleteWatchLaterApiItem(normalizedAid, this.performance);

      if (this.records.get(SourceKind.WATCH_LATER) !== record) {
        return;
      }

      const wasRefreshing = Boolean(record.controller);
      record.controller?.abort();
      record.controller = null;
      record.status = AccountSourceStatus.READY;
      const didRemove = this.removeWatchLaterItem(normalizedAid);
      const didDecrement = this.decrementWatchLaterCount();
      onRemoved?.();

      if (didRemove || didDecrement || wasRefreshing) {
        this.onChange();
      }

      if (wasRefreshing) {
        await this.refreshSource(SourceKind.WATCH_LATER);
      }
    }

    /**
     * Decrements the loaded account count after a successful deletion.
     *
     * @returns {boolean}
     */
    decrementWatchLaterCount() {
      const record = this.records.get(SourceKind.WATCH_LATER);
      if (record.watchLaterCount === null) {
        return false;
      }

      record.watchLaterCount = Math.max(0, record.watchLaterCount - 1);
      return true;
    }

    /**
     * Removes an archive from visible and retained watch-later items.
     *
     * @param {string} aid
     * @returns {boolean}
     */
    removeWatchLaterItem(aid) {
      const record = this.records.get(SourceKind.WATCH_LATER);
      const items = record.items.filter((item) => item.watchLaterAid !== aid);
      const didRemove = items.length !== record.items.length;
      record.items = items;
      return didRemove;
    }

    /**
     * Loads account sources once per language, or explicitly refreshes them.
     *
     * @param {string} language
     * @param {boolean} [force]
     * @returns {Promise<void>}
     */
    async refresh(language, force = false) {
      const normalizedLanguage = UiStrings.normalizeLanguage(language);

      if (this.language !== normalizedLanguage) {
        const observingWatchLater = this.watchLaterObserver !== null;
        this.stop();
        this.language = normalizedLanguage;
        this.setWatchLaterObservationActive(observingWatchLater);
      }

      await Promise.all(ACCOUNT_SOURCE_ORDER.map((kind) => {
        if (kind === SourceKind.FAVORITES) {
          return this.favoriteFolders.requested ? this.loadFavoriteFolders(true) : undefined;
        }
        const record = this.records.get(kind);
        return !force && (record.loaded || record.controller)
          ? undefined
          : this.refreshSource(kind);
      }));
    }

    /**
     * Refreshes one source while preserving its visible-item budget.
     *
     * @param {string} kind
     * @returns {Promise<void>}
     */
    async refreshSource(kind) {
      if (!this.enabledKinds.has(kind)) return;
      const record = this.records.get(kind);
      if (kind === SourceKind.FAVORITES && !record.folderId) {
        await this.loadFavoriteFolders(true);
        return;
      }
      await this.refreshRecord(record);
    }

    /**
     * Refreshes a retained source instance even if another folder is selected.
     * @param {AccountSourceRecord} record
     */
    async refreshRecord(record) {
      const kind = record.kind;
      if (!this.enabledKinds.has(kind)) return;
      const controller = this.beginRequest(record);
      const url = AccountSourceStore.sourceUrl(record);
      if (record.watchLaterChanges) {
        record.watchLaterChanges.refreshStartedAt = window.performance.now();
        record.watchLaterChanges.pendingRefresh = false;
      }

      try {
        const result = await AccountSourceStore.fetchSourceRecord(
          kind, url, controller.signal, this.language, this.performance
        );

        if (this.isCurrentRequest(record, controller)) {
          record.items = result.source?.items ?? [];
          record.cursor = result.cursor;
          record.cursorKeys.clear();
          record.watchLaterCount = result.watchLaterCount;
          record.status = AccountSourceStatus.READY;
        }
      } catch (error) {
        if (this.isCurrentRequest(record, controller)) {
          if (kind === SourceKind.FAVORITES && error.code === -101) this.clearFavoriteAccount();
          else record.status = AccountSourceStatus.ERROR;
        }
      } finally {
        if (this.isCurrentRequest(record, controller)) {
          record.loaded = true;
          record.controller = null;
          this.onChange();
          if (record.watchLaterChanges) await this.refreshPendingWatchLaterChanges(record);
        }
      }
    }

    /**
     * Reveals retained items or appends one account continuation page.
     * Silent loads retain pages without scheduling a layout reconcile.
     *
     * @param {string} kind
     * @param {object} [options]
     * @param {boolean} [options.notify]
     * @returns {Promise<void>}
     */
    async loadMore(kind, { notify = true } = {}) {
      const record = this.records.get(kind);
      if (!record) {
        throw new Error("Unknown account source kind");
      }
      if (!this.enabledKinds.has(kind)) return;

      if (record.controller || !AccountSourceStore.hasMore(record)) {
        return;
      }

      if (record.items.length > record.visibleCount) {
        record.visibleCount += ACCOUNT_MORE_BATCH_SIZE;
        record.status = AccountSourceStatus.READY;
        if (notify) this.onChange();
        return;
      }

      const cursor = record.cursor;
      const controller = this.beginRequest(record, notify);

      try {
        const result = await AccountSourceStore.fetchSourceRecord(
          kind,
          AccountSourceStore.sourceUrl(record, cursor),
          controller.signal,
          this.language, this.performance
        );

        if (!this.isCurrentRequest(record, controller)) {
          return;
        }

        const seen = new Set(record.items.map(AccountSourceAdapter.itemKey));
        for (const item of result.source?.items ?? []) {
          const key = AccountSourceAdapter.itemKey(item);
          if (!seen.has(key)) {
            seen.add(key);
            record.items.push(item);
          }
        }

        record.visibleCount += ACCOUNT_MORE_BATCH_SIZE;
        record.cursorKeys.add(JSON.stringify(cursor));
        record.cursor = result.cursor &&
          !record.cursorKeys.has(JSON.stringify(result.cursor))
          ? result.cursor
          : null;
        record.status = AccountSourceStatus.READY;
      } catch (error) {
        if (this.isCurrentRequest(record, controller)) {
          if (kind === SourceKind.FAVORITES && error.code === -101) this.clearFavoriteAccount();
          else record.status = AccountSourceStatus.ERROR;
        }
      } finally {
        if (this.isCurrentRequest(record, controller)) {
          record.controller = null;
          if (notify) this.onChange();
        }
      }
    }

    /**
     * Starts a source request and invalidates its previous request.
     *
     * @param {AccountSourceRecord} record
     * @param {boolean} [notify]
     * @returns {AbortController}
     */
    beginRequest(record, notify = true) {
      record.controller?.abort();
      const controller = new AbortController();
      record.controller = controller;
      record.status = AccountSourceStatus.LOADING;
      if (notify) this.onChange();
      return controller;
    }

    /**
     * Rejects completions from canceled requests and earlier store sessions.
     *
     * @param {AccountSourceRecord} record
     * @param {AbortController} controller
     * @returns {boolean}
     */
    isCurrentRequest(record, controller) {
      const current = record.kind === SourceKind.FAVORITES && record.folderId
        ? this.favoriteRecords.get(record.folderId) : this.records.get(record.kind);
      return current === record &&
        record.controller === controller && !controller.signal.aborted;
    }

    /**
     * Cancels account work and resets the retained lists and expansion state.
     */
    stop() {
      this.setWatchLaterObservationActive(false);
      for (const record of this.records.values()) {
        record.controller?.abort();
      }

      this.favoriteFolders?.controller?.abort();
      for (const record of this.favoriteRecords.values()) record.controller?.abort();
      this.favoriteRecords.clear();
      this.favoriteFolders = {
        accountId: null, items: [], requested: false, requestedFolderId: null,
        loaded: false, status: AccountSourceStatus.READY, controller: null, promise: null
      };
      this.records = new Map(ACCOUNT_SOURCE_ORDER.map((kind) => [kind, AccountSourceStore.createRecord(kind)]));
      this.language = null;
    }

    /** Creates a list record shared by singleton sources and favorite folders. */
    static createRecord(kind, folderId = null) {
      return {
        kind, folderId, items: [],
        visibleCount: kind === SourceKind.WATCH_LATER ? ACCOUNT_WATCH_LATER_INITIAL_SIZE
          : kind === SourceKind.FAVORITES ? ACCOUNT_FAVORITES_PAGE_SIZE : ACCOUNT_HISTORY_PAGE_SIZE,
        cursor: null, cursorKeys: new Set(), watchLaterCount: null,
        watchLaterChanges: kind === SourceKind.WATCH_LATER
          ? { refreshStartedAt: -1, pendingRefresh: false, pendingAdditions: 0 } : null,
        loaded: false, status: AccountSourceStatus.READY, controller: null
      };
    }

    /**
     * Resolves the first or next request for an account source.
     * Note: Favorites uses numbered pages; history supplies an opaque cursor.
     * @param {AccountSourceRecord} record
     * @param {HistoryCursor | number | null} [cursor]
     * @returns {string}
     */
    static sourceUrl(record, cursor = null) {
      if (record.kind === SourceKind.FAVORITES) {
        const url = new URL(FAVORITES_SOURCE_URL);
        for (const [key, value] of Object.entries({
          media_id: record.folderId, pn: cursor ?? 1, ps: ACCOUNT_FAVORITES_PAGE_SIZE,
          order: "mtime", type: 0, tid: 0, platform: "web"
        })) url.searchParams.set(key, String(value));
        return url.href;
      }
      if (record.kind === SourceKind.WATCH_LATER) return WATCH_LATER_SOURCE_URL;
      return cursor ? AccountSourceStore.historyUrlFor(cursor) : HISTORY_SOURCE_URL;
    }

    /** Drops account-private folder data when the authenticated account changes. */
    clearFavoriteAccount(accountId = null) {
      for (const record of this.favoriteRecords.values()) record.controller?.abort();
      this.favoriteRecords.clear();
      this.records.set(SourceKind.FAVORITES, AccountSourceStore.createRecord(SourceKind.FAVORITES));
      Object.assign(this.favoriteFolders, {
        accountId, items: [], loaded: false,
        status: accountId ? AccountSourceStatus.LOADING : AccountSourceStatus.SIGNED_OUT
      });
      this.onChange();
    }

    /**
     * Loads the folder picker and the selected rail's cards on demand.
     * @param {boolean} [force] Refreshes the directory, including account identity.
     * @returns {Promise<void>}
     */
    async loadFavoriteFolders(force = false) {
      if (!this.enabledKinds.has(SourceKind.FAVORITES)) return;
      const directory = this.favoriteFolders;
      directory.requested = true;
      await this.loadFavoriteFolderDirectory(force);
      if (this.favoriteFolders !== directory || !directory.loaded) return;
      const record = this.records.get(SourceKind.FAVORITES);
      if (record.folderId && !record.loaded && !record.controller) await this.refreshSource(SourceKind.FAVORITES);
    }

    /**
     * Restores the account's selected or default folder without loading or opening a rail.
     * @param {boolean} [force] Refreshes folder metadata and account identity.
     * @returns {Promise<void>}
     */
    async loadFavoriteFolderDirectory(force = false) {
      if (!this.enabledKinds.has(SourceKind.FAVORITES) && !this.favoriteActionsEnabled) return;
      const directory = this.favoriteFolders;
      if (directory.promise) return directory.promise;
      if (directory.loaded && !force) return;
      const controller = new AbortController();
      directory.controller = controller;
      directory.status = AccountSourceStatus.LOADING;
      this.onChange();
      const current = () => this.favoriteFolders === directory &&
        directory.controller === controller && !controller.signal.aborted;
      directory.promise = (async () => {
        try {
          const account = await AccountSourceStore.fetchApiPayload(ACCOUNT_NAV_URL, controller.signal, this.performance);
          if (!current()) return;
          if (account.code === -101 || (account.code === 0 && account.data?.isLogin === false)) {
            this.clearFavoriteAccount();
            directory.requestedFolderId = null;
            return;
          }
          const accountId = FavoriteFolderPreference.normalizeId(account.data?.mid);
          if (account.code !== 0 || !accountId) throw new Error("Account identity unavailable");
          if (directory.accountId !== accountId) this.clearFavoriteAccount(accountId);
          const url = new URL(FAVORITE_FOLDERS_URL);
          url.searchParams.set("up_mid", accountId);
          const payload = await AccountSourceStore.fetchApiPayload(url.href, controller.signal, this.performance);
          if (!current()) return;
          if (payload.code === -101) { this.clearFavoriteAccount(); return; }
          if (payload.code !== 0 || !(Array.isArray(payload.data?.list) || payload.data?.count === 0)) {
            throw new Error("Favorite folders unavailable");
          }
          const seen = new Set();
          directory.items = (payload.data.list ?? []).flatMap((entry) => {
            const id = FavoriteFolderPreference.normalizeId(entry?.id);
            const title = AccountSourceAdapter.cleanText(entry?.title);
            if (!id || !title || seen.has(id)) return [];
            seen.add(id);
            // Note: Bilibili clears attr bit 1 for its default folder, independently of title or order.
            return [{ id, title, count: AccountSourceAdapter.nonNegativeInteger(entry.media_count),
              isDefault: Number.isInteger(entry.attr) && entry.attr >= 0 &&
                !(entry.attr & FAVORITE_CUSTOM_FOLDER_FLAG) }];
          });
          for (const [id, record] of this.favoriteRecords) {
            if (seen.has(id)) continue;
            record.controller?.abort();
            this.favoriteRecords.delete(id);
          }
          const remembered = directory.requestedFolderId || this.records.get(SourceKind.FAVORITES).folderId ||
            FavoriteFolderPreference.read(accountId);
          const selected = directory.items.find((folder) => folder.id === remembered) ??
            directory.items.find((folder) => folder.isDefault);
          directory.requestedFolderId = null;
          directory.loaded = true;
          directory.status = AccountSourceStatus.READY;
          if (selected) {
            this.setFavoriteFolderSelection(selected.id);
          } else {
            this.records.set(SourceKind.FAVORITES, AccountSourceStore.createRecord(SourceKind.FAVORITES));
            FavoriteFolderPreference.write(accountId, null);
          }
        } catch (_error) {
          if (current()) directory.status = AccountSourceStatus.ERROR;
        } finally {
          if (current()) {
            directory.controller = null;
            directory.promise = null;
            this.onChange();
          }
        }
      })();
      return directory.promise;
    }

    /**
     * Loads the selected folder's first page once its rail is shown.
     * A finished request, including a failed one, waits for an explicit retry.
     */
    loadSelectedFavoriteFolder() {
      const record = this.records.get(SourceKind.FAVORITES);
      if (!this.enabledKinds.has(SourceKind.FAVORITES) || !record.folderId ||
          record.loaded || record.controller) return;
      this.favoriteFolders.requested = true;
      void this.refreshSource(SourceKind.FAVORITES);
    }

    /** Selects a validated folder and reuses its retained cards and continuation. */
    async selectFavoriteFolder(folderId) {
      if (!this.enabledKinds.has(SourceKind.FAVORITES)) return;
      this.favoriteFolders.requested = true;
      const record = this.setFavoriteFolderSelection(folderId);
      if (record && !record.loaded && !record.controller) await this.refreshSource(SourceKind.FAVORITES);
    }

    /**
     * Shares one validated selection between the rail and direct saves.
     * @param {string} folderId
     * @returns {AccountSourceRecord | null}
     */
    setFavoriteFolderSelection(folderId) {
      if (!this.favoriteFolders.items.some((folder) => folder.id === folderId)) return null;
      let record = this.favoriteRecords.get(folderId);
      if (!record) {
        record = AccountSourceStore.createRecord(SourceKind.FAVORITES, folderId);
        this.favoriteRecords.set(folderId, record);
      }
      this.favoriteFolders.requestedFolderId = null;
      this.records.set(SourceKind.FAVORITES, record);
      FavoriteFolderPreference.write(this.favoriteFolders.accountId, folderId);
      this.onChange();
      return record;
    }

    /** Validates a navigation or refresh hint before fetching the requested folder. */
    restoreFavoriteFolder(folderId) {
      const id = FavoriteFolderPreference.normalizeId(folderId);
      if (id && this.records.get(SourceKind.FAVORITES).folderId !== id) {
        this.favoriteFolders.requestedFolderId = id;
        void this.loadFavoriteFolders(true);
      }
    }

    /**
     * Adds an archive to the folder captured at click time, after account and favorite checks.
     * The guard cancels preparatory work when the page or feature state changes.
     * @param {string} targetUrl
     * @param {string | null} folderId Current selection, or null to restore it on demand.
     * @param {() => boolean} canAdd
     * @param {AbortSignal} signal Cancels reads; a submitted save finishes independently.
     * @returns {Promise<{ aid: string, accountId: string, folderId: string, alreadySaved: boolean } | null>}
     */
    async addFavoriteItem(targetUrl, folderId, canAdd, signal) {
      const identity = SourceAdapter.archiveIdentityForUrl(targetUrl);
      const directory = this.favoriteFolders;
      if (!identity) throw new Error("Archive identity unavailable");
      if (signal.aborted || !canAdd()) return null;
      if (!directory.loaded) await this.loadFavoriteFolderDirectory();
      if (this.favoriteFolders !== directory || signal.aborted || !canAdd()) return null;
      folderId ??= this.currentFavoriteFolderId();
      const accountId = directory.accountId;
      const current = () => this.favoriteFolders === directory && directory.accountId === accountId &&
        directory.items.some((folder) => folder.id === folderId) &&
        !signal.aborted && canAdd();
      if (!accountId || !directory.items.some((folder) => folder.id === folderId)) {
        throw new Error("No selected favorite folder");
      }
      if (!current()) return null;
      const account = await AccountSourceStore.fetchApiPayload(ACCOUNT_NAV_URL, signal, this.performance);
      if (!current()) return null;
      if (account.code !== 0 || account.data?.isLogin !== true ||
          FavoriteFolderPreference.normalizeId(account.data.mid) !== accountId) {
        if (account.code === -101 || account.code === 0) this.clearFavoriteAccount();
        throw new Error("Favorite account changed");
      }
      const aid = identity.queryName === "aid" ? FavoriteFolderPreference.normalizeId(identity.queryValue) :
        await AccountSourceStore.archiveAidForIdentity(identity, signal, this.performance);
      if (!aid) throw new Error("Archive identity unavailable");
      if (!current()) return null;
      const alreadySaved = await AccountSourceStore.isFavorite(aid, signal, this.performance);
      if (!current()) return null;
      if (alreadySaved) return { aid, accountId, folderId, alreadySaved: true };

      const body = AccountSourceStore.csrfApiBody();
      body.set("rid", aid);
      body.set("type", String(FAVORITE_ARCHIVE_TYPE));
      body.set("add_media_ids", folderId);
      body.set("del_media_ids", "");
      body.set("platform", "web");
      const result = await AccountSourceStore.postApiPayload(FAVORITE_ADD_URL, body, this.performance);
      if (!AccountSourceStore.isSuccessfulPayload(result)) throw new Error("Favorite addition failed");

      if (this.favoriteFolders === directory && directory.accountId === accountId) {
        const record = this.favoriteRecords.get(folderId);
        if (record) {
          const shouldRefresh = record.loaded || record.controller !== null;
          record.loaded = false;
          if (shouldRefresh) void this.refreshRecord(record);
        }
        void this.loadFavoriteFolderDirectory(true);
      }
      return { aid, accountId, folderId, alreadySaved: false };
    }

    /**
     * Replays one favorite membership change in its original folder.
     * Note: Bilibili's deal endpoint adds and removes membership by folder id.
     * @param {string} aid
     * @param {string} folderId
     * @param {boolean} present
     */
    async setFavoriteMembership(aid, folderId, present) {
      const directory = this.favoriteFolders;
      const body = AccountSourceStore.csrfApiBody();
      body.set("rid", aid);
      body.set("type", String(FAVORITE_ARCHIVE_TYPE));
      body.set("add_media_ids", present ? folderId : "");
      body.set("del_media_ids", present ? "" : folderId);
      body.set("platform", "web");
      const payload = await AccountSourceStore.postApiPayload(FAVORITE_ADD_URL, body, this.performance);
      if (!AccountSourceStore.isSuccessfulPayload(payload)) {
        throw new Error(typeof payload?.message === "string" && payload.message !== "0"
          ? payload.message : UiStrings.message(UiMessage.OPERATION_HISTORY_FAILED, this.language));
      }
      if (this.favoriteFolders !== directory) return;
      const record = this.favoriteRecords.get(folderId);
      if (record) {
        record.loaded = false;
        void this.refreshRecord(record);
      }
      if (directory.requested || directory.loaded) void this.loadFavoriteFolderDirectory(true);
    }

    /**
     * Resolves a BV route through the same video metadata endpoint used by previews.
     * Note: the favorite endpoint accepts an archive id rather than a BV id.
     * @param {ArchiveVideoIdentity} identity
     * @param {AbortSignal} signal
     * @returns {Promise<string>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async archiveAidForIdentity(identity, signal, recorder = null) {
      const payload = await AccountSourceStore.fetchApiPayload(VideoPreviewStore.sourceUrl(identity), signal, recorder);
      const aid = FavoriteFolderPreference.normalizeId(payload?.data?.aid);
      if (!AccountSourceStore.isSuccessfulPayload(payload) || !aid) throw new Error("Archive identity unavailable");
      return aid;
    }

    /**
     * Reads the account's favorite state for one archive.
     * @param {string} aid
     * @param {AbortSignal} [signal]
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     * @returns {Promise<boolean>}
     */
    static async isFavorite(aid, signal, recorder = null) {
      const url = new URL(FAVORITE_STATUS_URL);
      url.searchParams.set("aid", aid);
      const payload = await AccountSourceStore.fetchApiPayload(url.href, signal, recorder);
      if (!AccountSourceStore.isSuccessfulPayload(payload) || typeof payload.data?.favoured !== "boolean") {
        throw new Error("Favorite state unavailable");
      }
      return payload.data.favoured;
    }

    /**
     * Returns whether retained items or an account continuation remain.
     *
     * @param {AccountSourceRecord} record
     * @returns {boolean}
     */
    static hasMore(record) {
      return record.items.length > record.visibleCount || Boolean(record.cursor);
    }

    /**
     * Builds the next history request from Bilibili's continuation fields.
     *
     * @param {HistoryCursor} cursor
     * @returns {string}
     */
    static historyUrlFor(cursor) {
      const url = new URL(HISTORY_SOURCE_URL);
      url.searchParams.set("max", String(cursor.max));
      url.searchParams.set("view_at", String(cursor.viewAt));
      url.searchParams.set("business", cursor.business);
      return url.href;
    }

    /**
     * Returns the archive identity accepted by Bilibili's to-view add endpoint.
     *
     * @param {string} targetUrl
     * @returns {ArchiveVideoIdentity | null}
     */
    static watchLaterAddIdentityForUrl(targetUrl) {
      const identity = SourceAdapter.archiveIdentityForUrl(targetUrl);

      if (identity?.queryName === "aid" || identity?.queryName === "bvid") {
        return identity;
      }

      return null;
    }

    /**
     * Fetches and normalizes one account-backed source.
     *
     * @param {string} kind
     * @param {string} url
     * @param {AbortSignal} signal
     * @param {string} language
     * @returns {Promise<AccountSourceFetchRecord>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async fetchSourceRecord(kind, url, signal, language, recorder = null) {
      const payload = await AccountSourceStore.fetchApiPayload(url, signal, recorder);

      if (!AccountSourceStore.isSuccessfulPayload(payload)) {
        throw Object.assign(new Error("Account source request failed"), { code: payload?.code });
      }

      if (kind === SourceKind.FAVORITES &&
          !Array.isArray(payload.data?.medias) && payload.data?.medias !== null) {
        throw new Error("Favorite media list unavailable");
      }

      return {
        kind,
        source: AccountSourceAdapter.sourceFromPayload(kind, payload, language),
        cursor: kind === SourceKind.HISTORY
          ? AccountSourceAdapter.historyCursorFromPayload(payload)
          : kind === SourceKind.FAVORITES && payload.data?.has_more &&
              AccountSourceAdapter.entriesFromPayload(payload).length
            ? Number(new URL(url).searchParams.get("pn")) + 1 : null,
        watchLaterCount: kind === SourceKind.WATCH_LATER
          ? AccountSourceAdapter.watchLaterCountFromPayload(payload)
          : null
      };
    }

    /**
     * Adds one archive to the current account's watch-later list.
     *
     * Note: Bilibili's to-view add endpoint accepts a BV id or archive id plus
     * the current account CSRF token. Bangumi routes are not archive targets.
     *
     * @param {ArchiveVideoIdentity} identity
     * @returns {Promise<void>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async addWatchLaterApiItem(identity, recorder = null) {
      const body = AccountSourceStore.csrfApiBody();
      body.set(identity.queryName, identity.queryValue);

      const payload = await AccountSourceStore.postApiPayload(
        WATCH_LATER_ADD_URL,
        body, recorder
      );

      if (!AccountSourceStore.isSuccessfulPayload(payload)) {
        throw new Error("Watch-later addition failed");
      }
    }

    /**
     * Deletes one archive from the current account's watch-later list.
     *
     * Note: Bilibili's to-view deletion endpoint takes an archive id and the
     * current account CSRF token instead of a card URL.
     *
     * @param {string} aid
     * @returns {Promise<void>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async deleteWatchLaterApiItem(aid, recorder = null) {
      const body = AccountSourceStore.csrfApiBody();
      body.set("aid", aid);

      const payload = await AccountSourceStore.postApiPayload(
        WATCH_LATER_DELETE_URL,
        body, recorder
      );

      if (!AccountSourceStore.isSuccessfulPayload(payload)) {
        throw new Error("Watch-later deletion failed");
      }
    }

    /**
     * Builds a form body containing the account CSRF token.
     *
     * @returns {URLSearchParams}
     */
    static csrfApiBody() {
      const csrfToken = AccountSourceStore.csrfToken();

      if (!csrfToken) {
        throw new Error("Missing Bilibili CSRF token");
      }

      const body = new URLSearchParams();
      body.set("csrf", csrfToken);
      return body;
    }

    /**
     * Fetches a Bilibili JSON payload with the current account cookies.
     *
     * Note: Bilibili account endpoints require the page's login cookies and may
     * return an application-level error when the visitor is signed out.
     *
     * @param {string} url
     * @param {AbortSignal} signal
     * @returns {Promise<object>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async fetchApiPayload(url, signal, recorder = null) {
      return AccountSourceStore.requestApiPayload(url, { signal }, recorder);
    }

    /**
     * Posts a Bilibili form request with the current account cookies.
     *
     * @param {string} url
     * @param {URLSearchParams} body
     * @returns {Promise<object>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async postApiPayload(url, body, recorder = null) {
      return AccountSourceStore.requestApiPayload(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body
      }, recorder);
    }

    /**
     * Requests and parses one Bilibili JSON payload.
     *
     * @param {string} url
     * @param {RequestInit} [options]
     * @returns {Promise<object>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async requestApiPayload(url, options = {}, recorder = null) {
      const sample = recorder?.beginRequest();
      try {
        const response = await fetch(url, {
          ...options,
          credentials: "include",
          headers: {
            Accept: "application/json, text/plain, */*",
            ...(options.headers ?? {})
          }
        });
        if (!response.ok) {
          throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
        }
        const payload = AccountSourceStore.parseApiPayload(await response.text());
        recorder?.endRequest(sample, !AccountSourceStore.isSuccessfulPayload(payload));
        return payload;
      } catch (error) {
        recorder?.endRequest(sample, true, options.signal?.aborted || error.name === "AbortError");
        throw error;
      }
    }

    /**
     * Reads Bilibili's CSRF token from document cookies.
     *
     * @returns {string | null}
     */
    static csrfToken() {
      const cookies = document.cookie.split(";");

      for (const cookie of cookies) {
        const [rawName, ...rawValueParts] = cookie.split("=");
        const name = rawName.trim();

        if (name !== BILIBILI_CSRF_COOKIE_NAME) {
          continue;
        }

        const value = rawValueParts.join("=").trim();

        return value ? decodeURIComponent(value) : null;
      }

      return null;
    }

    /**
     * Normalizes an archive id used by the watch-later API.
     *
     * @param {unknown} aid
     * @returns {string | null}
     */
    static normalizeAid(aid) {
      const text = typeof aid === "string" ? aid.trim() : "";

      return /^\d+$/u.test(text) ? text : null;
    }

    /**
     * Parses one JSON API response.
     *
     * @param {string} text
     * @returns {object}
     */
    static parseApiPayload(text) {
      return JSON.parse(text);
    }

    /**
     * Returns true when a Bilibili API payload is successful.
     *
     * @param {object} payload
     * @returns {boolean}
     */
    static isSuccessfulPayload(payload) {
      return payload?.code === 0;
    }
  }

  /**
   * Fetches missing previews for the rail window and caches page-session results.
   */
  class VideoPreviewStore {
    /**
     * Creates a preview store.
     *
     * @param {() => void} onChange
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    constructor(onChange, recorder = null) {
      this.performance = recorder;
      this.onChange = onChange;
      this.enabled = true;
      /** @type {Map<string, VideoPreviewRecord>} */
      this.records = new Map();
      this.queue = [];
      this.controllers = new Map();
    }

    /**
     * Replaces preview demand with visible cards followed by nearby cards.
     *
     * Off-window requests are canceled; completed results remain cached.
     *
     * @param {VideoItem[]} items
     */
    setDemand(items) {
      const wanted = new Map();
      for (const item of this.enabled ? items : []) {
        const identity = this.previewIdentityForItem(item);
        if (identity) {
          wanted.set(identity.key, identity);
        }
      }

      for (const identity of this.queue) {
        this.records.delete(identity.key);
      }
      this.queue = [];

      for (const [key, controller] of this.controllers) {
        if (!wanted.has(key)) {
          this.controllers.delete(key);
          if (this.records.get(key)?.state === "loading") {
            this.records.delete(key);
          }
          controller.abort();
        }
      }

      for (const identity of wanted.values()) {
        if (!this.records.has(identity.key)) {
          this.records.set(identity.key, { state: "queued", identity });
          this.queue.push(identity);
        }
      }
      this.pump();
    }

    /**
     * Applies a cached thumbnail without starting a request.
     *
     * @param {VideoItem} item
     * @returns {VideoItem}
     */
    hydrateItem(item) {
      if (!this.enabled) return item;
      if (SourceAdapter.usableThumbnailUrl(item.thumbnailUrl)) {
        return item;
      }

      const identity = this.previewIdentityForItem(item);
      if (!identity) {
        return item;
      }

      const record = this.records.get(identity.key);
      if (record?.state === "available" && record.thumbnailUrl) {
        this.performance?.count(PerformanceCounter.CACHE);
        return {
          ...item,
          thumbnailUrl: record.thumbnailUrl
        };
      }

      return item;
    }

    /** Cancels pending enrichment when disabled; native thumbnails remain intact. */
    setEnabled(enabled) {
      this.enabled = enabled;
      if (!enabled) this.setDemand([]);
    }

    /**
     * Returns the archive identity needed for one missing preview request.
     *
     * @param {VideoItem} item
     * @returns {ArchiveVideoIdentity | null}
     */
    previewIdentityForItem(item) {
      return SourceAdapter.usableThumbnailUrl(item.thumbnailUrl)
        ? null
        : SourceAdapter.archiveIdentityForUrl(item.targetUrl);
    }

    /**
     * Starts queued preview requests up to the concurrency limit.
     */
    pump() {
      while (
        this.controllers.size < MAX_CONCURRENT_VIDEO_PREVIEW_FETCHES &&
        this.queue.length > 0
      ) {
        const identity = this.queue.shift();
        const record = this.records.get(identity.key);

        if (record?.state !== "queued") {
          continue;
        }

        this.startFetch(identity);
      }
    }

    /**
     * Starts one preview fetch and records its advisory result.
     *
     * @param {ArchiveVideoIdentity} identity
     */
    startFetch(identity) {
      const controller = new AbortController();

      this.controllers.set(identity.key, controller);
      this.records.set(identity.key, {
        state: "loading",
        identity
      });

      VideoPreviewStore.fetchPreview(identity, controller.signal, this.performance)
        .then((thumbnailUrl) => {
          if (this.controllers.get(identity.key) !== controller) {
            return;
          }

          if (thumbnailUrl) {
            this.records.set(identity.key, {
              state: "available",
              thumbnailUrl
            });
            this.onChange();
            return;
          }

          this.records.set(identity.key, { state: "unavailable" });
        })
        .catch(() => {
          if (this.controllers.get(identity.key) !== controller) {
            return;
          }

          this.records.set(identity.key, { state: "unavailable" });
        })
        .finally(() => {
          if (this.controllers.get(identity.key) !== controller) {
            return;
          }

          this.controllers.delete(identity.key);
          this.pump();
        });
    }

    /**
     * Cancels pending preview requests and clears the page-session cache.
     */
    stop() {
      this.setDemand([]);
      this.records.clear();
    }

    /**
     * Fetches one archive cover from Bilibili video metadata.
     *
     * Note: Bilibili can return application-level errors for private, deleted,
     * or unavailable videos. Those videos keep the title placeholder.
     *
     * @param {ArchiveVideoIdentity} identity
     * @param {AbortSignal} signal
     * @returns {Promise<string | null>}
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    static async fetchPreview(identity, signal, recorder = null) {
      const payload = await AccountSourceStore.fetchApiPayload(
        VideoPreviewStore.sourceUrl(identity),
        signal, recorder
      );

      if (!AccountSourceStore.isSuccessfulPayload(payload)) {
        return null;
      }

      return SourceAdapter.usableThumbnailUrl(payload?.data?.pic);
    }

    /**
     * Builds a Bilibili video-info URL for one archive identity.
     *
     * @param {ArchiveVideoIdentity} identity
     * @returns {string}
     */
    static sourceUrl(identity) {
      const url = new URL(VIDEO_INFO_SOURCE_URL);
      url.searchParams.set(identity.queryName, identity.queryValue);

      return url.href;
    }
  }

  /**
   * Merges page-owned sources with account-backed sources by closed source kind.
   */
  class SourceMerger {
    /**
     * Combines source lists and returns them in canonical source order.
     *
     * @param {VideoListSource[]} pageSources
     * @param {VideoListSource[]} accountSources
     * @returns {VideoListSource[]}
     */
    static merge(pageSources, accountSources) {
      const byKind = new Map();

      for (const source of [...pageSources, ...accountSources]) {
        byKind.set(source.kind, source);
      }

      return SOURCE_ORDER
        .map((kind) => byKind.get(kind))
        .filter(Boolean);
    }
  }

  /**
   * Retains read-only extracted items by native root and source kind.
   * Mutation delivery invalidates affected roots before reconciliation. Route
   * changes, explicit refresh, and observation shutdown clear all retained items.
   */
  class SourceItemCache {
    /** @param {Document} document */
    constructor(document) {
      this.document = document;
      this.routeKey = null;
      /** @type {Map<Element, Map<string, VideoItem[]>>} */
      this.roots = new Map();
    }

    /** Releases native roots and their extracted records. */
    clear() {
      this.roots.clear();
    }

    /** Keeps route-dependent parts, current markers, and recommendations fresh. */
    beginPass() {
      const routeKey = SourceAdapter.currentWatchRouteKey();
      if (routeKey !== this.routeKey) this.clear();
      this.routeKey = routeKey;
    }

    /**
     * Extracts each root and kind only after invalidation, including empty results.
     * @param {SourceAdapter} adapter
     * @param {SourceDiscoveryPass} scan
     * @returns {VideoItem[]}
     */
    read(adapter, scan) {
      let kinds = this.roots.get(adapter.root);
      if (!kinds) {
        kinds = new Map();
        this.roots.set(adapter.root, kinds);
      }
      if (!kinds.has(adapter.kind)) kinds.set(adapter.kind, adapter.extractItems(scan));
      return kinds.get(adapter.kind);
    }

    /** Drops roots that no longer participate in source discovery. @param {Set<Element>} roots */
    retain(roots) {
      for (const root of this.roots.keys()) {
        if (!roots.has(root)) this.roots.delete(root);
      }
    }

    /**
     * Invalidates source content, inherited attributes, and moved roots.
     * Unrelated sibling edits leave source records reusable. Head edits invalidate
     * computed-background thumbnails because stylesheets can affect any source.
     * @param {MutationRecord[]} mutations Page-owned mutations from the controller.
     */
    invalidate(mutations) {
      for (const mutation of mutations) {
        if (this.document.head?.contains(mutation.target)) {
          this.clear();
          return;
        }
        for (const root of this.roots.keys()) {
          const changed = root.contains(mutation.target) ||
            (mutation.type === "attributes" && mutation.target.contains(root)) ||
            (mutation.type === "childList" &&
              [...mutation.addedNodes, ...mutation.removedNodes].some((node) => node.contains(root)));
          if (changed) this.roots.delete(root);
        }
      }
    }

    /**
     * Invalidates sources whose native image selected a loaded resource.
     * Note: Bilibili lazy images can update currentSrc after their attribute mutation.
     * @param {Node} target
     * @returns {boolean} Whether a cached source needs reconciliation.
     */
    invalidateImage(target) {
      let changed = false;
      for (const root of this.roots.keys()) {
        if (root.contains(target)) {
          this.roots.delete(root);
          changed = true;
        }
      }
      return changed;
    }
  }

  /**
   * Shares source-root DOM reads within one synchronous discovery pass.
   * Each findSources call creates a fresh pass, including explicit rail refresh.
   * Cached arrays are read-only; source-kind filtering creates separate arrays.
   */
  class SourceDiscoveryPass {
    /** @param {RegionDiscovery} discovery */
    constructor(discovery) {
      this.discovery = discovery;
      this.queries = new Map();
      this.targets = new Map();
      this.kindTargets = new Map();
      this.archives = new Map();
      this.roots = new Map();
      this.validRoots = new Map();
      this.headings = new Map();
    }

    /** Returns each document selector's matches in native order. */
    queryAll(selector) {
      return this.read(this.queries, selector, () => DomProbe.queryAll(this.discovery.document, selector));
    }

    /** Returns the playable targets below a root. @param {Element} root */
    videoTargetsIn(root) {
      return this.read(this.targets, root, () => SourceAdapter.videoTargetsIn(root));
    }

    /** Shares kind-specific targets between score bounds and extraction. @param {SourceAdapter} adapter */
    targetsFor(adapter) {
      const kinds = this.read(this.kindTargets, adapter.root, () => new Map());
      return this.read(kinds, adapter.kind, () => adapter.videoTargets(this));
    }

    /** Shares archive targets between parts and collection extraction. */
    archiveTargetsIn(root) {
      return this.read(this.archives, root, () => SourceAdapter.videoPodArchiveTargetsIn(root));
    }

    /** Resolves a candidate element once across overlapping source selectors. */
    rootForElement(element) {
      return this.read(this.roots, element, () => this.discovery.sourceRootForElement(element, this));
    }

    /** Validates each resolved root once across source kinds. */
    isValidRoot(root) {
      return this.read(this.validRoots, root, () => this.discovery.isValidSourceRoot(root, this));
    }

    /** Shares heading text between source-kind matching and root scoring. */
    headingText(root) {
      return this.read(this.headings, root, () => this.discovery.sourceHeadingText(root, this));
    }

    /**
     * Retains one read, including empty or invalid results, for this pass.
     * @template K, V
     * @param {Map<K, V>} values
     * @param {K} key
     * @param {() => V} read
     * @returns {V}
     */
    read(values, key, read) {
      if (!values.has(key)) values.set(key, read());
      return values.get(key);
    }
  }

  /**
   * Discovers page-owned player, comment, and source regions for one watch page.
   */
  class RegionDiscovery {
    /**
     * Owns region discovery and cached native source items for a document.
     *
     * @param {Document} document
     */
    constructor(document) {
      this.document = document;
      this.sourceItems = new SourceItemCache(document);
    }

    /**
     * Discovers the current watch page regions.
     *
     * @param {DiscoveryProfile | null} [profile] Measures existing reads while recording.
     * @returns {DiscoveredRegions}
     */
    discover(profile = null) {
      const comments = this.measure(profile, DiscoveryStep.COMMENTS, () => {
        const candidate = this.findCommentRegion();
        return this.hasUsableCommentContent(candidate) ? candidate : null;
      });

      return {
        player: this.measure(profile, DiscoveryStep.PLAYER, () => this.findPlayerRegion()),
        ...this.measure(profile, DiscoveryStep.METADATA, () => ({
          title: this.findWatchTitle(), description: this.findVideoDescription(),
          tags: this.findVideoTags(), uploader: this.findUploaderInfo(), publishedAt: this.findPublishDate()
        })),
        actions: this.measure(profile, DiscoveryStep.ACTIONS, () => this.findActions()),
        accountControl: this.measure(profile, DiscoveryStep.ACCOUNT, () => this.findAccountControl()),
        comments,
        commentState: comments
          ? CommentPaneState.LOADED
          : CommentPaneState.RETRY,
        sources: this.findSources(profile)
      };
    }

    /** Runs each existing read once, with an optional per-pass discovery measurement. */
    measure(profile, step, read) {
      return profile ? profile.measure(step, read) : read();
    }

    /**
     * Finds the Bilibili player region.
     *
     * @returns {Element | null}
     */
    findPlayerRegion() {
      const candidates = this.candidatesForSelectors(PLAYER_SELECTORS, true);

      for (const candidate of candidates) {
        const region = DomProbe.closestBySelectors(candidate, PLAYER_SELECTORS);

        if (this.isPlayerRegion(region)) {
          return region;
        }
      }

      return null;
    }

    /**
     * Finds the current watch title for extension-owned player chrome.
     *
     * @returns {string | null}
     */
    findWatchTitle() {
      for (const selector of WATCH_TITLE_SELECTORS) {
        for (const element of DomProbe.queryAll(this.document, selector)) {
          if (DomProbe.isOwned(element)) {
            continue;
          }

          const title = this.watchTitleFor(element);

          if (title) {
            return title;
          }
        }
      }

      const metaTitle = this.document.querySelector(
        "meta[property='og:title'], meta[name='title']"
      );

      if (metaTitle instanceof HTMLMetaElement) {
        return RegionDiscovery.cleanWatchTitle(metaTitle.content);
      }

      return RegionDiscovery.cleanWatchTitle(this.document.title);
    }

    /**
     * Extracts title text from one candidate title element.
     *
     * @param {Element} element
     * @returns {string | null}
     */
    watchTitleFor(element) {
      return RegionDiscovery.cleanWatchTitle(
        element.getAttribute("title") ||
          element.getAttribute("aria-label") ||
          DomProbe.compactText(element)
      );
    }

    /**
     * Normalizes watch title text from DOM and metadata sources.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanWatchTitle(value) {
      const title = (value ?? "")
        .replace(/\s+/g, " ")
        .replace(/\s*[-_]\s*哔哩哔哩.*$/u, "")
        .replace(/\s*[-_]\s*bilibili.*$/iu, "")
        .trim();

      return title || null;
    }

    /**
     * Finds the current video's page-owned description region.
     *
     * @returns {Element | null}
     */
    findVideoDescription() {
      for (const element of this.videoDescriptionCandidates()) {
        const description = RegionDiscovery.cleanVideoDescription(
          typeof element.innerText === "string"
            ? element.innerText
            : DomProbe.compactText(element)
        );

        if (description) {
          return element;
        }
      }

      return null;
    }

    /**
     * Returns likely current-video description elements.
     *
     * @returns {Element[]}
     */
    videoDescriptionCandidates() {
      const candidates = [];

      for (const selector of VIDEO_DESCRIPTION_SELECTORS) {
        candidates.push(...DomProbe.queryAll(this.document, selector));
      }

      return DomProbe.unique(candidates).filter(
        (element) =>
          !DomProbe.isOwned(element) &&
          !element.closest(UPLOADER_CONTEXT_SELECTOR) &&
          (element.closest(VIDEO_DESCRIPTION_ROOT_SELECTOR) ||
            !element.closest(SOURCE_BOUNDARY_SELECTOR))
      );
    }

    /**
     * Normalizes video description text from page-owned markup.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanVideoDescription(value) {
      const lines = (value ?? "")
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map((line) =>
          line
            .replace(/[ \t\f\v]+/g, " ")
            .replace(
              /\s*(?:展开更多|收起|show\s*more|show\s*less)\s*$/iu,
              ""
            )
            .trim()
        )
        .filter(
          (line) =>
            line && !VIDEO_DESCRIPTION_CONTROL_TEXT_PATTERN.test(line)
        );
      const description = lines
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      return description
        ? description.slice(0, VIDEO_DESCRIPTION_MAX_LENGTH)
        : null;
    }

    /**
     * Finds the current video's page-owned tag links.
     *
     * @returns {VideoTag[]}
     */
    findVideoTags() {
      for (const element of this.videoTagsCandidates()) {
        const tags = this.videoTagsFor(element);

        if (tags.length) {
          return tags;
        }
      }

      return [];
    }

    /**
     * Extracts stable tag records from one page-owned tag container.
     *
     * @param {Element} element
     * @returns {VideoTag[]}
     */
    videoTagsFor(element) {
      const links = DomProbe.unique(
        DomProbe.queryAll(element, VIDEO_TAG_LINK_SELECTOR)
      );

      return this.dedupeVideoTags(
        links.map((link) => this.videoTagFor(link)).filter(Boolean)
      );
    }

    /**
     * Extracts one stable video tag record from a page-owned link.
     *
     * @param {Element} link
     * @returns {VideoTag | null}
     */
    videoTagFor(link) {
      const text = RegionDiscovery.cleanVideoTagText(
        link.getAttribute("title") ||
          link.getAttribute("aria-label") ||
          DomProbe.compactText(link)
      );
      const href = this.safeVideoTagUrl(link.getAttribute("href"));

      return text && href ? { text, href } : null;
    }

    /**
     * Returns likely current-video tag elements.
     *
     * @returns {Element[]}
     */
    videoTagsCandidates() {
      const candidates = [];

      for (const selector of VIDEO_TAGS_SELECTORS) {
        candidates.push(...DomProbe.queryAll(this.document, selector));
      }

      return DomProbe.unique(candidates).filter(
        (element) =>
          !DomProbe.isOwned(element) &&
          !element.closest(UPLOADER_CONTEXT_SELECTOR) &&
          Boolean(element.querySelector(VIDEO_TAG_LINK_SELECTOR)) &&
          (element.closest(VIDEO_TAGS_ROOT_SELECTOR) ||
            !element.closest(SOURCE_BOUNDARY_SELECTOR))
      );
    }

    /**
     * Converts native video-tag hrefs to safe absolute URLs.
     *
     * @param {string | null} value
     * @returns {string | null}
     */
    safeVideoTagUrl(value) {
      if (!value) {
        return null;
      }

      try {
        const url = new URL(
          value,
          this.document.location?.href ?? window.location.href
        );

        return /^https?:$/u.test(url.protocol) ? url.href : null;
      } catch {
        return null;
      }
    }

    /**
     * Normalizes a page-owned video tag label.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanVideoTagText(value) {
      const text = (value ?? "").replace(/\s+/g, " ").trim();

      return text && !VIDEO_DESCRIPTION_CONTROL_TEXT_PATTERN.test(text)
        ? text
        : null;
    }

    /**
     * Deduplicates video tags while preserving native order.
     *
     * @param {VideoTag[]} tags
     * @returns {VideoTag[]}
     */
    dedupeVideoTags(tags) {
      const seen = new Set();
      const deduped = [];

      for (const tag of tags) {
        const key = `${tag.text}\n${tag.href}`;

        if (seen.has(key)) {
          continue;
        }

        seen.add(key);
        deduped.push(tag);

        if (deduped.length >= VIDEO_TAG_MAX_COUNT) {
          break;
        }
      }

      return deduped;
    }

    /**
     * Finds the current video's uploader metadata for extension-owned chrome.
     *
     * @returns {UploaderInfo | null}
     */
    findUploaderInfo() {
      for (const root of this.uploaderCandidates()) {
        const info = this.uploaderInfoFor(root);

        if (info) {
          return info;
        }
      }

      return null;
    }

    /**
     * Finds the current video's publish date text.
     *
     * @returns {string | null}
     */
    findPublishDate() {
      for (const element of this.publishDateCandidates()) {
        const match = DomProbe.compactText(element).match(
          VIDEO_PUBLISH_DATE_TEXT_PATTERN
        );

        if (match) {
          return match[0];
        }
      }

      return null;
    }

    /**
     * Returns likely current-video publish-date elements.
     *
     * @returns {Element[]}
     */
    publishDateCandidates() {
      const candidates = [];

      for (const selector of VIDEO_PUBLISH_DATE_SELECTORS) {
        candidates.push(...DomProbe.queryAll(this.document, selector));
      }

      return DomProbe.unique(candidates).filter(
        (element) =>
          !DomProbe.isOwned(element) &&
          !element.closest(UPLOADER_CONTEXT_SELECTOR) &&
          (element.closest(VIDEO_PUBLISH_DATE_ROOT_SELECTOR) ||
            !element.closest(SOURCE_BOUNDARY_SELECTOR))
      );
    }

    /**
     * Returns likely current-video uploader roots.
     *
     * Named uploader-panel roots lead and are trusted wherever Bilibili
     * renders them. Broad class-name probes and profile links follow and stay
     * bounded by source-root exclusion.
     *
     * @returns {Element[]}
     */
    uploaderCandidates() {
      const trusted = DomProbe.queryAll(
        this.document,
        UPLOADER_CONTEXT_ROOT_SELECTOR
      );
      const bounded = DomProbe.unique([
        ...DomProbe.queryAll(this.document, UPLOADER_CONTEXT_FALLBACK_SELECTOR),
        ...this.uploaderProfileLinkCandidates()
      ]).filter((element) => !element.closest(SOURCE_BOUNDARY_SELECTOR));

      return [...trusted, ...bounded].filter(
        (element) =>
          !DomProbe.isOwned(element) && !element.closest(HEADER_SURFACE_SELECTOR)
      );
    }

    /**
     * Returns uploader roots derived from bare space-home profile links.
     *
     * @returns {Element[]}
     */
    uploaderProfileLinkCandidates() {
      const candidates = [];

      for (const link of DomProbe.queryAll(
        this.document,
        UPLOADER_PROFILE_LINK_SELECTOR
      )) {
        if (
          DomProbe.isOwned(link) ||
          link.closest(HEADER_SURFACE_SELECTOR) ||
          !RegionDiscovery.isUploaderSpaceHomeUrl(link.getAttribute("href"))
        ) {
          continue;
        }

        candidates.push(
          link.closest(UPLOADER_CONTEXT_SELECTOR) ?? link.parentElement ?? link
        );
      }

      return candidates;
    }

    /**
     * Reads one uploader candidate into a stable summary record.
     *
     * @param {Element} root
     * @returns {UploaderInfo | null}
     */
    uploaderInfoFor(root) {
      const name = this.uploaderNameFor(root);

      if (!name) {
        return null;
      }

      return {
        name,
        profileUrl: this.uploaderProfileUrlFor(root),
        avatarUrl: this.uploaderAvatarUrlFor(root),
        metaText: this.uploaderMetaTextFor(root, name)
      };
    }

    /**
     * Reads the uploader display name from a candidate root.
     *
     * @param {Element} root
     * @returns {string | null}
     */
    uploaderNameFor(root) {
      for (const element of RegionDiscovery.elementsMatchingOrInside(
        root,
        UPLOADER_NAME_SELECTORS
      )) {
        const name = RegionDiscovery.cleanUploaderName(
          element.getAttribute("title") ||
            element.getAttribute("aria-label") ||
            DomProbe.compactText(element)
        );

        if (name) {
          return name;
        }
      }

      return null;
    }

    /**
     * Reads the uploader profile URL from a candidate root.
     *
     * @param {Element} root
     * @returns {string | null}
     */
    uploaderProfileUrlFor(root) {
      for (const element of RegionDiscovery.elementsMatchingOrInside(root, [
        UPLOADER_PROFILE_LINK_SELECTOR
      ])) {
        const profileUrl = RegionDiscovery.safeUploaderProfileUrl(
          element.getAttribute("href")
        );

        if (profileUrl) {
          return profileUrl;
        }
      }

      return null;
    }

    /**
     * Reads the uploader avatar URL from a candidate root.
     *
     * @param {Element} root
     * @returns {string | null}
     */
    uploaderAvatarUrlFor(root) {
      for (const element of RegionDiscovery.elementsMatchingOrInside(
        root,
        UPLOADER_AVATAR_SELECTORS
      )) {
        for (const value of SourceAdapter.thumbnailAttributeValues(element)) {
          const avatarUrl = SourceAdapter.secureAssetUrl(value);

          if (avatarUrl) {
            return avatarUrl;
          }
        }
      }

      return null;
    }

    /**
     * Reads secondary uploader metadata such as sign text or follower count.
     *
     * @param {Element} root
     * @param {string} name
     * @returns {string | null}
     */
    uploaderMetaTextFor(root, name) {
      for (const element of RegionDiscovery.elementsMatchingOrInside(
        root,
        UPLOADER_META_SELECTORS
      )) {
        const metaText = RegionDiscovery.cleanUploaderMetaText(
          DomProbe.compactText(element),
          name
        );

        if (metaText) {
          return metaText;
        }
      }

      return null;
    }

    /**
     * Returns candidate descendants while including a matching root element.
     *
     * @param {Element} root
     * @param {string[]} selectors
     * @returns {Element[]}
     */
    static elementsMatchingOrInside(root, selectors) {
      const elements = [];

      for (const selector of selectors) {
        if (root.matches(selector)) {
          elements.push(root);
        }

        elements.push(...DomProbe.queryAll(root, selector));
      }

      return DomProbe.unique(elements);
    }

    /**
     * Normalizes uploader names and rejects native action labels.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanUploaderName(value) {
      const name = (value ?? "").replace(/\s+/g, " ").trim();

      if (!name || RegionDiscovery.isUploaderControlText(name)) {
        return null;
      }

      return name;
    }

    /**
     * Normalizes secondary uploader metadata.
     *
     * @param {string | null | undefined} value
     * @param {string} name
     * @returns {string | null}
     */
    static cleanUploaderMetaText(value, name) {
      const text = (value ?? "").replace(/\s+/g, " ").trim();

      if (
        !text ||
        text === name ||
        RegionDiscovery.isUploaderControlText(text)
      ) {
        return null;
      }

      return text.slice(0, UPLOADER_META_TEXT_LIMIT);
    }

    /**
     * Tests whether text belongs to native uploader controls.
     *
     * @param {string} value
     * @returns {boolean}
     */
    static isUploaderControlText(value) {
      return /^(?:\+?\s*(?:关注|已关注|关注中|发消息|私信|充电|follow(?:ing)?|message))$/iu.test(
        value
      );
    }

    /**
     * Tests whether a URL addresses a Bilibili user space home page.
     *
     * Note: Bilibili account pages such as the favorites list reuse the space
     * host with a subpath, so the bare numeric space root is the URL shape
     * shared by uploader profile links across watch-page generations.
     *
     * @param {string | null | undefined} value
     * @returns {boolean}
     */
    static isUploaderSpaceHomeUrl(value) {
      if (!value) {
        return false;
      }

      try {
        const url = new URL(value, window.location.href);

        return (
          url.hostname === "space.bilibili.com" &&
          UPLOADER_PROFILE_HOME_PATH_PATTERN.test(url.pathname)
        );
      } catch (_error) {
        return false;
      }
    }

    /**
     * Normalizes profile links for Bilibili uploader pages.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static safeUploaderProfileUrl(value) {
      if (!value) {
        return null;
      }

      try {
        const url = new URL(value, window.location.href);

        if (!["http:", "https:"].includes(url.protocol)) {
          return null;
        }

        if (!["space.bilibili.com", "www.bilibili.com"].includes(url.hostname)) {
          return null;
        }

        if (url.protocol === "http:") {
          url.protocol = "https:";
        }

        return url.href;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Finds page-owned watch actions that the bottom dock can mirror.
     *
     * @returns {WatchAction[]}
     */
    findActions() {
      const actions = [];
      const usedTriggers = new Set();
      const roots = this.watchActionRoots();

      for (const definition of WATCH_ACTION_DEFINITIONS) {
        const action = this.findAction(definition, usedTriggers, roots);

        if (action) {
          actions.push(action);
        }
      }

      return actions;
    }

    /**
     * Finds one native action trigger for a watch action definition.
     *
     * @param {WatchActionDefinition} definition
     * @param {Set<Element>} usedTriggers
     * @param {Element[]} roots Toolbar roots shared by this action pass.
     * @returns {WatchAction | null}
     */
    findAction(definition, usedTriggers, roots) {
      for (const candidate of this.actionCandidates(definition, roots)) {
        const trigger = this.actionTriggerFor(candidate);

        if (
          usedTriggers.has(trigger) ||
          !this.isWatchActionTrigger(trigger, definition)
        ) {
          continue;
        }

        usedTriggers.add(trigger);
        return {
          kind: definition.kind,
          trigger,
          visualSource: this.watchActionVisualSource(trigger),
          countSelectors: definition.countSelectors,
          countText: this.watchActionCountText(trigger, definition),
          labelPattern: definition.labelPattern,
          isActive: RegionDiscovery.isWatchActionActive(trigger, definition)
        };
      }

      return null;
    }

    /**
     * Returns true when an element exposes cloneable icon-like visual content.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    static hasIconVisual(element) {
      return (
        element.matches("svg, path, use, img, picture, canvas") ||
        Boolean(element.querySelector("svg, path, use, img, picture, canvas"))
      );
    }

    /**
     * Returns the native visual source for an action trigger.
     *
     * @param {Element} trigger
     * @returns {Element | null}
     */
    watchActionVisualSource(trigger) {
      return trigger;
    }

    /**
     * Yields toolbar candidates in selector order, then page-wide fallbacks.
     * Finding a valid trigger stops queries before later selectors or roots run.
     *
     * @param {WatchActionDefinition} definition
     * @param {Element[]} roots
     * @returns {Generator<Element>}
     */
    *actionCandidates(definition, roots) {
      const seen = new Set();
      for (const root of [...roots, this.document]) {
        for (const selector of definition.selectors) {
          for (const element of DomProbe.queryAll(root, selector)) {
            if (seen.has(element)) continue;
            seen.add(element);
            if (!DomProbe.isOwned(element)) yield element;
          }
        }
      }
    }

    /**
     * Returns likely page-owned watch toolbar containers.
     *
     * @returns {Element[]}
     */
    watchActionRoots() {
      return DomProbe.unique(
        DomProbe.queryAll(this.document, WATCH_ACTION_CONTEXT_SELECTOR).filter(
          (element) => !DomProbe.isOwned(element)
        )
      );
    }

    /**
     * Chooses the clickable native element for an action candidate.
     *
     * @param {Element} element
     * @returns {Element}
     */
    actionTriggerFor(element) {
      return DomProbe.closestBySelectors(element, [
        WATCH_ACTION_TRIGGER_SELECTOR
      ]);
    }

    /**
     * Tests whether a candidate belongs to the native watch action toolbar.
     *
     * @param {Element} trigger
     * @param {WatchActionDefinition} definition
     * @returns {boolean}
     */
    isWatchActionTrigger(trigger, definition) {
      if (!trigger.isConnected || DomProbe.isOwned(trigger)) {
        return false;
      }

      if (trigger === this.document.body || trigger === this.document.documentElement) {
        return false;
      }

      if (trigger.closest(WATCH_ACTION_CONTEXT_SELECTOR)) {
        return true;
      }

      return definition.selectors.some(
        (selector) =>
          /(?:video-|\.ops)/u.test(selector) && trigger.matches(selector)
      );
    }

    /**
     * Reads the native count text for one action without reformatting it.
     *
     * @param {Element} trigger
     * @param {WatchActionDefinition} definition
     * @returns {string | null}
     */
    watchActionCountText(trigger, definition) {
      const values = [];

      for (const selector of definition.countSelectors) {
        for (const element of DomProbe.queryAll(trigger, selector)) {
          values.push(DomProbe.compactText(element));
        }
      }

      values.push(
        DomProbe.compactText(trigger),
        trigger.getAttribute("title") ?? "",
        trigger.getAttribute("aria-label") ?? ""
      );

      for (const value of values) {
        const countText = RegionDiscovery.cleanWatchActionCountText(
          value,
          definition
        );

        if (countText) {
          return countText;
        }
      }

      return null;
    }

    /**
     * Removes action labels from a native count fragment.
     *
     * @param {string | null | undefined} value
     * @param {WatchActionDefinition} definition
     * @returns {string | null}
     */
    static cleanWatchActionCountText(value, definition) {
      const text = (value ?? "").replace(/\s+/g, " ").trim();

      if (!text) {
        return null;
      }

      const labelPattern = new RegExp(definition.labelPattern.source, "giu");
      const countText = text
        .replace(labelPattern, " ")
        .replace(/[()（）:：]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!/[\d０-９]/u.test(countText)) {
        return null;
      }

      return countText.slice(0, WATCH_ACTION_COUNT_TEXT_LIMIT);
    }

    /**
     * Returns true when the native action exposes an active state.
     *
     * @param {Element} trigger
     * @param {WatchActionDefinition} definition
     * @returns {boolean}
     */
    static isWatchActionActive(trigger, definition) {
      if (
        trigger.matches(WATCH_ACTION_ACTIVE_SELECTOR) ||
        Boolean(trigger.querySelector(WATCH_ACTION_ACTIVE_SELECTOR))
      ) {
        return true;
      }

      const stateText = [
        trigger.getAttribute("class"),
        trigger.getAttribute("title"),
        trigger.getAttribute("aria-label"),
        trigger.getAttribute("data-state"),
        trigger.getAttribute("data-status")
      ]
        .filter(Boolean)
        .join(" ");

      return definition.activePattern.test(stateText);
    }

    /**
     * Finds the native account control used by Bilibili's page header.
     *
     * @returns {AccountControl | null}
     */
    findAccountControl() {
      for (const candidate of this.accountControlCandidates()) {
        if (candidate.isConnected && DomProbe.hasBox(candidate)) {
          return { trigger: candidate };
        }
      }

      return null;
    }

    /**
     * Returns account-control candidates from native header regions.
     *
     * @returns {Element[]}
     */
    accountControlCandidates() {
      return DomProbe.unique(
        ACCOUNT_CONTROL_SELECTORS.flatMap((selector) =>
          DomProbe.queryAll(this.document, selector)
        )
      ).filter((element) => !DomProbe.isOwned(element));
    }

    /**
     * Finds the page-owned comment region when one is present.
     *
     * @returns {Element | null}
     */
    findCommentRegion() {
      const outsideCandidates = this.candidatesForSelectors(COMMENT_SELECTORS, false);
      const insideCandidates = this.candidatesForSelectors(COMMENT_SELECTORS, true);

      for (const candidate of [...outsideCandidates, ...insideCandidates]) {
        const region = DomProbe.closestBySelectors(candidate, COMMENT_SELECTORS);

        if (this.isCommentRegion(region)) {
          return region;
        }
      }

      return null;
    }

    /**
     * Tests whether a discovered comment root has page-owned usable content.
     *
     * Note: Bilibili may create an empty comment shell before it inserts
     * controls, an empty-state message, or comment rows.
     *
     * @param {Element | null} comments
     * @returns {boolean}
     */
    hasUsableCommentContent(comments) {
      if (!comments?.isConnected) {
        return false;
      }

      if (comments.querySelector(COMMENT_USABLE_CONTENT_SELECTOR)) {
        return true;
      }

      if (this.hasRenderedCommentSurface(comments)) {
        return true;
      }

      const text = DomProbe.compactText(comments);

      return (
        COMMENT_USABLE_TEXT_PATTERN.test(text) ||
        text.length >= COMMENT_MIN_USABLE_TEXT_LENGTH
      );
    }

    /**
     * Tests whether Bilibili has laid out a native comment surface.
     *
     * Note: Current Bilibili comment hosts can render visible comment UI while
     * exposing little or no text to ordinary content-script DOM queries.
     *
     * @param {Element} comments
     * @returns {boolean}
     */
    hasRenderedCommentSurface(comments) {
      const surfaces = [
        comments,
        ...DomProbe.queryAll(comments, COMMENT_RENDERED_SURFACE_SELECTOR)
      ];

      return surfaces.some((surface) => {
        if (!surface.matches(COMMENT_RENDERED_SURFACE_SELECTOR)) {
          return false;
        }

        const rect = surface.getBoundingClientRect();

        return (
          rect.width > 0 &&
          rect.height >= COMMENT_MIN_RENDERED_SURFACE_HEIGHT
        );
      });
    }

    /**
     * Finds current source roots and reuses items until their root is invalidated.
     *
     * @param {DiscoveryProfile | null} [profile]
     * @returns {VideoListSource[]}
     */
    findSources(profile = null) {
      const candidates = [];
      const scan = new SourceDiscoveryPass(this);
      const retainedRoots = new Set();
      this.sourceItems.beginPass();

      for (const definition of SOURCE_DEFINITIONS) {
        const roots = this.measure(profile, DiscoveryStep.SOURCE_ROOTS, () => this.sourceRootsFor(definition, scan));
        let bestScore = -Infinity;
        for (const root of roots) {
          const adapter = new SourceAdapter(definition.kind, root);
          const scoreBonus = this.measure(profile, DiscoveryStep.SOURCE_SELECTION,
            () => this.scoreSourceRoot(root, definition, 0, scan));
          if (bestScore !== -Infinity) {
            const targetCount = this.measure(profile, DiscoveryStep.SOURCE_ITEMS, () => scan.targetsFor(adapter).length);
            // Every valid item needs a target. A root that cannot beat the current
            // score needs no field extraction; equal scores keep the earlier root.
            if (scoreBonus + Math.min(adapter.itemLimit, targetCount) <= bestScore) continue;
          }
          retainedRoots.add(root);
          const items = this.measure(profile, DiscoveryStep.SOURCE_ITEMS, () => this.sourceItems.read(adapter, scan));

          if (
            items.length <
            RegionDiscovery.minimumSourceItemCount(definition.kind)
          ) {
            continue;
          }

          const score = scoreBonus + items.length;
          candidates.push({ kind: definition.kind, root, items, score });
          bestScore = Math.max(bestScore, score);
        }
      }

      this.sourceItems.retain(retainedRoots);
      return this.measure(profile, DiscoveryStep.SOURCE_SELECTION, () => this.chooseSources(candidates));
    }

    /**
     * Returns the item count required for a source to provide navigation value.
     *
     * @param {string} kind
     * @returns {number}
     */
    static minimumSourceItemCount(kind) {
      return kind === SourceKind.PARTS || kind === SourceKind.COLLECTION ? 2 : 1;
    }

    /**
     * Finds candidates for selectors, optionally including extension-contained
     * page nodes that were moved during an earlier reconciliation.
     *
     * @param {string[]} selectors
     * @param {boolean} includeOwned
     * @returns {Element[]}
     */
    candidatesForSelectors(selectors, includeOwned) {
      const candidates = [];

      for (const selector of selectors) {
        for (const element of DomProbe.queryAll(this.document, selector)) {
          if (!includeOwned && DomProbe.isOwned(element)) {
            continue;
          }

          candidates.push(element);
        }
      }

      return DomProbe.unique(candidates);
    }

    /**
     * Tests whether a candidate behaves like the playback region.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    isPlayerRegion(element) {
      if (!element.isConnected) {
        return false;
      }

      return (
        element.id === "bilibili-player" ||
        element.id === "playerWrap" ||
        Boolean(element.querySelector("video, canvas, iframe, .bpx-player-video-wrap")) ||
        DomProbe.hasBox(element)
      );
    }

    /**
     * Tests whether a candidate behaves like the comment tree.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    isCommentRegion(element) {
      if (!element.isConnected || element === this.document.body) {
        return false;
      }

      if (
        element.matches(
          "#comment, #commentapp, #bili-comments, bili-comments, .bili-comment, .comment-container, .reply-warp, .reply-box, .comment-m"
        )
      ) {
        return true;
      }

      return Boolean(
        element.matches(".comment") &&
          element.querySelector(
            "#bili-comments, bili-comments, textarea, [contenteditable='true'], [class*='reply'], [class*='comment']"
          )
      );
    }

    /**
     * Finds plausible roots for one source definition.
     *
     * @param {SourceDefinition} definition
     * @param {SourceDiscoveryPass} scan
     * @returns {Element[]}
     */
    sourceRootsFor(definition, scan) {
      const elements = new Set();
      const roots = new Set();

      for (const selector of definition.selectors) {
        for (const element of scan.queryAll(selector)) elements.add(element);
      }

      for (const element of elements) {
        const root = scan.rootForElement(element);
        if (root) roots.add(root);
      }

      for (const root of this.headingMatchedSourceRoots(definition, scan)) roots.add(root);

      return [...roots].filter((root) => scan.isValidRoot(root));
    }

    /**
     * Chooses a bounded source root near a matching element.
     *
     * @param {Element} element
     * @param {SourceDiscoveryPass} scan
     * @returns {Element | null}
     */
    sourceRootForElement(element, scan) {
      if (DomProbe.isOwned(element)) {
        return null;
      }

      let current = element;
      let best =
        scan.videoTargetsIn(current).length > 0 ? current : null;

      if (best && this.isSourceBoundary(best)) {
        return best;
      }

      while (current.parentElement && current.parentElement !== this.document.body) {
        const parent = current.parentElement;

        if (DomProbe.isOwned(parent)) {
          break;
        }

        const currentCount = best ? scan.videoTargetsIn(best).length : 0;
        const parentCount = scan.videoTargetsIn(parent).length;

        const upperBound =
          currentCount <= 2 ? 120 : Math.max(currentCount + 20, currentCount * 3);

        if (this.isSidebarBoundary(parent) && currentCount >= 2) {
          break;
        }

        if (parentCount >= 2 && parentCount <= upperBound) {
          best = parent;

          if (this.isSourceBoundary(best)) {
            break;
          }

          current = parent;
          continue;
        }

        break;
      }

      return best;
    }

    /**
     * Returns true when an element is a known bounded source container.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    isSourceBoundary(element) {
      return element.matches(SOURCE_BOUNDARY_SELECTOR);
    }

    /**
     * Returns true when an element is a broad sidebar boundary.
     *
     * @param {Element} element
     * @returns {boolean}
     */
    isSidebarBoundary(element) {
      return element.matches(SIDEBAR_BOUNDARY_SELECTOR);
    }

    /**
     * Finds child groups whose heading text identifies a source kind.
     *
     * @param {SourceDefinition} definition
     * @param {SourceDiscoveryPass} scan
     * @returns {Element[]}
     */
    headingMatchedSourceRoots(definition, scan) {
      const roots = [];
      const containers = scan.queryAll(SIDEBAR_BOUNDARY_SELECTOR);

      for (const container of containers) {
        if (DomProbe.isOwned(container)) {
          continue;
        }

        for (const child of Array.from(container.children).filter(DomProbe.isElement)) {
          const text = scan.headingText(child);

          if (definition.pattern.test(text)) {
            roots.push(child);
          }
        }
      }

      return roots;
    }

    /**
     * Reads a list's own heading without including its video titles.
     * Note: Recommended video titles can contain source labels such as 合集.
     * Only a root heading or its direct header children identify the list kind.
     *
     * @param {Element} root
     * @param {SourceDiscoveryPass} scan
     * @returns {string}
     */
    sourceHeadingText(root, scan) {
      const headings = [root, ...Array.from(root.children)]
        .filter((element) => element.matches(SOURCE_HEADING_SELECTOR))
        .filter((element) => !element.closest(SOURCE_HEADING_ITEM_SELECTOR))
        .filter((element) => scan.videoTargetsIn(element).length === 0);
      return headings.map((element) => DomProbe.compactText(element)).join(" ").slice(0, 500);
    }

    /**
     * Tests whether a source root can produce source items without owning page
     * playback or comment regions.
     *
     * @param {Element} root
     * @param {SourceDiscoveryPass} scan
     * @returns {boolean}
     */
    isValidSourceRoot(root, scan) {
      if (!root.isConnected || root === this.document.body || DomProbe.isOwned(root)) {
        return false;
      }

      if (root.querySelector("#bilibili-player, .bpx-player-container, video")) {
        return false;
      }

      return scan.videoTargetsIn(root).length > 0;
    }

    /**
     * Scores a candidate source root for stable one-root-per-kind selection.
     * The item count is additive; passing zero yields the root bonus used to
     * bound a candidate's score before extracting its fields.
     *
     * @param {Element} root
     * @param {SourceDefinition} definition
     * @param {number} itemCount
     * @param {SourceDiscoveryPass} scan
     * @returns {number}
     */
    scoreSourceRoot(root, definition, itemCount, scan) {
      let score = itemCount;
      const text = scan.headingText(root);

      if (definition.pattern.test(text)) {
        score += 12;
      }

      if (
        (definition.kind === SourceKind.PARTS ||
          definition.kind === SourceKind.COLLECTION) &&
        root.matches(VIDEO_POD_SELECTOR)
      ) {
        // Note: Bilibili's video-pod is the visible ordered archive-and-parts
        // surface and should beat broader list-looking roots with more links.
        score += 120;
      }

      if (root.id) {
        score += 4;
      }

      if (root.getAttribute(SOURCE_ROOT_ATTR) === definition.kind) {
        score += 6;
      }

      return score;
    }

    /**
     * Selects the best source for each kind and orders them by source kind.
     *
     * @param {(VideoListSource & { score: number })[]} candidates
     * @returns {VideoListSource[]}
     */
    chooseSources(candidates) {
      const byKind = new Map();

      for (const candidate of candidates) {
        const previous = byKind.get(candidate.kind);

        if (!previous || candidate.score > previous.score) {
          byKind.set(candidate.kind, candidate);
        }
      }

      return SOURCE_ORDER
        .map((kind) => byKind.get(kind))
        .filter(Boolean)
        .map(({ kind, root, items }) => ({ kind, root, items }));
    }
  }

  /**
   * Maps a fixed-width rail to a bounded window of logical card indexes.
   */
  class RailWindow {
    /**
     * @param {number} count Number of revealed video items.
     * @param {number} cardWidth Card border-box width from the stylesheet.
     * @param {number} gap Space between cards from the stylesheet.
     */
    constructor(count, cardWidth, gap) {
      this.count = count;
      this.cardWidth = cardWidth;
      this.gap = gap;
      this.stride = cardWidth + gap;
    }

    /**
     * Returns the full row width, including a continuation slot when present.
     *
     * @param {boolean} hasMore
     * @returns {number}
     */
    width(hasMore) {
      const slots = this.count + Number(hasMore);
      return Math.max(0, slots * this.stride - this.gap);
    }

    /**
     * Returns a half-open range intersecting the viewport and its buffer.
     *
     * @param {number} left Scroll offset relative to the row start.
     * @param {number} width Viewport width.
     * @param {number} [buffer]
     * @returns {{ start: number, end: number }}
     */
    range(left, width, buffer = 0) {
      if (width <= 0) {
        return { start: 0, end: 0 };
      }
      const first = Math.floor(Math.max(0, left) / this.stride);
      const end = Math.ceil(Math.max(0, left + width) / this.stride);
      return {
        start: Math.min(this.count, Math.max(0, first - buffer)),
        end: Math.min(this.count, Math.max(first, end) + buffer)
      };
    }

    /**
     * Returns visible indexes first, followed by buffered neighbors.
     *
     * @param {number} left
     * @param {number} width
     * @returns {number[]}
     */
    previewIndexes(left, width) {
      const visible = this.range(left, width);
      const buffered = this.range(left, width, RAIL_WINDOW_BUFFER);
      const indexes = [];
      for (let index = visible.start; index < visible.end; index += 1) {
        indexes.push(index);
      }
      for (let distance = 1; distance <= RAIL_WINDOW_BUFFER; distance += 1) {
        if (visible.start - distance >= buffered.start) {
          indexes.push(visible.start - distance);
        }
        if (visible.end + distance - 1 < buffered.end) {
          indexes.push(visible.end + distance - 1);
        }
      }
      return indexes;
    }

    /**
     * Returns the row-relative offset that centers an item.
     *
     * @param {number} index
     * @param {number} width Viewport width.
     * @returns {number}
     */
    centeredOffset(index, width) {
      return index * this.stride + (this.cardWidth - width) / 2;
    }

    /**
     * Returns the smallest scroll adjustment needed to reveal an item.
     *
     * @param {number} index
     * @param {number} left Current row-relative offset.
     * @param {number} width Viewport width.
     * @returns {number}
     */
    revealedOffset(index, left, width) {
      const start = index * this.stride;
      return Math.min(start, Math.max(left, start + this.cardWidth - width));
    }
  }

  /** Normalized search fields keyed by video item record. */
  const LIST_SEARCH_FIELDS = new WeakMap();

  /**
   * Matches list items by title or author with normalized, case-insensitive
   * search. Whitespace separates terms; every term must appear in the title or
   * the author.
   */
  class ListSearch {
    /**
     * @param {string} text
     * @returns {string}
     */
    static normalize(text) {
      return String(text ?? "").normalize("NFKC").toLowerCase();
    }

    /**
     * Splits a query into normalized terms.
     *
     * @param {string} query
     * @returns {string[]}
     */
    static terms(query) {
      return ListSearch.normalize(query).split(/\s+/).filter(Boolean);
    }

    /**
     * Returns the normalized title and author, cached per item record so
     * filtering and option counting normalize each item once.
     *
     * @param {VideoItem} item
     * @returns {string[]}
     */
    static fields(item) {
      let fields = LIST_SEARCH_FIELDS.get(item);
      if (!fields || fields.title !== item.title || fields.author !== item.author) {
        fields = {
          title: item.title,
          author: item.author,
          values: [item.title, item.author].map((text) => ListSearch.normalize(text))
        };
        LIST_SEARCH_FIELDS.set(item, fields);
      }
      return fields.values;
    }

    /**
     * @param {VideoItem} item
     * @param {string[]} terms Normalized terms from `ListSearch.terms`.
     * @returns {boolean}
     */
    static matchesTerms(item, terms) {
      if (terms.length === 0) return true;
      const fields = ListSearch.fields(item);
      return terms.every((term) => fields.some((field) => field.includes(term)));
    }

    /**
     * @param {VideoItem} item
     * @param {string} query
     * @returns {boolean}
     */
    static matches(item, query) {
      return ListSearch.matchesTerms(item, ListSearch.terms(query));
    }

    /**
     * @param {VideoItem[]} items
     * @param {string} query
     * @returns {VideoItem[]}
     */
    static filter(items, query) {
      const terms = ListSearch.terms(query);
      if (terms.length === 0) return items;
      return items.filter((item) => ListSearch.matchesTerms(item, terms));
    }
  }

  /**
   * @typedef {object} BrowseFilterState
   * @property {string} status Closed BrowseStatusFilter value.
   * @property {string} duration Closed BrowseDurationFilter value.
   * @property {string | null} author Exact author label, or null for any author.
   */

  /**
   * @typedef {object} BrowseFacetCounts
   * @property {Map<string, number> | null} status Counts by BrowseStatusFilter
   *   value, or null when no retained item has a watch state.
   * @property {Map<string, number> | null} duration Counts by
   *   BrowseDurationFilter value, or null when no retained item has a duration.
   * @property {{all: number, authors: Array<{author: string, count: number}>} | null} author
   *   Matching authors by descending count, or null with fewer than two
   *   retained authors.
   */

  /**
   * Applies the browse panel's click-based facets. Each facet's option counts
   * apply the query and every other facet, so a count is the result size after
   * choosing that option. An active facet stays available so it can be cleared.
   */
  class BrowseFilters {
    /** @returns {BrowseFilterState} */
    static empty() {
      return {
        status: BrowseStatusFilter.ALL,
        duration: BrowseDurationFilter.ALL,
        author: null
      };
    }

    /**
     * @param {BrowseFilterState} filters
     * @returns {boolean}
     */
    static isActive(filters) {
      return BrowseFilters.activeCount(filters) > 0;
    }

    /**
     * @param {BrowseFilterState} filters
     * @returns {number} Number of facets that narrow the source.
     */
    static activeCount(filters) {
      return Number(filters.status !== BrowseStatusFilter.ALL) +
        Number(filters.duration !== BrowseDurationFilter.ALL) +
        Number(filters.author !== null);
    }

    /**
     * @param {BrowseFilterState} a
     * @param {BrowseFilterState} b
     * @returns {boolean}
     */
    static equal(a, b) {
      return a.status === b.status && a.duration === b.duration && a.author === b.author;
    }

    /**
     * @param {VideoItem} item
     * @returns {string | null} Closed BrowseDurationFilter bucket.
     */
    static durationBucket(item) {
      const seconds = item.durationSeconds;
      if (!Number.isFinite(seconds)) return null;
      const bound = BROWSE_DURATION_BOUNDS.find(([, min, max]) => seconds >= min && seconds < max);
      return bound ? bound[0] : null;
    }

    /**
     * @param {VideoItem} item
     * @param {string} status
     * @returns {boolean}
     */
    static statusMatches(item, status) {
      if (status === BrowseStatusFilter.ALL) return true;
      if (!item.watchState) return false;
      const finished = item.watchState === WatchState.FINISHED;
      return status === BrowseStatusFilter.FINISHED ? finished : !finished;
    }

    /**
     * @param {VideoItem} item
     * @param {string} duration
     * @returns {boolean}
     */
    static durationMatches(item, duration) {
      return duration === BrowseDurationFilter.ALL ||
        BrowseFilters.durationBucket(item) === duration;
    }

    /**
     * @param {VideoItem} item
     * @param {string | null} author
     * @returns {boolean}
     */
    static authorMatches(item, author) {
      return author === null || item.author === author;
    }

    /**
     * @param {VideoItem} item
     * @param {BrowseFilterState} filters
     * @returns {boolean}
     */
    static matches(item, filters) {
      return BrowseFilters.statusMatches(item, filters.status) &&
        BrowseFilters.durationMatches(item, filters.duration) &&
        BrowseFilters.authorMatches(item, filters.author);
    }

    /**
     * Filters items by query terms and facets in source order.
     *
     * @param {VideoItem[]} items
     * @param {string} query
     * @param {BrowseFilterState} filters
     * @returns {VideoItem[]}
     */
    static apply(items, query, filters) {
      const terms = ListSearch.terms(query);
      if (terms.length === 0 && !BrowseFilters.isActive(filters)) return items;
      return items.filter((item) =>
        ListSearch.matchesTerms(item, terms) && BrowseFilters.matches(item, filters));
    }

    /**
     * Computes facet availability and option counts in one pass.
     *
     * @param {VideoItem[]} items
     * @param {string} query
     * @param {BrowseFilterState} filters
     * @returns {BrowseFacetCounts}
     */
    static facets(items, query, filters) {
      const terms = ListSearch.terms(query);
      const status = new Map(Object.values(BrowseStatusFilter).map((value) => [value, 0]));
      const duration = new Map(Object.values(BrowseDurationFilter).map((value) => [value, 0]));
      const authorCounts = new Map();
      const retainedAuthors = new Set();
      let authorAll = 0;
      let hasWatchState = false;
      let hasDuration = false;

      for (const item of items) {
        if (item.watchState) hasWatchState = true;
        const bucket = BrowseFilters.durationBucket(item);
        if (bucket) hasDuration = true;
        if (item.author) retainedAuthors.add(item.author);
        if (!ListSearch.matchesTerms(item, terms)) continue;

        const statusMatch = BrowseFilters.statusMatches(item, filters.status);
        const durationMatch = BrowseFilters.durationMatches(item, filters.duration);
        const authorMatch = BrowseFilters.authorMatches(item, filters.author);

        if (durationMatch && authorMatch) {
          status.set(BrowseStatusFilter.ALL, status.get(BrowseStatusFilter.ALL) + 1);
          if (item.watchState) {
            const value = item.watchState === WatchState.FINISHED
              ? BrowseStatusFilter.FINISHED
              : BrowseStatusFilter.UNFINISHED;
            status.set(value, status.get(value) + 1);
          }
        }
        if (statusMatch && authorMatch) {
          duration.set(BrowseDurationFilter.ALL, duration.get(BrowseDurationFilter.ALL) + 1);
          if (bucket) duration.set(bucket, duration.get(bucket) + 1);
        }
        if (statusMatch && durationMatch) {
          authorAll += 1;
          if (item.author) authorCounts.set(item.author, (authorCounts.get(item.author) ?? 0) + 1);
        }
      }

      if (filters.author !== null && !authorCounts.has(filters.author)) {
        authorCounts.set(filters.author, 0);
      }

      return {
        status: hasWatchState || filters.status !== BrowseStatusFilter.ALL ? status : null,
        duration: hasDuration || filters.duration !== BrowseDurationFilter.ALL ? duration : null,
        author: retainedAuthors.size >= 2 || filters.author !== null
          ? {
              all: authorAll,
              authors: [...authorCounts]
                .map(([author, count]) => ({ author, count }))
                .sort((a, b) => b.count - a.count || a.author.localeCompare(b.author))
            }
          : null
      };
    }
  }

  /**
   * Builds browse date sections from item timestamps in the browser's local
   * time zone. Section order follows the first item for each date, and item
   * order within a section follows the source.
   */
  class BrowseDateGrouping {
    /**
     * @param {Array<{timestamp?: number}>} items Items or browse entries.
     * @param {string} language
     * @param {Date} [now]
     * @returns {Array<{key: string, date: Date | null, label: string, items: object[]}>}
     */
    static build(items, language, now = new Date()) {
      const sections = [];
      const sectionsByDate = new Map();
      let current = null;
      let pending = [];

      for (const item of items) {
        const date = BrowseDateGrouping.validDate(item.timestamp);

        if (!date) {
          if (current) current.items.push(item);
          else pending.push(item);
          continue;
        }

        const key = BrowseDateGrouping.dateKey(date);
        let section = sectionsByDate.get(key);

        if (!section) {
          section = { key, date, label: "", items: [] };
          if (pending.length) {
            section.items.push(...pending);
            pending = [];
          }
          sectionsByDate.set(key, section);
          sections.push(section);
        }

        section.items.push(item);
        current = section;
      }

      if (pending.length) {
        if (sections.length) sections[0].items.unshift(...pending);
        else {
          sections.push({ key: "undated", date: null, label: "", items: pending });
        }
      }

      for (const section of sections) {
        section.label = BrowseDateGrouping.labelFor(section, language, now);
      }

      return sections;
    }

    /**
     * @param {unknown} timestamp
     * @returns {Date | null}
     */
    static validDate(timestamp) {
      const value = Number(timestamp);
      if (!Number.isFinite(value) || value <= 0) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    }

    /**
     * @param {Date} date
     * @returns {string}
     */
    static dateKey(date) {
      return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
    }

    /**
     * @param {Date} left
     * @param {Date} right
     * @returns {boolean}
     */
    static sameDate(left, right) {
      return left.getFullYear() === right.getFullYear() &&
        left.getMonth() === right.getMonth() &&
        left.getDate() === right.getDate();
    }

    /**
     * @param {{date: Date | null}} section
     * @param {string} language
     * @param {Date} now
     * @returns {string}
     */
    static labelFor(section, language, now) {
      if (!section.date) {
        return UiStrings.message(UiMessage.BROWSE_ALL_ITEMS_LABEL, language);
      }
      if (BrowseDateGrouping.sameDate(section.date, now)) {
        return UiStrings.message(UiMessage.BROWSE_TODAY_LABEL, language);
      }

      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      yesterday.setDate(yesterday.getDate() - 1);
      if (BrowseDateGrouping.sameDate(section.date, yesterday)) {
        return UiStrings.message(UiMessage.BROWSE_YESTERDAY_LABEL, language);
      }

      const options = { month: "short", day: "numeric" };
      if (section.date.getFullYear() !== now.getFullYear()) options.year = "numeric";
      return new Intl.DateTimeFormat(
        UiStrings.numberLocale(language),
        options
      ).format(section.date);
    }
  }

  /**
   * Maps grouped browse entries onto fixed-height virtual rows. Header and
   * card rows share the same gap, and a trailing row can represent pending
   * continuation state. Card rows carry global entry ranges so renderers can
   * index the flat entry list.
   */
  class BrowseRowLayout {
    /**
     * @param {object} options
     * @param {Array<{key: string, label: string, items: object[]}>} options.sections
     * @param {number} options.columns
     * @param {number} options.cardHeight
     * @param {number} options.headerHeight
     * @param {number} options.emptyHeight
     * @param {number} options.gap
     * @param {number} [options.tailHeight]
     * @param {boolean} [options.showEmpty]
     */
    constructor({
      sections, columns, cardHeight, headerHeight, emptyHeight, gap,
      tailHeight = 0, showEmpty = true
    }) {
      this.rows = [];
      this.entryRowIndexes = [];
      let top = 0;
      let entryIndex = 0;

      const push = (row) => {
        row.top = top;
        this.rows.push(row);
        top += row.height + gap;
      };

      if (sections.length === 0 && showEmpty) {
        push({ kind: "empty", key: "empty", height: emptyHeight });
      }

      for (const section of sections) {
        push({ kind: "header", key: "header:" + section.key, section, height: headerHeight });

        for (let start = 0; start < section.items.length; start += columns) {
          const end = Math.min(start + columns, section.items.length);
          const rowIndex = this.rows.length;
          const entryStart = entryIndex;
          for (let index = start; index < end; index += 1) {
            this.entryRowIndexes[entryIndex] = rowIndex;
            entryIndex += 1;
          }
          push({
            kind: "cards",
            key: "cards:" + section.key + ":" + start,
            section,
            entryStart,
            entryEnd: entryIndex,
            height: cardHeight
          });
        }
      }

      if (tailHeight > 0) {
        push({ kind: "tail", key: "tail", height: tailHeight });
      }

      this.totalHeight = this.rows.length ? top - gap : 0;
    }

    /**
     * Returns the row containing a vertical offset.
     *
     * @param {number} offset
     * @returns {number}
     */
    rowIndexAt(offset) {
      if (this.rows.length === 0) return -1;
      let low = 0;
      let high = this.rows.length - 1;

      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (this.rows[middle].top <= offset) low = middle;
        else high = middle - 1;
      }

      return low;
    }

    /**
     * @param {number} entryIndex
     * @returns {number}
     */
    rowIndexForEntry(entryIndex) {
      return this.entryRowIndexes[entryIndex] ?? -1;
    }
  }

  /**
   * Builds the decorative card-sized skeleton for rail continuation tails.
   */
  class SourceTailSkeleton {
    /**
     * @param {Document} document
     * @returns {HTMLElement}
     */
    static create(document) {
      const skeleton = document.createElement("span");
      skeleton.className = SOURCE_TAIL_SKELETON_CLASS;
      skeleton.setAttribute("aria-hidden", "true");

      const cover = document.createElement("span");
      cover.className = "bibilili-source-tail-cover";
      const body = document.createElement("span");
      body.className = "bibilili-source-tail-body";
      const title = document.createElement("span");
      title.className = "bibilili-source-tail-line bibilili-source-tail-line-title";
      const meta = document.createElement("span");
      meta.className = "bibilili-source-tail-line bibilili-source-tail-line-meta";
      body.append(title, meta);
      skeleton.append(cover, body);
      return skeleton;
    }
  }

  /**
   * @typedef {object} BrowseCardHost
   * @property {(item: VideoItem, keyCounts: Map<string, number>) => string} keyFor
   * @property {(source: VideoListSource, item: VideoItem) => boolean} isCurrent
   * @property {(item: VideoItem) => VideoItem} hydrate
   * @property {(item: VideoItem, isCurrent: boolean, key: string, sourceKind: string) => HTMLElement} create
   * @property {(card: HTMLElement, item: VideoItem, isCurrent: boolean, key: string, sourceKind: string) => void} update
   * @property {(items: VideoItem[]) => void} setDemand
   * @property {(source: VideoListSource) => Promise<number | void>} [requestMore]
   */

  /**
   * @typedef {object} BrowseGridMetrics
   * @property {number} width
   * @property {number} height
   * @property {number} cardWidth
   * @property {number} cardHeight
   * @property {number} gap
   * @property {number} columns
   */

  /**
   * Owns the browse panel's vertical virtual grid. It renders date header rows,
   * card rows, an empty state, and a continuation tail row inside a retained
   * scroll surface.
   */
  class BrowseGrid {
    /**
     * @param {Document} document
     * @param {object} [options]
     * @param {BrowseCardHost | null} [options.cardHost]
     * @param {(() => BrowseGridMetrics) | null} [options.measure]
     * @param {(label: string | null) => void} [options.onVisibleSectionChange]
     * @param {(() => void) | null} [options.onFocusLoss]
     * @param {(() => void) | null} [options.onClearCriteria] Clears the query and facets from the empty state.
     * @param {(() => void) | null} [options.onSearchSite] Searches Bilibili for the source query.
     * @param {(() => void) | null} [options.onShowHome] Loads Bilibili homepage recommendations.
     * @param {((source: VideoListSource) => void) | null} [options.onOpenSite] Opens a blocked site search or home page on Bilibili.
     */
    constructor(document, options = {}) {
      this.document = document;
      this.cardHost = options.cardHost ?? null;
      this.measure = options.measure ?? null;
      this.onVisibleSectionChange = options.onVisibleSectionChange ?? null;
      this.onFocusLoss = options.onFocusLoss ?? null;
      this.onClearCriteria = options.onClearCriteria ?? null;
      this.onSearchSite = options.onSearchSite ?? null;
      this.onShowHome = options.onShowHome ?? null;
      this.onOpenSite = options.onOpenSite ?? null;

      this.root = document.createElement("div");
      this.root.id = BROWSE_GRID_ID;
      this.root.className = "bibilili-browse-grid";
      this.root.setAttribute("role", "region");
      this.canvas = document.createElement("div");
      this.canvas.className = "bibilili-browse-canvas";
      this.root.append(this.canvas);

      this.data = null;
      this.entries = [];
      this.entryIndexByKey = new Map();
      this.rows = [];
      this.rowsByKey = new Map();
      this.cards = new Map();
      this.layout = null;
      this.columns = 0;
      this.metrics = null;
      this.frame = null;
      this.isOpen = false;
      this.pointerCard = null;
      this.pendingFocus = null;
      this.lastVisibleSection = null;
      this.lastRequestCount = null;
      this.requestInFlight = false;
      this.stalledKeys = new Set();

      this.root.addEventListener("scroll", () => this.scheduleRender(), { passive: true });
      this.root.addEventListener("focusin", () => this.scheduleRender());
      this.root.addEventListener("focusout", () => this.scheduleRender());
      this.root.addEventListener("pointerdown", (event) => {
        this.pointerCard = event.target?.closest?.(".bibilili-video-card") ?? null;
      });

      this.pointerEndHandler = () => {
        if (!this.pointerCard) return;
        this.pointerCard = null;
        this.scheduleRender();
      };
      this.document.addEventListener?.("pointerup", this.pointerEndHandler, true);
      this.document.addEventListener?.("pointercancel", this.pointerEndHandler, true);
      this.visibilityHandler = () => {
        if (this.document.visibilityState === "visible") this.scheduleRender();
      };
      this.document.addEventListener?.("visibilitychange", this.visibilityHandler);

      if (typeof ResizeObserver === "function") {
        this.resizeObserver = new ResizeObserver(() => this.scheduleRender());
        this.resizeObserver.observe(this.root);
      } else {
        this.resizeObserver = null;
      }
    }

    /**
     * Replaces the rendered grouping while optionally preserving the current
     * first visible entry.
     *
     * @param {object} data
     * @param {VideoListSource | null} data.source
     * @param {string | null} data.sourceKey
     * @param {Array<{key: string, label: string, items: object[]}>} data.sections
     * @param {string} data.language
     * @param {boolean} data.filtered Query or facets narrow the source.
     * @param {string} [data.emptyState] Closed BrowseEmptyState value.
     * @param {string} [data.siteQuery] Source query offered to site search from the empty state.
     * @param {boolean} [data.showHome] Whether to offer the homepage recommendations control.
     * @param {{phase: "scanning" | "error", scanned: number} | null} [data.scan]
     * @param {boolean} [data.resetScroll]
     * @param {boolean} [data.queryChanged]
     */
    setData(data) {
      const previous = this.data;
      const sameSource = Boolean(previous && previous.sourceKey === data.sourceKey);
      const anchor = previous && !data.resetScroll ? this.captureAnchor() : null;
      const previousColumns = this.columns;
      const previousCardWidth = this.metrics?.cardWidth;
      const previousCardHeight = this.metrics?.cardHeight;
      const previousGap = this.metrics?.gap;
      const activeElement = this.document.activeElement;
      const activeCard = activeElement?.closest?.(".bibilili-video-card") ?? null;
      const activeKey = activeCard?.dataset.bibililiCardKey ?? null;
      const activeIndex = activeKey ? this.entryIndexByKey.get(activeKey) : undefined;

      if (!sameSource) {
        this.stalledKeys.clear();
        this.lastRequestCount = null;
        this.requestInFlight = false;
      } else if (this.lastRequestCount !== null && !data.queryChanged) {
        const status = data.source?.pagination?.status ?? AccountSourceStatus.READY;
        if (status !== AccountSourceStatus.LOADING) {
          const count = data.sections.reduce((total, section) => total + section.items.length, 0);
          if (count > this.lastRequestCount) this.stalledKeys.delete(data.sourceKey);
          else this.stalledKeys.add(data.sourceKey);
          this.lastRequestCount = null;
        }
      } else if (data.queryChanged) {
        this.lastRequestCount = null;
      }

      this.data = data;
      this.entries = data.sections.flatMap((section) => section.items);
      this.entryIndexByKey.clear();
      this.entries.forEach((entry, index) => this.entryIndexByKey.set(entry.key, index));

      if (this.isOpen && activeIndex !== undefined && !this.entryIndexByKey.has(activeKey)) {
        if (this.entries.length) {
          this.pendingFocus = {
            index: Math.min(activeIndex ?? 0, this.entries.length - 1),
            lastControl: false
          };
        } else {
          this.onFocusLoss?.();
        }
      }

      this.applyMetrics(this.readMetrics());
      this.layout = this.createLayout();
      this.rows = this.layout.rows;

      const resized = previousColumns !== 0 && (
        previousColumns !== this.columns ||
        previousCardWidth !== this.metrics.cardWidth ||
        previousCardHeight !== this.metrics.cardHeight ||
        previousGap !== this.metrics.gap
      );

      if (data.resetScroll || !sameSource) {
        this.root.scrollTop = 0;
      } else if (anchor) {
        this.restoreAnchor(anchor, resized);
      } else {
        this.clampScroll();
      }

      this.render();
    }

    /** Marks the grid as visible and refreshes the mounted window. */
    open() {
      this.isOpen = true;
      this.render();
    }

    /** Releases preview demand while the panel is closed. */
    close() {
      this.isOpen = false;
      this.pendingFocus = null;
      this.pointerCard = null;
      this.cardHost?.setDemand([]);
      this.cancelFrame();
    }

    /** Clears retained content and continuation state for a new page session. */
    reset() {
      this.cancelFrame();
      this.isOpen = false;
      this.pendingFocus = null;
      this.pointerCard = null;
      this.rowsByKey.clear();
      this.cards.clear();
      this.canvas.replaceChildren();
      this.data = null;
      this.entries = [];
      this.entryIndexByKey.clear();
      this.layout = null;
      this.rows = [];
      this.lastVisibleSection = null;
      this.lastRequestCount = null;
      this.requestInFlight = false;
      this.stalledKeys.clear();
      this.root.scrollTop = 0;
      this.cardHost?.setDemand([]);
    }

    /** Stops observers and removes owned grid nodes. */
    stop() {
      this.close();
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      this.document.removeEventListener?.("pointerup", this.pointerEndHandler, true);
      this.document.removeEventListener?.("pointercancel", this.pointerEndHandler, true);
      this.document.removeEventListener?.("visibilitychange", this.visibilityHandler);
      this.rowsByKey.clear();
      this.cards.clear();
      this.canvas.replaceChildren();
      this.data = null;
      this.entries = [];
      this.entryIndexByKey.clear();
      this.layout = null;
      this.rows = [];
    }

    /** Coalesces scroll, focus, and resize work into one animation frame. */
    scheduleRender() {
      if (!this.data || this.frame !== null) return;
      if (typeof requestAnimationFrame !== "function") {
        this.render();
        return;
      }
      this.frame = requestAnimationFrame(() => {
        this.frame = null;
        this.render();
      });
    }

    /** Releases a scheduled frame without changing the rendered rows. */
    cancelFrame() {
      if (this.frame === null) return;
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(this.frame);
      this.frame = null;
    }

    /**
     * Reads the panel's usable geometry. Tests may supply a measure callback.
     *
     * @returns {BrowseGridMetrics}
     */
    readMetrics() {
      if (this.measure) {
        const measured = this.measure();
        if (measured) return this.normalizeMetrics(measured);
      }

      const style = typeof getComputedStyle === "function" ? getComputedStyle(this.root) : null;
      const metric = (name, fallback) => BrowseGrid.positive(
        Number.parseFloat(style?.getPropertyValue?.(name)),
        fallback
      );
      const gap = metric("--bibilili-card-gap", BROWSE_CARD_GAP_FALLBACK);
      const width = Math.max(0, Number(this.root.clientWidth) || 0);
      const geometry = BrowseGrid.geometry(width, gap);

      this.root.style.setProperty("--bibilili-card-width", geometry.cardWidth + "px");
      this.root.style.setProperty("--bibilili-card-height", geometry.cardHeight + "px");
      this.root.style.setProperty(
        "--bibilili-browse-thumb-height",
        geometry.thumbHeight + "px"
      );

      return this.normalizeMetrics({
        width,
        height: Math.max(0, Number(this.root.clientHeight) || 0),
        cardWidth: geometry.cardWidth,
        cardHeight: geometry.cardHeight,
        gap,
        columns: geometry.columns
      });
    }

    /**
     * Fits browse cards to the panel's content width. Columns fill the row with
     * the card width at or above the minimum, and the card height keeps a 16:9
     * thumbnail above a fixed text block.
     *
     * @param {number} width Available content width.
     * @param {number} gap Row gap.
     * @returns {{columns: number, cardWidth: number, cardHeight: number, thumbHeight: number}}
     */
    static geometry(width, gap) {
      const safeGap = BrowseGrid.positive(gap, BROWSE_CARD_GAP_FALLBACK);
      const available = Math.max(0, Number(width) || 0);
      const columns = Math.max(
        1,
        Math.floor((available + safeGap) / (BROWSE_CARD_MIN_WIDTH + safeGap))
      );
      const cardWidth = Math.max(
        BROWSE_CARD_MIN_WIDTH,
        Math.floor((available - safeGap * (columns - 1)) / columns)
      );
      const thumbHeight = Math.round(cardWidth * BROWSE_CARD_THUMB_RATIO);
      return {
        columns,
        cardWidth,
        cardHeight: thumbHeight + BROWSE_CARD_TEXT_HEIGHT,
        thumbHeight
      };
    }

    /**
     * @param {Partial<BrowseGridMetrics>} metrics
     * @returns {BrowseGridMetrics}
     */
    normalizeMetrics(metrics) {
      const cardWidth = BrowseGrid.positive(metrics.cardWidth, BROWSE_CARD_WIDTH_FALLBACK);
      const cardHeight = BrowseGrid.positive(metrics.cardHeight, BROWSE_CARD_HEIGHT_FALLBACK);
      const gap = BrowseGrid.positive(metrics.gap, BROWSE_CARD_GAP_FALLBACK);
      const width = Math.max(0, Number(metrics.width) || 0);
      const height = Math.max(0, Number(metrics.height) || 0);
      const columns = Math.max(1, Math.floor((width + gap) / (cardWidth + gap)));
      return {
        width,
        height,
        cardWidth,
        cardHeight,
        gap,
        columns: BrowseGrid.positive(metrics.columns, columns)
      };
    }

    /**
     * @param {unknown} value
     * @param {number} fallback
     * @returns {number}
     */
    static positive(value, fallback) {
      const number = Number(value);
      return Number.isFinite(number) && number > 0 ? number : fallback;
    }

    /** @param {BrowseGridMetrics} metrics */
    applyMetrics(metrics) {
      this.metrics = metrics;
      this.columns = metrics.columns;
    }

    /**
     * Height for a standalone empty or first-page status row. Fills the visible
     * grid so the message stays centered in the panel body, with a floor for
     * short viewports.
     *
     * @returns {number}
     */
    emptySlotHeight() {
      return Math.max(BROWSE_EMPTY_ROW_HEIGHT, this.metrics?.height ?? 0);
    }

    /** @returns {BrowseRowLayout} */
    createLayout() {
      const scan = Boolean(this.data?.scan);
      return new BrowseRowLayout({
        sections: this.data?.sections ?? [],
        columns: this.columns,
        cardHeight: this.metrics.cardHeight,
        headerHeight: BROWSE_HEADER_ROW_HEIGHT,
        emptyHeight: this.emptySlotHeight(),
        gap: this.metrics.gap,
        tailHeight: this.tailHeight(),
        showEmpty: !scan && !this.tailState()
      });
    }

    /**
     * Height reserved for continuation state. A first page with no cards takes
     * the empty state's slot so loading and its outcome share one position.
     *
     * @returns {number}
     */
    tailHeight() {
      const state = this.tailState();
      if (!state) return 0;
      return !this.data.sections?.length ? this.emptySlotHeight() : BROWSE_TAIL_ROW_HEIGHT;
    }

    /** @returns {"loading" | "error" | "more" | "blocked" | null} */
    tailState() {
      const source = this.data?.source;
      if (!source || this.data?.filtered) return null;
      if (source.root !== null || !source.pagination?.hasMore) return null;
      if (source.pagination.blocked) return "blocked";
      const status = source.pagination?.status ?? AccountSourceStatus.READY;
      if (status === AccountSourceStatus.LOADING) return "loading";
      if (status === AccountSourceStatus.ERROR) return "error";
      return this.stalledKeys.has(this.data.sourceKey) ? "more" : null;
    }

    /** Renders the mounted row window. */
    render() {
      if (!this.data || !this.metrics) return;

      const previousActive = this.document.activeElement;
      const previousCard = previousActive?.closest?.(".bibilili-video-card") ?? null;
      const previousCardKey = previousCard?.dataset.bibililiCardKey ?? null;
      const previousLastControl = previousActive?.classList?.contains(
        "bibilili-card-watch-later-button"
      ) ?? false;
      const pendingFocus = this.pendingFocus;

      const measured = this.readMetrics();
      const gridResized =
        measured.columns !== this.columns ||
        measured.cardWidth !== this.metrics.cardWidth ||
        measured.cardHeight !== this.metrics.cardHeight ||
        measured.gap !== this.metrics.gap;
      const heightChanged = measured.height !== this.metrics.height;
      if (gridResized || (heightChanged && this.entries.length === 0)) {
        const anchor = this.captureAnchor();
        this.applyMetrics(measured);
        this.layout = this.createLayout();
        this.rows = this.layout.rows;
        if (anchor) this.restoreAnchor(anchor, gridResized);
        else this.clampScroll();
      } else if (heightChanged) {
        this.applyMetrics(measured);
      }

      this.canvas.style.height = this.layout.totalHeight + "px";

      const scrollTop = Math.max(0, Number(this.root.scrollTop) || 0);
      const viewportHeight = Math.max(1, this.metrics.height || Number(this.root.clientHeight) || 1);
      const viewportBottom = scrollTop + viewportHeight;
      const startRow = this.layout.rowIndexAt(scrollTop);
      let endRow = startRow;

      while (startRow >= 0 && endRow < this.rows.length &&
          this.rows[endRow].top < viewportBottom) {
        endRow += 1;
      }
      if (startRow < 0) endRow = -1;
      else if (endRow <= startRow) endRow = Math.min(this.rows.length, startRow + 1);

      const mounted = new Set();
      for (let index = Math.max(0, startRow - 1); index < Math.min(this.rows.length, endRow + 1); index += 1) {
        mounted.add(index);
      }

      const focusedCard = this.document.activeElement?.closest?.(".bibilili-video-card") ?? null;
      for (const card of [focusedCard, this.pointerCard]) {
        const index = card ? this.entryIndexByKey.get(card.dataset.bibililiCardKey) : undefined;
        if (index !== undefined) mounted.add(this.layout.rowIndexForEntry(index));
      }

      const rowIndexes = [...mounted].filter((index) => index >= 0 && index < this.rows.length)
        .sort((left, right) => left - right);
      const usedRowKeys = new Set(rowIndexes.map((index) => this.rows[index].key));
      const usedCardKeys = new Set();

      for (const [key, node] of this.rowsByKey) {
        if (!usedRowKeys.has(key)) {
          node.remove();
          this.rowsByKey.delete(key);
        }
      }

      let previousRow = null;
      for (const index of rowIndexes) {
        const row = this.rows[index];
        const node = this.rowNode(row);
        if (row.kind === "cards") this.renderCardRow(node, row, usedCardKeys);
        UiControl.place(this.canvas, node, previousRow);
        previousRow = node;
      }

      for (const [key, card] of this.cards) {
        if (!usedCardKeys.has(key)) {
          card.remove();
          this.cards.delete(key);
        }
      }

      this.updateDemand(startRow, endRow);
      this.updateVisibleSection(startRow, endRow);
      this.applyPendingFocus();
      if (!pendingFocus && previousCardKey && this.document.activeElement !== previousActive) {
        const card = this.cards.get(previousCardKey);
        const controls = card ? LayoutRoot.railCardControls(card) : [];
        controls[previousLastControl ? controls.length - 1 : 0]?.focus({ preventScroll: true });
      }
      this.maybeRequestMore();
    }

    /**
     * @param {object} row
     * @returns {HTMLElement}
     */
    rowNode(row) {
      let node = this.rowsByKey.get(row.key);

      if (!node) {
        node = this.document.createElement("div");
        node.className = "bibilili-browse-row bibilili-browse-" + row.kind + "-row";
        node.dataset.browseRowKind = row.kind;
        this.rowsByKey.set(row.key, node);
      }

      node.style.top = row.top + "px";
      node.style.height = row.height + "px";

      if (row.kind === "header") {
        if (!node.firstElementChild) {
          const heading = this.document.createElement("h3");
          heading.className = "bibilili-browse-date";
          const label = this.document.createElement("span");
          label.className = "bibilili-browse-date-label";
          const count = this.document.createElement("span");
          count.className = "bibilili-browse-date-count";
          heading.append(label, count);
          node.append(heading);
        }
        const heading = node.firstElementChild;
        const label = heading.querySelector(".bibilili-browse-date-label");
        if (label.textContent !== row.section.label) label.textContent = row.section.label;
        const countText = new Intl.NumberFormat(
          UiStrings.numberLocale(this.data.language)
        ).format(row.section.items.length);
        const count = heading.querySelector(".bibilili-browse-date-count");
        if (count.textContent !== countText) count.textContent = countText;
        return node;
      }

      if (row.kind === "empty") {
        let empty = node.firstElementChild;
        if (!empty) {
          empty = this.document.createElement("div");
          empty.className = "bibilili-browse-empty";
          empty.setAttribute("role", "status");
          const icon = this.document.createElement("span");
          icon.className = "bibilili-browse-empty-icon";
          icon.setAttribute("aria-hidden", "true");
          const title = this.document.createElement("p");
          title.className = "bibilili-browse-empty-title";
          const hint = this.document.createElement("p");
          hint.className = "bibilili-browse-empty-hint";
          const actions = this.document.createElement("div");
          actions.className = "bibilili-browse-empty-actions";
          const clear = UiControl.button(
            this.document,
            "bibilili-browse-empty-clear",
            () => this.onClearCriteria?.()
          );
          const site = UiControl.button(
            this.document,
            "bibilili-browse-empty-site",
            () => this.onSearchSite?.()
          );
          const home = UiControl.button(
            this.document,
            "bibilili-browse-empty-home",
            () => this.onShowHome?.()
          );
          actions.append(clear, site, home);
          empty.append(icon, title, hint, actions);
          node.append(empty);
        }
        const language = this.data.language;
        const state = this.data.emptyState ?? BrowseEmptyState.NO_MATCHES;
        const noMatches = state === BrowseEmptyState.NO_MATCHES;
        const titleMessage = state === BrowseEmptyState.SITE_PROMPT
          ? UiMessage.BROWSE_SITE_PROMPT
          : state === BrowseEmptyState.SITE_HOME_EMPTY
            ? UiMessage.BROWSE_SITE_HOME_EMPTY
            : UiMessage.BROWSE_SEARCH_EMPTY;
        const hintMessage = state === BrowseEmptyState.SITE_PROMPT
          ? UiMessage.BROWSE_SITE_PROMPT_HINT
          : state === BrowseEmptyState.SITE_NO_RESULTS
            ? UiMessage.BROWSE_SITE_EMPTY_HINT
            : state === BrowseEmptyState.SITE_HOME_EMPTY
              ? UiMessage.BROWSE_SITE_HOME_EMPTY_HINT
              : UiMessage.BROWSE_SEARCH_EMPTY_HINT;
        BrowsePanel.setText(
          empty.querySelector(".bibilili-browse-empty-title"),
          UiStrings.message(titleMessage, language)
        );
        BrowsePanel.setText(
          empty.querySelector(".bibilili-browse-empty-hint"),
          UiStrings.message(hintMessage, language)
        );
        const clearText = UiStrings.message(UiMessage.BROWSE_SEARCH_CLEAR_ALL, language);
        const clear = empty.querySelector(".bibilili-browse-empty-clear");
        clear.hidden = !noMatches || !this.onClearCriteria || !this.data.filtered;
        if (clear.textContent !== clearText) UiControl.setTextButtonLabel(clear, clearText);
        const siteQuery = this.data.siteQuery ?? "";
        const site = empty.querySelector(".bibilili-browse-empty-site");
        site.hidden = !noMatches || !this.onSearchSite || !siteQuery;
        if (!site.hidden) {
          const siteText = UiStrings.message(UiMessage.BROWSE_SITE_SEARCH_FOR, language, [siteQuery]);
          if (site.textContent !== siteText) UiControl.setTextButtonLabel(site, siteText);
        }
        const home = empty.querySelector(".bibilili-browse-empty-home");
        home.hidden = !this.onShowHome || !this.data.showHome;
        if (!home.hidden) {
          const homeText = UiStrings.message(
            state === BrowseEmptyState.SITE_HOME_EMPTY
              ? UiMessage.SOURCE_MORE_RETRY_LABEL
              : UiMessage.BROWSE_SITE_HOME_ACTION,
            language
          );
          if (home.textContent !== homeText) UiControl.setTextButtonLabel(home, homeText);
        }
        const actions = empty.querySelector(".bibilili-browse-empty-actions");
        actions.hidden = clear.hidden && site.hidden && home.hidden;
        return node;
      }

      if (row.kind === "tail") {
        this.renderTailRow(node);
        return node;
      }

      return node;
    }

    /**
     * @param {HTMLElement} node
     * @param {object} row
     * @param {Set<string>} usedCardKeys
     */
    renderCardRow(node, row, usedCardKeys) {
      let previous = null;

      for (let index = row.entryStart; index < row.entryEnd; index += 1) {
        const card = this.cardFor(index);
        if (!card) continue;
        usedCardKeys.add(card.dataset.bibililiCardKey);
        UiControl.place(node, card, previous);
        previous = card;
      }
    }

    /**
     * @param {number} index
     * @returns {HTMLElement | null}
     */
    cardFor(index) {
      if (!this.cardHost) return null;
      const entry = this.entries[index];
      const source = this.data?.source;
      if (!entry || !source) return null;

      const item = this.cardHost.hydrate(entry.item);
      let card = this.cards.get(entry.key);
      if (card) {
        this.cardHost.update(card, item, entry.isCurrent, entry.key, source.kind);
      } else {
        card = this.cardHost.create(item, entry.isCurrent, entry.key, source.kind);
        this.cards.set(entry.key, card);
      }

      if (source.folderId) card.dataset.bibililiCardFolderId = source.folderId;
      else delete card.dataset.bibililiCardFolderId;
      card.dataset.bibililiCardIndex = String(index);
      return card;
    }

    /** @param {HTMLElement} node */
    renderTailRow(node) {
      const state = this.tailState();
      const source = this.data.source;
      const solo = !this.data.sections?.length;
      if (node.dataset.solo !== String(solo)) node.dataset.solo = String(solo);
      let tail = node.firstElementChild;

      if (!tail) {
        tail = this.document.createElement("button");
        tail.type = "button";
        tail.className = SOURCE_TAIL_CLASS + " bibilili-browse-tail";
        tail.addEventListener("click", () => this.activateTail());
        node.append(tail);
      }

      if (tail.dataset.state !== state) tail.dataset.state = state;

      if (state === "loading") {
        tail.disabled = true;
        tail.setAttribute("aria-hidden", "true");
        tail.setAttribute("aria-busy", "true");
        tail.removeAttribute("title");
        tail.removeAttribute("aria-label");
        let label = tail.querySelector(".bibilili-browse-tail-label");
        if (!label) {
          label = this.document.createElement("span");
          label.className = "bibilili-browse-tail-label";
          tail.replaceChildren(LoadingView.create(this.document, { content: [label], inline: true }));
        }
        BrowsePanel.setText(
          label,
          UiStrings.message(UiMessage.SOURCE_MORE_LOADING_LABEL, this.data.language)
        );
        return;
      }

      tail.disabled = false;
      tail.removeAttribute("aria-hidden");
      tail.removeAttribute("aria-busy");
      const home = source.mode === SiteMode.HOME;
      if (state === "blocked") {
        const blocked = UiStrings.message(
          home ? UiMessage.BROWSE_SITE_HOME_BLOCKED : UiMessage.BROWSE_SITE_BLOCKED,
          this.data.language
        );
        if (tail.textContent !== blocked) tail.textContent = blocked;
        UiControl.setLabel(tail, blocked);
        return;
      }
      const label = UiStrings.message(
        state === "error" ? UiMessage.SOURCE_MORE_RETRY_LABEL : UiMessage.SOURCE_MORE_LABEL,
        this.data.language
      );
      const sourceName = home
        ? UiStrings.message(UiMessage.BROWSE_SITE_HOME_LABEL, this.data.language)
        : UiStrings.sourceLabel(source.kind, this.data.language);
      if (tail.textContent !== label) tail.textContent = label;
      UiControl.setLabel(tail, UiStrings.message(
        UiMessage.SOURCE_MORE_BUTTON_LABEL,
        this.data.language,
        [label, sourceName]
      ));
    }

    /**
     * @param {number} startRow Visible row start.
     * @param {number} endRow Visible row end, exclusive.
     */
    updateDemand(startRow, endRow) {
      if (!this.cardHost) return;
      if (!this.isOpen) {
        this.cardHost.setDemand([]);
        return;
      }
      const items = [];
      for (let index = startRow; index < endRow && index < this.rows.length; index += 1) {
        const row = this.rows[index];
        if (row.kind !== "cards") continue;
        for (let entryIndex = row.entryStart; entryIndex < row.entryEnd; entryIndex += 1) {
          items.push(this.entries[entryIndex].item);
        }
      }
      this.cardHost.setDemand(items);
    }

    /**
     * @param {number} startRow
     * @param {number} endRow
     */
    updateVisibleSection(startRow, endRow) {
      let label = null;
      for (let index = startRow; index < endRow && index < this.rows.length; index += 1) {
        const row = this.rows[index];
        if (row.kind === "cards") {
          label = row.section.label;
          break;
        }
      }
      if (label === this.lastVisibleSection) return;
      this.lastVisibleSection = label;
      this.onVisibleSectionChange?.(label);
    }

    /** Requests one more page when the mounted content reaches its end. */
    maybeRequestMore() {
      const source = this.data?.source;
      const host = this.cardHost;
      if (!this.isOpen || !source || !host?.requestMore || this.data.filtered) return;
      if (source.root !== null || !source.pagination?.hasMore || source.pagination.blocked) return;
      const status = source.pagination?.status ?? AccountSourceStatus.READY;
      if (status !== AccountSourceStatus.READY || this.stalledKeys.has(this.data.sourceKey)) return;
      if (this.requestInFlight) return;

      const scrollTop = Math.max(0, Number(this.root.scrollTop) || 0);
      const viewportHeight = Math.max(1, this.metrics.height || Number(this.root.clientHeight) || 1);
      const nearEnd = this.layout.totalHeight <= scrollTop + viewportHeight + 1 ||
        scrollTop + viewportHeight >= this.layout.totalHeight - this.metrics.cardHeight;
      if (!nearEnd) return;

      this.requestTail();
    }

    /** Opens a blocked site search on Bilibili, or requests the next page. */
    activateTail() {
      if (this.tailState() === "blocked") {
        this.onOpenSite?.(this.data.source);
        return;
      }
      this.requestTail();
    }

    /**
     * Restores a retained position after the grid switches to other content.
     *
     * @param {{key: string, offset: number} | {scrollTop: number}} anchor
     */
    scrollToAnchor(anchor) {
      if (!anchor || !this.layout) return;
      this.restoreAnchor(anchor, false);
      this.render();
    }

    /** Starts an explicit or automatic continuation request. */
    requestTail() {
      const source = this.data?.source;
      const host = this.cardHost;
      if (!source || !host?.requestMore || this.requestInFlight ||
          source.root !== null || !source.pagination?.hasMore) return;

      const requestData = this.data;
      this.requestInFlight = true;
      this.lastRequestCount = this.entries.length;
      Promise.resolve(host.requestMore(source))
        .catch(() => {})
        .finally(() => {
          this.requestInFlight = false;
          if (this.isOpen && this.data !== requestData) this.maybeRequestMore();
        });
    }

    /**
     * Captures the first visible entry and its offset within its row. When a
     * header, empty, or tail row is the first visible row, the absolute scroll
     * offset is retained instead so near-top updates do not snap to the next
     * card row.
     *
     * @returns {{key: string, offset: number} | {scrollTop: number} | null}
     */
    captureAnchor() {
      if (!this.layout) return null;
      const scrollTop = Math.max(0, Number(this.root.scrollTop) || 0);
      const rowIndex = this.layout.rowIndexAt(scrollTop);

      for (let index = rowIndex; index >= 0 && index < this.rows.length; index += 1) {
        const row = this.rows[index];
        if (row.top + row.height <= scrollTop) continue;
        if (row.kind === "cards" && this.entries.length > 0) {
          return {
            key: this.entries[row.entryStart].key,
            offset: Math.max(0, scrollTop - row.top)
          };
        }
        return { scrollTop };
      }

      return { scrollTop };
    }

    /**
     * Restores a captured entry to the top of the viewport, or clamps to the
     * new content end when it disappeared. Absolute offsets restore the exact
     * position of the first visible header row.
     *
     * @param {{key: string, offset: number} | {scrollTop: number}} anchor
     * @param {boolean} alignTop
     */
    restoreAnchor(anchor, alignTop) {
      if (typeof anchor.scrollTop === "number") {
        this.root.scrollTop = anchor.scrollTop;
        this.clampScroll();
        return;
      }
      const entryIndex = this.entryIndexByKey.get(anchor.key);
      if (entryIndex === undefined) {
        this.clampScroll();
        return;
      }
      const row = this.rows[this.layout.rowIndexForEntry(entryIndex)];
      this.root.scrollTop = row.top + (alignTop ? 0 : Math.max(0, anchor.offset));
      this.clampScroll();
    }

    /** Keeps the scroll position inside the current content height. */
    clampScroll() {
      const viewportHeight = this.metrics?.height || Number(this.root.clientHeight) || 0;
      const maxScroll = Math.max(0, (this.layout?.totalHeight ?? 0) - viewportHeight);
      this.root.scrollTop = Math.min(Math.max(0, Number(this.root.scrollTop) || 0), maxScroll);
    }

    /**
     * Handles card-grid keyboard traversal and paging.
     *
     * @param {KeyboardEvent} event
     * @returns {boolean} Whether the grid consumed the event.
     */
    handleKeydown(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return false;
      }
      const card = event.target?.closest?.(".bibilili-video-card") ?? null;
      if (!card) return false;

      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        this.focusEntry(event.key === "Home" ? 0 : this.entries.length - 1, false);
        return true;
      }

      if (event.key === "PageUp" || event.key === "PageDown") {
        event.preventDefault();
        const viewportHeight = Math.max(1, this.metrics?.height || 1);
        const maxScroll = Math.max(0, (this.layout?.totalHeight ?? 0) - viewportHeight);
        const delta = event.key === "PageDown" ? viewportHeight : -viewportHeight;
        this.root.scrollTop = Math.min(maxScroll, Math.max(0, (Number(this.root.scrollTop) || 0) + delta));
        this.render();
        return true;
      }

      if (event.key !== "Tab") return false;

      const controls = LayoutRoot.railCardControls(card);
      if (controls.length === 0) return false;
      const boundary = controls[event.shiftKey ? 0 : controls.length - 1];
      if (event.target !== boundary) return false;

      const index = this.entryIndexByKey.get(card.dataset.bibililiCardKey);
      if (index === undefined) return false;
      const nextIndex = index + (event.shiftKey ? -1 : 1);
      if (nextIndex < 0 || nextIndex >= this.entries.length) return false;

      event.preventDefault();
      this.focusEntry(nextIndex, event.shiftKey);
      return true;
    }

    /**
     * Mounts and focuses the first or last rendered card, used by the panel's
     * focus wrap.
     *
     * @param {boolean} last
     * @returns {boolean}
     */
    focusEdge(last) {
      if (this.entries.length === 0) return false;
      const previous = this.document.activeElement;
      this.focusEntry(last ? this.entries.length - 1 : 0, false);
      const active = this.document.activeElement;
      return active !== previous && Boolean(active?.closest?.(".bibilili-video-card"));
    }

    /**
     * @param {number} index
     * @param {boolean} lastControl
     */
    focusEntry(index, lastControl) {
      if (index < 0 || index >= this.entries.length) return;
      this.pendingFocus = { index, lastControl };
      this.revealEntry(index);
      this.render();
    }

    /** @param {number} index */
    revealEntry(index) {
      if (!this.layout) return;
      const rowIndex = this.layout.rowIndexForEntry(index);
      const row = this.rows[rowIndex];
      if (!row) return;
      const scrollTop = Math.max(0, Number(this.root.scrollTop) || 0);
      const viewportHeight = Math.max(1, this.metrics?.height || 1);
      if (row.top < scrollTop) {
        this.root.scrollTop = row.top;
      } else if (row.top + row.height > scrollTop + viewportHeight) {
        this.root.scrollTop = Math.max(0, row.top + row.height - viewportHeight);
      }
    }

    /** Applies a queued keyboard focus target after rows are mounted. */
    applyPendingFocus() {
      if (!this.pendingFocus) return;
      const { index, lastControl } = this.pendingFocus;
      this.pendingFocus = null;
      const entry = this.entries[index];
      const card = entry ? this.cards.get(entry.key) : null;
      if (!card) return;
      const controls = LayoutRoot.railCardControls(card);
      controls[lastControl ? controls.length - 1 : 0]?.focus({ preventScroll: true });
    }
  }

  /**
   * @typedef {object} BrowseFacetOption
   * @property {string} value Option value; the reset option carries the facet's reset value.
   * @property {string} label Visible option text.
   * @property {number} count Result size after choosing the option.
   * @property {boolean} disabled The option would leave no items.
   */

  /**
   * @typedef {object} BrowseFacetView
   * @property {string} label Facet name.
   * @property {string} resetValue Value that leaves the facet inactive.
   * @property {string} value Selected value.
   * @property {string} valueLabel Visible text of the selected option.
   * @property {BrowseFacetOption[]} options Reset option first, then facet values.
   * @property {string} language UI language.
   * @property {string} [lookupLabel] Placeholder for the lookup field.
   * @property {string} [emptyLabel] Note shown when the lookup matches nothing.
   */

  /**
   * One chip-anchored facet menu in the browse filter bar. The chip names the
   * facet while inactive and shows the selected option with its own clear
   * control while active. The menu is a nonmodal popover inside the sheet: a
   * radio group whose options carry result counts and share meters, preceded
   * by a lookup field for long lists. Choosing an option applies it, closes the
   * menu, and returns focus to the chip.
   */
  class BrowseFacetMenu {
    /**
     * @param {Document} document
     * @param {object} options
     * @param {string} options.facet Closed BrowseFacetKind value.
     * @param {string} options.icon Icon registry key shown in the chip.
     * @param {boolean} [options.lookup] Long option lists show a lookup field.
     * @param {(value: string) => void} options.onSelect Applies a chosen value.
     * @param {(menu: BrowseFacetMenu) => void} [options.onOpen] Runs before the menu opens.
     * @param {(() => HTMLElement | null) | null} [options.bounds] Element whose box clamps the menu.
     */
    constructor(document, options) {
      this.document = document;
      this.facet = options.facet;
      this.onSelect = options.onSelect;
      this.onOpen = options.onOpen ?? null;
      this.bounds = options.bounds ?? null;
      /** @type {BrowseFacetView | null} */
      this.view = null;
      /** @type {Map<string, HTMLButtonElement>} Option buttons keyed by value. */
      this.optionButtons = new Map();
      this.resizeHandler = () => this.position();

      this.root = document.createElement("div");
      this.root.className = "bibilili-browse-facet";
      this.root.dataset.facet = this.facet;
      this.root.dataset.active = "false";
      this.root.hidden = true;

      const menuId = BROWSE_PANEL_ID + "-" + this.facet + "-menu";
      this.trigger = UiControl.button(
        document,
        "bibilili-browse-chip bibilili-browse-facet-trigger",
        () => this.toggle()
      );
      this.trigger.setAttribute("aria-haspopup", "dialog");
      this.trigger.setAttribute("aria-expanded", "false");
      this.trigger.setAttribute("aria-controls", menuId);
      this.triggerLabel = document.createElement("span");
      this.triggerLabel.className = "bibilili-browse-chip-label";
      const chevron = UiControl.icon(document, "chevronDown");
      chevron.setAttribute("class", "bibilili-local-icon bibilili-browse-chip-chevron");
      this.trigger.append(UiControl.icon(document, options.icon), this.triggerLabel, chevron);

      this.removeButton = UiControl.button(document, "bibilili-browse-facet-remove", () => {
        const view = this.view;
        this.close(false);
        this.trigger.focus?.({ preventScroll: true });
        if (view && view.value !== view.resetValue) this.onSelect(view.resetValue);
      });
      this.removeButton.append(UiControl.icon(document, "close"));
      this.removeButton.hidden = true;

      this.menu = document.createElement("div");
      this.menu.id = menuId;
      this.menu.className = "bibilili-browse-menu";
      this.menu.dataset.facet = this.facet;
      this.menu.setAttribute("role", "dialog");
      this.menu.hidden = true;

      this.lookupField = null;
      this.lookupInput = null;
      if (options.lookup) {
        this.lookupField = document.createElement("div");
        this.lookupField.className = "bibilili-browse-menu-lookup";
        this.lookupInput = document.createElement("input");
        this.lookupInput.className = "bibilili-browse-menu-lookup-input";
        this.lookupInput.type = "search";
        this.lookupInput.autocomplete = "off";
        this.lookupInput.addEventListener("input", () => this.renderOptions());
        this.lookupField.append(this.lookupInput);
        this.menu.append(this.lookupField);
      }

      this.list = document.createElement("div");
      this.list.className = "bibilili-browse-menu-options";
      this.list.setAttribute("role", "radiogroup");
      this.emptyNote = document.createElement("p");
      this.emptyNote.className = "bibilili-browse-menu-empty";
      this.emptyNote.hidden = true;
      this.menu.append(this.list, this.emptyNote);
      this.root.append(this.trigger, this.removeButton, this.menu);
    }

    /** @returns {boolean} Whether the menu popover is visible. */
    get isOpen() {
      return !this.menu.hidden;
    }

    /** @returns {boolean} The lookup field applies to the current option list. */
    get hasLookup() {
      return Boolean(this.lookupInput && this.view &&
        this.view.options.length - 1 >= BROWSE_FACET_LOOKUP_MIN);
    }

    /**
     * Applies availability, selection, and options. A null view hides the
     * facet and closes its menu.
     *
     * @param {BrowseFacetView | null} view
     */
    render(view) {
      this.view = view;
      this.root.hidden = !view;
      if (!view) {
        this.close(false);
        return;
      }

      const active = view.value !== view.resetValue;
      this.root.dataset.active = String(active);
      BrowsePanel.setText(this.triggerLabel, active ? view.valueLabel : view.label);
      UiControl.setLabel(
        this.trigger,
        active
          ? UiStrings.message(UiMessage.BROWSE_FILTER_FACET_VALUE, view.language, [
              view.label,
              view.valueLabel
            ])
          : view.label
      );
      this.removeButton.hidden = !active;
      UiControl.setLabel(
        this.removeButton,
        UiStrings.message(UiMessage.BROWSE_FILTER_REMOVE, view.language, [view.label])
      );
      this.menu.setAttribute("aria-label", view.label);
      this.list.setAttribute("aria-label", view.label);
      if (this.lookupInput) {
        const lookupLabel = view.lookupLabel ?? view.label;
        UiControl.setLabel(this.lookupInput, lookupLabel);
        this.lookupInput.placeholder = lookupLabel;
      }
      if (this.isOpen) {
        this.renderOptions();
        this.position();
      }
    }

    /**
     * Reconciles option buttons by value so counts can update while a scan
     * runs without replacing the option under focus.
     */
    renderOptions() {
      const view = this.view;
      if (!view) return;
      const lookup = this.hasLookup;
      if (this.lookupField) this.lookupField.hidden = !lookup;
      const needle = lookup ? ListSearch.normalize(this.lookupInput.value).trim() : "";
      const shown = view.options.filter((option) => option.value === view.resetValue ||
        !needle || ListSearch.normalize(option.label).includes(needle));
      let maxCount = 1;
      for (const option of view.options) {
        if (option.value !== view.resetValue) maxCount = Math.max(maxCount, option.count);
      }
      const format = new Intl.NumberFormat(UiStrings.numberLocale(view.language));

      const focused = this.document.activeElement;
      const used = new Set();
      let previous = null;
      for (const option of shown) {
        let button = this.optionButtons.get(option.value);
        if (!button) {
          button = this.createOption(option.value);
          this.optionButtons.set(option.value, button);
        }
        used.add(option.value);
        const reset = option.value === view.resetValue;
        this.updateOption(button, option, {
          checked: option.value === view.value,
          reset,
          share: reset ? 0 : option.count / maxCount,
          count: format.format(option.count)
        });
        UiControl.place(this.list, button, previous);
        previous = button;
      }
      const lostFocus = Boolean(focused && this.list.contains(focused) &&
        !used.has(focused.dataset?.value));
      UiControl.removeStaleButtons(this.optionButtons, used);
      if (lostFocus) (this.hasLookup ? this.lookupInput : this.trigger).focus?.({ preventScroll: true });

      this.emptyNote.hidden = !(needle && shown.length <= 1);
      BrowsePanel.setText(this.emptyNote, view.emptyLabel ?? "");
    }

    /**
     * @param {string} value
     * @returns {HTMLButtonElement}
     */
    createOption(value) {
      const button = UiControl.button(this.document, "bibilili-browse-option", () => {
        this.choose(value);
      });
      button.dataset.value = value;
      button.setAttribute("role", "radio");
      const check = UiControl.icon(this.document, "check");
      check.setAttribute("class", "bibilili-local-icon bibilili-browse-option-check");
      const label = this.document.createElement("span");
      label.className = "bibilili-browse-option-label";
      const meter = this.document.createElement("span");
      meter.className = "bibilili-browse-option-meter";
      meter.setAttribute("aria-hidden", "true");
      const fill = this.document.createElement("span");
      fill.className = "bibilili-browse-option-meter-fill";
      meter.append(fill);
      const count = this.document.createElement("span");
      count.className = "bibilili-browse-option-count";
      button.append(check, label, meter, count);
      return button;
    }

    /**
     * @param {HTMLButtonElement} button
     * @param {BrowseFacetOption} option
     * @param {{checked: boolean, reset: boolean, share: number, count: string}} state
     */
    updateOption(button, option, { checked, reset, share, count }) {
      button.setAttribute("aria-checked", String(checked));
      button.dataset.reset = String(reset);
      const disabled = option.disabled && !checked;
      if (button.disabled !== disabled) button.disabled = disabled;
      BrowsePanel.setText(button.querySelector(".bibilili-browse-option-label"), option.label);
      BrowsePanel.setText(button.querySelector(".bibilili-browse-option-count"), count);
      const width = Math.round(share * 1000) / 10 + "%";
      const fill = button.querySelector(".bibilili-browse-option-meter-fill");
      if (fill.style.width !== width) fill.style.width = width;
    }

    /** @returns {HTMLButtonElement[]} Enabled options in display order. */
    enabledOptions() {
      return [...this.list.children].filter((button) => !button.disabled);
    }

    /** Opens the menu when closed and closes it with focus return when open. */
    toggle() {
      if (this.isOpen) this.close(true);
      else this.open();
    }

    /**
     * Opens the menu and focuses the lookup field, the checked option, or the
     * first enabled option.
     */
    open() {
      if (!this.view || this.isOpen) return;
      this.onOpen?.(this);
      if (this.lookupInput) this.lookupInput.value = "";
      this.menu.hidden = false;
      this.trigger.setAttribute("aria-expanded", "true");
      this.renderOptions();
      this.position();
      this.document.defaultView?.addEventListener("resize", this.resizeHandler);

      const checked = [...this.list.children].find((button) =>
        button.getAttribute("aria-checked") === "true") ?? null;
      checked?.scrollIntoView?.({ block: "nearest" });
      const target = this.hasLookup
        ? this.lookupInput
        : checked && !checked.disabled ? checked : this.enabledOptions()[0];
      target?.focus?.({ preventScroll: true });
    }

    /**
     * Hides the menu. Focus inside the menu always returns to the chip so the
     * sheet keeps a focused control.
     *
     * @param {boolean} [restoreFocus]
     */
    close(restoreFocus = false) {
      if (!this.isOpen) return;
      const hadFocus = this.menu.contains(this.document.activeElement);
      this.menu.hidden = true;
      this.trigger.setAttribute("aria-expanded", "false");
      this.document.defaultView?.removeEventListener("resize", this.resizeHandler);
      if (restoreFocus || hadFocus) this.trigger.focus?.({ preventScroll: true });
    }

    /**
     * Applies an option. The chip keeps focus because the option list closes.
     *
     * @param {string} value
     */
    choose(value) {
      const view = this.view;
      this.close(false);
      this.trigger.focus?.({ preventScroll: true });
      if (view && value !== view.value) this.onSelect(value);
    }

    /**
     * Keeps the menu below its chip and inside the sheet. The menu shifts left
     * when it would cross the sheet's trailing edge and shortens to the space
     * above the sheet's bottom edge.
     */
    position() {
      const bounds = this.bounds?.();
      if (!this.isOpen || !bounds) return;
      this.menu.style.left = "";
      this.menu.style.maxHeight = "";
      const area = bounds.getBoundingClientRect();
      const anchor = this.root.getBoundingClientRect();
      const menu = this.menu.getBoundingClientRect();
      if (!(menu.width > 0)) return;
      const minLeft = area.left + BROWSE_FACET_MENU_INSET - anchor.left;
      const maxLeft = area.right - BROWSE_FACET_MENU_INSET - menu.width - anchor.left;
      this.menu.style.left = Math.max(minLeft, Math.min(0, maxLeft)) + "px";
      const available = area.bottom - BROWSE_FACET_MENU_INSET -
        (anchor.bottom + BROWSE_FACET_MENU_GAP);
      this.menu.style.maxHeight = Math.min(
        BROWSE_FACET_MENU_MAX_HEIGHT,
        Math.max(BROWSE_FACET_MENU_MIN_HEIGHT, available)
      ) + "px";
    }

    /**
     * Handles chip and menu keys. Arrow keys on the chip open the menu. Inside
     * the menu, arrows move through the lookup field and enabled options, Tab
     * closes and continues from the chip, and printable keys on an option type
     * into the lookup field. BrowseFilterBar handles Escape.
     *
     * @param {KeyboardEvent} event
     * @returns {boolean} Whether the menu consumed the event.
     */
    handleKeydown(event) {
      const target = event.target;
      if (target === this.trigger) {
        if ((event.key === "ArrowDown" || event.key === "ArrowUp") && this.view) {
          event.preventDefault();
          if (!this.isOpen) this.open();
          else (this.hasLookup ? this.lookupInput : this.enabledOptions()[0])?.focus?.();
          return true;
        }
        return false;
      }
      if (!this.isOpen || !this.menu.contains(target)) return false;
      if (event.altKey || event.ctrlKey || event.metaKey) return false;

      const inLookup = target === this.lookupInput;
      switch (event.key) {
        case "Tab":
          this.close(true);
          if (!event.shiftKey) return false;
          event.preventDefault();
          return true;
        case "Enter":
          if (!inLookup || event.isComposing) return false;
          event.preventDefault();
          {
            const first = this.enabledOptions().find((button) =>
              button.dataset.reset !== "true") ?? null;
            if (first) this.choose(first.dataset.value);
          }
          return true;
        case "ArrowDown":
        case "ArrowUp":
        case "Home":
        case "End": {
          if (inLookup && (event.key === "Home" || event.key === "End")) return false;
          const options = this.enabledOptions();
          const items = this.hasLookup ? [this.lookupInput, ...options] : options;
          if (items.length === 0) return false;
          let next;
          if (event.key === "Home") next = options[0];
          else if (event.key === "End") next = options[options.length - 1];
          else {
            const index = items.indexOf(target);
            const delta = event.key === "ArrowDown" ? 1 : -1;
            next = items[(index + delta + items.length) % items.length];
          }
          event.preventDefault();
          next?.focus?.({ preventScroll: true });
          next?.scrollIntoView?.({ block: "nearest" });
          return true;
        }
        default:
          if (!inLookup && this.hasLookup && event.key.length === 1) {
            // Focus moves before the key's default action, so the character
            // lands in the lookup field.
            this.lookupInput.focus?.({ preventScroll: true });
          }
          return false;
      }
    }
  }

  /**
   * Owns the browse filter bar: watch-status toggle chips, the duration and
   * uploader facet menus, and the clear control. It renders BrowseFacetCounts
   * and reports selection changes; BrowsePanel owns the filter state.
   */
  class BrowseFilterBar {
    /**
     * @param {Document} document
     * @param {object} options
     * @param {(changes: Partial<BrowseFilterState>) => void} options.onChange
     * @param {() => void} options.onClear Clears every facet.
     * @param {(() => HTMLElement | null) | null} [options.bounds] Element whose box clamps menus.
     */
    constructor(document, options) {
      this.document = document;
      this.onChange = options.onChange;
      /** @type {BrowseFilterState} */
      this.filters = BrowseFilters.empty();

      this.root = document.createElement("div");
      this.root.className = "bibilili-browse-filters";
      this.root.setAttribute("role", "group");
      this.root.hidden = true;

      this.statusGroup = document.createElement("div");
      this.statusGroup.className = "bibilili-browse-status";
      this.statusGroup.setAttribute("role", "group");
      /** @type {Map<string, HTMLButtonElement>} */
      this.statusButtons = new Map();
      for (const value of BROWSE_STATUS_CHIPS) {
        const button = UiControl.button(
          document,
          "bibilili-browse-chip bibilili-browse-status-chip",
          () => this.onChange({
            status: this.filters.status === value ? BrowseStatusFilter.ALL : value
          })
        );
        button.dataset.value = value;
        const label = document.createElement("span");
        label.className = "bibilili-browse-chip-label";
        const count = document.createElement("span");
        count.className = "bibilili-browse-chip-count";
        button.append(label, count);
        this.statusButtons.set(value, button);
        this.statusGroup.append(button);
      }

      const onOpen = (menu) => this.closeMenus(menu);
      this.durationMenu = new BrowseFacetMenu(document, {
        facet: BrowseFacetKind.DURATION,
        icon: "clock",
        onSelect: (value) => this.onChange({ duration: value }),
        onOpen,
        bounds: options.bounds
      });
      this.authorMenu = new BrowseFacetMenu(document, {
        facet: BrowseFacetKind.AUTHOR,
        icon: "person",
        lookup: true,
        onSelect: (value) => this.onChange({ author: value || null }),
        onOpen,
        bounds: options.bounds
      });
      this.menus = [this.durationMenu, this.authorMenu];

      this.clearButton = UiControl.button(
        document,
        "bibilili-browse-filter-clear",
        () => options.onClear()
      );
      this.clearButton.hidden = true;

      this.root.append(
        this.statusGroup,
        this.durationMenu.root,
        this.authorMenu.root,
        this.clearButton
      );
    }

    /** @returns {BrowseFacetMenu | null} */
    get openMenu() {
      return this.menus.find((menu) => menu.isOpen) ?? null;
    }

    /**
     * Applies facet availability, counts, and selection. A facet without data
     * is hidden. Status chips and duration options that would empty the result
     * are disabled unless selected.
     *
     * @param {BrowseFacetCounts | null} facets
     * @param {BrowseFilterState} filters
     * @param {string} language
     */
    render(facets, filters, language) {
      this.filters = filters;
      const status = facets?.status ?? null;
      const duration = facets?.duration ?? null;
      const author = facets?.author ?? null;
      const message = (name, substitutions) => UiStrings.message(name, language, substitutions);
      const format = new Intl.NumberFormat(UiStrings.numberLocale(language));

      this.root.hidden = !status && !duration && !author;
      this.root.setAttribute("aria-label", message(UiMessage.BROWSE_FILTERS_LABEL));

      this.statusGroup.hidden = !status;
      this.statusGroup.setAttribute("aria-label", message(UiMessage.BROWSE_FILTER_STATUS_LABEL));
      if (status) {
        for (const [value, button] of this.statusButtons) {
          const pressed = filters.status === value;
          const count = status.get(value) ?? 0;
          button.setAttribute("aria-pressed", String(pressed));
          button.disabled = !pressed && count === 0;
          BrowsePanel.setText(
            button.querySelector(".bibilili-browse-chip-label"),
            message(BROWSE_STATUS_MESSAGES[value])
          );
          BrowsePanel.setText(
            button.querySelector(".bibilili-browse-chip-count"),
            format.format(count)
          );
        }
      }

      this.durationMenu.render(duration
        ? {
            label: message(UiMessage.BROWSE_FILTER_DURATION_LABEL),
            resetValue: BrowseDurationFilter.ALL,
            value: filters.duration,
            valueLabel: message(BROWSE_DURATION_MESSAGES[filters.duration]),
            options: Object.values(BrowseDurationFilter).map((value) => ({
              value,
              label: message(BROWSE_DURATION_MESSAGES[value]),
              count: duration.get(value) ?? 0,
              disabled: value !== BrowseDurationFilter.ALL && !duration.get(value)
            })),
            language
          }
        : null);

      this.authorMenu.render(author
        ? {
            label: message(UiMessage.BROWSE_FILTER_AUTHOR_LABEL),
            resetValue: "",
            value: filters.author ?? "",
            valueLabel: filters.author ?? "",
            options: [
              {
                value: "",
                label: message(UiMessage.BROWSE_FILTER_AUTHOR_ALL),
                count: author.all,
                disabled: false
              },
              ...author.authors.map(({ author: name, count }) => ({
                value: name,
                label: name,
                count,
                disabled: count === 0
              }))
            ],
            lookupLabel: message(UiMessage.BROWSE_FILTER_AUTHOR_SEARCH),
            emptyLabel: message(UiMessage.BROWSE_FILTER_AUTHOR_EMPTY),
            language
          }
        : null);

      this.clearButton.hidden = BrowseFilters.activeCount(filters) < 2;
      UiControl.setTextButtonLabel(this.clearButton, message(UiMessage.BROWSE_FILTER_CLEAR));
    }

    /**
     * Closes every menu except one.
     *
     * @param {BrowseFacetMenu | null} [except]
     */
    closeMenus(except = null) {
      for (const menu of this.menus) {
        if (menu !== except) menu.close(false);
      }
    }

    /**
     * Routes keys to the facet menus. Escape closes an open menu wherever
     * focus is inside the sheet.
     *
     * @param {KeyboardEvent} event
     * @returns {boolean} Whether a menu consumed the event.
     */
    handleKeydown(event) {
      const open = this.openMenu;
      if (open && event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        open.close(true);
        return true;
      }
      return this.menus.some((menu) => menu.handleKeydown(event));
    }

    /**
     * Closes an open menu when a pointer press starts outside its facet.
     *
     * @param {PointerEvent} event
     */
    handlePointerDown(event) {
      const open = this.openMenu;
      if (open && !open.root.contains(event.target)) open.close(false);
    }
  }

  /**
   * @typedef {object} BrowsePanelOptions
   * @property {() => void} [onClose] Updates the launcher after any close.
   * @property {() => void} [onFocusFallback] Focus target when the launcher is unavailable.
   * @property {BrowseCardHost | null} [cardHost] Rail card renderer and actions.
   * @property {(() => BrowseGridMetrics) | null} [measure] Optional geometry source.
   * @property {(source: VideoListSource) => Promise<VideoListSource | null>} [scanPage] Loads one account continuation page for a source scan.
   * @property {number} [scanDebounceMs] Delay before a source scan starts.
   * @property {SiteSearchRequests | null} [site] Network access that enables site scope.
   */

  /**
   * @typedef {object} SiteSearchRequests
   * @property {(url: string, signal: AbortSignal) => Promise<object>} search JSON payload for one signed site URL.
   * @property {(signal: AbortSignal) => Promise<object>} nav Account navigation payload carrying WBI keys.
   * @property {(url: string) => void} [openPage] Opens Bilibili's search or home page in a new tab.
   */

  /**
   * Holds the browse panel's site scope for the layout session: the active mode
   * (idle, search, or homepage recommendations), retained pages, and one active
   * request. Its source record reuses account pagination states, so the browse
   * grid drives continuation and retry unchanged.
   */
  class SiteSearchSession {
    /**
     * @param {SiteSearchRequests} requests
     * @param {() => string} language UI language for result metadata.
     * @param {() => void} onChange
     */
    constructor(requests, language, onChange) {
      this.requests = requests;
      this.language = language;
      this.onChange = onChange;
      /** Signing keys cached for the layout session. */
      this.keys = null;
      /** Increments per submitted query or feed load so each session is a new grid source. */
      this.searchId = 0;
      this.controller = null;
      this.mode = SiteMode.IDLE;
      this.query = "";
      /** @type {VideoItem[]} */
      this.items = [];
      this.page = 0;
      this.pageCount = 0;
      this.hasMore = false;
      this.status = AccountSourceStatus.READY;
      /** Risk control stopped this request; Bilibili's own page takes over. */
      this.blocked = false;
      this.record = null;
    }

    /** @returns {string} Grid source key for the current search or feed. */
    get key() {
      return SITE_SEARCH_KIND + ":" + this.searchId;
    }

    /** @returns {boolean} Whether a search or homepage feed is active. */
    isActive() {
      return this.mode !== SiteMode.IDLE;
    }

    /**
     * Returns the results as a browse source, or null while idle. Page zero
     * means the first page has not loaded, so a failed first page keeps a
     * retry row.
     *
     * @returns {VideoListSource | null}
     */
    source() {
      if (this.mode === SiteMode.IDLE) return null;
      this.record ??= {
        kind: SITE_SEARCH_KIND,
        mode: this.mode,
        root: null,
        items: this.items,
        pagination: {
          hasMore: this.blocked || this.page === 0 || this.hasMore,
          status: this.status,
          blocked: this.blocked
        }
      };
      return this.record;
    }

    /**
     * Replaces the search. An empty query returns to idle.
     *
     * @param {string} query
     * @returns {Promise<void>}
     */
    search(query) {
      this.cancel();
      this.searchId += 1;
      this.query = String(query ?? "").trim();
      this.mode = this.query ? SiteMode.SEARCH : SiteMode.IDLE;
      this.items = [];
      this.page = 0;
      this.pageCount = 0;
      this.hasMore = false;
      this.blocked = false;
      this.status = AccountSourceStatus.READY;
      if (this.query) return this.load(1);
      this.changed();
      return Promise.resolve();
    }

    /**
     * Starts loading Bilibili's homepage recommendation feed.
     *
     * @returns {Promise<void>}
     */
    home() {
      this.cancel();
      this.searchId += 1;
      this.query = "";
      this.mode = SiteMode.HOME;
      this.items = [];
      this.page = 0;
      this.pageCount = 0;
      this.hasMore = false;
      this.blocked = false;
      this.status = AccountSourceStatus.READY;
      return this.load(1);
    }

    /**
     * Clears active search results or homepage recommendations back to idle.
     *
     * @returns {Promise<void>}
     */
    clear() {
      return this.search("");
    }

    /**
     * Loads the next page, or retries a failed one.
     *
     * @returns {Promise<void>}
     */
    more() {
      const source = this.source();
      if (!source || this.blocked || this.controller || !source.pagination.hasMore) {
        return Promise.resolve();
      }
      return this.load(this.page + 1);
    }

    /** Aborts the active request and discards its completion. */
    cancel() {
      this.controller?.abort();
      this.controller = null;
    }

    /**
     * @param {number} page
     * @returns {Promise<void>}
     */
    async load(page) {
      const controller = new AbortController();
      const mode = this.mode;
      const query = this.query;
      this.controller = controller;
      this.status = AccountSourceStatus.LOADING;
      this.changed();

      let payload = null;
      try {
        payload = await this.fetchPage(mode, query, page, controller.signal);
      } catch (_error) {
        payload = null;
      }
      if (this.controller !== controller) return;
      this.controller = null;

      const outcome = SiteSearchAdapter.outcome(payload);
      if (outcome === SiteSearchOutcome.RESULTS) {
        const known = new Set(this.items.map((item) => item.targetUrl));
        const parsed = mode === SiteMode.HOME
          ? SiteSearchAdapter.homeItemsFromPayload(payload, this.language())
          : SiteSearchAdapter.itemsFromPayload(payload, this.language());
        const added = parsed
          .filter((item) => !known.has(item.targetUrl) && known.add(item.targetUrl));
        this.items = [...this.items, ...added];
        this.page = page;
        if (mode === SiteMode.HOME) {
          this.pageCount = 0;
          this.hasMore = SiteSearchAdapter.homeHasMore(payload, page);
        } else {
          this.pageCount = SiteSearchAdapter.pageCount(payload);
          this.hasMore = page < this.pageCount;
        }
        this.status = AccountSourceStatus.READY;
      } else {
        this.blocked = outcome === SiteSearchOutcome.BLOCKED;
        this.status = this.blocked ? AccountSourceStatus.READY : AccountSourceStatus.ERROR;
      }
      this.changed();
    }

    /**
     * Requests one signed page. A rejected signature refreshes the keys once.
     *
     * @param {string} mode Closed SiteMode value.
     * @param {string} query
     * @param {number} page
     * @param {AbortSignal} signal
     * @returns {Promise<object | null>}
     */
    async fetchPage(mode, query, page, signal) {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (!this.keys || attempt > 0) {
          this.keys = WbiSigner.keysFromNav(await this.requests.nav(signal));
        }
        if (!this.keys) return null;
        const url = mode === SiteMode.HOME
          ? SiteSearchAdapter.homeRequestUrl(page, this.keys)
          : SiteSearchAdapter.requestUrl(query, page, this.keys);
        const payload = await this.requests.search(url, signal);
        if (SiteSearchAdapter.outcome(payload) !== SiteSearchOutcome.REJECTED) return payload;
      }
      return null;
    }

    /** Publishes a new source record. */
    changed() {
      this.record = null;
      this.onChange();
    }

    /**
     * Requests one search payload with page cookies.
     *
     * Note: Bilibili's risk control can reject search with HTTP 412.
     *
     * @param {string} url
     * @param {AbortSignal} signal
     * @param {RuntimePerformance | null} [recorder]
     * @returns {Promise<object>}
     */
    static async requestPayload(url, signal, recorder = null) {
      try {
        return await AccountSourceStore.fetchApiPayload(url, signal, recorder);
      } catch (error) {
        if (error?.status === 412) return { code: -412 };
        throw error;
      }
    }
  }

  /**
   * Owns the browse panel: a modal bottom sheet inside the layout root. The
   * shell owns placement, search, the virtual card grid, dismissal, focus
   * containment, and focus return.
   */
  class BrowsePanel {
    /**
     * @param {Document} document
     * @param {HTMLElement} root Layout root that hosts the scrim and sheet.
     * @param {BrowsePanelOptions} [options]
     */
    constructor(document, root, options = {}) {
      this.document = document;
      this.root = root;
      this.onClose = options.onClose ?? null;
      this.onFocusFallback = options.onFocusFallback ?? null;
      /** @type {SiteSearchSession | null} Present when site scope is available. */
      this.site = options.site
        ? new SiteSearchSession(options.site, () => this.language, () => this.handleSiteChange())
        : null;
      this.openPage = options.site?.openPage ?? null;
      const cardHost = options.cardHost ?? null;
      this.cardHost = cardHost && this.site
        ? {
            ...cardHost,
            requestMore: (source) => source?.kind === SITE_SEARCH_KIND
              ? this.site.more()
              : cardHost.requestMore?.(source)
          }
        : cardHost;
      this.scope = BrowseScope.SOURCE;
      /** Field text retained by site scope; source scope keeps `query`. */
      this.siteText = "";
      /**
       * Retained grid positions by scope, keyed by grid source.
       * @type {Record<string, {key: string, anchor: object} | null>}
       */
      this.positions = { [BrowseScope.SOURCE]: null, [BrowseScope.SITE]: null };
      this.sourceTitle = "";
      this.scanPage = options.scanPage ?? null;
      this.scanDebounceMs = Number.isFinite(options.scanDebounceMs)
        ? Math.max(0, options.scanDebounceMs)
        : BROWSE_SCAN_DEBOUNCE_MS;
      this.anchor = null;
      this.isOpen = false;
      this.language = DEFAULT_UI_LANGUAGE;
      this.source = null;
      this.sourceKey = null;
      this.sections = [];
      this.query = "";
      /** @type {BrowseFilterState} */
      this.filters = BrowseFilters.empty();
      /** @type {BrowseFacetCounts | null} */
      this.facets = null;
      this.headerCount = 0;
      this.filteredCount = 0;
      this.visibleDate = null;
      /** @type {{phase: "scanning" | "error", scanned: number} | null} */
      this.scanState = null;
      this.scanGeneration = 0;
      this.scanTimer = null;
      this.scanWaiters = new Set();
      this.sourceRevision = 0;
      /** Persistent search field; Escape clears it before closing the sheet. */
      this.searchInput = null;

      this.scrim = document.createElement("div");
      this.scrim.className = "bibilili-browse-scrim";
      this.scrim.dataset.open = "false";
      this.scrim.setAttribute("aria-hidden", "true");
      this.scrim.addEventListener("click", () => this.close(false));

      this.panel = document.createElement("section");
      this.panel.id = BROWSE_PANEL_ID;
      this.panel.className = "bibilili-browse-panel";
      this.panel.dataset.open = "false";
      this.panel.tabIndex = -1;
      this.panel.setAttribute("role", "dialog");
      this.panel.setAttribute("aria-modal", "true");
      this.panel.setAttribute("aria-hidden", "true");
      this.panel.setAttribute("inert", "");

      const titleId = BROWSE_PANEL_ID + "-title";
      this.title = document.createElement("h2");
      this.title.id = titleId;
      this.title.className = "bibilili-browse-title";
      this.dateLabel = document.createElement("span");
      this.dateLabel.className = "bibilili-browse-current-date";
      this.dateLabel.hidden = true;
      this.count = document.createElement("span");
      this.count.className = "bibilili-browse-count";
      this.count.setAttribute("role", "status");
      this.count.setAttribute("aria-live", "polite");

      this.closeButton = UiControl.button(document, "bibilili-browse-close", () => {
        this.close(true);
      });
      this.closeButton.append(UiControl.icon(document, "close"));

      const heading = document.createElement("div");
      heading.className = "bibilili-browse-heading";
      heading.append(this.title, this.dateLabel, this.count);
      const header = document.createElement("header");
      header.className = "bibilili-browse-header";
      header.append(heading, this.closeButton);

      this.searchRow = document.createElement("div");
      this.searchRow.className = "bibilili-browse-search";
      this.searchRow.setAttribute("role", "search");
      this.searchInput = document.createElement("input");
      this.searchInput.id = BROWSE_SEARCH_INPUT_ID;
      this.searchInput.className = "bibilili-browse-search-input";
      this.searchInput.type = "search";
      this.searchInput.autocomplete = "off";
      this.searchInput.setAttribute("aria-controls", BROWSE_GRID_ID);
      this.searchInput.addEventListener("input", () => {
        if (this.scope === BrowseScope.SITE) {
          const hadText = Boolean(this.siteText.trim());
          this.siteText = this.searchInput.value;
          if (this.site && !this.site.isActive() && hadText !== Boolean(this.siteText.trim())) {
            this.renderContent();
          }
        } else {
          this.applyQuery(this.searchInput.value);
        }
      });
      this.searchField = document.createElement("div");
      this.searchField.className = "bibilili-browse-search-field";
      this.searchField.append(this.searchInput);
      this.filterBar = new BrowseFilterBar(document, {
        onChange: (changes) => this.applyFilters(changes),
        onClear: () => {
          this.applyFilters(BrowseFilters.empty());
          this.searchInput.focus?.({ preventScroll: true });
        },
        bounds: () => this.panel
      });
      this.scopeSwitch = null;
      /** @type {Map<string, HTMLButtonElement>} */
      this.scopeButtons = new Map();
      if (this.site) {
        this.scopeSwitch = document.createElement("div");
        this.scopeSwitch.className = "bibilili-browse-scope";
        this.scopeSwitch.setAttribute("role", "radiogroup");
        for (const scope of BROWSE_SCOPE_ORDER) {
          const button = UiControl.button(document, "bibilili-browse-scope-option", () => {
            this.setScope(scope);
            this.searchInput.focus?.({ preventScroll: true });
          });
          button.setAttribute("role", "radio");
          button.dataset.scope = scope;
          this.scopeButtons.set(scope, button);
          this.scopeSwitch.append(button);
        }
        this.searchRow.append(this.scopeSwitch);
      }
      this.searchRow.append(this.searchField, this.filterBar.root);
      this.visibilityHandler = () => {
        if (this.isOpen && this.document.visibilityState === "visible") {
          this.renderContent();
        }
      };
      this.document.addEventListener?.("visibilitychange", this.visibilityHandler);

      this.scanRow = document.createElement("div");
      this.scanRow.className = "bibilili-browse-scan-row";
      this.scanRow.hidden = true;
      this.scanStatus = document.createElement("div");
      this.scanStatus.className = "bibilili-browse-scan";
      this.scanIndicator = LoadingView.create(document, {
        className: "bibilili-browse-scan-indicator",
        inline: true
      });
      this.scanLabel = document.createElement("span");
      this.scanLabel.className = "bibilili-browse-scan-label";
      this.scanRetry = UiControl.button(
        document,
        "bibilili-browse-scan-retry",
        () => this.retryScan()
      );
      this.scanStatus.append(this.scanIndicator, this.scanLabel, this.scanRetry);
      this.scanRow.append(this.scanStatus);

      this.body = document.createElement("div");
      this.body.className = "bibilili-browse-body";
      this.grid = new BrowseGrid(document, {
        cardHost: this.cardHost,
        measure: options.measure ?? null,
        onVisibleSectionChange: (label) => this.setVisibleDate(label),
        onFocusLoss: () => this.searchInput.focus?.({ preventScroll: true }),
        onClearCriteria: () => this.clearSearch(),
        onSearchSite: this.site ? () => this.searchSiteFromSource() : null,
        onShowHome: this.site ? () => this.showSiteHome() : null,
        onOpenSite: () => this.openSitePage()
      });
      this.body.append(this.grid.root);

      this.panel.setAttribute("aria-labelledby", titleId);
      this.panel.append(header, this.searchRow, this.scanRow, this.body);
      this.panel.addEventListener("keydown", (event) => this.handleKeydown(event));
      this.panel.addEventListener("keyup", (event) => event.stopPropagation());
      this.panel.addEventListener(
        "pointerdown",
        (event) => this.filterBar.handlePointerDown(event),
        true
      );
      root.append(this.scrim, this.panel);
    }

    /**
     * @param {HTMLElement} element
     * @param {string} text
     */
    static setText(element, text) {
      if (element.textContent !== text) element.textContent = text;
    }

    /**
     * @param {VideoListSource | null} source
     * @returns {string | null}
     */
    static sourceKey(source) {
      if (!source) return null;
      return source.kind === SourceKind.FAVORITES && source.folderId
        ? source.kind + ":" + source.folderId
        : source.kind;
    }

    /**
     * Opens the sheet and moves focus to the search field.
     *
     * @param {object} content
     * @param {HTMLElement | null} [content.anchor]
     * @param {string} content.title
     * @param {number} content.count
     * @param {string} content.language
     * @param {VideoListSource | null} [content.source]
     * @param {string | null} [content.scope] Closed BrowseScope value; the last scope by default.
     */
    open(content) {
      const { anchor = null, title, count, language, scope = null } = content;
      if (anchor) this.anchor = anchor;
      if (scope && this.site && BROWSE_SCOPE_ORDER.includes(scope) && scope !== this.scope) {
        this.scope = scope;
        this.searchInput.value = scope === BrowseScope.SITE ? this.siteText : this.query;
      }
      this.setContent({
        title,
        count,
        language,
        source: Object.hasOwn(content, "source") ? content.source : this.source
      });
      if (!this.isOpen) {
        this.isOpen = true;
        this.panel.dataset.open = "true";
        this.scrim.dataset.open = "true";
        this.panel.removeAttribute("inert");
        this.panel.setAttribute("aria-hidden", "false");
      }
      this.grid.open();
      this.focusInitial();
      if (this.scope === BrowseScope.SOURCE && this.hasCriteria() && this.canScan()) {
        this.prepareScan({ immediate: true });
        this.renderContent();
      }
    }

    /**
     * Updates content without changing focus or open state.
     *
     * @param {object} content
     * @param {string} content.title
     * @param {number} content.count
     * @param {string} content.language
     * @param {VideoListSource | null} [content.source]
     */
    update(content) {
      const source = Object.hasOwn(content, "source") ? content.source : this.source;
      this.setContent({ ...content, source });
    }

    /**
     * @param {object} content
     * @param {string} content.title
     * @param {number} content.count
     * @param {string} content.language
     * @param {VideoListSource | null} [content.source]
     */
    setContent({ title, count, language, source = null }) {
      this.language = UiStrings.normalizeLanguage(language ?? this.language);
      const sourceKey = BrowsePanel.sourceKey(source);
      const sourceChanged = sourceKey !== this.sourceKey;

      if (sourceChanged) {
        this.stopScan();
        this.filterBar.closeMenus();
        this.query = "";
        this.filters = BrowseFilters.empty();
        this.positions[BrowseScope.SOURCE] = null;
        if (this.scope === BrowseScope.SOURCE) this.searchInput.value = "";
      }

      this.source = source;
      this.sourceKey = sourceKey;
      this.headerCount = typeof count === "number" ? count : source?.items.length ?? 0;
      if (typeof title === "string") this.sourceTitle = title;
      this.setLabels();
      const sourceScope = this.scope === BrowseScope.SOURCE;
      this.renderContent({
        resetScroll: sourceChanged && sourceScope,
        queryChanged: sourceChanged && sourceScope
      });
      this.notifySourceUpdated();
    }

    /** Applies the current UI language to owned labels. */
    setLabels() {
      UiControl.setLabel(
        this.closeButton,
        UiStrings.message(UiMessage.CLOSE_LABEL, this.language)
      );
      this.renderScope();
    }

    /** Applies the scope to the title, search field, filters, and switch. */
    renderScope() {
      const site = this.scope === BrowseScope.SITE;
      const message = (name, substitutions) => UiStrings.message(name, this.language, substitutions);
      this.panel.dataset.scope = this.scope;
      const siteHome = this.site?.mode === SiteMode.HOME;
      const siteQuery = this.site?.query ?? "";
      BrowsePanel.setText(this.title, site
        ? siteHome
          ? message(UiMessage.BROWSE_SITE_TITLE, [message(UiMessage.BROWSE_SITE_HOME_LABEL)])
          : siteQuery
            ? message(UiMessage.BROWSE_SITE_TITLE, [siteQuery])
            : message(UiMessage.BROWSE_SITE_SCOPE_LABEL)
        : this.sourceTitle);
      const searchLabel = message(site ? UiMessage.BROWSE_SITE_SEARCH_LABEL : UiMessage.BROWSE_SEARCH_LABEL);
      if (this.searchInput.placeholder !== searchLabel) {
        UiControl.setLabel(this.searchInput, searchLabel);
        this.searchInput.placeholder = searchLabel;
      }
      if (!this.scopeSwitch) return;
      this.scopeSwitch.setAttribute("aria-label", message(UiMessage.BROWSE_SCOPE_LABEL));
      for (const [scope, button] of this.scopeButtons) {
        const checked = scope === this.scope;
        button.setAttribute("aria-checked", String(checked));
        button.tabIndex = checked ? 0 : -1;
        BrowsePanel.setText(button, scope === BrowseScope.SITE
          ? message(UiMessage.BROWSE_SITE_SCOPE_LABEL)
          : this.source ? UiStrings.sourceLabel(this.source.kind, this.language) : this.sourceTitle);
        if (scope === BrowseScope.SOURCE) button.title = this.sourceTitle;
      }
    }

    /**
     * Rebuilds the rows for the current scope. Entering a scope from other
     * content restores its retained position unless the scroll resets.
     *
     * @param {object} [options]
     * @param {boolean} [options.resetScroll]
     * @param {boolean} [options.queryChanged]
     */
    renderContent({ resetScroll = false, queryChanged = false } = {}) {
      const previousKey = this.grid.data?.sourceKey ?? null;
      if (this.scope === BrowseScope.SITE) this.renderSiteContent();
      else this.renderSourceContent({ resetScroll, queryChanged });
      this.renderScope();
      const key = this.grid.data?.sourceKey ?? null;
      const saved = this.positions[this.scope];
      if (!resetScroll && key && key !== previousKey && saved?.key === key) {
        this.grid.scrollToAnchor(saved.anchor);
      }
    }

    /** Renders site results or homepage recommendations as one ungrouped section. */
    renderSiteContent() {
      const source = this.site.source();
      const keyCounts = new Map();
      const entries = (source?.items ?? []).map((item) => ({
        item,
        timestamp: item.timestamp,
        key: this.cardHost
          ? this.cardHost.keyFor(item, keyCounts)
          : "site:" + item.targetUrl,
        isCurrent: false
      }));
      const emptyState = !source
        ? BrowseEmptyState.SITE_PROMPT
        : this.site.mode === SiteMode.HOME
          ? BrowseEmptyState.SITE_HOME_EMPTY
          : BrowseEmptyState.SITE_NO_RESULTS;
      const showHome = (!source && !this.siteText.trim()) ||
        emptyState === BrowseEmptyState.SITE_HOME_EMPTY;
      this.sections = BrowseDateGrouping.build(entries, this.language);
      this.facets = null;
      this.filteredCount = entries.length;
      this.renderHeaderCount();
      this.grid.setData({
        source,
        sourceKey: this.site.key,
        sections: this.sections,
        language: this.language,
        filtered: false,
        emptyState,
        showHome,
        scan: null
      });
      this.filterBar.render(null, BrowseFilters.empty(), this.language);
      this.renderScanStatus();
    }

    /**
     * Rebuilds the selected source's filtered grouping and virtual rows.
     *
     * @param {object} [options]
     * @param {boolean} [options.resetScroll]
     * @param {boolean} [options.queryChanged]
     */
    renderSourceContent({ resetScroll = false, queryChanged = false } = {}) {
      const items = this.source?.items ?? [];
      const filtered = BrowseFilters.apply(items, this.query, this.filters);
      this.facets = this.source ? BrowseFilters.facets(items, this.query, this.filters) : null;
      const keyCounts = new Map();
      const entries = filtered.map((item, index) => ({
        item,
        timestamp: item.timestamp,
        key: this.cardHost
          ? this.cardHost.keyFor(item, keyCounts)
          : "browse:" + index + ":" + item.targetUrl + "\n" + item.title,
        isCurrent: Boolean(this.cardHost && this.source &&
          this.cardHost.isCurrent(this.source, item))
      }));

      this.sections = BrowseDateGrouping.build(entries, this.language);
      this.filteredCount = entries.length;
      this.renderHeaderCount();
      this.grid.setData({
        source: this.source,
        sourceKey: this.sourceKey,
        sections: this.sections,
        language: this.language,
        filtered: this.hasCriteria(),
        emptyState: BrowseEmptyState.NO_MATCHES,
        siteQuery: this.site ? this.query.trim() : "",
        scan: this.scanState,
        resetScroll,
        queryChanged
      });
      this.renderFilters();
      this.renderScanStatus();
    }

    /** Applies facet availability, counts, and selection to the filter bar. */
    renderFilters() {
      this.filterBar.render(this.facets, this.filters, this.language);
    }

    /** Applies the current scan state to the fixed progress row. */
    renderScanStatus() {
      const scan = this.scanState;
      this.scanRow.hidden = !scan;
      if (!scan) {
        this.scanIndicator.hidden = true;
        this.scanLabel.hidden = true;
        this.scanRetry.hidden = true;
        return;
      }
      const scanning = scan.phase !== "error";
      this.scanStatus.setAttribute("role", scanning ? "status" : "alert");
      this.scanIndicator.hidden = !scanning;
      this.scanLabel.hidden = !scanning;
      this.scanRetry.hidden = scanning;
      if (scanning) {
        const scanned = new Intl.NumberFormat(
          UiStrings.numberLocale(this.language)
        ).format(scan.scanned);
        this.scanLabel.textContent = UiStrings.message(
          UiMessage.BROWSE_SCAN_PROGRESS,
          this.language,
          [scanned]
        );
        return;
      }
      this.scanRetry.textContent = UiStrings.message(
        UiMessage.BROWSE_SCAN_RETRY,
        this.language
      );
    }

    /**
     * Updates the header count without changing focus. A filtered source shows
     * the matching count against the retained source count.
     */
    renderHeaderCount() {
      const format = new Intl.NumberFormat(UiStrings.numberLocale(this.language));
      if (this.scope === BrowseScope.SITE) {
        const text = this.site.isActive()
          ? UiStrings.message(UiMessage.BROWSE_ITEM_COUNT_LABEL, this.language, [
              format.format(this.site.items.length)
            ])
          : "";
        BrowsePanel.setText(this.count, text);
        if (this.count.hidden !== !text) this.count.hidden = !text;
        return;
      }
      const count = this.source ? this.filteredCount : this.headerCount;
      const filtered = Boolean(this.source && this.hasCriteria());
      const label = filtered
        ? format.format(count) + " / " + format.format(this.headerCount)
        : format.format(count);
      const text = UiStrings.message(
        UiMessage.BROWSE_ITEM_COUNT_LABEL,
        this.language,
        [label]
      );
      if (this.count.textContent !== text) this.count.textContent = text;
      if (this.count.hidden) this.count.hidden = false;
    }

    /**
     * @param {string | null} label
     */
    setVisibleDate(label) {
      const text = label ?? "";
      this.visibleDate = label;
      if (this.dateLabel.textContent !== text) this.dateLabel.textContent = text;
      if (this.dateLabel.hidden !== !label) this.dateLabel.hidden = !label;
    }

    /** @returns {boolean} The query or a facet narrows the source. */
    hasCriteria() {
      return Boolean(this.query.trim()) || BrowseFilters.isActive(this.filters);
    }

    /**
     * @param {string} value
     */
    applyQuery(value) {
      const query = String(value ?? "");
      if (query === this.query) return;
      this.query = query;
      if (this.searchInput.value !== query) this.searchInput.value = query;
      this.prepareScan();
      this.renderContent({ resetScroll: true, queryChanged: true });
    }

    /**
     * Replaces the facet selection. Facet changes come from clicks, so a scan
     * starts without the query debounce.
     *
     * @param {Partial<BrowseFilterState>} changes
     */
    applyFilters(changes) {
      const filters = { ...this.filters, ...changes };
      if (BrowseFilters.equal(filters, this.filters)) return;
      this.filters = filters;
      this.prepareScan({ immediate: true });
      this.renderContent({ resetScroll: true, queryChanged: true });
    }

    /**
     * Clears the query and every facet.
     *
     * @returns {boolean} Whether anything was cleared.
     */
    clearSearch() {
      if (this.scope === BrowseScope.SITE) {
        if (!this.searchInput.value && !this.site.isActive()) return false;
        this.searchInput.value = "";
        this.siteText = "";
        this.positions[BrowseScope.SITE] = null;
        void this.site.clear();
        this.searchInput.focus?.({ preventScroll: true });
        return true;
      }
      const hadQuery = Boolean(this.searchInput?.value || this.query);
      const hadFilters = BrowseFilters.isActive(this.filters);
      if (!hadQuery && !hadFilters) return false;
      this.query = "";
      this.searchInput.value = "";
      this.filters = BrowseFilters.empty();
      this.prepareScan();
      this.renderContent({ resetScroll: true, queryChanged: true });
      this.searchInput.focus?.({ preventScroll: true });
      return true;
    }

    /**
     * Returns true when the selected source has a continuation that can be
     * scanned as search pages.
     *
     * @param {VideoListSource | null} [source]
     * @returns {boolean}
     */
    canScan(source = this.source) {
      return Boolean(
        this.scanPage && source && source.root === null && source.pagination?.hasMore
      );
    }

    /** Cancels the debounce and invalidates any in-flight scan generation. */
    stopScan() {
      this.cancelScanTimer();
      this.scanGeneration += 1;
      this.resolveScanWaiters(false);
      this.scanState = null;
      this.renderScanStatus();
    }

    /**
     * Starts or cancels the scan for the current query and source. The scan is
     * provisional: local matches render immediately and pages extend them.
     *
     * @param {object} [options]
     * @param {boolean} [options.immediate]
     */
    prepareScan({ immediate = false } = {}) {
      this.cancelScanTimer();
      this.scanGeneration += 1;
      this.resolveScanWaiters(false);
      const scanning = Boolean(this.hasCriteria() && this.canScan());
      this.scanState = scanning
        ? { phase: "scanning", scanned: this.source?.items?.length ?? 0 }
        : null;
      if (!scanning) return;
      const generation = this.scanGeneration;
      this.scanTimer = setTimeout(() => {
        this.scanTimer = null;
        void this.runScan(generation);
      }, immediate ? 0 : this.scanDebounceMs);
    }

    /** Releases a scheduled scan without changing its generation. */
    cancelScanTimer() {
      if (this.scanTimer === null) return;
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }

    /**
     * Requests continuation pages until the source ends, fails, or the query,
     * source, or open state changes.
     *
     * @param {number} generation
     * @returns {Promise<void>}
     */
    async runScan(generation) {
      let steps = 0;
      while (generation === this.scanGeneration && this.isOpen && this.hasCriteria()) {
        steps += 1;
        if (steps > BROWSE_SCAN_MAX_STEPS) {
          this.finishScanError(generation);
          return;
        }
        const source = this.source;
        if (!this.canScan(source)) {
          this.finishScan(generation);
          return;
        }
        const status = source.pagination?.status ?? AccountSourceStatus.READY;
        if (status === AccountSourceStatus.LOADING) {
          const revision = this.sourceRevision;
          const updated = await this.waitForSourceUpdate(revision);
          if (generation !== this.scanGeneration) return;
          if (!updated) {
            this.finishScanError(generation);
            return;
          }
          continue;
        }

        let next = null;
        try {
          next = await this.scanPage(source);
        } catch (_error) {
          if (generation === this.scanGeneration) this.finishScanError(generation);
          return;
        }
        if (generation !== this.scanGeneration) return;
        if (!next) {
          this.finishScanError(generation);
          return;
        }

        const nextStatus = next.pagination?.status ?? AccountSourceStatus.READY;
        this.applyScanSource(next, generation);
        if (generation !== this.scanGeneration) return;
        if (nextStatus === AccountSourceStatus.ERROR) {
          this.finishScanError(generation);
          return;
        }
        if (!next.pagination?.hasMore) {
          this.finishScan(generation);
          return;
        }
        if (nextStatus === AccountSourceStatus.LOADING) {
          const revision = this.sourceRevision;
          const updated = await this.waitForSourceUpdate(revision);
          if (generation !== this.scanGeneration) return;
          if (!updated) {
            this.finishScanError(generation);
            return;
          }
        }
      }
    }

    /**
     * Replaces the panel source with one scanned page while keeping the query
     * and facets.
     *
     * @param {VideoListSource} source
     * @param {number} generation
     */
    applyScanSource(source, generation) {
      if (generation !== this.scanGeneration) return;
      const count = source.items?.length ?? 0;
      this.scanState = { phase: "scanning", scanned: count };
      this.setContent({
        title: this.sourceTitle,
        count,
        language: this.language,
        source
      });
    }

    /**
     * Ends a scan. A completed scan removes the progress row; an error leaves a
     * retry control while retaining matches already found.
     *
     * @param {number} generation
     * @param {boolean} [failed]
     */
    finishScan(generation, failed = false) {
      if (generation !== this.scanGeneration) return;
      this.cancelScanTimer();
      this.scanGeneration += 1;
      this.resolveScanWaiters(false);
      this.scanState = failed
        ? { phase: "error", scanned: this.source?.items?.length ?? 0 }
        : null;
      this.renderContent();
    }

    /** @param {number} generation */
    finishScanError(generation) {
      this.finishScan(generation, true);
    }

    /** Restarts a failed scan from the retained source cursor. */
    retryScan() {
      if (!this.isOpen || !this.hasCriteria() || !this.canScan()) return;
      const hadFocus = this.document.activeElement === this.scanRetry;
      this.prepareScan({ immediate: true });
      this.renderContent();
      if (hadFocus) this.searchInput.focus?.({ preventScroll: true });
    }

    /**
     * Waits for the next source replacement without polling.
     *
     * @param {number} revision
     * @returns {Promise<boolean>}
     */
    waitForSourceUpdate(revision) {
      if (this.sourceRevision !== revision) return Promise.resolve(true);
      if (typeof setTimeout !== "function") return Promise.resolve(false);
      return new Promise((resolve) => {
        const waiter = (updated) => {
          clearTimeout(timer);
          this.scanWaiters.delete(waiter);
          resolve(updated);
        };
        const timer = setTimeout(() => {
          this.scanWaiters.delete(waiter);
          resolve(false);
        }, BROWSE_SCAN_WAIT_MS);
        this.scanWaiters.add(waiter);
      });
    }

    /** Wakes a scan waiting for the next source update. */
    notifySourceUpdated() {
      this.sourceRevision += 1;
      for (const waiter of [...this.scanWaiters]) waiter(true);
      this.scanWaiters.clear();
    }

    /**
     * @param {boolean} updated
     */
    resolveScanWaiters(updated) {
      for (const waiter of [...this.scanWaiters]) waiter(updated);
      this.scanWaiters.clear();
    }

    /** Moves focus to the search field. */
    focusInitial() {
      this.searchInput?.focus?.({ preventScroll: true });
    }

    /** Focuses the search field and selects its current query. */
    focusSearch() {
      const input = this.searchInput;
      if (!input) return;
      input.focus?.({ preventScroll: true });
      input.select?.();
    }

    /** @returns {HTMLElement[]} Controls currently available inside the sheet. */
    focusableControls() {
      return [...this.panel.querySelectorAll(
        ".bibilili-card-link, .bibilili-card-watch-later-button, button, input, select"
      )].filter((control) => !control.disabled && !this.isHiddenWithin(control));
    }

    /**
     * @param {HTMLElement} control
     * @returns {boolean} The control or an ancestor inside the sheet is hidden.
     */
    isHiddenWithin(control) {
      for (let node = control; node && node !== this.panel; node = node.parentElement) {
        if (node.hidden) return true;
      }
      return false;
    }

    /**
     * Keeps Tab inside the sheet. An open facet menu takes keys first. Escape
     * then clears the query and facets, then closes.
     *
     * @param {KeyboardEvent} event
     */
    handleKeydown(event) {
      // Note: Bilibili handles player shortcuts on the containing document.
      event.stopPropagation();

      if (this.filterBar.handleKeydown(event)) return;

      if (event.key === "Enter" && !event.isComposing &&
          event.target === this.searchInput && this.scope === BrowseScope.SITE) {
        event.preventDefault();
        this.submitSite(this.searchInput.value);
        return;
      }

      if (BROWSE_SCOPE_ARROW_KEYS.has(event.key) && event.target?.dataset?.scope &&
          this.scopeButtons.get(event.target.dataset.scope) === event.target) {
        event.preventDefault();
        const next = this.scope === BrowseScope.SITE ? BrowseScope.SOURCE : BrowseScope.SITE;
        this.setScope(next);
        this.scopeButtons.get(next)?.focus?.({ preventScroll: true });
        return;
      }

      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        if (this.clearSearch()) return;
        this.close(true);
        return;
      }

      if (this.grid.handleKeydown(event)) return;
      if (event.key !== "Tab") return;

      const controls = this.focusableControls();
      if (controls.length === 0) {
        event.preventDefault();
        this.panel.focus({ preventScroll: true });
        return;
      }

      const first = controls[0];
      const last = controls[controls.length - 1];
      const active = this.document.activeElement;
      const inside = this.panel.contains(active);

      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault();
        if (active === first && this.grid.focusEdge(true)) return;
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    }

    /**
     * Closes the sheet and optionally restores focus.
     * @param {boolean} [restoreFocus]
     */
    close(restoreFocus = false) {
      if (!this.isOpen) return;
      this.rememberPosition();
      this.stopScan();
      this.filterBar.closeMenus();
      this.isOpen = false;
      this.grid.close();
      this.panel.dataset.open = "false";
      this.scrim.dataset.open = "false";
      this.panel.setAttribute("aria-hidden", "true");
      this.panel.setAttribute("inert", "");
      const anchor = this.anchor;
      this.anchor = null;
      this.onClose?.();

      if (restoreFocus) {
        if (anchor?.isConnected && !anchor.disabled && !anchor.hidden) {
          anchor.focus({ preventScroll: true });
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

    /**
     * Clears the source instance, query, facets, and scroll for a new page
     * session. Site scope lasts for the layout session and keeps its search.
     */
    resetSession() {
      this.close(false);
      this.stopScan();
      this.query = "";
      this.filters = BrowseFilters.empty();
      this.facets = null;
      this.searchInput.value = this.scope === BrowseScope.SITE ? this.siteText : "";
      this.positions[BrowseScope.SOURCE] = null;
      this.source = null;
      this.sourceKey = null;
      this.sections = [];
      this.headerCount = 0;
      this.filteredCount = 0;
      this.setVisibleDate(null);
      this.renderHeaderCount();
      this.grid.reset();
    }

    /**
     * Switches scope. The field text carries into the new scope, so source
     * scope filters by it and site scope searches it on Enter.
     *
     * @param {string} scope Closed BrowseScope value.
     */
    setScope(scope) {
      if (!this.site || !BROWSE_SCOPE_ORDER.includes(scope) || scope === this.scope) return;
      this.rememberPosition();
      this.filterBar.closeMenus();
      const text = this.searchInput.value;
      this.scope = scope;
      if (scope === BrowseScope.SITE) {
        this.stopScan();
        this.siteText = text;
        this.renderContent();
        return;
      }
      if (text !== this.query) {
        this.query = text;
        this.prepareScan();
        this.renderContent({ resetScroll: true, queryChanged: true });
        return;
      }
      if (this.hasCriteria() && this.canScan()) this.prepareScan({ immediate: true });
      this.renderContent();
    }

    /**
     * Submits the field text as a site search.
     *
     * @param {string} text
     */
    submitSite(text) {
      this.siteText = text;
      if (!String(text ?? "").trim() && this.site?.mode === SiteMode.HOME) return;
      this.positions[BrowseScope.SITE] = null;
      void this.site?.search(text);
    }

    /** Loads Bilibili homepage recommendations in site scope. */
    showSiteHome() {
      if (!this.site) return;
      this.searchInput.value = "";
      this.siteText = "";
      this.positions[BrowseScope.SITE] = null;
      void this.site.home();
      this.searchInput.focus?.({ preventScroll: true });
    }

    /** Searches Bilibili for the source query from the no-matches state. */
    searchSiteFromSource() {
      const text = this.searchInput.value;
      this.setScope(BrowseScope.SITE);
      this.submitSite(text);
      this.searchInput.focus?.({ preventScroll: true });
    }

    /** Opens the current site query or homepage on Bilibili. */
    openSitePage() {
      if (!this.site) return;
      if (this.site.mode === SiteMode.HOME) {
        this.openPage?.(SiteSearchAdapter.homePageUrl());
        return;
      }
      const query = this.site.query;
      if (query) this.openPage?.(SiteSearchAdapter.pageUrl(query));
    }

    /** Renders site results as their requests progress. */
    handleSiteChange() {
      if (this.isOpen && this.scope === BrowseScope.SITE) this.renderContent();
    }

    /** Retains the grid position for the scope that owns the current rows. */
    rememberPosition() {
      const key = this.grid.data?.sourceKey;
      const anchor = key ? this.grid.captureAnchor() : null;
      if (anchor) this.positions[this.scope] = { key, anchor };
    }

    /** Removes the owned sheet and scrim. */
    destroy() {
      this.site?.cancel();
      this.stopScan();
      this.grid.stop();
      this.close(false);
      this.document.removeEventListener?.("visibilitychange", this.visibilityHandler);
      this.scrim.remove();
      this.panel.remove();
    }
  }

  /**
   * Owns the transformed watch layout and re-homes page-owned player/comment
   * nodes into extension panes.
   */
  class LayoutRoot {
    /**
     * Creates the extension-owned layout root.
     *
     * @param {Document} document
     * @param {VideoPreviewStore} videoPreviews
     * @param {RuntimePerformance | null} [recorder] Optional runtime measurements.
     */
    constructor(document, videoPreviews, recorder = null) {
      this.performance = recorder;
      this.document = document;
      this.videoPreviews = videoPreviews;
      this.preferences = SettingsPreference.read();
      this.settingsView = null;
      this.favoritesView = null;
      /** @type {CacheController | null} */
      this.cacheController = null;
      /** @type {CachePopupView | null} */
      this.cachePopupView = null;
      /** @type {((source: VideoListSource) => Promise<VideoListSource | null>) | null} */
      this.onBrowseScan = null;
      this.movedPageNodes = new MovedPageNodeStore(this.document);
      this.sourceRootMarker = new SourceRootMarker(SOURCE_ROOT_ATTR);
      this.resetLayoutState();
      /** Bound document listener for the browse panel's find shortcut. */
      this.browseShortcutHandler = (event) => this.handleBrowseShortcut(event);
      /** Bound media listener keeping the open share popover timestamp live. */
      this.shareTimeUpdateHandler = () => {
        if (this.currentPlaybackSeconds() !== this.shareTimestampSeconds) this.syncSharePopover();
      };
    }

    /**
     * Resets extension-owned DOM references and render-session state.
     */
    resetLayoutState() {
      this.root = null;
      this.stage = null;
      this.playerPane = null;
      this.commentPane = null;
      this.isVideoLoading = false;
      this.isVideoLoadingPaused = false;
      this.commentLoadingView = null;
      this.commentLoadingLabel = null;
      this.commentResizeHandle = null;
      /** @type {{ pointerId: number } | null} */
      this.commentResizeDrag = null;
      this.commentRetryView = null;
      this.commentRetryMessage = null;
      this.commentReloadButton = null;
      this.videoHeader = null;
      this.videoHeaderTitle = null;
      this.videoHeaderMeta = null;
      this.videoHeaderAuthor = null;
      this.videoHeaderAvatar = null;
      this.videoHeaderAvatarImage = null;
      this.videoHeaderName = null;
      this.videoHeaderDate = null;
      this.videoHeaderFitButton = null;
      this.videoDescriptionView = null;
      this.videoDescriptionSlot = null;
      this.videoDescriptionNode = null;
      this.videoTagsList = null;
      this.dock = null;
      this.sourceBar = null;
      this.railActionGroup = null;
      this.morePanel = null;
      this.moreWatchGroup = null;
      this.moreRailGroup = null;
      this.sharePanel = null;
      this.shareTimestampButton = null;
      this.shareTimestampLabel = null;
      this.shareTimestampSeconds = null;
      this.shareCloseTimer = null;
      this.shareMedia = null;
      this.dockUtilityGroup = null;
      this.moreButton = null;
      this.settingsButton = null;
      this.browsePanel = null;
      this.cachePanel = null;
      this.browseRailStale = false;
      this.railLocateButton = null;
      this.railStartButton = null;
      /** Logical current-video index in the displayed rail, or -1 when absent. */
      this.railLocateIndex = -1;
      /** Session-local Locate mode; follows the current card whenever it is available. */
      this.isRailLocated = false;
      /** @type {{left: number, width: number, scrollWidth: number} | null} Last owned scroll position. */
      this.railLocatedPosition = null;
      this.railRefreshButton = null;
      this.isRailRefreshing = false;
      this.onRailRefresh = null;
      this.railSearchButton = null;
      this.actionGroup = null;
      this.rail = null;
      this.railSource = null;
      /** @type {RailCardEntry[]} */
      this.railEntries = [];
      this.railEntryIndexes = new Map();
      this.railStride = 0;
      this.railRenderFrame = null;
      /** Pending timer that clears the collapsed rail's cards. */
      this.railContentReleaseTimer = null;
      /** Last measured rail width, used to ignore height-only resizes. */
      this.railResizeWidth = 0;
      /** Source instance with an automatic or retry continuation in flight. */
      this.railAutoLoadKey = null;
      /** Source instance whose automatic continuation made no progress. */
      this.railAutoLoadStalledKey = null;
      this.railResizeObserver = null;
      this.railPointerCard = null;
      this.railPointerEndHandler = null;
      this.playerNode = null;
      this.commentNode = null;
      this.selectedSourceKind = null;
      this.isRailOpen = false;
      this.renderedSourceKey = null;
      this.favoriteRailPositions = new Map();
      this.actionButtons = new Map();
      this.sourceButtons = new Map();
      /** @type {WeakMap<HTMLElement, VideoCardRenderState>} */
      this.videoCardStates = new WeakMap();
      this.currentVideoDescription = null;
      this.currentVideoTags = [];
      this.renderedVideoTagsKey = "";
      this.currentUploader = null;
      this.currentPublishedAt = null;
      this.currentTitle = null;
      this.currentActions = [];
      this.currentSources = [];
      this.accountControl = null;
      this.currentActivationControl = null;
      this.watchLaterAccountCount = null;
      /** @type {Node[]} */
      this.watchLaterVisualSnapshot = [];
      this.watchLaterVisualSnapshotKey = "";
      this.onCommentReload = null;
      this.onWatchActionForward = null;
      this.onFavoriteAction = null;
      /** @type {FavoriteActionState | null} */
      this.favoriteActionState = null;
      this.onWatchLaterAdd = null;
      this.onWatchLaterDelete = null;
      this.onVideoCardNavigate = null;
      this.onSourceRouteChange = null;
      this.onSourceMore = null;
      this.onWatchLaterReveal = null;
      /** @type {SourceMoreInteraction | null} */
      this.pendingSourceMore = null;
      this.pendingWatchLaterAddKeys = new Set();
      this.pendingWatchLaterDeleteAids = new Set();
      this.completedWatchLaterAddKeys = new Set();
      this.watchLaterArchiveKeys = new Set();
      this.pendingSourceRouteHint = null;
      this.pendingSourceRouteOpenState = null;
      this.appliedSourceRouteOpenState = null;
      this.hasUserInteractedWithSources = false;
      /** Whether the selected route was chosen automatically rather than restored or clicked. */
      this.isDefaultSourceRoute = true;
      this.language = DEFAULT_UI_LANGUAGE;
    }

    /**
     * Mounts or updates the transformed layout from one discovery pass.
     *
     * This method is the layout boundary for reconciliation. Inputs are already
     * typed into page-owned regions and source records; the layout may move
     * player and comment nodes, mirror action state, and render extension-owned
     * list chrome, but it does not rediscover page DOM on its own.
     *
     * @param {DiscoveredRegions} regions
     * @param {boolean} resetSourceRoute
     * @param {ActivationControl} activationControl
     * @param {string} language
     * @param {number | null} watchLaterAccountCount
     * @param {() => void} onCommentReload
     * @param {() => void} onWatchActionForward
     * @param {(targetUrl: string) => Promise<void>} onWatchLaterAdd
     * @param {(aid: string) => Promise<void>} onWatchLaterDelete
     * @param {(sourceKind: string, targetUrl: string, event: MouseEvent, folderId?: string) => void} onVideoCardNavigate
     * @param {(state: SourceRouteState) => void} onSourceRouteChange
     * @param {SourceRouteState | null} sourceRouteState
     * @param {(sourceKind: string) => Promise<number | void>} onSourceMore Revealed item count for automatic progress.
     * @param {() => VideoListSource | null} onWatchLaterReveal
     * @param {(source: VideoListSource) => Promise<void>} onRailRefresh
     * @param {(action: WatchAction, event?: MouseEvent) => boolean} onFavoriteAction True consumes the click.
     */
    render(
      regions,
      resetSourceRoute,
      activationControl,
      language,
      watchLaterAccountCount,
      onCommentReload,
      onWatchActionForward,
      onWatchLaterAdd,
      onWatchLaterDelete,
      onVideoCardNavigate,
      onSourceRouteChange,
      sourceRouteState,
      onSourceMore,
      onWatchLaterReveal,
      onRailRefresh,
      onFavoriteAction
    ) {
      this.ensure();
      // Forced toggles leave unchanged root attributes silent for mutation observation.
      this.document.documentElement.classList.toggle(HTML_MOUNTED_CLASS, true);
      this.onCommentReload = onCommentReload;
      this.onWatchActionForward = onWatchActionForward;
      this.onFavoriteAction = onFavoriteAction;
      this.setLanguage(language);
      this.watchLaterAccountCount = watchLaterAccountCount;
      this.setPlayer(regions.player);
      this.currentTitle = regions.title;
      this.currentVideoDescription =
        regions.description ?? this.currentMovedVideoDescription();
      this.currentVideoTags = regions.tags;
      this.setComments(regions.comments, regions.commentState);
      this.currentUploader = regions.uploader;
      this.currentPublishedAt = regions.publishedAt;
      this.renderVideoHeader();
      this.currentActions = regions.actions;
      this.accountControl = regions.accountControl;
      this.onWatchLaterAdd = onWatchLaterAdd;
      this.onWatchLaterDelete = onWatchLaterDelete;
      this.onVideoCardNavigate = onVideoCardNavigate;
      this.onSourceRouteChange = onSourceRouteChange;
      this.onSourceMore = onSourceMore;
      this.onWatchLaterReveal = onWatchLaterReveal;
      this.onRailRefresh = onRailRefresh;
      this.setSources(
        regions.sources,
        resetSourceRoute,
        activationControl,
        sourceRouteState
      );
    }

    /**
     * Clears per-video interaction state while keeping page-owned nodes attached.
     * Preserves the open rail's position when it contains the destination video.
     *
     * Note: Bilibili reloads its comment component in place during navigation.
     * Reconnecting that component initializes it from its original data-params
     * attribute, which can still identify the previous video.
     */
    resetPageSession() {
      this.morePanel?.close(true);
      this.favoritesView?.panel.close();
      this.cachePopupView?.close();
      this.closeSharePopover();
      this.browsePanel?.resetSession();
      this.cachePanel?.close(false);
      this.rememberFavoriteRailPosition();
      LayoutRoot.clearNativeOverlayLift(this.document);
      this.endCommentPaneResize();
      this.railPointerCard = null;
      this.pendingSourceMore = null;
      this.railAutoLoadKey = null;
      this.railAutoLoadStalledKey = null;
      const source = this.isRailOpen ? this.railSource : null;
      const matchKey = source
        ? SourceAdapter.matchKeyForUrl(source.kind, window.location.href) : null;
      // Note: Native current-row markers can still identify the previous video.
      const retainRailPosition = Boolean(matchKey && this.railEntries.some(({ item }) =>
        SourceAdapter.matchKeyForUrl(source.kind, item.targetUrl) === matchKey
      ));
      this.renderedSourceKey = retainRailPosition ? LayoutRoot.sourceKey(source) : null;
      this.completedWatchLaterAddKeys.clear();

      if (this.commentPane) {
        this.commentPane.scrollTop = 0;
      }
    }

    /**
     * Restores all moved page-owned nodes and removes extension-owned markup.
     *
     * Destroy is the normal exit path for disabling Bibilili, leaving a watch
     * page, or losing the player. It clears extension-owned state after page
     * nodes have been restored so later reconciliation starts from native page
     * ownership.
     */
    destroy() {
      this.releasePageOwnership();
      this.resetLayoutState();
      this.document.documentElement?.classList.toggle(HTML_MOUNTED_CLASS, false);
    }

    /**
     * Temporarily restores page-owned nodes so native lazy observers can run.
     *
     * Note: Bilibili comment hydration may depend on the original page layout
     * being present while the native document scrolls. This release keeps the
     * layout object reusable; the next render pass recreates the extension DOM
     * and moves current page-owned nodes again.
     */
    releaseForNativePrime() {
      this.releasePageOwnership();
      this.document.documentElement.classList.toggle(HTML_MOUNTED_CLASS, false);
    }

    /**
     * Restores page-owned nodes and removes extension-owned layout chrome.
     */
    releasePageOwnership() {
      this.document.removeEventListener("keydown", this.browseShortcutHandler, true);
      this.favoritesView?.destroy();
      this.cachePopupView?.destroy();
      this.morePanel?.destroy();
      this.closeSharePopover();
      this.sharePanel?.destroy();
      this.sharePanel = this.shareTimestampButton = this.shareTimestampLabel = null;
      this.browsePanel?.destroy();
      this.browsePanel = null;
      this.cachePanel?.destroy();
      this.cachePanel = null;
      this.setVideoLoading(false);
      this.stopRailWindow();
      LayoutRoot.clearNativeOverlayLift(this.document);
      this.endCommentPaneResize();
      this.unmarkSourceRoots();
      this.restoreNode(this.playerNode);
      this.restoreVideoDescriptionNode();
      this.restoreNode(this.commentNode);

      if (this.root?.isConnected) {
        this.root.remove();
      }
    }

    /**
     * Ensures the extension-owned DOM scaffold exists.
     */
    ensure() {
      if (this.root?.isConnected) {
        return;
      }

      if (this.railResizeObserver) {
        this.stopRailWindow();
      }

      const existing = this.document.getElementById(OWNED_ROOT_ID);
      if (existing) {
        existing.remove();
      }

      this.root = this.document.createElement("section");
      this.root.id = OWNED_ROOT_ID;
      this.root.style.setProperty(
        "--bibilili-rail-slide-duration", `${RAIL_SLIDE_MS}ms`
      );
      LoadingView.prepareSurface(this.root);

      this.stage = this.document.createElement("main");
      this.stage.className = "bibilili-stage";

      this.playerPane = this.document.createElement("section");
      this.playerPane.className = "bibilili-player-pane";

      this.commentPane = this.document.createElement("aside");
      this.commentPane.className = "bibilili-comment-pane";
      this.commentPane.addEventListener(
        "click",
        (event) => {
          this.handleCommentPaneClick(event);
        },
        true
      );

      this.commentResizeHandle = this.document.createElement("div");
      this.commentResizeHandle.className = "bibilili-comment-resize-handle";
      this.commentResizeHandle.tabIndex = 0;
      this.commentResizeHandle.setAttribute("role", "separator");
      this.commentResizeHandle.setAttribute("aria-orientation", "vertical");
      this.commentResizeHandle.setAttribute(
        "aria-valuemin",
        String(COMMENT_PANE_MIN_WIDTH)
      );
      this.commentResizeHandle.setAttribute(
        "aria-valuemax",
        String(COMMENT_PANE_MAX_WIDTH)
      );
      this.commentResizeHandle.addEventListener("pointerdown", (event) => {
        this.startCommentPaneResize(event);
      });
      this.commentResizeHandle.addEventListener("pointermove", (event) => {
        this.dragCommentPaneResize(event);
      });
      this.commentResizeHandle.addEventListener("pointerup", (event) => {
        this.endCommentPaneResize(event);
      });
      this.commentResizeHandle.addEventListener("pointercancel", (event) => {
        this.endCommentPaneResize(event);
      });
      this.commentResizeHandle.addEventListener("lostpointercapture", () => {
        this.endCommentPaneResize();
      });
      this.commentResizeHandle.addEventListener("keydown", (event) => {
        this.handleCommentPaneResizeKeydown(event);
      });

      this.dock = this.document.createElement("section");
      this.dock.className = "bibilili-list-dock";

      this.sourceBar = this.document.createElement("div");
      this.sourceBar.className = "bibilili-source-bar";
      this.sourceBar.setAttribute("role", "toolbar");

      this.actionGroup = this.document.createElement("div");
      this.actionGroup.className = "bibilili-action-group";
      this.actionGroup.setAttribute("role", "group");

      this.rail = this.document.createElement("div");
      this.rail.id = LIST_RAIL_ID;
      this.createRailControls();
      this.createDockUtilities();
      this.rail.className = "bibilili-list-rail";
      this.observeRailWindow();

      this.stage.append(
        this.playerPane,
        this.commentResizeHandle,
        this.commentPane
      );
      this.dock.append(this.sourceBar, this.rail);
      this.root.append(this.stage, this.dock);
      this.browsePanel?.destroy();
      this.browsePanel = new BrowsePanel(this.document, this.root, {
        onClose: () => {
          this.railSearchButton?.setAttribute("aria-expanded", "false");
          this.scheduleRailRender();
          this.flushScannedSources();
        },
        onFocusFallback: () => this.focusBrowseFallback(),
        cardHost: {
          keyFor: (item, keyCounts) => this.videoCardRenderKey(item, keyCounts),
          isCurrent: (source, item) => this.browseCardIsCurrent(source, item),
          hydrate: (item) => this.videoPreviews.hydrateItem(item),
          create: (item, isCurrent, key, sourceKind) =>
            this.videoCard(item, isCurrent, key, sourceKind),
          update: (card, item, isCurrent, key, sourceKind) =>
            this.updateVideoCard(card, item, isCurrent, key, sourceKind),
          setDemand: (items) => this.videoPreviews.setDemand(items),
          requestMore: (source) => this.requestBrowseContinuation(source)
        },
        scanPage: (source) => Promise.resolve(this.onBrowseScan?.(source) ?? null),
        site: {
          search: (url, signal) => SiteSearchSession.requestPayload(url, signal, this.performance),
          nav: (signal) => AccountSourceStore.fetchApiPayload(ACCOUNT_NAV_URL, signal, this.performance),
          openPage: (url) => window.open(url, "_blank", "noopener")
        }
      });
      this.cachePanel?.destroy();
      this.cachePanel = this.cacheController ? this.createCachePanel() : null;
      // Note: Chrome and Firefox dispatch the find shortcut to the document, so
      // capture phase keeps the browser find bar out of this decision.
      this.document.addEventListener("keydown", this.browseShortcutHandler, true);
      this.document.body.prepend(this.root);
      this.applyStoredCommentPaneWidth();
      this.setVideoLoading(this.isVideoLoading);
    }

    /**
     * Applies localized labels to extension-owned layout landmarks.
     *
     * @param {string} language
     */
    setLanguage(language) {
      this.language = UiStrings.normalizeLanguage(language);
      this.cachePopupView?.setLanguage(this.language);
      this.cachePanel?.setLanguage(this.language);

      if (!this.root) {
        return;
      }

      this.root.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.LAYOUT_LABEL, this.language)
      );
      this.playerPane?.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.PLAYER_LABEL, this.language)
      );
      this.commentPane?.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.COMMENTS_LABEL, this.language)
      );
      this.updateVideoDescriptionLabel();
      this.updateCommentPaneResizeLabel();
      this.dock?.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.VIDEO_LISTS_LABEL, this.language)
      );
      this.syncSharePopover();
      this.actionGroup?.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.WATCH_ACTIONS_LABEL, this.language)
      );
      this.updateCommentRetryLabels();
      this.updateCommentLoadingLabel();
    }

    /**
     * Moves the current player node into the player pane.
     *
     * @param {Element | null} player
     */
    setPlayer(player) {
      if (!player || !this.playerPane) {
        return;
      }

      if (this.playerNode && this.playerNode !== player) {
        this.restoreNode(this.playerNode);
      }

      this.playerNode = player;
      this.movePageNode(player, this.playerPane, "player");
    }

    /**
     * Renders the extension-owned video header at the top of the comment pane.
     *
     * The header shows the watch title, the uploader link, and the publish
     * date. It keeps the comment pane reserved whenever any part is
     * available, even before comments load.
     */
    renderVideoHeader() {
      if (!this.root || !this.commentPane) {
        return;
      }

      const hasContent = Boolean(
        this.currentTitle || this.currentUploader || this.currentPublishedAt
      );

      this.root.classList.toggle(HAS_VIDEO_HEADER_CLASS, hasContent);

      if (!hasContent) {
        this.videoHeader?.remove();
        return;
      }

      this.ensureVideoHeader();
      this.updateVideoHeader();

      if (this.videoHeader.parentElement !== this.commentPane) {
        this.commentPane.prepend(this.videoHeader);
      }
    }

    /**
     * Ensures the stable video header nodes exist at the pane top.
     */
    ensureVideoHeader() {
      if (this.videoHeader) {
        return;
      }

      this.videoHeader = this.document.createElement("header");
      this.videoHeader.className = "bibilili-video-header";

      this.videoHeaderTitle = this.document.createElement("div");
      this.videoHeaderTitle.className = "bibilili-video-header-title";

      this.videoHeaderMeta = this.document.createElement("div");
      this.videoHeaderMeta.className = "bibilili-video-header-meta";

      this.videoHeaderAuthor = this.document.createElement("a");
      this.videoHeaderAuthor.className = "bibilili-video-header-author";

      this.videoHeaderAvatar = this.document.createElement("span");
      this.videoHeaderAvatar.className = "bibilili-video-header-avatar";
      this.videoHeaderAvatar.setAttribute("aria-hidden", "true");

      this.videoHeaderAvatarImage = this.document.createElement("img");
      this.videoHeaderAvatarImage.alt = "";
      this.videoHeaderAvatar.append(this.videoHeaderAvatarImage);

      this.videoHeaderName = this.document.createElement("span");
      this.videoHeaderName.className = "bibilili-video-header-name";

      this.videoHeaderDate = this.document.createElement("span");
      this.videoHeaderDate.className = "bibilili-video-header-date";

      this.videoHeaderFitButton = UiControl.button(
        this.document,
        "bibilili-video-header-fit",
        () => this.fitCommentPaneToVideo()
      );
      this.videoHeaderFitButton.append(
        LayoutRoot.fitVideoActionIcon(this.document)
      );

      this.videoHeaderAuthor.append(
        this.videoHeaderAvatar,
        this.videoHeaderName
      );
      this.videoHeaderMeta.append(
        this.videoHeaderAuthor,
        this.videoHeaderDate,
        this.videoHeaderFitButton
      );
      this.videoHeader.append(this.videoHeaderTitle, this.videoHeaderMeta);
      this.commentPane.prepend(this.videoHeader);
    }

    /**
     * Updates the video header content in place.
     */
    updateVideoHeader() {
      if (
        !this.videoHeader ||
        !this.videoHeaderTitle ||
        !this.videoHeaderAuthor ||
        !this.videoHeaderAvatar ||
        !this.videoHeaderAvatarImage ||
        !this.videoHeaderName ||
        !this.videoHeaderDate
      ) {
        return;
      }

      LayoutRoot.setStableText(
        this.videoHeaderTitle,
        this.currentTitle ?? ""
      );
      this.videoHeaderTitle.hidden = !this.currentTitle;

      const uploader = this.currentUploader;

      if (uploader) {
        this.videoHeaderAuthor.hidden = false;

        if (uploader.profileUrl) {
          this.videoHeaderAuthor.href = uploader.profileUrl;
          this.videoHeaderAuthor.target = "_blank";
          this.videoHeaderAuthor.rel = "noopener noreferrer";
        } else {
          this.videoHeaderAuthor.removeAttribute("href");
          this.videoHeaderAuthor.removeAttribute("target");
          this.videoHeaderAuthor.removeAttribute("rel");
        }

        UiControl.setLabel(
          this.videoHeaderAuthor,
          UiStrings.uploaderLabel(uploader.name, this.language)
        );
        LayoutRoot.setStableText(this.videoHeaderName, uploader.name);

        if (uploader.avatarUrl) {
          this.videoHeaderAvatar.hidden = false;

          if (
            this.videoHeaderAvatarImage.getAttribute("src") !==
            uploader.avatarUrl
          ) {
            this.videoHeaderAvatarImage.src = uploader.avatarUrl;
          }
        } else {
          this.videoHeaderAvatar.hidden = true;
          this.videoHeaderAvatarImage.removeAttribute("src");
        }
      } else {
        this.videoHeaderAuthor.hidden = true;
      }

      LayoutRoot.setStableText(
        this.videoHeaderDate,
        this.currentPublishedAt ?? ""
      );
      this.videoHeaderDate.hidden = !this.currentPublishedAt;

      UiControl.setLabel(
        this.videoHeaderFitButton,
        UiStrings.message(UiMessage.FIT_VIDEO_LABEL, this.language)
      );
    }

    /**
     * Writes element text only when the value changed.
     *
     * Reconciliation renders on every pass; replacing unchanged text nodes
     * would destroy DOM selections anchored inside them.
     *
     * @param {Element | null} element
     * @param {string} text
     */
    static setStableText(element, text) {
      if (!element || element.textContent === text) {
        return;
      }

      element.textContent = text;
    }

    /**
     * Creates the expand-arrows icon for the fit video action.
     *
     * @param {Document} document
     * @returns {SVGElement}
     */
    static fitVideoActionIcon(document) {
      const namespace = "http://www.w3.org/2000/svg";
      const icon = document.createElementNS(namespace, "svg");
      icon.setAttribute("viewBox", "0 0 16 16");
      icon.setAttribute("width", "14");
      icon.setAttribute("height", "14");
      icon.setAttribute("aria-hidden", "true");

      const path = document.createElementNS(namespace, "path");
      path.setAttribute(
        "d",
        "M2.5 2.5v11M13.5 2.5v11M6 8H3.9m0 0 1.6-1.6M3.9 8l1.6 1.6" +
          "M10 8h2.1m0 0-1.6-1.6M12.1 8l-1.6 1.6"
      );
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.4");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      icon.append(path);

      return icon;
    }

    /**
     * Returns the comment region still attached to its mounted pane.
     *
     * @returns {Element | null}
     */
    currentMountedComments() {
      return this.commentNode?.isConnected &&
        this.commentNode.parentElement === this.commentPane
        ? this.commentNode
        : null;
    }

    /**
     * Covers comments and counted watch actions for the same video transition.
     * The comment status shares its grid cell and stays centered while scrolled.
     *
     * @param {boolean} loading
     */
    setVideoLoading(loading) {
      this.isVideoLoading = loading;
      if (loading) this.closeSharePopover();
      this.root?.classList.toggle(VIDEO_LOADING_CLASS, loading);
      this.setVideoLoadingPaused(loading && this.isVideoLoadingPaused);
      for (const button of this.actionButtons.values()) {
        this.syncWatchActionButtonState(button);
      }
      if (this.commentPane) {
        this.commentPane.inert = loading;
        this.commentPane.setAttribute("aria-busy", String(loading));
      }
      if (loading && this.stage && !this.commentLoadingView?.isConnected) {
        this.commentLoadingView = this.document.createElement("div");
        this.commentLoadingView.className = "bibilili-comment-loading bibilili-loading-overlay";
        this.commentLoadingView.setAttribute("role", "status");
        this.commentLoadingLabel = this.document.createElement("div");
        this.commentLoadingLabel.className = "bibilili-comment-loading-label";
        const content = LoadingView.create(this.document, {
          content: [this.commentLoadingLabel]
        });
        this.commentLoadingView.append(content);
        this.stage.append(this.commentLoadingView);
        this.updateCommentLoadingLabel();
      }
      this.commentLoadingView?.setAttribute("aria-hidden", String(!loading));
    }

    /** Keeps pending content covered while pausing its loading animation. */
    setVideoLoadingPaused(paused) {
      this.isVideoLoadingPaused = paused;
      this.root?.classList.toggle(VIDEO_LOADING_PAUSED_CLASS, paused);
    }

    /** Applies the localized status text to the comment loading surface. */
    updateCommentLoadingLabel() {
      LayoutRoot.setStableText(
        this.commentLoadingLabel,
        UiStrings.message(UiMessage.COMMENT_LOADING_LABEL, this.language)
      );
    }

    /**
     * Renders the current comment pane state.
     *
     * @param {Element | null} comments
     * @param {string} state
     */
    setComments(comments, state) {
      if (!this.root || !this.commentPane) {
        return;
      }

      if (state === CommentPaneState.LOADED && comments) {
        this.setLoadedComments(comments);
        return;
      }

      if (state === CommentPaneState.RETRY) {
        this.setCommentRetry();
        return;
      }

      this.hideComments();
    }

    /**
     * Restores moved comments and hides the comment pane.
     */
    hideComments() {
      this.restoreVideoDescriptionNode();
      this.videoDescriptionView?.remove();
      this.renderedVideoTagsKey = "";

      if (this.commentNode) {
        this.restoreNode(this.commentNode);
        this.commentNode = null;
      }

      this.root.classList.remove("bibilili-has-comments");
      this.root.classList.remove("bibilili-has-comment-retry");
    }

    /**
     * Moves the current usable comment node into the comment pane.
     *
     * @param {Element} comments
     */
    setLoadedComments(comments) {
      if (this.commentNode && this.commentNode !== comments) {
        this.restoreNode(this.commentNode);
        this.commentNode = null;
      }

      this.commentNode = comments;
      this.movePageNode(comments, this.commentPane, "comments");
      this.renderVideoDescription();
      this.root.classList.add("bibilili-has-comments");
      this.root.classList.remove("bibilili-has-comment-retry");
    }

    /**
     * Renders the current video description and tags before comments.
     */
    renderVideoDescription() {
      if (!this.commentPane || !this.commentNode) {
        return;
      }

      if (!this.preferences.features.description || !LayoutRoot.hasVideoDescriptionRegion(
        this.currentVideoDescription,
        this.currentVideoTags
      )) {
        this.restoreVideoDescriptionNode();
        this.videoDescriptionView?.remove();
        this.renderedVideoTagsKey = "";
        return;
      }

      this.ensureVideoDescriptionView();
      this.updateVideoDescriptionLabel();

      if (this.currentVideoDescription) {
        this.moveVideoDescriptionNode(this.currentVideoDescription);
      } else {
        this.restoreVideoDescriptionNode();
        this.videoDescriptionSlot.hidden = true;
      }

      const key = LayoutRoot.videoTagsKey(this.currentVideoTags);

      if (key !== this.renderedVideoTagsKey) {
        this.renderVideoTags(this.currentVideoTags);
        this.renderedVideoTagsKey = key;
      }

      if (this.commentNode.previousSibling !== this.videoDescriptionView) {
        this.commentPane.insertBefore(
          this.videoDescriptionView,
          this.commentNode
        );
      }
    }

    /**
     * Ensures the stable video description region exists.
     */
    ensureVideoDescriptionView() {
      if (this.videoDescriptionView) {
        return;
      }

      this.videoDescriptionView = this.document.createElement("section");
      this.videoDescriptionView.className = "bibilili-video-description";

      this.videoDescriptionSlot = this.document.createElement("div");
      this.videoDescriptionSlot.className =
        "bibilili-video-description-slot";

      this.videoTagsList = this.document.createElement("div");
      this.videoTagsList.className = "bibilili-video-tags";

      this.videoDescriptionView.append(
        this.videoDescriptionSlot,
        this.videoTagsList
      );
    }

    /**
     * Updates the video description accessible label.
     */
    updateVideoDescriptionLabel() {
      if (!this.videoDescriptionView) {
        return;
      }

      this.videoDescriptionView.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.VIDEO_DESCRIPTION_LABEL, this.language)
      );
    }

    /**
     * Moves the page-owned video description node into the description slot.
     *
     * @param {Element} description
     */
    moveVideoDescriptionNode(description) {
      if (!this.videoDescriptionSlot) {
        return;
      }

      if (
        this.videoDescriptionNode &&
        this.videoDescriptionNode !== description
      ) {
        this.restoreVideoDescriptionNode();
      }

      this.videoDescriptionNode = description;
      this.videoDescriptionSlot.hidden = false;
      this.movedPageNodes.move(
        description,
        this.videoDescriptionSlot,
        "description"
      );
    }

    /**
     * Returns the moved native description node while discovery cannot see it.
     *
     * @returns {Element | null}
     */
    currentMovedVideoDescription() {
      if (
        this.videoDescriptionNode?.isConnected &&
        this.videoDescriptionSlot?.contains(this.videoDescriptionNode)
      ) {
        return this.videoDescriptionNode;
      }

      return null;
    }

    /**
     * Restores the moved native video description node.
     */
    restoreVideoDescriptionNode() {
      if (!this.videoDescriptionNode) {
        return;
      }

      this.restoreNode(this.videoDescriptionNode);
      this.videoDescriptionNode = null;
    }

    /**
     * Renders video tag links in native order.
     *
     * @param {VideoTag[]} tags
     */
    renderVideoTags(tags) {
      if (!this.videoTagsList) {
        return;
      }

      this.videoTagsList.hidden = tags.length === 0;
      this.videoTagsList.replaceChildren(
        ...tags.map((tag) => {
          const link = this.document.createElement("a");
          link.className = "bibilili-video-tag-link";
          link.href = tag.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = tag.text;
          return link;
        })
      );
    }

    /**
     * Tests whether the video description region has renderable content.
     *
     * @param {Element | null} description
     * @param {VideoTag[]} tags
     * @returns {boolean}
     */
    static hasVideoDescriptionRegion(description, tags) {
      return Boolean(description || tags.length);
    }

    /**
     * Produces a stable comparison key for video tag snapshots.
     *
     * @param {VideoTag[]} tags
     * @returns {string}
     */
    static videoTagsKey(tags) {
      return JSON.stringify(tags.map((tag) => [tag.text, tag.href]));
    }

    /**
     * Renders the extension-owned comment reload state.
     */
    setCommentRetry() {
      this.hideComments();
      this.ensureCommentRetryView();
      this.updateCommentRetryLabels();

      if (this.commentRetryView.parentElement !== this.commentPane) {
        this.commentPane.append(this.commentRetryView);
      }

      this.root.classList.add("bibilili-has-comment-retry");
    }

    /**
     * Ensures the stable retry view and reload button exist.
     */
    ensureCommentRetryView() {
      if (this.commentRetryView) {
        return;
      }

      this.commentRetryView = this.document.createElement("div");
      this.commentRetryView.className = "bibilili-comment-retry";

      this.commentRetryMessage = this.document.createElement("p");
      this.commentRetryMessage.className = "bibilili-comment-retry-message";
      this.commentRetryMessage.setAttribute("aria-live", "polite");

      this.commentReloadButton = UiControl.button(
        this.document,
        "bibilili-comment-reload-button",
        () => {
          this.requestCommentReload();
        }
      );

      this.commentRetryView.append(
        this.commentRetryMessage,
        this.commentReloadButton
      );
    }

    /**
     * Updates localized retry text in place.
     */
    updateCommentRetryLabels() {
      if (!this.commentRetryMessage || !this.commentReloadButton) {
        return;
      }

      const message = UiStrings.message(
        UiMessage.COMMENT_RETRY_MESSAGE,
        this.language
      );
      const label = UiStrings.message(
        UiMessage.COMMENT_RELOAD_LABEL,
        this.language
      );

      this.commentRetryMessage.textContent = message;
      UiControl.setTextButtonLabel(this.commentReloadButton, label);
    }

    /**
     * Updates the comment divider accessible label.
     */
    updateCommentPaneResizeLabel() {
      if (!this.commentResizeHandle) {
        return;
      }

      const label = UiStrings.message(
        UiMessage.COMMENT_RESIZE_LABEL,
        this.language
      );
      UiControl.setLabel(this.commentResizeHandle, label);
    }

    /**
     * Applies the persisted comment pane width to the current layout.
     */
    applyStoredCommentPaneWidth() {
      const width = CommentPaneWidthPreference.read();

      if (width !== null) {
        this.setCommentPaneWidth(width, false);
      }
    }

    /**
     * Starts dragging the divider between the player and comments.
     *
     * @param {PointerEvent} event
     */
    startCommentPaneResize(event) {
      if (event.button !== 0 || !this.commentResizeHandle) {
        return;
      }

      event.preventDefault();
      this.commentResizeDrag = { pointerId: event.pointerId };
      this.document.documentElement.classList.toggle(COMMENT_PANE_RESIZING_CLASS, true);

      try {
        this.commentResizeHandle.setPointerCapture(event.pointerId);
      } catch (_error) {
        this.commentResizeDrag = null;
        this.document.documentElement.classList.toggle(
          COMMENT_PANE_RESIZING_CLASS, false
        );
        return;
      }

      this.resizeCommentPaneFromClientX(event.clientX, false);
    }

    /**
     * Updates the comment pane width during an active divider drag.
     *
     * @param {PointerEvent} event
     */
    dragCommentPaneResize(event) {
      if (this.commentResizeDrag?.pointerId !== event.pointerId) {
        return;
      }

      event.preventDefault();
      this.resizeCommentPaneFromClientX(event.clientX, false);
    }

    /**
     * Completes an active divider drag and persists the width.
     *
     * @param {PointerEvent} [event]
     */
    endCommentPaneResize(event) {
      if (
        event &&
        this.commentResizeDrag &&
        this.commentResizeDrag.pointerId !== event.pointerId
      ) {
        return;
      }

      const shouldPersist = Boolean(this.commentResizeDrag);
      const pointerId = event?.pointerId ?? this.commentResizeDrag?.pointerId;
      this.commentResizeDrag = null;
      this.document.documentElement?.classList.toggle(
        COMMENT_PANE_RESIZING_CLASS, false
      );

      if (
        pointerId !== undefined &&
        this.commentResizeHandle?.hasPointerCapture(pointerId)
      ) {
        try {
          this.commentResizeHandle.releasePointerCapture(pointerId);
        } catch (_error) {
          // Pointer capture may already be released by the browser.
        }
      }

      if (shouldPersist) {
        this.persistCurrentCommentPaneWidth();
      }
    }

    /**
     * Resizes the comment pane from keyboard interaction with the divider.
     *
     * @param {KeyboardEvent} event
     */
    handleCommentPaneResizeKeydown(event) {
      const direction =
        event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;

      if (!direction) {
        return;
      }

      event.preventDefault();
      this.setCommentPaneWidth(
        this.currentCommentPaneWidth() +
          direction * COMMENT_PANE_KEYBOARD_STEP,
        true
      );
    }

    /**
     * Resizes the comment pane based on a viewport pointer position.
     *
     * @param {number} clientX
     * @param {boolean} persist
     */
    resizeCommentPaneFromClientX(clientX, persist) {
      if (!this.stage) {
        return;
      }

      const stageRect = this.stage.getBoundingClientRect();
      const handleWidth =
        this.commentResizeHandle?.getBoundingClientRect().width ?? 0;
      this.setCommentPaneWidth(
        stageRect.right - clientX - handleWidth / 2,
        persist
      );
    }

    /**
     * Sets the comment pane width so the player pane matches the video aspect.
     *
     * The current video's intrinsic aspect ratio tiles the player's video
     * area; the remaining stage width goes to the comment pane under the
     * same clamps and persistence as divider resizing.
     */
    fitCommentPaneToVideo() {
      const video = this.playerNode?.querySelector("video");
      const stageRect = this.stage?.getBoundingClientRect();

      if (
        !video ||
        !video.videoWidth ||
        !video.videoHeight ||
        !stageRect ||
        stageRect.height <= 0
      ) {
        return;
      }

      /*
       * Note: The bpx player keeps its control bar below the video area, so
       * the video tiles at video-area height rather than pane height.
       */
      const videoArea = this.playerNode?.querySelector(
        ".bpx-player-video-area"
      );
      const tilingHeight = (videoArea ?? this.playerPane)?.getBoundingClientRect()
        .height;

      if (!tilingHeight || tilingHeight <= 0) {
        return;
      }

      const handleWidth =
        this.commentResizeHandle?.getBoundingClientRect().width ?? 0;
      const tiledPlayerWidth =
        (tilingHeight * video.videoWidth) / video.videoHeight;

      this.setCommentPaneWidth(
        stageRect.width - handleWidth - tiledPlayerWidth,
        true
      );
    }

    /**
     * Applies a comment pane width to the layout root.
     *
     * @param {number} width
     * @param {boolean} persist
     */
    setCommentPaneWidth(width, persist) {
      if (!this.root) {
        return;
      }

      const clampedWidth = this.clampCommentPaneWidth(width);
      this.root.style.setProperty(
        COMMENT_PANE_WIDTH_PROPERTY,
        `${clampedWidth}px`
      );
      this.commentResizeHandle?.setAttribute(
        "aria-valuenow",
        String(clampedWidth)
      );

      if (persist) {
        CommentPaneWidthPreference.write(clampedWidth);
      }
    }

    /**
     * Persists the currently rendered comment pane width.
     */
    persistCurrentCommentPaneWidth() {
      const width = this.currentCommentPaneWidth();

      if (width > 0) {
        CommentPaneWidthPreference.write(this.clampCommentPaneWidth(width));
      }
    }

    /**
     * Returns the current comment pane width.
     *
     * @returns {number}
     */
    currentCommentPaneWidth() {
      const width = this.commentPane?.getBoundingClientRect().width ?? 0;

      if (Number.isFinite(width) && width > 0) {
        return width;
      }

      return CommentPaneWidthPreference.read() ?? COMMENT_PANE_MIN_WIDTH;
    }

    /**
     * Clamps comment pane width to stable viewport bounds.
     *
     * @param {number} width
     * @returns {number}
     */
    clampCommentPaneWidth(width) {
      const stageWidth = this.stage?.getBoundingClientRect().width ?? 0;
      const stageMax =
        stageWidth > 0
          ? Math.floor(stageWidth * COMMENT_PANE_MAX_STAGE_RATIO)
          : COMMENT_PANE_MAX_WIDTH;
      const maxWidth = Math.max(
        COMMENT_PANE_MIN_WIDTH,
        Math.min(COMMENT_PANE_MAX_WIDTH, stageMax)
      );

      if (!Number.isFinite(width)) {
        return COMMENT_PANE_MIN_WIDTH;
      }

      return Math.round(
        Math.min(Math.max(width, COMMENT_PANE_MIN_WIDTH), maxWidth)
      );
    }

    /**
     * Runs the controller-owned comment reload callback.
     */
    requestCommentReload() {
      this.onCommentReload?.();
    }

    /**
     * Forwards current-user avatar clicks in the comment composer to Bilibili's
     * native account control.
     *
     * @param {MouseEvent} event
     */
    handleCommentPaneClick(event) {
      LayoutRoot.liftNativeCommentOverlayFromEvent(event);

      const trigger = this.accountControl?.trigger;

      if (!trigger?.isConnected || !this.isCommentAccountAvatarClick(event)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      LayoutRoot.activateNativeAccountControl(trigger);
    }

    /**
     * Returns true when a click lands in the current-user avatar zone.
     *
     * Note: Bilibili's current comment component retargets clicks to the
     * comment host, hiding inner avatar markup from content scripts. The bridge
     * is scoped to the top-left composer avatar area.
     *
     * @param {MouseEvent} event
     * @returns {boolean}
     */
    isCommentAccountAvatarClick(event) {
      if (!(event instanceof MouseEvent) || !this.commentNode?.isConnected) {
        return false;
      }

      const target = DomProbe.eventElement(event);

      if (
        !target ||
        (target !== this.commentNode && !this.commentNode.contains(target))
      ) {
        return false;
      }

      const composer = target.closest(COMMENT_COMPOSER_SELECTOR);
      const profileLink = target.closest(COMMENT_PROFILE_LINK_SELECTOR);

      if (profileLink && (!composer || !this.commentNode.contains(composer))) {
        return false;
      }

      if (target.closest(COMMENT_ROW_SELECTOR)) {
        return false;
      }

      if (composer && this.commentNode.contains(composer)) {
        const nonAvatarControl = target.closest(
          COMMENT_COMPOSER_NON_AVATAR_SELECTOR
        );

        if (nonAvatarControl && composer.contains(nonAvatarControl)) {
          return false;
        }

        return LayoutRoot.isPointInsideCommentAvatarFallback(event, composer);
      }

      return LayoutRoot.isPointInsideCommentAvatarFallback(
        event,
        this.commentNode,
        this.firstCommentRowTopOffset()
      );
    }

    /**
     * Returns the first visible comment-row top relative to the comment root.
     *
     * @returns {number | null}
     */
    firstCommentRowTopOffset() {
      const rootRect = this.commentNode.getBoundingClientRect();
      let topOffset = null;

      for (const row of DomProbe.queryAll(this.commentNode, COMMENT_ROW_SELECTOR)) {
        const rect = row.getBoundingClientRect();

        if (rect.width <= 0 || rect.height <= 0) {
          continue;
        }

        const offset = rect.top - rootRect.top;

        if (offset < 0) {
          continue;
        }

        topOffset = topOffset === null ? offset : Math.min(topOffset, offset);
      }

      return topOffset;
    }


    /**
     * Replaces scanned account items without a discovery pass. The open browse
     * panel renders its own copy; the rail receives them when the panel closes.
     *
     * @param {VideoListSource} source
     * @returns {boolean}
     */
    syncSourceItems(source) {
      if (!source || !Array.isArray(this.currentSources)) return false;
      const key = LayoutRoot.sourceKey(source);
      const index = this.currentSources.findIndex(
        (candidate) => LayoutRoot.sourceKey(candidate) === key
      );
      if (index < 0) return false;
      this.currentSources[index] = source;
      this.watchLaterArchiveKeys = LayoutRoot.watchLaterArchiveKeysFor(this.currentSources);
      if (this.browsePanel?.isOpen) {
        this.browseRailStale = true;
        return true;
      }
      if (!this.root || !this.isRailOpen) return true;
      this.setSources(this.currentSources, false, this.currentActivationControl, null);
      return true;
    }

    /**
     * Pushes a silently loaded page into the open browse panel so its scan loop
     * observes the new source state.
     *
     * @param {VideoListSource} source
     */
    refreshBrowsePanelSource(source) {
      if (!this.browsePanel?.isOpen || !source) return;
      this.browsePanel.update({
        title: this.sourceDisplayLabel(source),
        count: source.items.length,
        language: this.language,
        source
      });
    }

    /** Renders scan-expanded items in the rail after the panel closes. */
    flushScannedSources() {
      if (!this.browseRailStale) return;
      this.browseRailStale = false;
      if (!this.root || !this.isRailOpen) return;
      this.setSources(this.currentSources, false, this.currentActivationControl, null);
    }

    /**
     * Renders visible source controls and the bottom rail.
     *
     * Enabled sources follow the configured source order, which also sets the
     * default route priority. Source route state is applied only through this method. It preserves a
     * pending route hint until that source appears, so account-backed sources
     * can arrive after the first render without losing the user's navigation
     * context.
     *
     * @param {VideoListSource[]} sources
     * @param {boolean} resetSourceRoute
     * @param {ActivationControl} activationControl
     * @param {SourceRouteState | null} sourceRouteState
     */
    setSources(sources, resetSourceRoute, activationControl, sourceRouteState) {
      if (!this.root || !this.sourceBar || !this.rail) {
        return;
      }

      const order = this.preferences.sourceOrder;
      sources = sources.filter((source) => this.preferences.sources[source.kind])
        .sort((first, second) => order.indexOf(first.kind) - order.indexOf(second.kind));
      this.currentSources = sources;
      this.watchLaterArchiveKeys = LayoutRoot.watchLaterArchiveKeysFor(sources);
      this.currentActivationControl = activationControl;
      this.markSourceRoots(sources);

      if (resetSourceRoute) {
        this.hasUserInteractedWithSources = false;
        this.setPendingSourceRouteState(sourceRouteState);
      } else if (sourceRouteState) {
        this.setPendingSourceRouteState(sourceRouteState);
      }
      if (this.pendingSourceRouteHint && !this.preferences.sources[this.pendingSourceRouteHint]) {
        this.setPendingSourceRouteState(null);
      }

      const previousSourceKind = this.selectedSourceKind;
      this.selectedSourceKind = this.resolveSourceRoute(sources, resetSourceRoute);
      this.resolveRailOpenState(sources, previousSourceKind, resetSourceRoute);

      this.renderSourceDock(sources, activationControl);

      if (this.appliedSourceRouteOpenState !== null) {
        this.emitSourceRouteChange();
        this.appliedSourceRouteOpenState = null;
      }
    }

    /**
     * Stores a pending route state until its source is available.
     *
     * @param {SourceRouteState | null} state
     */
    setPendingSourceRouteState(state) {
      if (!state || !SOURCE_ORDER.includes(state.sourceKind) || !this.preferences.sources[state.sourceKind]) {
        this.pendingSourceRouteHint = null;
        this.pendingSourceRouteOpenState = null;
        return;
      }

      this.pendingSourceRouteHint = state.sourceKind;
      this.pendingSourceRouteOpenState =
        typeof state.isRailOpen === "boolean" ? state.isRailOpen : true;
    }

    /**
     * Renders the list dock from the current source route and rail open state.
     *
     * Opening watch later reveals the cached batch containing the current video.
     * Note: Account data can replace a page-owned watch-later source after mount;
     * that transition also reveals the cached target.
     *
     * @param {VideoListSource[]} sources
     * @param {ActivationControl} activationControl
     */
    renderSourceDock(sources, activationControl) {
      if (!this.root || !this.sourceBar || !this.rail) {
        return;
      }

      let selectedSource = this.selectedSource(sources);
      const hasOpenRail = Boolean(selectedSource && this.isRailOpen);
      const sourceKey = LayoutRoot.sourceKey(selectedSource);
      const sourceChanged = sourceKey !== this.renderedSourceKey;
      const resetScroll = sourceChanged;
      if (resetScroll || !hasOpenRail) this.rememberFavoriteRailPosition();

      if (
        hasOpenRail &&
        selectedSource.kind === SourceKind.WATCH_LATER &&
        selectedSource.root === null &&
        (resetScroll || this.railSource?.root !== null)
      ) {
        const revealedSource = this.onWatchLaterReveal?.();
        if (revealedSource) {
          selectedSource = revealedSource;
          sources = sources.map((source) => source.kind === SourceKind.WATCH_LATER
            ? revealedSource : source);
          this.currentSources = sources;
          this.watchLaterArchiveKeys = LayoutRoot.watchLaterArchiveKeysFor(sources);
        }
      }

      this.root.classList.toggle("bibilili-has-dock", hasOpenRail);
      this.root.classList.toggle("bibilili-has-controls-dock", !hasOpenRail);
      this.renderSourceBar(sources, activationControl);
      this.renderRailActions(hasOpenRail, selectedSource);
      this.renderControlPlacement();

      if (this.browsePanel?.isOpen && (!hasOpenRail || sourceChanged ||
          !selectedSource || selectedSource.items.length === 0)) {
        this.closeBrowsePanel(false);
      } else if (this.browsePanel?.isOpen) {
        this.browsePanel.update({
          title: this.sourceDisplayLabel(selectedSource),
          count: selectedSource.items.length,
          language: this.language,
          source: selectedSource
        });
      }

      if (hasOpenRail) {
        this.cancelRailContentRelease();
        this.renderRail(selectedSource, resetScroll);
        this.renderedSourceKey = sourceKey;
      } else {
        this.renderedSourceKey = null;
        this.pendingSourceMore = null;
        this.railAutoLoadKey = null;
        this.railAutoLoadStalledKey = null;
        this.railSource = null;
        this.railEntries = [];
        this.railLocateIndex = -1;
        this.railLocatedPosition = null;
        this.renderRailLocate();
        this.railEntryIndexes.clear();
        this.railPointerCard = null;
        this.videoPreviews.setDemand([]);
        this.videoCardStates = new WeakMap();
        this.scheduleRailContentRelease();
      }
      if (sourceChanged && selectedSource?.kind === SourceKind.FAVORITES &&
          (selectedSource.folderId || !this.isDefaultSourceRoute)) {
        this.emitSourceRouteChange();
      }
    }

    /** Groups rail actions in their stable Locate, Start, Refresh, Search order. */
    createRailControls() {
      this.createRailLocate();
      this.createRailStart();
      this.createRailRefresh();
      this.createRailSearchLauncher();
      this.railActionGroup = this.document.createElement("div");
      this.railActionGroup.className = "bibilili-rail-action-group";
      this.railActionGroup.setAttribute("role", "group");
      this.railActionGroup.append(
        this.railLocateButton, this.railStartButton,
        this.railRefreshButton, this.railSearchButton
      );
    }

    /** Creates the fixed Settings entry and a popup for unpinned action nodes. */
    createDockUtilities() {
      this.morePanel = new PopupPanel(this.document, "bibilili-more-popup");
      this.morePanel.ensure();
      LoadingView.prepareSurface(this.morePanel.root);
      this.morePanel.root.id = "bibilili-more-actions";
      this.moreWatchGroup = this.document.createElement("div");
      this.moreRailGroup = this.document.createElement("div");
      for (const group of [this.moreRailGroup, this.moreWatchGroup]) {
        group.className = "bibilili-more-group";
        group.setAttribute("role", "group");
      }
      this.morePanel.root.append(this.moreRailGroup, this.moreWatchGroup);
      this.morePanel.root.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        // Favorite clicks keep More open until the single or double action resolves.
        if (button && button.dataset.watchActionKind !== WatchActionKind.FAVORITE) {
          // Restore focus before forwarding a click that may open a native dialog;
          // Cache opens its own popup anchored to More, so avoid stealing focus first.
          this.morePanel.close(button.dataset.watchActionKind !== WatchActionKind.CACHE);
        }
      }, true);
      this.morePanel.root.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !event.isComposing) this.closeSharePopover();
      });
      this.dockUtilityGroup = this.document.createElement("div");
      this.dockUtilityGroup.className = "bibilili-dock-utilities";
      this.moreButton = UiControl.button(this.document, "bibilili-action-button", () => {
        this.favoritesView?.panel.close();
        this.cachePopupView?.close();
        this.closeSharePopover();
        this.morePanel.toggle(this.moreButton);
      });
      this.moreButton.append(UiControl.icon(this.document, "more"));
      this.moreButton.setAttribute("aria-haspopup", "dialog");
      this.moreButton.setAttribute("aria-expanded", "false");
      this.moreButton.setAttribute("aria-controls", "bibilili-more-actions");
      this.settingsButton = this.settingsView.launcher();
      this.dockUtilityGroup.append(this.moreButton, this.settingsView.performanceWidget.launcher(), this.settingsButton);
      for (const control of this.railControls().values()) {
        const label = this.document.createElement("span");
        label.className = "bibilili-action-label";
        control.append(label);
      }
    }

    /** @returns {Map<string, HTMLElement>} The actual list-tool nodes in canonical order. */
    railControls() {
      return new Map([
        [RailActionKind.LOCATE, this.railLocateButton],
        [RailActionKind.START, this.railStartButton],
        [RailActionKind.REFRESH, this.railRefreshButton],
        [RailActionKind.SEARCH, this.railSearchButton]
      ]);
    }

    /** Places each existing tool on the bar or in More without replacing handlers. */
    renderControlPlacement() {
      if (!this.morePanel || !this.dockUtilityGroup) return;
      let pinnedPrevious = null;
      let morePrevious = null;
      for (const [kind, control] of this.railControls()) {
        const pinned = this.preferences.pinnedActions[kind];
        const parent = pinned ? this.railActionGroup : this.moreRailGroup;
        UiControl.place(parent, control, pinned ? pinnedPrevious : morePrevious);
        if (pinned) pinnedPrevious = control;
        else morePrevious = control;
        control.querySelector(".bibilili-action-label").textContent = this.actionLabel(kind);
      }
      const hasPinnedTools = [...this.railActionGroup.children].some((control) => !control.hidden);
      const hasMoreTools = [...this.moreRailGroup.children].some((control) => !control.hidden);
      this.railActionGroup.hidden = !hasPinnedTools;
      this.moreRailGroup.hidden = !hasMoreTools;
      const label = UiStrings.message(UiMessage.MORE_ACTIONS_LABEL, this.language);
      UiControl.setLabel(this.moreButton, label);
      this.morePanel.root.setAttribute("aria-label", label);
      this.moreWatchGroup.setAttribute("aria-label", UiStrings.message(UiMessage.WATCH_ACTIONS_LABEL, this.language));
      this.moreRailGroup.setAttribute("aria-label", UiStrings.message(UiMessage.RAIL_ACTIONS_LABEL, this.language));
      UiControl.setLabel(this.settingsButton, UiStrings.message(UiMessage.SETTINGS_LABEL, this.language));
      const moreHasFocus = this.document.activeElement === this.moreButton ||
        this.morePanel.root.contains(this.document.activeElement);
      this.moreButton.hidden = !this.preferences.features.moreButton ||
        (!this.moreWatchGroup.childElementCount && !hasMoreTools);
      this.dockUtilityGroup.classList.toggle("bibilili-has-more", !this.moreButton.hidden);
      if (this.moreButton.hidden) {
        this.morePanel.close();
        if (moreHasFocus) this.settingsButton.focus();
      }
      // renderSourceBar orders the tool group after the sources; this covers a bar it has not ordered yet.
      if (this.railActionGroup.parentElement !== this.sourceBar) {
        this.sourceBar.append(this.railActionGroup);
      }
      if (this.sourceBar.lastChild !== this.dockUtilityGroup) {
        this.sourceBar.append(this.dockUtilityGroup);
      }
      this.morePanel.position();
    }

    /** @param {string} kind @returns {string} The same explicit action label on every surface. */
    actionLabel(kind) {
      const message = RAIL_ACTION_MESSAGES[kind] ?? (kind === WatchActionKind.SHARE
        ? UiMessage.WATCH_ACTION_COPY_LINK_LABEL : WATCH_ACTION_LABEL_MESSAGE_NAMES[kind]);
      return UiStrings.message(message, this.language);
    }

    /**
     * Uses the dock's native visual path for settings, including watch-later snapshots.
     * Missing native actions keep a labeled settings row with an empty icon slot.
     * @param {string} kind
     * @param {Element} visual
     */
    renderSettingsIcon(kind, visual) {
      if (kind === WatchActionKind.CACHE || RAIL_ACTION_ORDER.includes(kind)) {
        if (visual.dataset.iconKind !== kind) {
          visual.replaceChildren(UiControl.icon(this.document, kind));
          visual.dataset.iconKind = kind;
        }
        return;
      }
      const action = this.orderedWatchActions(this.currentActions).find((item) => item.kind === kind);
      if (action) this.updateActionVisual(visual, action);
      else visual.replaceChildren();
    }

    /**
     * Returns whether the Search tool can open the browse panel.
     *
     * @returns {boolean}
     */
    canOpenBrowsePanel() {
      const source = this.selectedSource(this.currentSources);
      return Boolean(this.browsePanel && this.isRailOpen && source &&
        source.items.length > 0);
    }

    /**
     * Opens the browse panel for the selected source.
     *
     * @param {string | null} [scope] Closed BrowseScope value; the last scope by default.
     * @returns {boolean} Whether the panel opened.
     */
    openBrowsePanel(scope = null) {
      if (!this.canOpenBrowsePanel()) return false;
      this.cachePanel?.close(false);
      const source = this.selectedSource(this.currentSources);
      this.browsePanel.open({
        anchor: this.browseAnchor(),
        title: this.sourceDisplayLabel(source),
        count: source.items.length,
        language: this.language,
        source,
        scope
      });
      this.railSearchButton?.setAttribute("aria-expanded", "true");
      return true;
    }

    /** Dismisses the nonmodal extension popups before the panel opens. */
    closeExtensionPopups() {
      this.morePanel?.close();
      this.settingsView?.panel?.close();
      this.favoritesView?.panel?.close();
      this.cachePopupView?.close();
      this.closeSharePopover();
    }

    /**
     * Opens the browse panel from the browser's find shortcut.
     *
     * The shortcut mirrors the Search tool: Cmd or Ctrl with F is consumed only
     * when the panel can open. An open panel returns focus to its query field
     * and selects the query.
     *
     * @param {KeyboardEvent} event
     */
    handleBrowseShortcut(event) {
      if (event.defaultPrevented || event.altKey || event.shiftKey ||
          !(event.metaKey || event.ctrlKey) ||
          typeof event.key !== "string" || event.key.toLowerCase() !== "f") {
        return;
      }

      if (this.cachePanel?.isOpen) {
        event.preventDefault();
        event.stopPropagation();
        this.cachePanel.focusInitial();
        this.cachePanel.searchInput?.select?.();
        return;
      }

      if (this.browsePanel?.isOpen) {
        event.preventDefault();
        event.stopPropagation();
        this.browsePanel.focusSearch();
        return;
      }

      if (!this.canOpenBrowsePanel()) return;
      this.closeExtensionPopups();
      this.openBrowsePanel(BrowseScope.SOURCE);
      event.preventDefault();
      event.stopPropagation();
    }

    /**
     * Returns the Search launcher or the More launcher as the focus anchor.
     * @returns {HTMLElement | null}
     */
    browseAnchor() {
      if (this.railSearchButton?.parentElement === this.railActionGroup) {
        return this.railSearchButton;
      }
      if (this.moreButton?.isConnected && !this.moreButton.hidden) {
        return this.moreButton;
      }
      return this.railSearchButton;
    }

    /**
     * Closes the browse shell and focuses the remaining source when needed.
     * @param {boolean} [restoreFocus]
     */
    closeBrowsePanel(restoreFocus = false) {
      if (!this.browsePanel?.isOpen) return;
      this.browsePanel.close(restoreFocus);
      this.railSearchButton?.setAttribute("aria-expanded", "false");
      if (!restoreFocus) this.focusBrowseFallback();
    }

    /** Focuses the selected source button or the activation control. */
    focusBrowseFallback() {
      const sourceButton = this.selectedSourceKind
        ? this.sourceButtons.get(this.selectedSourceKind)
        : null;
      const target = sourceButton?.isConnected && !sourceButton.hidden
        ? sourceButton
        : this.currentActivationControl?.button;
      target?.focus?.({ preventScroll: true });
    }

    /** Creates the Locate control first in the rail action group. */
    createRailLocate() {
      this.railLocateButton = this.document.createElement("button");
      this.railLocateButton.type = "button";
      this.railLocateButton.className = "bibilili-action-button bibilili-rail-locate";
      this.railLocateButton.append(UiControl.icon(this.document, RailActionKind.LOCATE));
      this.railLocateButton.setAttribute("aria-controls", LIST_RAIL_ID);
      this.railLocateButton.disabled = true;
      this.railLocateButton.setAttribute("aria-pressed", "false");
      this.railLocateButton.addEventListener("click", () => this.locateCurrentRailItem());
    }

    /** Updates the stable Locate control from the cached displayed-item index. */
    renderRailLocate() {
      if (!this.railLocateButton) return;
      const label = UiStrings.message(UiMessage.RAIL_LOCATE_LABEL, this.language);
      UiControl.setLabel(this.railLocateButton, label);
      this.railLocateButton.disabled = !this.isRailOpen || this.railLocateIndex === -1;
      this.railLocateButton.setAttribute("aria-pressed", String(this.isRailLocated));
    }

    /** Enables current-card tracking and renders only its destination rail window. */
    locateCurrentRailItem() {
      if (!this.isRailOpen || !this.railSource || this.railLocateIndex === -1) return;
      this.isRailLocated = true;
      this.renderRailLocate();
      this.renderRailWindow();
    }

    /** Releases current-card tracking without moving the rail. */
    cancelRailLocate() {
      if (!this.isRailLocated) return;
      this.isRailLocated = false;
      this.railLocatedPosition = null;
      this.renderRailLocate();
    }

    /** Creates the return-to-start icon immediately after Locate. */
    createRailStart() {
      this.railStartButton = this.document.createElement("button");
      this.railStartButton.type = "button";
      this.railStartButton.className = "bibilili-action-button bibilili-rail-start";
      this.railStartButton.append(UiControl.icon(this.document, RailActionKind.START));
      this.railStartButton.setAttribute("aria-controls", LIST_RAIL_ID);
      this.railStartButton.disabled = true;
      this.railStartButton.addEventListener("click", () => this.scrollRailToStart());
    }

    /** Returns to the first rail window and refreshes its source when enabled. */
    scrollRailToStart() {
      if (!this.isRailOpen || !this.railSource) return;
      this.cancelRailLocate();
      this.renderRailWindow({ resetScroll: true });
      if (this.preferences.features.refreshRailOnStart) return this.refreshCurrentRail();
    }

    /** Updates the Start control's localized label and open-rail availability. */
    renderRailStart(available) {
      if (!this.railStartButton) return;
      UiControl.setLabel(this.railStartButton,
        UiStrings.message(UiMessage.RAIL_START_LABEL, this.language));
      this.railStartButton.disabled = !available;
    }

    /** Creates the selected-source refresh control between Start and Search. */
    createRailRefresh() {
      this.railRefreshButton = this.document.createElement("button");
      this.railRefreshButton.type = "button";
      this.railRefreshButton.className = "bibilili-action-button bibilili-rail-refresh";
      this.railRefreshButton.append(UiControl.icon(this.document, RailActionKind.REFRESH));
      this.railRefreshButton.setAttribute("aria-controls", LIST_RAIL_ID);
      this.railRefreshButton.disabled = true;
      this.railRefreshButton.addEventListener("click", () => this.refreshCurrentRail());
    }

    /** Updates refresh availability and exposes an in-flight source reload. */
    renderRailRefresh() {
      if (!this.railRefreshButton) return;
      const label = UiStrings.message(UiMessage.RAIL_REFRESH_LABEL, this.language);
      UiControl.setLabel(this.railRefreshButton, label);
      this.railRefreshButton.disabled = !this.isRailOpen ||
        !this.selectedSource(this.currentSources) || !this.onRailRefresh ||
        this.isRailRefreshing;
      this.railRefreshButton.setAttribute("aria-busy", String(this.isRailRefreshing));
    }

    /** Reloads the selected source once, preserving the current rail controls. */
    async refreshCurrentRail() {
      const source = this.selectedSource(this.currentSources);
      if (!source || !this.isRailOpen || !this.onRailRefresh || this.isRailRefreshing) return;
      this.isRailRefreshing = true;
      this.pendingSourceMore = null;
      this.renderRailRefresh();
      try {
        await this.onRailRefresh(source);
      } finally {
        this.isRailRefreshing = false;
        this.renderRailRefresh();
      }
    }

    /**
     * Creates the Search control that opens the browse panel after Refresh.
     */
    createRailSearchLauncher() {
      this.railSearchButton = this.document.createElement("button");
      this.railSearchButton.type = "button";
      this.railSearchButton.className = "bibilili-action-button bibilili-rail-search";
      this.railSearchButton.append(UiControl.icon(this.document, RailActionKind.SEARCH));
      this.railSearchButton.setAttribute("aria-haspopup", "dialog");
      this.railSearchButton.setAttribute("aria-expanded", "false");
      this.railSearchButton.setAttribute("aria-controls", BROWSE_PANEL_ID);
      this.railSearchButton.disabled = true;
      this.railSearchButton.addEventListener("click", () => this.openBrowsePanel());
      UiControl.setLabel(this.railSearchButton,
        UiStrings.message(UiMessage.RAIL_SEARCH_LABEL, this.language));
    }

    /**
     * Updates the rail tools and the Search launcher for the selected source.
     *
     * @param {boolean} available Whether a rail is open.
     * @param {VideoListSource | null} source
     */
    renderRailActions(available, source = null) {
      if (!this.railActionGroup) return;
      this.railActionGroup.setAttribute("aria-label",
        UiStrings.message(UiMessage.RAIL_ACTIONS_LABEL, this.language));
      this.renderRailLocate();
      this.renderRailStart(available);
      this.renderRailRefresh();
      // Search stays mounted so it retracts and extends with the other bar tools.
      this.railSearchButton.disabled = !available || !source || source.items.length === 0;
      this.railSearchButton.setAttribute("aria-expanded",
        String(Boolean(this.browsePanel?.isOpen)));
      UiControl.setLabel(this.railSearchButton,
        UiStrings.message(UiMessage.RAIL_SEARCH_LABEL, this.language));
    }

    /**
     * Returns the visible label for one source instance.
     * @param {VideoListSource} source
     * @returns {string}
     */
    sourceDisplayLabel(source) {
      return source.kind === SourceKind.FAVORITES && source.title && !source.isDefaultFolder
        ? UiStrings.message(UiMessage.FAVORITES_SOURCE_LABEL, this.language, [source.title])
        : UiStrings.sourceLabel(source.kind, this.language);
    }

    /**
     * Renders route buttons for discovered source kinds.
     *
     * @param {VideoListSource[]} sources
     * @param {ActivationControl} activationControl
     */
    renderSourceBar(sources, activationControl) {
      const activationButton = activationControl.mountDocked(
        this.sourceBar,
        true,
        this.language
      );
      const availableKinds = new Set();
      let previous = activationButton;

      for (const source of sources) {
        const button = this.sourceButtonFor(source.kind);
        availableKinds.add(source.kind);
        const label = this.sourceDisplayLabel(source);
        LayoutRoot.setStableText(button, label);
        UiControl.setLabel(button, label);
        button.setAttribute(
          "aria-current",
          String(this.selectedSourceKind === source.kind)
        );
        button.setAttribute("aria-controls", LIST_RAIL_ID);

        if (this.selectedSourceKind === source.kind) {
          button.setAttribute("aria-expanded", String(this.isRailOpen));
        } else {
          button.removeAttribute("aria-expanded");
        }

        const reference = previous.nextSibling;
        if (reference !== button) {
          this.sourceBar.insertBefore(button, reference);
        }

        previous = button;
        if (source.kind === SourceKind.FAVORITES && this.favoritesView) {
          button.className = "bibilili-source-button bibilili-favorites-source-button";
          // The stylesheet derives the chevron's selected tint from this adjacency.
          const picker = this.favoritesView.launcher();
          UiControl.place(this.sourceBar, picker, previous);
          previous = picker;
        }
      }
      if (!availableKinds.has(SourceKind.FAVORITES)) {
        this.favoritesView?.panel.close();
        this.favoritesView?.button?.remove();
      }

      UiControl.removeStaleButtons(this.sourceButtons, availableKinds);
      // List tools stay beside the sources they act on; watch actions follow.
      if (this.railActionGroup) {
        UiControl.place(this.sourceBar, this.railActionGroup, previous);
        previous = this.railActionGroup;
      }
      this.renderWatchActionGroup(this.currentActions, previous);
    }

    /**
     * Renders mirrored watch action controls after the provided dock control.
     *
     * @param {WatchAction[]} actions
     * @param {Element} placementAnchor
     * @returns {Element | null}
     */
    renderWatchActionGroup(actions, placementAnchor) {
      if (!this.sourceBar || !this.actionGroup) {
        return null;
      }

      const orderedActions = this.orderedWatchActions(actions);
      const availableKinds = new Set();

      if (orderedActions.length === 0) {
        this.actionGroup.remove();
        UiControl.removeStaleButtons(this.actionButtons, availableKinds);
        this.closeSharePopover();
        this.cachePopupView?.close();
        this.moreWatchGroup.hidden = true;
        return null;
      }

      this.actionGroup.setAttribute(
        "aria-label",
        UiStrings.message(UiMessage.WATCH_ACTIONS_LABEL, this.language)
      );

      const groupReference = placementAnchor.nextSibling;
      if (groupReference !== this.actionGroup) {
        this.sourceBar.insertBefore(this.actionGroup, groupReference);
      }

      let previous = null;
      let morePrevious = null;
      for (const action of orderedActions) {
        const button = this.watchActionButtonFor(action.kind);
        availableKinds.add(action.kind);
        this.updateWatchActionButton(button, action);

        if (this.preferences.pinnedActions[action.kind]) {
          UiControl.place(this.actionGroup, button, previous);
          previous = button;
        } else {
          UiControl.place(this.moreWatchGroup, button, morePrevious);
          morePrevious = button;
        }
      }

      UiControl.removeStaleButtons(this.actionButtons, availableKinds);
      this.syncSharePopover(availableKinds.has(WatchActionKind.SHARE));
      if (!availableKinds.has(WatchActionKind.CACHE)) this.cachePopupView?.close();
      this.actionGroup.hidden = !previous;
      this.moreWatchGroup.hidden = !morePrevious;
      return this.actionGroup;
    }

    /**
     * Orders native and extension-owned watch actions by the closed action set.
     *
     * @param {WatchAction[]} actions
     * @returns {WatchAction[]}
     */
    orderedWatchActions(actions) {
      return WATCH_ACTION_ORDER
        .map((kind) =>
          kind === WatchActionKind.WATCH_LATER
            ? this.currentWatchLaterAction(
                actions.find((action) => action.kind === kind) ?? null
              )
            : kind === WatchActionKind.CACHE
              ? this.currentCacheAction()
              : actions.find((action) => action.kind === kind)
        )
        .filter(Boolean);
    }

    /**
     * Returns the extension-owned cache action for playable watch routes when Local Cache is enabled.
     *
     * @returns {WatchAction | null}
     */
    currentCacheAction() {
      if (!this.preferences?.features?.localCache) return null;
      const target = CacheTarget.fromUrl(window.location.href);
      if (!target) return null;
      return {
        kind: WatchActionKind.CACHE,
        trigger: null,
        visualSource: null,
        countText: null,
        countSelectors: [],
        isActive: false,
        cacheTarget: target
      };
    }

    /**
     * Returns the current-video watch-later action when the archive is addable.
     *
     * @param {WatchAction | null} nativeAction
     * @returns {WatchAction | null}
     */
    currentWatchLaterAction(nativeAction = null) {
      const state = this.currentWatchLaterAddState();

      if (!state) {
        return null;
      }

      if (
        !LayoutRoot.watchActionHasConnectedVisual(nativeAction) &&
        !this.hasWatchLaterVisualSnapshot()
      ) {
        return null;
      }

      return {
        kind: WatchActionKind.WATCH_LATER,
        trigger: nativeAction?.trigger ?? null,
        visualSource: nativeAction?.visualSource ?? null,
        countText: LayoutRoot.watchLaterAccountCountText(
          this.watchLaterAccountCount,
          this.language
        ),
        countSelectors: nativeAction?.countSelectors ?? [],
        nativeCountText: nativeAction?.countText ?? null,
        labelPattern: nativeAction?.labelPattern ?? null,
        isActive: false,
        watchLaterAddKey: state.key,
        watchLaterAddTargetUrl: state.targetUrl
      };
    }

    /**
     * Returns the add target for the current watch URL.
     *
     * @returns {{ key: string, targetUrl: string } | null}
     */
    currentWatchLaterAddState() {
      const targetUrl = LayoutRoot.currentWatchLaterAddTargetUrl();
      if (!targetUrl) {
        return null;
      }

      const identity = AccountSourceStore.watchLaterAddIdentityForUrl(targetUrl);
      if (!identity) {
        return null;
      }

      return {
        key: identity.key,
        targetUrl
      };
    }

    /**
     * Returns a clean current watch URL suitable for account-list mutation.
     *
     * @returns {string | null}
     */
    static currentWatchLaterAddTargetUrl() {
      return BilibiliRoute.shareUrlFor(window.location.href);
    }

    /**
     * Returns the keyed dock button for one watch action.
     *
     * @param {string} kind
     * @returns {HTMLButtonElement}
     */
    watchActionButtonFor(kind) {
      const existing = this.actionButtons.get(kind);
      if (existing) {
        return existing;
      }

      const button = UiControl.button(
        this.document,
        "bibilili-action-button",
        (event) => {
          this.handleWatchActionButtonClick(kind, event);
        }
      );
      button.dataset.watchActionKind = kind;
      button.append(this.watchActionNativeVisualNode());
      button.append(this.watchActionCountNode());
      const label = this.document.createElement("span");
      label.className = "bibilili-action-label";
      button.append(label);
      const loading = LoadingView.create(this.document, {
        className: "bibilili-action-loading bibilili-loading-overlay",
        inline: true
      });
      loading.setAttribute("aria-hidden", "true");
      button.append(loading);
      if (kind === WatchActionKind.SHARE) {
        this.bindShareButtonEvents(button);
      }
      if (kind === WatchActionKind.CACHE) {
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-controls", CACHE_POPUP_ID);
        const badge = this.document.createElement("span");
        badge.className = "bibilili-cache-action-badge";
        badge.setAttribute("aria-hidden", "true");
        badge.append(UiControl.icon(this.document, "check"));
        badge.hidden = true;
        button.append(badge);
      }
      this.actionButtons.set(kind, button);
      return button;
    }

    /**
     * Creates the native visual wrapper used by one watch action button.
     *
     * @returns {HTMLSpanElement}
     */
    watchActionNativeVisualNode() {
      return UiControl.actionVisual(this.document);
    }

    /**
     * Creates the count node used by one watch action button.
     *
     * @returns {HTMLSpanElement}
     */
    watchActionCountNode() {
      const count = this.document.createElement("span");
      count.className = "bibilili-action-count";
      return count;
    }

    /**
     * Updates a watch action button in place.
     *
     * @param {HTMLButtonElement} button
     * @param {WatchAction} action
     */
    updateWatchActionButton(button, action) {
      button.querySelector(".bibilili-action-label").textContent = this.actionLabel(action.kind);
      if (action.kind === WatchActionKind.WATCH_LATER) {
        this.updateCurrentWatchLaterActionButton(button, action);
        return;
      }
      if (action.kind === WatchActionKind.CACHE) {
        this.updateCacheActionButton(button);
        return;
      }

      const visual = button.querySelector(".bibilili-action-native-visual");
      const count = button.querySelector(".bibilili-action-count");

      this.updateActionVisual(visual, action);
      count.textContent = action.countText ?? "";
      count.hidden = !action.countText;
      this.syncWatchActionButtonState(button, action);
    }

    /**
     * Updates the extension-owned cache button's icon and status indicator in place.
     *
     * @param {HTMLButtonElement} button
     */
    updateCacheActionButton(button) {
      const visual = button.querySelector(".bibilili-action-native-visual");
      if (visual && visual.dataset.iconKind !== WatchActionKind.CACHE) {
        visual.replaceChildren(UiControl.icon(this.document, WatchActionKind.CACHE));
        visual.dataset.iconKind = WatchActionKind.CACHE;
      }
      this.syncWatchActionButtonState(button);
    }

    /** Refreshes the mounted cache watch action button from latest controller state. */
    syncCacheActionButton() {
      const button = this.actionButtons.get(WatchActionKind.CACHE);
      if (button) this.syncWatchActionButtonState(button);
    }

    /**
     * Hides stale counts and pressed state from accessibility during navigation.
     * Account mutations retain their independent disabled state after reveal.
     *
     * @param {HTMLButtonElement} button
     * @param {WatchAction | undefined} [action] Freshly discovered action state.
     */
    syncWatchActionButtonState(button, action) {
      const kind = button.dataset.watchActionKind;
      if (kind === WatchActionKind.CACHE) {
        this.syncCacheWatchActionState(button);
        return;
      }
      const key = button.dataset.bibililiWatchLaterAddKey;
      const favorite = kind === WatchActionKind.FAVORITE &&
        this.favoriteActionState?.pageKey === SourceAdapter.currentWatchRouteKey()
        ? this.favoriteActionState : null;
      button.disabled = this.isVideoLoading || (
        kind === WatchActionKind.WATCH_LATER && (!key || this.pendingWatchLaterAddKeys.has(key))
      ) || Boolean(favorite?.pending);
      button.setAttribute("aria-busy", String(Boolean(this.isVideoLoading || favorite?.pending)));
      const count = button.querySelector(".bibilili-action-count");
      UiControl.setLabel(button, UiStrings.watchActionButtonLabel(
        kind,
        this.isVideoLoading ? null : count?.textContent,
        this.language
      ));
      if (!this.isVideoLoading && WATCH_ACTION_STATEFUL_KINDS.has(kind)) {
        const current = action ?? this.currentActions.find((candidate) => candidate.kind === kind);
        button.setAttribute("aria-pressed", String(Boolean(favorite?.confirmed
          ? favorite.saved : current?.isActive || favorite?.saved)));
      } else {
        button.removeAttribute("aria-pressed");
      }
    }

    /**
     * Reflects current-video cache status on the cache button.
     * Active job progress takes precedence over a completed cached entry.
     *
     * @param {HTMLButtonElement} button
     */
    syncCacheWatchActionState(button) {
      const count = button.querySelector(".bibilili-action-count");
      const badge = button.querySelector(".bibilili-cache-action-badge");
      const match = !this.isVideoLoading && this.cacheController
        ? this.cacheController.currentRouteMatch() : null;
      const activeJob = match?.activeJob ?? null;
      const completedEntry = !activeJob ? (match?.completedEntry ?? null) : null;
      let countText = "";
      let stateLabel = null;

      if (activeJob) {
        button.dataset.cacheState = "active";
        const label = CacheController.jobStateLabel(activeJob.state, this.language);
        if (activeJob.state === CacheJobState.DOWNLOADING) {
          const pct = Number.isFinite(activeJob.progress) ? Math.round(activeJob.progress) : 0;
          countText = `${pct}%`;
          stateLabel = `${label} ${pct}%`;
        } else {
          countText = label;
          stateLabel = label;
        }
      } else if (completedEntry) {
        button.dataset.cacheState = "cached";
        stateLabel = completedEntry.actualQuality
          ? UiStrings.message(UiMessage.CACHE_CACHED_SUMMARY, this.language, [completedEntry.actualQuality])
          : UiStrings.message(UiMessage.CACHE_CACHED_LABEL, this.language);
      } else {
        button.dataset.cacheState = "idle";
      }

      if (badge) badge.hidden = !completedEntry;
      if (count) {
        count.textContent = countText;
        count.hidden = !countText;
      }
      button.disabled = this.isVideoLoading;
      button.setAttribute("aria-busy", String(Boolean(this.isVideoLoading)));
      button.setAttribute("aria-expanded", String(Boolean(this.cachePopupView?.isOpen)));
      UiControl.setLabel(button, UiStrings.watchActionButtonLabel(
        WatchActionKind.CACHE,
        this.isVideoLoading ? null : stateLabel,
        this.language
      ));
      button.removeAttribute("aria-pressed");
    }

    /** Returns the visible launcher anchor for the cache popup (button on bar, or More). */
    cacheAnchor() {
      const button = this.actionButtons.get(WatchActionKind.CACHE);
      if (button?.parentElement === this.actionGroup) return button;
      if (this.moreButton?.isConnected && !this.moreButton.hidden) return this.moreButton;
      return button ?? null;
    }

    /** Builds the Local Cache library overlay owned by the layout root. */
    createCachePanel() {
      return new CachePanel(this.document, this.root, {
        controller: this.cacheController,
        copyText: (doc, text, container) => LayoutRoot.copyTextToClipboard(doc, text, container),
        onFocusFallback: () => this.focusBrowseFallback()
      });
    }

    /** Opens the local cache library overlay above the layout root. */
    openCachePanel() {
      if (!this.root || !this.cacheController || !this.preferences?.features?.localCache) return false;
      if (!this.cachePanel) this.cachePanel = this.createCachePanel();
      this.closeExtensionPopups();
      this.browsePanel?.close(false);
      this.cachePanel.open({ anchor: this.cacheAnchor(), language: this.language });
      return true;
    }

    /** Toggles the nonmodal cache popup above its active launcher. */
    toggleCachePopup() {
      if (!this.preferences?.features?.localCache) return;
      const anchor = this.cacheAnchor();
      if (!anchor || !this.cachePopupView) return;
      this.cachePopupView.toggle(anchor);
      this.syncCacheActionButton();
    }

    /**
     * Updates the current-video watch-later button in place.
     *
     * @param {HTMLButtonElement} button
     * @param {WatchAction} action
     */
    updateCurrentWatchLaterActionButton(button, action) {
      const visual = button.querySelector(".bibilili-action-native-visual");
      const count = button.querySelector(".bibilili-action-count");
      const key = action.watchLaterAddKey ?? "";
      const countText = action.countText ?? "";

      button.dataset.bibililiWatchLaterAction = WatchLaterCardAction.ADD;
      button.dataset.bibililiWatchLaterAddKey = key;
      button.dataset.bibililiWatchLaterAddTargetUrl =
        action.watchLaterAddTargetUrl ?? "";

      button.hidden = !this.updateActionVisual(visual, action);
      count.textContent = countText;
      count.hidden = !countText;
      this.syncWatchActionButtonState(button, action);
    }

    /**
     * Renders the native-cloned current-video watch-later visual.
     *
     * @param {Element} visual
     * @param {WatchAction} action
     * @returns {boolean}
     */
    updateCurrentWatchLaterActionVisual(visual, action) {
      visual.replaceChildren();
      visual.removeAttribute("data-bibilili-fallback");

      const fragment = LayoutRoot.watchActionVisualFragment(
        this.document,
        action
      );

      if (fragment) {
        visual.append(fragment);
        this.rememberWatchLaterVisualSnapshot(WatchLaterCardAction.ADD, visual);
        return true;
      }

      if (this.hasWatchLaterVisualSnapshot(WatchLaterCardAction.ADD)) {
        visual.replaceChildren(
          ...this.watchLaterVisualSnapshotNodes(WatchLaterCardAction.ADD)
        );
        return true;
      }

      return false;
    }

    /**
     * Formats the account watch-later count for the dock action.
     *
     * @param {number | null} count
     * @param {string} language
     * @returns {string | null}
     */
    static watchLaterAccountCountText(count, language) {
      return count === null
        ? null
        : AccountSourceAdapter.compactNumber(count, language);
    }

    /**
     * Returns true when one native action can supply cloneable visual nodes.
     *
     * @param {WatchAction | null} action
     * @returns {boolean}
     */
    static watchActionHasConnectedVisual(action) {
      return Boolean(
        action &&
          (action.visualSource?.isConnected || action.trigger?.isConnected)
      );
    }

    /**
     * Returns true when this page session has a cloned watch-later visual.
     *
     * @returns {boolean}
     */
    hasWatchLaterVisualSnapshot(action = WatchLaterCardAction.ADD) {
      return (
        action === WatchLaterCardAction.ADD &&
        this.watchLaterVisualSnapshot.length > 0
      );
    }

    /**
     * Returns true when a card mutation button can render a visual.
     *
     * @param {string} action
     * @returns {boolean}
     */
    hasWatchLaterActionVisual(action) {
      return (
        this.hasWatchLaterVisualSnapshot(action) ||
        action === WatchLaterCardAction.DELETE
      );
    }

    /**
     * Stores cloneable watch-later visual nodes for later lazy reconciles.
     *
     * @param {string} action
     * @param {Element} visual
     */
    rememberWatchLaterVisualSnapshot(action, visual) {
      if (action !== WatchLaterCardAction.ADD) {
        return;
      }

      const key = visual.innerHTML;

      if (key === this.watchLaterVisualSnapshotKey) {
        return;
      }

      this.watchLaterVisualSnapshotKey = key;
      this.watchLaterVisualSnapshot = Array.from(visual.childNodes).map(
        (node) => node.cloneNode(true)
      );
    }

    /**
     * Returns fresh clones of the captured native watch-later visual.
     *
     * @param {string} action
     * @returns {Node[]}
     */
    watchLaterVisualSnapshotNodes(action) {
      return action === WatchLaterCardAction.ADD
        ? this.watchLaterVisualSnapshot.map((node) => node.cloneNode(true))
        : [];
    }

    /**
     * Returns the visual identity for one card mutation action.
     *
     * @param {string} action
     * @returns {string}
     */
    watchLaterActionVisualKey(action) {
      return action === WatchLaterCardAction.DELETE
        ? WATCH_LATER_DELETE_LOCAL_ICON_KEY
        : this.watchLaterVisualSnapshotKey;
    }

    /**
     * Returns fresh visual nodes for one card mutation action.
     *
     * @param {string} action
     * @returns {Node[]}
     */
    watchLaterActionVisualNodes(action) {
      if (action === WatchLaterCardAction.DELETE) {
        return [LayoutRoot.watchLaterDeleteLocalIcon(this.document)];
      }

      return this.watchLaterVisualSnapshotNodes(action);
    }

    /**
     * Builds the extension-owned trash icon used for watch-later deletions.
     *
     * @param {Document} document
     * @returns {SVGSVGElement}
     */
    static watchLaterDeleteLocalIcon(document) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );

      svg.classList.add("bibilili-card-watch-later-delete-icon");
      svg.setAttribute("viewBox", "0 0 16 16");
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.setAttribute("fill", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      path.setAttribute(
        "d",
        "M3 4.6h10M6.25 4.6V3.35h3.5V4.6M4.35 6.15l.45 6.25c.06.78.71 1.4 1.49 1.4h3.42c.78 0 1.43-.62 1.49-1.4l.45-6.25M6.75 7.65v3.8M9.25 7.65v3.8"
      );
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.45");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.append(path);

      return svg;
    }

    /**
     * Updates a mirrored action button with sanitized native visual markup.
     *
     * @param {Element} visual
     * @param {WatchAction} action
     */
    updateActionVisual(visual, action) {
      if (action.kind === WatchActionKind.WATCH_LATER) {
        return this.updateCurrentWatchLaterActionVisual(visual, action);
      }
      visual.replaceChildren();
      visual.removeAttribute("data-bibilili-fallback");

      const fragment = LayoutRoot.watchActionVisualFragment(
        this.document,
        action
      );
      if (fragment) {
        visual.append(fragment);
      } else {
        visual.dataset.bibililiFallback = "true";
        visual.textContent = UiStrings.watchActionLabel(
          action.kind,
          this.language
        );
      }

      if (action.kind === WatchActionKind.SHARE) {
        LayoutRoot.insertWatchActionCopyIcon(this.document, visual);
      }
      return true;
    }

    /**
     * Activates a dock watch action.
     *
     * @param {string} kind
     * @param {MouseEvent} [event] Pointer click count; keyboard activation uses zero.
     */
    handleWatchActionButtonClick(kind, event) {
      if (this.isVideoLoading) return;
      const action = this.currentActions.find(
        (candidate) => candidate.kind === kind
      );

      if (kind === WatchActionKind.SHARE) {
        this.closeSharePopover();
        this.copyCurrentWatchUrl();
        return;
      }

      if (kind === WatchActionKind.WATCH_LATER) {
        this.handleCurrentWatchLaterAddClick();
        return;
      }

      if (kind === WatchActionKind.CACHE) {
        this.toggleCachePopup();
        return;
      }

      if (!action?.trigger?.isConnected) {
        return;
      }

      if (kind === WatchActionKind.FAVORITE && this.onFavoriteAction?.(action, event)) return;
      this.forwardWatchAction(action);
    }

    /**
     * Forwards a watch action through the shared native click and overlay handling.
     * @param {WatchAction} action
     */
    forwardWatchAction(action) {
      this.morePanel?.close(true);
      LayoutRoot.clickNativeTrigger(action.trigger);
      LayoutRoot.liftNativeWatchActionOverlay(action.kind, action.trigger);
      this.onWatchActionForward?.();
    }

    /**
     * Adds the current watch video to the account watch-later list.
     */
    handleCurrentWatchLaterAddClick() {
      const button = this.actionButtons.get(WatchActionKind.WATCH_LATER);
      const state = this.currentWatchLaterAddState();

      if (
        this.isVideoLoading || !state ||
        !this.onWatchLaterAdd ||
        this.pendingWatchLaterAddKeys.has(state.key)
      ) {
        return;
      }

      this.pendingWatchLaterAddKeys.add(state.key);

      if (button?.isConnected) {
        button.disabled = true;
      }

      this.onWatchLaterAdd(state.targetUrl)
        .then(() => {
          this.pendingWatchLaterAddKeys.delete(state.key);
          this.completedWatchLaterAddKeys.add(state.key);
          this.rerenderSourceDock();
        })
        .catch(() => {
          this.pendingWatchLaterAddKeys.delete(state.key);

          if (button?.isConnected) {
            this.syncWatchActionButtonState(button);
          }
        });
    }

    /**
     * Re-renders source controls with current layout state.
     */
    rerenderSourceDock() {
      if (!this.currentActivationControl) {
        return;
      }

      this.renderSourceDock(this.currentSources, this.currentActivationControl);
    }

    /**
     * Activates the native account control from the comment composer avatar.
     *
     * @param {Element} trigger
     */
    static activateNativeAccountControl(trigger) {
      LayoutRoot.clickNativeTrigger(
        LayoutRoot.nativeAccountActivationTarget(trigger)
      );
      LayoutRoot.scheduleNativeOverlayLift(() => {
        LayoutRoot.liftNativeAccountPopover(trigger);
      });
    }

    /**
     * Returns the best click target inside the native account control.
     *
     * @param {Element} trigger
     * @returns {Element}
     */
    static nativeAccountActivationTarget(trigger) {
      const wrap = LayoutRoot.nativeAccountWrap(trigger);
      return (
        DomProbe.queryAll(wrap, "a[href], button, [role='button']").find(
          (element) => !DomProbe.isOwned(element)
        ) ?? trigger
      );
    }

    /**
     * Lifts Bilibili's native account popover above the transformed viewport.
     *
     * @param {Element} trigger
     */
    static liftNativeAccountPopover(trigger) {
      const popover = LayoutRoot.accountPopoverForTrigger(trigger);

      if (popover) {
        LayoutRoot.markNativeOverlay(popover);
      }
    }

    /**
     * Finds the native account popover paired with the header account trigger.
     *
     * @param {Element} trigger
     * @returns {Element | null}
     */
    static accountPopoverForTrigger(trigger) {
      const wrap = LayoutRoot.nativeAccountWrap(trigger);
      const directChild =
        Array.from(wrap.children).find((child) =>
          child.matches(ACCOUNT_POPOVER_SELECTOR)
        ) ?? null;

      if (directChild) {
        return directChild;
      }

      if (wrap.nextElementSibling?.matches(ACCOUNT_POPOVER_SELECTOR)) {
        return wrap.nextElementSibling;
      }

      const document = trigger.ownerDocument;
      return (
        document.querySelector(".right-entry .header-avatar-wrap + .v-popover") ||
        document.querySelector(".right-entry .header-avatar-wrap .v-popover") ||
        document.querySelector(".right-entry .avatar-panel-popover") ||
        document.querySelector(".bili-header .header-avatar-wrap + .v-popover") ||
        document.querySelector(".bili-header .header-avatar-wrap .v-popover") ||
        document.querySelector(".bili-header .avatar-panel-popover") ||
        document.querySelector(".header-avatar-wrap + .v-popover") ||
        document.querySelector(".header-avatar-wrap > .v-popover") ||
        document.querySelector(".header-avatar-wrap .avatar-panel-popover")
      );
    }

    /**
     * Returns the native account wrapper for a header account trigger.
     *
     * @param {Element} trigger
     * @returns {Element}
     */
    static nativeAccountWrap(trigger) {
      return trigger.closest(".header-avatar-wrap, .v-popover-wrap") ?? trigger;
    }

    /**
     * Tests the conservative top-left current-user avatar fallback rectangle.
     *
     * @param {MouseEvent} event
     * @param {Element} element
     * @param {number | null} [bottomOffset]
     * @returns {boolean}
     */
    static isPointInsideCommentAvatarFallback(event, element, bottomOffset = null) {
      const rect = element.getBoundingClientRect();
      const width = Math.min(COMMENT_ACCOUNT_AVATAR_FALLBACK_WIDTH, rect.width);
      const unclampedHeight = Math.min(
        COMMENT_ACCOUNT_AVATAR_FALLBACK_HEIGHT,
        rect.height
      );
      const height =
        bottomOffset === null
          ? unclampedHeight
          : Math.min(unclampedHeight, Math.max(0, bottomOffset));

      return (
        width > 0 &&
        height > 0 &&
        event.clientX >= rect.left &&
        event.clientX < rect.left + width &&
        event.clientY >= rect.top &&
        event.clientY < rect.top + height
      );
    }

    /**
     * Lifts native watch-action overlays above the transformed viewport.
     *
     * @param {string} kind
     * @param {Element} trigger
     */
    static liftNativeWatchActionOverlay(kind, trigger) {
      if (
        kind !== WatchActionKind.COIN &&
        kind !== WatchActionKind.FAVORITE
      ) {
        return;
      }

      const document = trigger.ownerDocument;
      LayoutRoot.scheduleNativeOverlayLift(() => {
        const dialog = LayoutRoot.watchActionDialog(kind, document);

        if (dialog) {
          LayoutRoot.markNativeOverlay(dialog);
        }
      });
    }

    /**
     * Lifts page-owned comment overlays opened from the comment pane.
     *
     * @param {Event} event
     */
    static liftNativeCommentOverlayFromEvent(event) {
      const target = DomProbe.eventElement(event);

      if (!LayoutRoot.isCommentImagePreviewTrigger(target)) {
        return;
      }

      const document = target.ownerDocument;
      LayoutRoot.scheduleNativeOverlayLift(() => {
        for (const overlay of LayoutRoot.commentImagePreviewOverlays(document)) {
          LayoutRoot.markNativeOverlay(overlay);
        }
      });
    }

    /**
     * Returns true when a comment click can open an image preview.
     *
     * @param {Element | null} target
     * @returns {boolean}
     */
    static isCommentImagePreviewTrigger(target) {
      if (!target) {
        return false;
      }

      const image = target.closest("img, picture, [style*='background']");

      if (!image) {
        return false;
      }

      const source = LayoutRoot.commentImagePreviewSource(image);

      return Boolean(
        source && COMMENT_IMAGE_PREVIEW_URL_PATTERN.test(source)
      );
    }

    /**
     * Returns an image source from a possible comment image target.
     *
     * @param {Element} target
     * @returns {string | null}
     */
    static commentImagePreviewSource(target) {
      if (target instanceof HTMLImageElement) {
        return target.currentSrc || target.src || target.getAttribute("src");
      }

      const image = target.querySelector("img");

      if (image instanceof HTMLImageElement) {
        return image.currentSrc || image.src || image.getAttribute("src");
      }

      return window.getComputedStyle(target).backgroundImage;
    }

    /**
     * Finds comment image preview overlays created by Bilibili.
     *
     * @param {Document} document
     * @returns {Element[]}
     */
    static commentImagePreviewOverlays(document) {
      const overlays = [];

      for (const candidate of DomProbe.queryAll(
        document,
        COMMENT_IMAGE_PREVIEW_SELECTOR
      )) {
        if (!LayoutRoot.hasCommentImagePreviewSource(candidate)) {
          continue;
        }

        overlays.push(LayoutRoot.commentImagePreviewOverlay(candidate));
      }

      return DomProbe.unique(overlays);
    }

    /**
     * Returns true when an overlay candidate contains a comment preview image.
     *
     * @param {Element} candidate
     * @returns {boolean}
     */
    static hasCommentImagePreviewSource(candidate) {
      const sources = [
        LayoutRoot.commentImagePreviewSource(candidate),
        ...DomProbe.queryAll(candidate, "img").map((image) =>
          LayoutRoot.commentImagePreviewSource(image)
        )
      ];

      return sources.some((source) =>
        Boolean(source && COMMENT_IMAGE_PREVIEW_URL_PATTERN.test(source))
      );
    }

    /**
     * Returns the root overlay node for a comment image preview candidate.
     *
     * @param {Element} candidate
     * @returns {Element}
     */
    static commentImagePreviewOverlay(candidate) {
      return (
        candidate.closest(
          ".pswp, .bili-dialog-m, .bili-dialog-bomb, [class*='modal'], [class*='Modal']"
        ) ?? candidate
      );
    }

    /**
     * Runs a native-overlay lift after common Bilibili popover settle points.
     *
     * @param {() => void} lift
     */
    static scheduleNativeOverlayLift(lift) {
      for (const delay of NATIVE_OVERLAY_SETTLE_DELAYS_MS) {
        window.setTimeout(lift, delay);
      }
    }

    /**
     * Finds a native dialog opened by a mirrored watch action.
     *
     * @param {string} kind
     * @param {Document} document
     * @returns {Element | null}
     */
    static watchActionDialog(kind, document) {
      if (kind === WatchActionKind.COIN) {
        return LayoutRoot.coinDialog(document);
      }

      if (kind === WatchActionKind.FAVORITE) {
        return LayoutRoot.favoriteDialog(document);
      }

      return null;
    }

    /**
     * Finds Bilibili's coin dialog after the coin action opens it.
     *
     * Note: Bilibili renders the coin view as a global `bili-dialog-m` overlay
     * on watch pages and as `coin-dialog-mask` in adjacent page variants.
     *
     * @param {Document} document
     * @returns {Element | null}
     */
    static coinDialog(document) {
      const content = document.querySelector(COIN_DIALOG_CONTENT_SELECTOR);

      return content ? LayoutRoot.watchActionDialogRoot(content) : null;
    }

    /**
     * Finds Bilibili's favorite-folder dialog after the favorite action opens it.
     *
     * Note: Bilibili renders the favorite dialog as a global `bili-dialog-m`
     * overlay whose body uses collection-specific classes.
     *
     * @param {Document} document
     * @returns {Element | null}
     */
    static favoriteDialog(document) {
      const content = document.querySelector(FAVORITE_DIALOG_CONTENT_SELECTOR);

      return content ? LayoutRoot.watchActionDialogRoot(content) : null;
    }

    /**
     * Returns the stackable root for a native watch-action dialog.
     *
     * @param {Element} content
     * @returns {Element}
     */
    static watchActionDialogRoot(content) {
      return content.closest(WATCH_ACTION_DIALOG_ROOT_SELECTOR) ?? content;
    }

    /**
     * Marks a native overlay so it can paint over the transformed viewport.
     *
     * @param {Element} element
     */
    static markNativeOverlay(element) {
      element.setAttribute(NATIVE_OVERLAY_ATTR, "true");

      if (window.getComputedStyle(element).position === "static") {
        element.setAttribute(NATIVE_OVERLAY_POSITION_ATTR, "true");
      } else {
        element.removeAttribute(NATIVE_OVERLAY_POSITION_ATTR);
      }
    }

    /**
     * Removes overlay lift markers from page-owned overlay nodes.
     *
     * @param {Document} document
     */
    static clearNativeOverlayLift(document) {
      for (const element of DomProbe.queryAll(
        document,
        `[${NATIVE_OVERLAY_ATTR}]`
      )) {
        element.removeAttribute(NATIVE_OVERLAY_ATTR);
        element.removeAttribute(NATIVE_OVERLAY_POSITION_ATTR);
      }
    }

    /**
     * Copies the clean current watch URL, optionally starting at `timeSeconds`.
     *
     * @param {number | null} [timeSeconds]
     * @param {HTMLElement} [container]
     */
    copyCurrentWatchUrl(timeSeconds = null, container = this.root ?? this.document.body) {
      let shareUrl = BilibiliRoute.shareUrlFor(window.location.href, undefined, timeSeconds);
      if (!shareUrl) {
        try {
          const url = new URL(window.location.href);
          if (Number.isFinite(timeSeconds) && timeSeconds >= 0) {
            url.searchParams.set("t", String(Math.floor(timeSeconds)));
          }
          shareUrl = url.href;
        } catch (_error) {
          shareUrl = window.location.href;
        }
      }
      LayoutRoot.copyTextToClipboard(this.document, shareUrl, container).catch(() => undefined);
    }

    /** Attaches hover and keyboard triggers for the timestamped share popover. */
    bindShareButtonEvents(button) {
      button.setAttribute("aria-controls", SHARE_POPOVER_ID);
      button.setAttribute("aria-expanded", "false");
      button.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") this.openSharePopover(button);
      });
      button.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "touch") this.scheduleSharePopoverClose();
      });
      button.addEventListener("focus", () => {
        if (!this.sharePanel?.restoringFocus && button.matches?.(":focus-visible")) {
          this.openSharePopover(button);
        }
      });
      button.addEventListener("blur", (event) => {
        if (!this.sharePanel?.root?.contains(event.relatedTarget)) this.scheduleSharePopoverClose();
      });
      button.addEventListener("keydown", (event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          this.openSharePopover(button, { focus: true });
        }
      });
    }

    /** Creates the share hover popover once; its button survives reopenings. */
    ensureSharePopover() {
      if (this.sharePanel) return;
      this.sharePanel = new PopupPanel(this.document, "bibilili-share-popup");
      this.sharePanel.onClose = () => {
        this.clearShareCloseTimer();
        this.setShareMedia(null);
        this.shareTimestampSeconds = null;
      };
      this.sharePanel.ensure();
      const root = this.sharePanel.root;
      root.id = SHARE_POPOVER_ID;
      root.addEventListener("pointerenter", () => this.clearShareCloseTimer());
      root.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "touch") this.scheduleSharePopoverClose();
      });
      root.addEventListener("focusout", (event) => {
        if (!root.contains(event.relatedTarget) && event.relatedTarget !== this.sharePanel.anchor) {
          this.scheduleSharePopoverClose();
        }
      });
      this.shareTimestampButton = UiControl.button(
        this.document,
        "bibilili-action-button bibilili-share-timestamp-button",
        (event) => {
          if (this.isVideoLoading) return;
          const seconds = this.shareTimestampSeconds ?? this.currentPlaybackSeconds();
          if (seconds !== null) this.copyCurrentWatchUrl(seconds, root);
          const fromKeyboard = event?.detail === 0;
          this.closeSharePopover(fromKeyboard);
          this.morePanel?.close(fromKeyboard);
        }
      );
      this.shareTimestampLabel = this.document.createElement("span");
      this.shareTimestampButton.append(UiControl.icon(this.document, "clock"), this.shareTimestampLabel);
      root.append(this.shareTimestampButton);
    }

    /** Opens or updates the timestamped share popover for the share button. */
    openSharePopover(button, { focus = false } = {}) {
      if (this.isVideoLoading || button.disabled || !button.isConnected) return;
      const media = this.playerNode?.querySelector(PLAYER_MEDIA_SELECTOR) ?? null;
      const seconds = this.currentPlaybackSeconds(media);
      if (seconds === null) return;
      this.clearShareCloseTimer();
      this.ensureSharePopover();
      this.shareTimestampSeconds = seconds;
      this.setShareMedia(media);
      this.renderSharePopover(button);
      if (!this.sharePanel.isOpen) {
        this.sharePanel.open(button, { focus });
      } else {
        this.sharePanel.anchor = button;
        this.sharePanel.position();
        if (focus) this.shareTimestampButton.focus();
      }
    }

    /** Updates the share popover placement, text, and accessible labels. */
    renderSharePopover(button = this.actionButtons.get(WatchActionKind.SHARE)) {
      if (!this.sharePanel?.root || this.shareTimestampSeconds === null) return;
      const inMore = Boolean(button && this.morePanel?.root?.contains(button));
      this.sharePanel.centerAnchor = !inMore;
      this.sharePanel.sideAnchor = inMore ? this.morePanel.root : null;
      const text = UiStrings.message(
        UiMessage.WATCH_ACTION_COPY_TIMESTAMP_LABEL,
        this.language,
        [LayoutRoot.formatPlaybackTime(this.shareTimestampSeconds)]
      );
      LayoutRoot.setStableText(this.shareTimestampLabel, text);
      UiControl.setLabel(this.shareTimestampButton, text);
      this.sharePanel.root.setAttribute(
        "aria-label",
        UiStrings.watchActionLabel(WatchActionKind.SHARE, this.language)
      );
    }

    /** Reconciles an open share popover after playback, language, or bar updates. */
    syncSharePopover(hasShare = true) {
      if (!this.sharePanel?.isOpen) return;
      const share = this.actionButtons.get(WatchActionKind.SHARE);
      const inClosedMore = Boolean(share && this.morePanel?.root?.contains(share) && !this.morePanel.isOpen);
      const seconds = this.currentPlaybackSeconds();
      if (!hasShare || !share?.isConnected || share.disabled || inClosedMore || seconds === null) {
        this.closeSharePopover();
        return;
      }
      this.shareTimestampSeconds = seconds;
      this.renderSharePopover(share);
      this.sharePanel.position();
    }

    /** Schedules hover dismissal after leaving the share button or popover. */
    scheduleSharePopoverClose() {
      if (!this.sharePanel?.isOpen) return;
      this.clearShareCloseTimer();
      this.shareCloseTimer = window.setTimeout(() => {
        this.shareCloseTimer = null;
        this.closeSharePopover();
      }, SHARE_POPOVER_CLOSE_DELAY_MS);
    }

    /** Cancels any pending hover dismissal timer. */
    clearShareCloseTimer() {
      if (this.shareCloseTimer === null) return;
      window.clearTimeout(this.shareCloseTimer);
      this.shareCloseTimer = null;
    }

    /** Closes the share popover and releases its pending timer and media listener. */
    closeSharePopover(restoreFocus = false) {
      this.clearShareCloseTimer();
      this.sharePanel?.close(restoreFocus);
    }

    /** Attaches or detaches live playback listeners for the open share popover. */
    setShareMedia(media) {
      if (this.shareMedia === media) return;
      for (const type of ["timeupdate", "seeked"]) {
        this.shareMedia?.removeEventListener(type, this.shareTimeUpdateHandler);
        media?.addEventListener(type, this.shareTimeUpdateHandler);
      }
      this.shareMedia = media;
    }

    /** Returns the current player position in whole seconds when exposed. */
    currentPlaybackSeconds(media = this.playerNode?.querySelector(PLAYER_MEDIA_SELECTOR)) {
      const time = media?.currentTime;
      return Number.isFinite(time) && time >= 0 ? Math.floor(time) : null;
    }

    /** Formats a whole-second playback offset as `MM:SS` or `H:MM:SS`. */
    static formatPlaybackTime(totalSeconds) {
      const pad = (value) => String(value).padStart(2, "0");
      const hours = Math.floor(totalSeconds / 3600);
      const mmss = `${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
      return hours > 0 ? `${hours}:${mmss}` : mmss;
    }

    /**
     * Dispatches native click behavior from the page-owned trigger.
     *
     * @param {Element} trigger
     */
    static clickNativeTrigger(trigger) {
      if (typeof trigger.click === "function") {
        trigger.click();
        return;
      }

      trigger.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );
    }

    /**
     * Copies text with the clipboard API or a textarea fallback.
     *
     * @param {Document} document
     * @param {string} text
     * @param {HTMLElement} [container] Keeps fallback edits inside the initiating surface.
     * @returns {Promise<void>}
     */
    static async copyTextToClipboard(document, text, container = document.body) {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          return;
        } catch (_error) {
          // Fall through to the legacy copy path for browsers that expose but
          // reject the async clipboard API in content scripts.
        }
      }

      LayoutRoot.copyTextWithTextarea(document, text, container);
    }

    /**
     * Copies text through a temporary document selection.
     *
     * @param {Document} document
     * @param {string} text
     * @param {HTMLElement} [container]
     */
    static copyTextWithTextarea(document, text, container = document.body) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "true");
      textarea.style.position = "fixed";
      textarea.style.inset = "0 auto auto 0";
      textarea.style.width = "1px";
      textarea.style.height = "1px";
      textarea.style.opacity = "0";
      const focused = document.activeElement;
      container.append(textarea);
      try {
        textarea.select();
        textarea.setSelectionRange(0, text.length);
        if (typeof document.execCommand !== "function" || !document.execCommand("copy")) {
          throw new Error("Copy command failed");
        }
      } finally {
        textarea.remove();
        if (focused?.isConnected) focused.focus({ preventScroll: true });
      }
    }

    /**
     * Creates the copy icon shown by the dock share action on hover.
     *
     * @param {Document} document
     * @returns {SVGSVGElement}
     */
    static watchActionCopyIcon(document) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.classList.add("bibilili-action-copy-icon");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      LayoutRoot.appendWatchActionCopyPaths(document, svg);
      return svg;
    }

    /**
     * Installs the copy mark inside the cloned native share icon when possible.
     *
     * @param {Document} document
     * @param {Element} visual
     */
    static insertWatchActionCopyIcon(document, visual) {
      const nativeIcon = visual.querySelector(
        "[data-bibilili-action-icon-clone='true']"
      );
      const nativeSvg = LayoutRoot.watchActionSvgIconTarget(nativeIcon);

      if (nativeSvg) {
        LayoutRoot.installWatchActionCopyMark(document, nativeSvg);
        return;
      }

      const icon = LayoutRoot.watchActionCopyIcon(document);

      if (nativeIcon?.parentNode) {
        nativeIcon.setAttribute(
          "data-bibilili-action-fallback-icon-clone",
          "true"
        );
        nativeIcon.parentNode.insertBefore(icon, nativeIcon.nextSibling);
        return;
      }

      visual.prepend(icon);
    }

    /**
     * Returns the SVG element that should own the share hover copy mark.
     *
     * @param {Element | null} nativeIcon
     * @returns {SVGElement | null}
     */
    static watchActionSvgIconTarget(nativeIcon) {
      if (!nativeIcon) {
        return null;
      }

      if (nativeIcon.matches("svg")) {
        return nativeIcon;
      }

      return nativeIcon.querySelector("svg");
    }

    /**
     * Adds a hidden copy mark to the native-cloned share SVG.
     *
     * @param {Document} document
     * @param {SVGElement} svg
     */
    static installWatchActionCopyMark(document, svg) {
      for (const child of Array.from(svg.children)) {
        child.setAttribute("data-bibilili-action-native-icon-part", "true");
      }

      const mark = document.createElementNS(SVG_NS, "g");
      const transform = LayoutRoot.watchActionCopyMarkTransform(svg);

      if (transform) {
        mark.setAttribute("transform", transform);
      }

      mark.classList.add("bibilili-action-copy-mark");
      LayoutRoot.appendWatchActionCopyPaths(document, mark);
      svg.append(mark);
    }

    /**
     * Returns a transform that fits the 24-unit copy mark to a native SVG.
     *
     * @param {SVGElement} svg
     * @returns {string | null}
     */
    static watchActionCopyMarkTransform(svg) {
      const viewBox = svg.viewBox?.baseVal;

      if (!viewBox?.width || !viewBox.height) {
        return null;
      }

      const scale = Math.min(viewBox.width, viewBox.height) / 24;
      const x = viewBox.x + (viewBox.width - 24 * scale) / 2;
      const y = viewBox.y + (viewBox.height - 24 * scale) / 2;

      if (
        Math.abs(scale - 1) < 0.001 &&
        Math.abs(x) < 0.001 &&
        Math.abs(y) < 0.001
      ) {
        return null;
      }

      return `translate(${LayoutRoot.svgNumber(x)} ${LayoutRoot.svgNumber(
        y
      )}) scale(${LayoutRoot.svgNumber(scale)})`;
    }

    /**
     * Formats a small SVG transform number.
     *
     * @param {number} value
     * @returns {string}
     */
    static svgNumber(value) {
      return Number(value.toFixed(4)).toString();
    }

    /**
     * Appends copy-symbol paths to an SVG container.
     *
     * @param {Document} document
     * @param {SVGElement} container
     */
    static appendWatchActionCopyPaths(document, container) {
      for (const pathData of [
        "M8 8.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-8Z",
        "M5 15.5V6.5a2 2 0 0 1 2-2h8"
      ]) {
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", pathData);
        container.append(path);
      }
    }

    /**
     * Builds a sanitized clone of native action visuals.
     *
     * @param {Document} document
     * @param {WatchAction} action
     * @returns {DocumentFragment | null}
     */
    static watchActionVisualFragment(document, action) {
      const source = action.visualSource?.isConnected
        ? action.visualSource
        : action.trigger;
      const fragment = document.createDocumentFragment();

      if (!source?.isConnected) {
        return null;
      }

      for (const child of source.childNodes) {
        const clone = LayoutRoot.safeWatchActionVisualClone(
          document,
          child,
          action
        );

        if (clone && LayoutRoot.hasWatchActionVisualContent(clone)) {
          fragment.append(clone);
        }
      }

      if (!fragment.hasChildNodes()) {
        const text =
          action.kind === WatchActionKind.WATCH_LATER
            ? ""
            : DomProbe.compactText(source);

        if (text) {
          fragment.append(document.createTextNode(text));
        }
      }

      return LayoutRoot.hasRequiredWatchActionVisualContent(fragment, action)
        ? fragment
        : null;
    }

    /**
     * Clones one native visual node while removing interactive behavior.
     *
     * @param {Document} document
     * @param {Node} node
     * @param {WatchAction} action
     * @returns {Node | null}
     */
    static safeWatchActionVisualClone(document, node, action) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent ?? "").trim();

        if (!text || LayoutRoot.shouldDropWatchActionVisualText(text, action)) {
          return null;
        }

        return document.createTextNode(node.textContent);
      }

      if (!(node instanceof Element)) {
        return null;
      }

      if (LayoutRoot.isWatchActionTextOnlySource(node, action)) {
        return null;
      }

      const clone = LayoutRoot.createWatchActionVisualElement(document, node);

      for (const attribute of Array.from(node.attributes)) {
        if (!LayoutRoot.shouldCopyWatchActionVisualAttribute(attribute)) {
          continue;
        }

        clone.setAttribute(attribute.name, attribute.value);
      }

      if (LayoutRoot.isWatchActionCountSource(node, action)) {
        clone.dataset.bibililiActionCountClone = "true";
      }

      if (LayoutRoot.isWatchActionIconSource(node)) {
        clone.dataset.bibililiActionIconClone = "true";
      }

      for (const child of node.childNodes) {
        const childClone = LayoutRoot.safeWatchActionVisualClone(
          document,
          child,
          action
        );

        if (childClone) {
          clone.append(childClone);
        }
      }

      return clone;
    }

    /**
     * Creates a non-interactive element for a native visual clone.
     *
     * @param {Document} document
     * @param {Element} source
     * @returns {Element}
     */
    static createWatchActionVisualElement(document, source) {
      if (WATCH_ACTION_CLONE_INTERACTIVE_TAGS.has(source.localName)) {
        return document.createElement("span");
      }

      if (
        source.namespaceURI &&
        source.namespaceURI !== document.documentElement.namespaceURI
      ) {
        return document.createElementNS(source.namespaceURI, source.localName);
      }

      return document.createElement(source.localName);
    }

    /**
     * Returns true when a native visual attribute is safe for a clone.
     *
     * @param {Attr} attribute
     * @returns {boolean}
     */
    static shouldCopyWatchActionVisualAttribute(attribute) {
      const name = attribute.name.toLowerCase();

      return (
        !name.startsWith("on") &&
        !WATCH_ACTION_CLONE_REMOVED_ATTRIBUTES.has(name) &&
        name !== "contenteditable" &&
        name !== "xlink:href"
      );
    }

    /**
     * Returns true when a cloned node can produce visible action content.
     *
     * @param {Node} node
     * @returns {boolean}
     */
    static hasWatchActionVisualContent(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        return Boolean((node.textContent ?? "").trim());
      }

      if (node instanceof Element) {
        return (
          node.matches("svg, path, use, img, picture, canvas") ||
          Boolean(node.querySelector("svg, path, use, img, picture, canvas")) ||
          Boolean(DomProbe.compactText(node))
        );
      }

      return Array.from(node.childNodes).some((child) =>
        LayoutRoot.hasWatchActionVisualContent(child)
      );
    }

    /**
     * Returns true when a cloned visual has the content required for an action.
     *
     * @param {Node} node
     * @param {WatchAction} action
     * @returns {boolean}
     */
    static hasRequiredWatchActionVisualContent(node, action) {
      return action.kind === WatchActionKind.WATCH_LATER
        ? LayoutRoot.hasWatchActionIconContent(node)
        : LayoutRoot.hasWatchActionVisualContent(node);
    }

    /**
     * Returns true when a clone contains icon-like visual content.
     *
     * @param {Node} node
     * @returns {boolean}
     */
    static hasWatchActionIconContent(node) {
      if (node instanceof Element) {
        return (
          node.matches("svg, path, use, img, picture, canvas") ||
          Boolean(node.querySelector("svg, path, use, img, picture, canvas")) ||
          Boolean(
            node.querySelector("[data-bibilili-action-icon-clone='true']")
          )
        );
      }

      return Array.from(node.childNodes ?? []).some((child) =>
        LayoutRoot.hasWatchActionIconContent(child)
      );
    }

    /**
     * Returns true when a native node is the action count visual.
     *
     * @param {Element} source
     * @param {WatchAction} action
     * @returns {boolean}
     */
    static isWatchActionCountSource(source, action) {
      const countTexts = LayoutRoot.watchActionCountTexts(action);

      if (countTexts.size === 0) {
        return false;
      }

      const text = DomProbe.compactText(source);

      if (!countTexts.has(text)) {
        return false;
      }

      return action.countSelectors.some((selector) => source.matches(selector));
    }

    /**
     * Returns count strings that should stay outside cloned native visuals.
     *
     * @param {WatchAction} action
     * @returns {Set<string>}
     */
    static watchActionCountTexts(action) {
      return new Set(
        [action.countText, action.nativeCountText].filter(
          (text) => typeof text === "string" && text
        )
      );
    }

    /**
     * Returns true when native text is a count or unwanted watch-later label.
     *
     * @param {string} text
     * @param {WatchAction} action
     * @returns {boolean}
     */
    static shouldDropWatchActionVisualText(text, action) {
      if (LayoutRoot.watchActionCountTexts(action).has(text)) {
        return true;
      }

      if (action.kind !== WatchActionKind.WATCH_LATER) {
        return false;
      }

      return LayoutRoot.watchActionLabelPatternMatches(text, action);
    }

    /**
     * Returns true when text matches the action's native label pattern.
     *
     * @param {string} text
     * @param {WatchAction} action
     * @returns {boolean}
     */
    static watchActionLabelPatternMatches(text, action) {
      const pattern = action.labelPattern;

      if (!(pattern instanceof RegExp)) {
        return false;
      }

      return new RegExp(pattern.source, pattern.flags.replace("g", "")).test(
        text
      );
    }

    /**
     * Returns true when a native node carries only removable action text.
     *
     * @param {Element} source
     * @param {WatchAction} action
     * @returns {boolean}
     */
    static isWatchActionTextOnlySource(source, action) {
      const text = DomProbe.compactText(source);

      return (
        text &&
        LayoutRoot.shouldDropWatchActionVisualText(text, action) &&
        !source.matches("svg, img, picture, canvas") &&
        !source.querySelector("svg, img, picture, canvas")
      );
    }

    /**
     * Returns true when a native node is the action icon visual.
     *
     * @param {Element} source
     * @returns {boolean}
     */
    static isWatchActionIconSource(source) {
      const className = source.getAttribute("class") ?? "";
      const text = DomProbe.compactText(source);

      return (
        source.matches("svg, img, picture, canvas") ||
        /(?:^|[-_\s])icon(?:[-_\s]|$)/iu.test(className) ||
        (!text && Boolean(source.querySelector("svg, img, picture, canvas")))
      );
    }

    /**
     * Returns the keyed source button for a source kind.
     *
     * @param {string} kind
     * @returns {HTMLButtonElement}
     */
    sourceButtonFor(kind) {
      const existing = this.sourceButtons.get(kind);
      if (existing) {
        return existing;
      }

      const button = UiControl.button(
        this.document,
        "bibilili-source-button",
        () => {
          this.handleSourceButtonClick(kind);
        }
      );
      button.dataset.sourceKind = kind;
      this.sourceButtons.set(kind, button);
      return button;
    }

    /**
     * Routes to a source or opens/closes the rail for the current route.
     *
     * @param {string} kind
     */
    handleSourceButtonClick(kind) {
      this.hasUserInteractedWithSources = true;
      this.isDefaultSourceRoute = false;
      this.pendingSourceRouteHint = null;
      this.pendingSourceRouteOpenState = null;

      if (!this.currentActivationControl) {
        return;
      }

      if (!this.currentSources.some((source) => source.kind === kind)) {
        return;
      }

      const source = this.currentSources.find((candidate) => candidate.kind === kind);
      if (kind === SourceKind.FAVORITES && !source.folderId && this.favoritesView) {
        this.favoritesView.open();
        return;
      }
      this.favoritesView?.panel.close();
      if (this.selectedSourceKind === kind) {
        this.isRailOpen = !this.isRailOpen;
      } else {
        this.routeSource(kind);
      }

      this.renderSourceDock(this.currentSources, this.currentActivationControl);
      this.emitSourceRouteChange();
    }

    /**
     * Emits the selected source route state when one is available.
     */
    emitSourceRouteChange() {
      if (!this.selectedSourceKind || !this.onSourceRouteChange) {
        return;
      }

      this.onSourceRouteChange({
        sourceKind: this.selectedSourceKind,
        ...(this.selectedSourceKind === SourceKind.FAVORITES && this.selectedSource(this.currentSources)?.folderId
          ? { folderId: this.selectedSource(this.currentSources).folderId } : {}),
        isRailOpen: this.isRailOpen
      });
    }

    /**
     * Observes viewport changes and protects cards during pointer activation.
     */
    observeRailWindow() {
      const schedule = () => this.scheduleRailRender();
      this.rail.addEventListener("scroll", () => this.handleRailScroll(), { passive: true });
      this.rail.addEventListener("wheel", (event) => {
        this.handleRailWheel(event);
      }, { passive: false });
      this.rail.addEventListener("focusin", schedule);
      this.rail.addEventListener("focusout", schedule);
      this.rail.addEventListener("keydown", (event) => {
        this.handleRailKeydown(event);
      });
      this.rail.addEventListener("pointerdown", (event) => {
        this.railPointerCard = event.target.closest?.(".bibilili-video-card") ?? null;
      });
      this.railPointerEndHandler = () => {
        if (this.railPointerCard) {
          this.railPointerCard = null;
          this.scheduleRailRender();
        }
      };
      this.document.addEventListener("pointerup", this.railPointerEndHandler, true);
      this.document.addEventListener("pointercancel", this.railPointerEndHandler, true);
      this.railResizeObserver = new ResizeObserver(() => {
        this.handleRailResize();
      });
      this.railResizeObserver.observe(this.rail);
    }

    /**
     * Ignores height-only rail resizes so the dock slide does not rebuild the
     * card window on every animation frame.
     */
    handleRailResize() {
      if (!this.rail) {
        return;
      }
      const width = this.rail.clientWidth;
      if (width === this.railResizeWidth) {
        return;
      }
      this.railResizeWidth = width;
      this.scheduleRailRender();
    }

    /**
     * Releases Locate for native scrolling, including touch and scrollbar input.
     * Owned writes retain their clamped position. Geometry changes schedule a new
     * center instead of treating browser scroll clamping as user input.
     */
    handleRailScroll() {
      const position = this.railLocatedPosition;
      if (position && this.rail.clientWidth === position.width &&
          this.rail.scrollWidth === position.scrollWidth &&
          this.rail.scrollLeft !== position.left) {
        this.cancelRailLocate();
      }
      this.scheduleRailRender();
    }

    /**
     * Maps unmodified vertical wheel input to the rail's horizontal scroll surface.
     *
     * @param {WheelEvent} event
     */
    handleRailWheel(event) {
      if (!event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey &&
          (event.deltaX !== 0 || event.deltaY !== 0)) {
        this.cancelRailLocate();
      }
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey ||
          event.metaKey || event.altKey || event.shiftKey || event.deltaX !== 0 ||
          event.deltaY === 0) {
        return;
      }
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? RAIL_WHEEL_LINE_PX
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? this.rail.clientWidth : 1;
      const previous = this.rail.scrollLeft;
      this.rail.scrollLeft += event.deltaY * unit;
      if (this.rail.scrollLeft !== previous) {
        event.preventDefault();
      }
    }

    /**
     * Coalesces scrolling and preview updates without rediscovering page DOM.
     */
    scheduleRailRender() {
      if (this.railRenderFrame !== null || !this.railSource || !this.rail?.isConnected) {
        return;
      }
      this.railRenderFrame = requestAnimationFrame(() => {
        this.railRenderFrame = null;
        this.renderRailWindow();
      });
    }

    /**
     * Keeps the rendered cards mounted for the dock's closing slide, then
     * clears them. Window state is already released when this schedules.
     */
    scheduleRailContentRelease() {
      if (this.railContentReleaseTimer !== null) {
        return;
      }
      this.railContentReleaseTimer = window.setTimeout(() => {
        this.railContentReleaseTimer = null;
        if (this.isRailOpen || !this.rail?.isConnected) {
          return;
        }
        this.rail.replaceChildren();
      }, RAIL_SLIDE_MS);
    }

    /** Cancels a pending release when the rail reopens mid-slide. */
    cancelRailContentRelease() {
      if (this.railContentReleaseTimer === null) {
        return;
      }
      window.clearTimeout(this.railContentReleaseTimer);
      this.railContentReleaseTimer = null;
    }

    /**
     * Releases viewport observers and pending demand when layout ownership ends.
     */
    stopRailWindow() {
      this.cancelRailLocate();
      if (this.railRenderFrame !== null) {
        cancelAnimationFrame(this.railRenderFrame);
        this.railRenderFrame = null;
      }
      this.cancelRailContentRelease();
      this.railResizeObserver?.disconnect();
      this.railResizeObserver = null;
      this.document.removeEventListener("pointerup", this.railPointerEndHandler, true);
      this.document.removeEventListener("pointercancel", this.railPointerEndHandler, true);
      this.railPointerEndHandler = null;
      this.railPointerCard = null;
      this.railSource = null;
      this.railAutoLoadKey = null;
      this.railAutoLoadStalledKey = null;
      this.railEntries = [];
      this.railLocateIndex = -1;
      this.renderRailLocate();
      this.railEntryIndexes.clear();
      this.railStride = 0;
      this.renderedSourceKey = null;
      this.videoPreviews.setDemand([]);
    }

    /**
     * Records the selected source and positions its window for reconciliation.
     *
     * @param {VideoListSource} source
     * @param {boolean} resetScroll
     */
    renderRail(source, resetScroll) {
      if (resetScroll) {
        this.pendingSourceMore = null;
      }

      const sourceKey = LayoutRoot.sourceKey(source);
      if (resetScroll && this.railAutoLoadKey !== sourceKey) {
        this.railAutoLoadKey = null;
      }
      if (resetScroll && this.railAutoLoadStalledKey !== sourceKey) {
        this.railAutoLoadStalledKey = null;
      }
      const moreInteraction = this.pendingSourceMore?.key === sourceKey
        ? this.pendingSourceMore
        : null;
      const { title } = this.ensureRailSourceGroup(source, resetScroll);
      title.textContent = source.title ?? UiStrings.sourceLabel(source.kind, this.language);
      this.renderFavoriteRailState(source, title);
      const watchRouteKey = SourceAdapter.currentWatchRouteKey();
      const locateKey = watchRouteKey ? `route:${watchRouteKey}` : null;
      const currentMatchKey = LayoutRoot.sourceHighlightsCurrentCard(source.kind)
        ? SourceAdapter.matchKeyForUrl(source.kind, window.location.href)
        : null;
      const keyCounts = new Map();
      this.railSource = source;
      this.railEntryIndexes.clear();
      this.railLocateIndex = -1;
      this.railEntries = source.items.map((item, index) => {
        const key = this.videoCardRenderKey(item, keyCounts);
        const itemMatchKey = currentMatchKey
          ? SourceAdapter.matchKeyForUrl(source.kind, item.targetUrl)
          : null;
        const isCurrent = Boolean(this.currentRailItemMatchReason(
          source.kind,
          item,
          currentMatchKey,
          itemMatchKey
        ));
        if (this.railLocateIndex === -1 && (isCurrent || key === locateKey)) {
          this.railLocateIndex = index;
        }
        this.railEntryIndexes.set(key, index);
        return { item, key, isCurrent };
      });
      this.renderRailLocate();

      let focusIndex = -1;
      if (moreInteraction && source.pagination?.status !== AccountSourceStatus.LOADING) {
        if (
          moreInteraction.keyboard &&
          this.document.activeElement === moreInteraction.button
        ) {
          focusIndex = this.railEntries.findIndex(
            (entry) => !moreInteraction.cardKeys.has(entry.key)
          );
          if (focusIndex === -1 && !source.pagination?.hasMore) {
            focusIndex = this.railEntries.length - 1;
          }
        }
        this.pendingSourceMore = null;
      }

      const saved = source.kind === SourceKind.FAVORITES
        ? this.favoriteRailPositions.get(source.folderId) : undefined;
      this.renderRailWindow({ resetScroll, focusIndex,
        restoredScrollLeft: resetScroll ? saved : undefined });
    }

    /** @param {VideoListSource | null} source @returns {string | null} Stable source instance. */
    static sourceKey(source) {
      if (!source) return null;
      return source.kind === SourceKind.FAVORITES && source.folderId
        ? `${source.kind}:${source.folderId}` : source.kind;
    }

    /** Keeps the horizontal position of each visited folder during the layout session. */
    rememberFavoriteRailPosition() {
      if (this.railSource?.kind === SourceKind.FAVORITES && this.railSource.folderId && this.rail) {
        this.favoriteRailPositions.set(this.railSource.folderId, this.rail.scrollLeft);
      }
    }

    /** Presents folder loading, empty, and recovery states inside the existing rail. */
    renderFavoriteRailState(source, title) {
      if (source.kind !== SourceKind.FAVORITES) return;
      const group = title.parentElement;
      let state = group.querySelector(".bibilili-favorite-rail-state");
      if (!state) {
        state = this.document.createElement("div");
        state.className = "bibilili-favorite-rail-state";
        const text = this.document.createElement("span");
        text.setAttribute("role", "status");
        const button = UiControl.button(this.document, "bibilili-source-button", () => {
          const current = this.selectedSource(this.currentSources);
          if (current?.folderId && current.status === AccountSourceStatus.ERROR) this.refreshCurrentRail();
          else this.favoritesView?.open(true);
        });
        state.append(text, button);
        group.append(state);
      }
      const empty = source.items.length === 0 && !source.pagination?.hasMore;
      state.hidden = !empty;
      // A selected folder whose first page has not been requested yet reads as loading.
      const loading = source.status === AccountSourceStatus.LOADING ||
        Boolean(source.folderId && !source.loaded && source.status === AccountSourceStatus.READY);
      const failed = source.status === AccountSourceStatus.ERROR;
      const message = loading ? UiMessage.SOURCE_MORE_LOADING_LABEL
        : source.status === AccountSourceStatus.SIGNED_OUT ? UiMessage.FAVORITES_SIGN_IN_MESSAGE
          : failed ? UiMessage.FAVORITES_ERROR_MESSAGE
            : !source.folderId ? UiMessage.FAVORITES_CHOOSE_LABEL : UiMessage.FAVORITES_EMPTY_MESSAGE;
      LayoutRoot.setStableText(state.firstElementChild, UiStrings.message(message, this.language));
      const button = state.lastChild;
      button.hidden = loading || Boolean(source.folderId && !failed);
      UiControl.setTextButtonLabel(button, UiStrings.message(
        failed ? UiMessage.SOURCE_MORE_RETRY_LABEL : UiMessage.FAVORITES_CHOOSE_LABEL, this.language));
      if (!empty && failed) {
        title.textContent += ` · ${UiStrings.message(UiMessage.FAVORITES_REFRESH_ERROR_MESSAGE, this.language)}`;
      }
    }

    /**
     * Renders visible cards, a small buffer, and any active interaction targets.
     * Measures updates from reconciliation, scrolling, and preview completion.
     *
     * @param {object} [options]
     * @param {boolean} [options.resetScroll]
     * @param {number} [options.focusIndex] Logical card receiving keyboard focus.
     * @param {boolean} [options.revealFocus] Scroll a keyboard target into view.
     * @param {boolean} [options.focusLastControl] Focus the target's last control.
     * @param {number} [options.restoredScrollLeft] Saved folder offset, applied after row sizing.
     */
    renderRailWindow(options = {}) {
      const sample = this.performance?.begin();
      try {
        return this.updateRailWindow(options);
      } finally {
        this.performance?.end(PerformanceWork.RAIL, sample);
      }
    }

    /** Applies a virtual rail window while preserving native scrolling and focus. */
    updateRailWindow({
      resetScroll = false,
      focusIndex = -1,
      revealFocus = false,
      focusLastControl = false,
      restoredScrollLeft
    } = {}) {
      const source = this.railSource;
      const row = this.rail?.querySelector(".bibilili-card-row");
      if (!source || !row || !this.rail.isConnected) {
        return;
      }

      if (revealFocus) this.cancelRailLocate();

      const preservedScrollLeft = this.rail.scrollLeft;
      const style = getComputedStyle(row);
      const geometry = new RailWindow(
        this.railEntries.length,
        Number.parseFloat(style.getPropertyValue("--bibilili-card-width")),
        Number.parseFloat(style.getPropertyValue("--bibilili-card-gap"))
      );
      const hasMore = source.root === null && Boolean(source.pagination?.hasMore);
      row.style.width = `${geometry.width(hasMore)}px`;
      const rowStart = row.getBoundingClientRect().left -
        this.rail.getBoundingClientRect().left + this.rail.scrollLeft;
      const viewportWidth = this.rail.clientWidth;
      let scrollLeft = restoredScrollLeft ?? (resetScroll ? 0 : preservedScrollLeft);

      if (!resetScroll && this.railStride && this.railStride !== geometry.stride) {
        scrollLeft = rowStart +
          (scrollLeft - rowStart) / this.railStride * geometry.stride;
      }
      if (this.isRailLocated && this.isRailOpen && this.railLocateIndex !== -1) {
        scrollLeft = rowStart + geometry.centeredOffset(this.railLocateIndex, viewportWidth);
      } else if (revealFocus && focusIndex !== -1) {
        scrollLeft = rowStart + geometry.revealedOffset(
          focusIndex, scrollLeft - rowStart, viewportWidth
        );
      }
      if (this.rail.scrollLeft !== scrollLeft) {
        this.rail.scrollLeft = scrollLeft;
      }
      this.railStride = geometry.stride;

      const viewportStart = this.rail.scrollLeft - rowStart;
      const visibleRange = geometry.range(viewportStart, viewportWidth);
      const previewIndexes = geometry.previewIndexes(viewportStart, viewportWidth);
      if (!this.browsePanel?.isOpen) {
        this.videoPreviews.setDemand(previewIndexes.map(
          (index) => this.railEntries[index].item
        ));
      }
      const indexes = new Set(previewIndexes);
      const activeElement = this.document.activeElement;
      const activeCard = activeElement?.closest?.(".bibilili-video-card");
      for (const card of [activeCard, this.railPointerCard]) {
        if (card?.parentElement === row) {
          const index = this.railEntryIndexes.get(card.dataset.bibililiCardKey);
          if (index !== undefined) {
            indexes.add(index);
          }
        }
      }
      if (focusIndex !== -1) {
        indexes.add(focusIndex);
      }

      const existingCards = this.videoCardsByKey(row);
      const usedKeys = new Set([...indexes].map((index) => this.railEntries[index].key));
      this.removeStaleVideoCards(row, usedKeys);
      let previous = null;
      let focusCard = null;
      for (const index of [...indexes].sort((left, right) => left - right)) {
        const entry = this.railEntries[index];
        const item = this.videoPreviews.hydrateItem(entry.item);
        let card = existingCards.get(entry.key);
        if (card) {
          this.updateVideoCard(card, item, entry.isCurrent, entry.key, source.kind);
        } else {
          card = this.videoCard(item, entry.isCurrent, entry.key, source.kind);
        }
        if (source.folderId) card.dataset.bibililiCardFolderId = source.folderId;
        else delete card.dataset.bibililiCardFolderId;
        card.dataset.bibililiCardIndex = String(index);
        card.style.left = `${index * geometry.stride}px`;
        const reference = previous ? previous.nextSibling : row.firstChild;
        if (reference !== card) {
          row.insertBefore(card, reference);
        }
        previous = card;
        if (index === focusIndex) {
          focusCard = card;
        }
      }

      if (focusCard) {
        const controls = LayoutRoot.railCardControls(focusCard);
        controls[focusLastControl ? controls.length - 1 : 0]?.focus({ preventScroll: true });
      } else if (activeCard && activeElement.isConnected && this.document.activeElement !== activeElement) {
        activeElement.focus({ preventScroll: true });
      }
      this.renderSourceTail(source, row);
      const sourceTail = row.querySelector(SOURCE_TAIL_SELECTOR);
      const moreButton = row.querySelector(SOURCE_MORE_SELECTOR);
      const trailingControl = sourceTail ?? moreButton;
      if (trailingControl) {
        trailingControl.style.left = `${this.railEntries.length * geometry.stride}px`;
      }
      this.railLocatedPosition = this.isRailLocated ? {
        left: this.rail.scrollLeft,
        width: this.rail.clientWidth,
        scrollWidth: this.rail.scrollWidth
      } : null;
      this.requestSilentSourceLoad(source, visibleRange);
    }

    /**
     * Preserves sequential Tab navigation across unrendered card boundaries.
     *
     * @param {KeyboardEvent} event
     */
    handleRailKeydown(event) {
      if (event.key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const card = event.target.closest?.(".bibilili-video-card");
      let focusIndex;
      if (card) {
        const controls = LayoutRoot.railCardControls(card);
        const boundary = controls[event.shiftKey ? 0 : controls.length - 1];
        if (event.target !== boundary) {
          return;
        }
        focusIndex = Number(card.dataset.bibililiCardIndex) + (event.shiftKey ? -1 : 1);
      } else if (event.shiftKey && (event.target.matches?.(SOURCE_MORE_SELECTOR) ||
        event.target.matches?.(SOURCE_TAIL_SELECTOR))) {
        focusIndex = this.railEntries.length - 1;
      } else {
        return;
      }
      if (focusIndex < 0 || focusIndex >= this.railEntries.length) {
        return;
      }
      event.preventDefault();
      this.renderRailWindow({ focusIndex, revealFocus: true, focusLastControl: event.shiftKey });
    }

    /**
     * Returns enabled card controls in their native tab order.
     *
     * @param {HTMLElement} card
     * @returns {HTMLElement[]}
     */
    static railCardControls(card) {
      return [...card.querySelectorAll(".bibilili-card-link, .bibilili-card-watch-later-button")]
        .filter((control) => !control.hidden && !control.disabled);
    }

    /**
     * Renders the trailing continuation control for an account source.
     *
     * Silent loading uses a card-sized skeleton sentinel and triggers when the
     * visible window nears the end. The explicit button remains available when
     * the preference is disabled, while a search query is active, or for an
     * unavailable account state.
     *
     * @param {VideoListSource} source
     * @param {HTMLElement} row
     */
    renderSourceTail(source, row) {
      const tail = row.querySelector(SOURCE_TAIL_SELECTOR);
      const button = row.querySelector(SOURCE_MORE_SELECTOR);
      if (source.root !== null || !source.pagination?.hasMore) {
        if (this.railAutoLoadStalledKey === LayoutRoot.sourceKey(source)) {
          this.railAutoLoadStalledKey = null;
        }
        tail?.remove();
        button?.remove();
        return;
      }

      const status = source.pagination?.status ?? AccountSourceStatus.READY;
      const silent = this.preferences.features.silentRailLoading &&
        this.railAutoLoadStalledKey !== LayoutRoot.sourceKey(source) &&
        status !== AccountSourceStatus.SIGNED_OUT;
      if (silent) {
        button?.remove();
        this.renderSilentSourceTail(source, row);
      } else {
        tail?.remove();
        this.renderSourceMore(source, row);
      }
    }

    /**
     * Reuses the explicit account-source continuation button.
     *
     * @param {VideoListSource} source
     * @param {HTMLElement} row
     */
    renderSourceMore(source, row) {
      let button = row.querySelector(SOURCE_MORE_SELECTOR);
      if (!button) {
        button = UiControl.button(
          this.document,
          SOURCE_MORE_BUTTON_CLASS,
          (event) => {
            void this.handleSourceMoreClick(source.kind, button, event);
          }
        );
        button.setAttribute("aria-controls", LIST_RAIL_ID);
        row.append(button);
      }

      this.updateSourceMoreButton(button, source.kind, source.pagination.status);
    }

    /**
     * Reuses one skeleton sentinel while an account source can continue.
     *
     * @param {VideoListSource} source
     * @param {HTMLElement} row
     */
    renderSilentSourceTail(source, row) {
      let tail = row.querySelector(SOURCE_TAIL_SELECTOR);
      if (!tail) {
        tail = this.document.createElement("button");
        tail.type = "button";
        tail.className = SOURCE_TAIL_CLASS;
        tail.dataset.bibililiRailSentinel = "true";
        tail.setAttribute("aria-controls", LIST_RAIL_ID);
        tail.addEventListener("click", () => {
          void this.handleSilentSourceRetry(tail);
        });
        row.append(tail);
      }

      this.updateSilentSourceTail(tail, source);
    }

    /**
     * Applies the continuation state to the skeleton sentinel.
     *
     * Note: The sentinel stays aria-hidden while it is decorative; only a
     * failed continuation exposes a focusable retry control.
     *
     * @param {HTMLButtonElement} tail
     * @param {VideoListSource} source
     */
    updateSilentSourceTail(tail, source) {
      const status = source.pagination?.status ?? AccountSourceStatus.READY;
      const state = status === AccountSourceStatus.LOADING ? SourceTailState.LOADING
        : status === AccountSourceStatus.ERROR ? SourceTailState.ERROR
          : SourceTailState.READY;
      const changed = tail.dataset.state !== state;
      if (!changed && state !== SourceTailState.ERROR &&
          tail.querySelector(SOURCE_TAIL_SKELETON_SELECTOR)) {
        return;
      }
      tail.dataset.state = state;

      if (state === SourceTailState.ERROR) {
        const label = UiStrings.message(UiMessage.SOURCE_MORE_RETRY_LABEL, this.language);
        if (changed) tail.replaceChildren();
        tail.disabled = false;
        tail.removeAttribute("aria-hidden");
        tail.removeAttribute("aria-busy");
        LayoutRoot.setStableText(tail, label);
        UiControl.setLabel(tail, UiStrings.message(
          UiMessage.SOURCE_MORE_BUTTON_LABEL,
          this.language,
          [label, UiStrings.sourceLabel(source.kind, this.language)]
        ));
        return;
      }

      tail.disabled = true;
      tail.setAttribute("aria-hidden", "true");
      tail.setAttribute("aria-busy", String(state === SourceTailState.LOADING));
      tail.removeAttribute("title");
      tail.removeAttribute("aria-label");
      if (!tail.querySelector(SOURCE_TAIL_SKELETON_SELECTOR)) {
        tail.replaceChildren(this.createSourceTailSkeleton());
      }
    }

    /** @returns {HTMLElement} Decorative cover and text bars for the tail. */
    createSourceTailSkeleton() {
      return SourceTailSkeleton.create(this.document);
    }

    /**
     * Retries a failed silent continuation from its exposed control.
     *
     * @param {HTMLButtonElement} tail
     */
    handleSilentSourceRetry(tail) {
      const source = this.railSource;
      if (!source || !this.onSourceMore || tail.disabled || this.railAutoLoadKey !== null) {
        return;
      }
      if (source.root !== null || !source.pagination?.hasMore ||
          source.pagination.status !== AccountSourceStatus.ERROR) {
        return;
      }

      tail.setAttribute("aria-busy", "true");
      this.startSourceMore(true);
    }

    /**
     * Requests one continuation page for the open browse panel. The rail and
     * panel share one active source request.
     *
     * @param {VideoListSource} source
     * @returns {Promise<number | void>}
     */
    async requestBrowseContinuation(source) {
      if (!this.onSourceMore || !this.browsePanel?.isOpen || !source) return undefined;
      const key = LayoutRoot.sourceKey(source);
      if (!key || this.railAutoLoadKey !== null || source.root !== null ||
          !source.pagination?.hasMore) {
        return undefined;
      }
      const status = source.pagination?.status ?? AccountSourceStatus.READY;
      if (status !== AccountSourceStatus.READY && status !== AccountSourceStatus.ERROR) {
        return undefined;
      }

      this.railAutoLoadKey = key;
      try {
        return await this.onSourceMore(source.kind);
      } finally {
        if (this.railAutoLoadKey === key) this.railAutoLoadKey = null;
      }
    }

    /**
     * Starts one automatic continuation for the displayed account source.
     *
     * Note: The request is deferred one microtask so a reconciliation pass does
     * not start account work while it is still building the rail.
     *
     * @param {boolean} [retry] Allows a failed continuation to be requested again.
     */
    startSourceMore(retry = false) {
      if (this.railAutoLoadKey !== null) return;
      const key = LayoutRoot.sourceKey(this.railSource);
      if (!key) return;
      this.railAutoLoadKey = key;
      let countAtStart = null;
      let nextCount = null;

      void Promise.resolve()
        .then(() => {
          const source = this.railSource;
          if (!this.onSourceMore || !this.isRailOpen ||
              (this.browsePanel?.isOpen && !retry) ||
              !source || LayoutRoot.sourceKey(source) !== key ||
              source.root !== null || !source.pagination?.hasMore) {
            return undefined;
          }
          const status = source.pagination.status ?? AccountSourceStatus.READY;
          if (status !== AccountSourceStatus.READY &&
              !(retry && status === AccountSourceStatus.ERROR)) {
            return undefined;
          }
          countAtStart = this.railEntries.length;
          return this.onSourceMore(source.kind);
        })
        .then((count) => {
          if (typeof count === "number") nextCount = count;
        })
        .catch(() => {})
        .finally(() => {
          if (this.railAutoLoadKey === key) this.railAutoLoadKey = null;
          if (countAtStart === null || nextCount === null ||
              LayoutRoot.sourceKey(this.railSource) !== key) {
            return;
          }
          if (nextCount > countAtStart) {
            if (this.railAutoLoadStalledKey === key) this.railAutoLoadStalledKey = null;
          } else {
            this.railAutoLoadStalledKey = key;
          }
        });
    }

    /**
     * Requests the next account batch when the visible rail window is near its
     * logical end. Watch later reveals retained items locally; favorites and
     * history request their next page.
     *
     * Note: The rail renders only a bounded window, so proximity is computed
     * from logical card geometry rather than an intersection observer.
     *
     * @param {VideoListSource} source
     * @param {{ start: number, end: number }} visibleRange
     */
    requestSilentSourceLoad(source, visibleRange) {
      if (!this.preferences.features.silentRailLoading || this.browsePanel?.isOpen ||
          !this.isRailOpen || !this.onSourceMore ||
          this.railAutoLoadStalledKey === LayoutRoot.sourceKey(source) ||
          source.root !== null || !source.pagination?.hasMore ||
          (source.pagination?.status ?? AccountSourceStatus.READY) !== AccountSourceStatus.READY) {
        return;
      }
      if (visibleRange.end < this.railEntries.length - RAIL_PREFETCH_CARDS) return;
      this.startSourceMore(false);
    }

    /**
     * Updates continuation text without dropping focus during a request.
     *
     * @param {HTMLButtonElement} button
     * @param {string} kind
     * @param {string} status
     */
    updateSourceMoreButton(button, kind, status) {
      const loading = status === AccountSourceStatus.LOADING;
      const message = loading
        ? UiMessage.SOURCE_MORE_LOADING_LABEL
        : status === AccountSourceStatus.ERROR
          ? UiMessage.SOURCE_MORE_RETRY_LABEL
          : UiMessage.SOURCE_MORE_LABEL;
      const label = UiStrings.message(message, this.language);
      LayoutRoot.setStableText(button, label);
      UiControl.setLabel(button, UiStrings.message(
        UiMessage.SOURCE_MORE_BUTTON_LABEL,
        this.language,
        [label, UiStrings.sourceLabel(kind, this.language)]
      ));
      button.setAttribute("aria-disabled", String(loading));
      button.setAttribute("aria-busy", String(loading));
    }

    /**
     * Loads more cards and records keyboard focus intent for reconciliation.
     *
     * @param {string} kind
     * @param {HTMLButtonElement} button
     * @param {MouseEvent} event
     * @returns {Promise<void>}
     */
    async handleSourceMoreClick(kind, button, event) {
      if (
        !this.onSourceMore ||
        !button.isConnected ||
        button.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }

      const key = LayoutRoot.sourceKey(this.railSource);
      const countAtStart = this.railEntries.length;
      this.pendingSourceMore = {
        key,
        button,
        keyboard: event.detail === 0,
        cardKeys: new Set(this.railEntries.map((entry) => entry.key))
      };
      this.updateSourceMoreButton(button, kind, AccountSourceStatus.LOADING);
      const count = await this.onSourceMore(kind);
      if (typeof count === "number" && count > countAtStart &&
          this.railAutoLoadStalledKey === key) {
        this.railAutoLoadStalledKey = null;
      }
    }

    /**
     * Returns true when the source highlights its current watch target.
     *
     * @param {string} sourceKind
     * @returns {boolean}
     */
    static sourceHighlightsCurrentCard(sourceKind) {
      return (
        sourceKind === SourceKind.PARTS ||
        sourceKind === SourceKind.COLLECTION ||
        sourceKind === SourceKind.FAVORITES ||
        sourceKind === SourceKind.WATCH_LATER
      );
    }

    /**
     * Returns true when cards in a source can add archive targets to watch later.
     *
     * @param {string} sourceKind
     * @returns {boolean}
     */
    static sourceSupportsWatchLaterAdd(sourceKind) {
      return (
        sourceKind === SourceKind.COLLECTION ||
        sourceKind === SourceKind.RECOMMENDATIONS ||
        sourceKind === SourceKind.FAVORITES ||
        sourceKind === SITE_SEARCH_KIND
      );
    }

    /**
     * Returns archive identity keys from the account-backed watch-later source.
     *
     * @param {VideoListSource[]} sources
     * @returns {Set<string>}
     */
    static watchLaterArchiveKeysFor(sources) {
      const watchLaterSource = sources.find(
        (source) =>
          source.kind === SourceKind.WATCH_LATER && source.root === null
      );
      const keys = new Set();

      for (const item of watchLaterSource?.items ?? []) {
        const key = SourceAdapter.archiveIdentityForUrl(item.targetUrl)?.key;

        if (key) {
          keys.add(key);
        }
      }

      return keys;
    }

    /**
     * Ensures the selected-source group exists for the current rail route.
     *
     * @param {VideoListSource} source
     * @param {boolean} resetScroll
     * @returns {{ title: HTMLElement, row: HTMLElement }}
     */
    ensureRailSourceGroup(source, resetScroll) {
      const existingGroup = resetScroll ? null : this.rail.firstElementChild;

      if (
        existingGroup instanceof HTMLElement &&
        existingGroup.classList.contains("bibilili-source-group") &&
        existingGroup.dataset.sourceKind === source.kind
      ) {
        const title = existingGroup.querySelector(".bibilili-source-title");
        const row = existingGroup.querySelector(".bibilili-card-row");

        if (title instanceof HTMLElement && row instanceof HTMLElement) {
          return { title, row };
        }
      }

      this.videoCardStates = new WeakMap();
      this.railPointerCard = null;
      this.railStride = 0;

      const group = this.document.createElement("section");
      group.className = "bibilili-source-group";
      group.dataset.sourceKind = source.kind;

      const title = this.document.createElement("h2");
      title.className = "bibilili-source-title";

      const row = this.document.createElement("div");
      row.className = "bibilili-card-row";

      group.append(title, row);
      this.rail.replaceChildren(group);

      return { title, row };
    }

    /**
     * Returns reusable video cards currently rendered in one card row.
     *
     * @param {HTMLElement} row
     * @returns {Map<string, HTMLElement>}
     */
    videoCardsByKey(row) {
      const cards = new Map();

      for (const child of row.children) {
        if (
          child instanceof HTMLElement &&
          child.classList.contains("bibilili-video-card")
        ) {
          const key = child.dataset.bibililiCardKey;

          if (key && !cards.has(key)) {
            cards.set(key, child);
          }
        }
      }

      return cards;
    }

    /**
     * Builds a stable render key for one card in the current source pass.
     *
     * @param {VideoItem} item
     * @param {Map<string, number>} keyCounts
     * @returns {string}
     */
    videoCardRenderKey(item, keyCounts) {
      const baseKey = LayoutRoot.videoCardBaseRenderKey(item);
      const count = keyCounts.get(baseKey) ?? 0;
      keyCounts.set(baseKey, count + 1);

      return count === 0 ? baseKey : `${baseKey}\n${count + 1}`;
    }

    /**
     * Builds the base render key from the target watch route when available.
     *
     * @param {VideoItem} item
     * @returns {string}
     */
    static videoCardBaseRenderKey(item) {
      const routeKey = SourceAdapter.watchRouteKeyForUrl(item.targetUrl);

      return routeKey
        ? `route:${routeKey}`
        : `item:${item.targetUrl}\n${item.title}`;
    }

    /**
     * Removes card nodes that are absent from the latest source render.
     *
     * @param {HTMLElement} row
     * @param {Set<string>} usedKeys
     */
    removeStaleVideoCards(row, usedKeys) {
      for (const child of Array.from(row.children)) {
        if (
          child instanceof HTMLElement &&
          child.classList.contains("bibilili-video-card") &&
          !usedKeys.has(child.dataset.bibililiCardKey)
        ) {
          child.remove();
        }
      }
    }

    /**
     * Returns the reason an item is the current card for focusable sources.
     *
     * @param {string} sourceKind
     * @param {VideoItem} item
     * @param {string | null} currentMatchKey
     * @param {string | null} itemMatchKey
     * @returns {string | null}
     */
    currentRailItemMatchReason(
      sourceKind,
      item,
      currentMatchKey,
      itemMatchKey
    ) {
      if (sourceKind === SourceKind.COLLECTION && item.isCurrent) {
        return "native-current-marker";
      }

      if (
        LayoutRoot.sourceHighlightsCurrentCard(sourceKind) &&
        currentMatchKey &&
        itemMatchKey === currentMatchKey
      ) {
        return "match-key";
      }

      return null;
    }

    /**
     * Matches a browse card to the current watch target with the rail's rule.
     *
     * @param {VideoListSource} source
     * @param {VideoItem} item
     * @returns {boolean}
     */
    browseCardIsCurrent(source, item) {
      const currentMatchKey = LayoutRoot.sourceHighlightsCurrentCard(source.kind)
        ? SourceAdapter.matchKeyForUrl(source.kind, window.location.href)
        : null;
      const itemMatchKey = currentMatchKey
        ? SourceAdapter.matchKeyForUrl(source.kind, item.targetUrl)
        : null;
      return Boolean(this.currentRailItemMatchReason(
        source.kind,
        item,
        currentMatchKey,
        itemMatchKey
      ));
    }

    /**
     * Creates one extension-owned video card.
     *
     * @param {VideoItem} item
     * @param {boolean} [isCurrent]
     * @param {string} [cardKey]
     * @param {string} [sourceKind]
     * @returns {HTMLElement}
     */
    videoCard(item, isCurrent = false, cardKey = "", sourceKind = "") {
      const card = this.document.createElement("span");
      this.updateVideoCard(card, item, isCurrent, cardKey, sourceKind);
      return card;
    }

    /**
     * Updates one extension-owned video card without replacing its root node.
     *
     * @param {HTMLElement} card
     * @param {VideoItem} item
     * @param {boolean} isCurrent
     * @param {string} cardKey
     * @param {string} sourceKind
     */
    updateVideoCard(card, item, isCurrent, cardKey, sourceKind) {
      const state = this.videoCardRenderState(item, isCurrent);
      const parts = this.videoCardParts(card);

      card.className = "bibilili-video-card";
      card.dataset.bibililiCardKey = cardKey;
      card.dataset.bibililiCardSourceKind = sourceKind;
      card.title = state.title;
      parts.link.href = state.targetUrl;
      parts.link.title = state.title;

      if (isCurrent) {
        card.setAttribute("aria-current", "page");
        parts.link.setAttribute("aria-current", "page");
      } else {
        card.removeAttribute("aria-current");
        parts.link.removeAttribute("aria-current");
      }

      this.updateWatchLaterActionControl(card, parts.watchLaterButton, state);

      const previousState = this.videoCardStates.get(card);
      if (
        previousState &&
        LayoutRoot.sameVideoCardRenderState(previousState, state)
      ) {
        return;
      }

      this.updateVideoCardParts(parts, state);
      this.videoCardStates.set(card, state);
    }

    /**
     * Ensures one video card has stable child nodes for in-place updates.
     *
     * @param {HTMLElement} card
     * @returns {VideoCardParts}
     */
    videoCardParts(card) {
      const existingLink = card.querySelector(".bibilili-card-link");
      const existingThumb = existingLink?.querySelector(".bibilili-card-thumb");
      const existingImage = existingThumb?.querySelector("img");
      const existingPlaceholder = existingThumb?.querySelector(
        ".bibilili-card-placeholder"
      );
      const existingDuration = existingThumb?.querySelector(
        ".bibilili-card-duration"
      );
      const existingTitle = existingLink?.querySelector(".bibilili-card-title");
      const existingMeta = existingLink?.querySelector(".bibilili-card-meta");
      const existingWatchLaterButton = card.querySelector(
        ".bibilili-card-watch-later-button"
      );

      if (
        existingLink instanceof HTMLAnchorElement &&
        existingThumb instanceof HTMLElement &&
        existingImage instanceof HTMLImageElement &&
        existingPlaceholder instanceof HTMLElement &&
        existingDuration instanceof HTMLElement &&
        existingTitle instanceof HTMLElement &&
        existingMeta instanceof HTMLElement &&
        existingWatchLaterButton instanceof HTMLButtonElement
      ) {
        return {
          link: existingLink,
          thumb: existingThumb,
          image: existingImage,
          placeholder: existingPlaceholder,
          duration: existingDuration,
          title: existingTitle,
          meta: existingMeta,
          watchLaterButton: existingWatchLaterButton
        };
      }

      const link = this.document.createElement("a");
      link.className = "bibilili-card-link";
      link.addEventListener(
        "click",
        (event) => {
          this.handleVideoCardLinkClick(event);
        },
        true
      );

      const thumb = this.document.createElement("span");
      thumb.className = "bibilili-card-thumb";

      const image = this.document.createElement("img");
      image.loading = "lazy";
      image.decoding = "async";
      image.alt = "";

      const placeholder = this.document.createElement("span");
      placeholder.className = "bibilili-card-placeholder";

      const duration = this.document.createElement("span");
      duration.className = "bibilili-card-duration";

      thumb.append(image, placeholder, duration);

      const title = this.document.createElement("span");
      title.className = "bibilili-card-title";

      const meta = this.document.createElement("span");
      meta.className = "bibilili-card-meta";

      const watchLaterButton = this.watchLaterActionButton();

      link.append(thumb, title, meta);
      card.replaceChildren(link, watchLaterButton);
      this.videoCardStates.delete(card);

      return {
        link,
        thumb,
        image,
        placeholder,
        duration,
        title,
        meta,
        watchLaterButton
      };
    }

    /**
     * Forwards plain same-tab card activation to the navigation controller.
     *
     * @param {MouseEvent} event
     */
    handleVideoCardLinkClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const link = event.currentTarget;
      const card =
        link instanceof HTMLAnchorElement
          ? link.closest(".bibilili-video-card")
          : null;
      const sourceKind =
        card instanceof HTMLElement
          ? card.dataset.bibililiCardSourceKind
          : null;

      if (
        !sourceKind ||
        !(SOURCE_ORDER.includes(sourceKind) || sourceKind === SITE_SEARCH_KIND) ||
        (link.target && link.target.toLowerCase() !== "_self") ||
        link.getAttribute("download") !== null ||
        !this.onVideoCardNavigate
      ) {
        return;
      }

      if (this.browsePanel?.isOpen) this.browsePanel.close(false);
      this.onVideoCardNavigate(sourceKind, link.href, event, card.dataset.bibililiCardFolderId);
    }

    /**
     * Creates the watch-later mutation button for one video card.
     *
     * @returns {HTMLButtonElement}
     */
    watchLaterActionButton() {
      const button = UiControl.button(
        this.document,
        "bibilili-card-watch-later-button",
        (event) => {
          event.preventDefault();
          event.stopPropagation();
          this.handleWatchLaterActionClick(button);
        }
      );

      return button;
    }

    /**
     * Updates one card's watch-later mutation control.
     *
     * @param {HTMLElement} card
     * @param {HTMLButtonElement} button
     * @param {VideoCardRenderState} state
     */
    updateWatchLaterActionControl(card, button, state) {
      const action = state.watchLaterAction;
      const key = state.watchLaterActionKey;
      const isActionable = Boolean(
        action && key && this.hasWatchLaterActionVisual(action)
      );

      button.hidden = !isActionable;
      button.disabled = isActionable
        ? this.isWatchLaterActionPending(action, key)
        : true;
      UiControl.setLabel(button, state.watchLaterActionLabel);

      if (isActionable) {
        card.dataset.bibililiWatchLaterAction = action;
        button.dataset.bibililiWatchLaterAction = action;
        this.updateWatchLaterActionIcon(button, action);
      } else {
        delete card.dataset.bibililiWatchLaterAction;
        delete button.dataset.bibililiWatchLaterAction;
        delete button.dataset.bibililiWatchLaterIcon;
        button.replaceChildren();
      }

      if (action === WatchLaterCardAction.DELETE) {
        card.dataset.bibililiWatchLaterAid = key;
      } else {
        delete card.dataset.bibililiWatchLaterAid;
      }

      if (action === WatchLaterCardAction.ADD) {
        card.dataset.bibililiWatchLaterAddKey = key;
        card.dataset.bibililiWatchLaterAddTargetUrl =
          state.watchLaterActionTargetUrl;
      } else {
        delete card.dataset.bibililiWatchLaterAddKey;
        delete card.dataset.bibililiWatchLaterAddTargetUrl;
      }
    }

    /**
     * Returns true when a watch-later mutation is already in flight.
     *
     * @param {string} action
     * @param {string} key
     * @returns {boolean}
     */
    isWatchLaterActionPending(action, key) {
      if (action === WatchLaterCardAction.ADD) {
        return this.pendingWatchLaterAddKeys.has(key);
      }

      if (action === WatchLaterCardAction.DELETE) {
        return this.pendingWatchLaterDeleteAids.has(key);
      }

      return false;
    }

    /**
     * Updates the icon on a reused watch-later mutation button.
     *
     * @param {HTMLButtonElement} button
     * @param {string} action
     */
    updateWatchLaterActionIcon(button, action) {
      const key = this.watchLaterActionVisualKey(action) || "snapshot";

      if (button.dataset.bibililiWatchLaterIcon === key) {
        return;
      }

      button.replaceChildren(...this.watchLaterActionVisualNodes(action));
      button.dataset.bibililiWatchLaterIcon = key;
    }

    /**
     * Dispatches a card watch-later mutation through the controller callback.
     *
     * @param {HTMLButtonElement} button
     */
    handleWatchLaterActionClick(button) {
      const card = button.closest(".bibilili-video-card");
      const action =
        button.dataset.bibililiWatchLaterAction ||
        (card instanceof HTMLElement
          ? card.dataset.bibililiWatchLaterAction
          : "");

      if (action === WatchLaterCardAction.ADD) {
        this.handleWatchLaterAddClick(button);
        return;
      }

      if (action === WatchLaterCardAction.DELETE) {
        this.handleWatchLaterDeleteClick(button);
      }
    }

    /**
     * Adds a card target to watch later through the controller callback.
     *
     * @param {HTMLButtonElement} button
     */
    handleWatchLaterAddClick(button) {
      const card = button.closest(".bibilili-video-card");
      const key =
        card instanceof HTMLElement
          ? card.dataset.bibililiWatchLaterAddKey
          : null;
      const targetUrl =
        card instanceof HTMLElement
          ? card.dataset.bibililiWatchLaterAddTargetUrl
          : null;

      if (!key || !targetUrl || !this.onWatchLaterAdd) {
        return;
      }

      this.pendingWatchLaterAddKeys.add(key);
      button.disabled = true;

      this.onWatchLaterAdd(targetUrl)
        .then(() => {
          this.pendingWatchLaterAddKeys.delete(key);
          this.completedWatchLaterAddKeys.add(key);

          if (button.isConnected) {
            button.hidden = true;
            button.disabled = true;
            delete button.dataset.bibililiWatchLaterAction;
          }

          if (card instanceof HTMLElement) {
            delete card.dataset.bibililiWatchLaterAction;
            delete card.dataset.bibililiWatchLaterAddKey;
            delete card.dataset.bibililiWatchLaterAddTargetUrl;
          }
        })
        .catch(() => {
          this.pendingWatchLaterAddKeys.delete(key);

          if (button.isConnected) {
            button.disabled = false;
          }
        });
    }

    /**
     * Deletes a watch-later card through the controller callback.
     *
     * @param {HTMLButtonElement} button
     */
    handleWatchLaterDeleteClick(button) {
      const card = button.closest(".bibilili-video-card");
      const aid =
        card instanceof HTMLElement
          ? card.dataset.bibililiWatchLaterAid
          : null;

      if (!aid || !this.onWatchLaterDelete) {
        return;
      }

      this.pendingWatchLaterDeleteAids.add(aid);
      button.disabled = true;

      this.onWatchLaterDelete(aid)
        .then(() => {
          this.pendingWatchLaterDeleteAids.delete(aid);
        })
        .catch(() => {
          this.pendingWatchLaterDeleteAids.delete(aid);

          if (button.isConnected) {
            button.disabled = false;
          }
        });
    }

    /**
     * Applies a new render state to stable video-card child nodes.
     *
     * @param {VideoCardParts} parts
     * @param {VideoCardRenderState} state
     */
    updateVideoCardParts(parts, state) {
      parts.thumb.dataset.bibililiThumbnailState = state.thumbnailUrl
        ? "image"
        : "placeholder";
      parts.thumb.dataset.bibililiHasDuration = state.duration
        ? "true"
        : "false";

      parts.image.removeAttribute("hidden");
      parts.placeholder.removeAttribute("hidden");
      parts.duration.removeAttribute("hidden");

      if (state.thumbnailUrl) {
        if (parts.image.getAttribute("src") !== state.thumbnailUrl) {
          parts.image.src = state.thumbnailUrl;
        }
      } else {
        parts.image.removeAttribute("src");
      }

      parts.placeholder.textContent = state.title;
      parts.duration.textContent = state.duration;
      parts.title.textContent = state.title;
      parts.meta.textContent = state.metaText;
    }

    /**
     * Returns the rendering state used to detect meaningful card updates.
     *
     * @param {VideoItem} item
     * @param {boolean} isCurrent
     * @returns {VideoCardRenderState}
     */
    videoCardRenderState(item, isCurrent) {
      const watchLaterAid =
        item.sourceKind === SourceKind.WATCH_LATER
          ? item.watchLaterAid ?? ""
          : "";
      const watchLaterAddKey = watchLaterAid
        ? ""
        : this.watchLaterAddKeyForItem(item);
      const canAddToWatchLater = Boolean(
        watchLaterAddKey &&
          !this.watchLaterArchiveKeys.has(watchLaterAddKey) &&
          !this.completedWatchLaterAddKeys.has(watchLaterAddKey)
      );
      const watchLaterAction = watchLaterAid
        ? WatchLaterCardAction.DELETE
        : canAddToWatchLater
          ? WatchLaterCardAction.ADD
          : "";

      return {
        targetUrl: item.targetUrl,
        title: item.title,
        thumbnailUrl: SourceAdapter.usableThumbnailUrl(item.thumbnailUrl) ?? "",
        duration: item.duration ?? "",
        metaText: [item.author, item.viewCount, item.progress]
          .filter(Boolean)
          .join(" · "),
        watchLaterAction,
        watchLaterActionKey:
          watchLaterAction === WatchLaterCardAction.DELETE
            ? watchLaterAid
            : watchLaterAction === WatchLaterCardAction.ADD
              ? watchLaterAddKey
              : "",
        watchLaterActionTargetUrl:
          watchLaterAction === WatchLaterCardAction.ADD ? item.targetUrl : "",
        watchLaterActionLabel:
          watchLaterAction === WatchLaterCardAction.DELETE
            ? UiStrings.watchLaterRemoveLabel(this.language)
            : watchLaterAction === WatchLaterCardAction.ADD
              ? UiStrings.watchLaterAddLabel(this.language)
              : "",
        isCurrent
      };
    }

    /**
     * Returns the account watch-later add key for supported page-owned sources.
     *
     * @param {VideoItem} item
     * @returns {string}
     */
    watchLaterAddKeyForItem(item) {
      if (!LayoutRoot.sourceSupportsWatchLaterAdd(item.sourceKind)) {
        return "";
      }

      return SourceAdapter.archiveIdentityForUrl(item.targetUrl)?.key ?? "";
    }

    /**
     * Tests whether a card render state has changed.
     *
     * @param {VideoCardRenderState} previousState
     * @param {VideoCardRenderState} nextState
     * @returns {boolean}
     */
    static sameVideoCardRenderState(previousState, nextState) {
      return (
        previousState.targetUrl === nextState.targetUrl &&
        previousState.title === nextState.title &&
        previousState.thumbnailUrl === nextState.thumbnailUrl &&
        previousState.duration === nextState.duration &&
        previousState.metaText === nextState.metaText &&
        previousState.watchLaterAction === nextState.watchLaterAction &&
        previousState.watchLaterActionKey === nextState.watchLaterActionKey &&
        previousState.watchLaterActionTargetUrl ===
          nextState.watchLaterActionTargetUrl &&
        previousState.watchLaterActionLabel ===
          nextState.watchLaterActionLabel &&
        previousState.isCurrent === nextState.isCurrent
      );
    }

    /**
     * Resolves the source route for current discovery results.
     *
     * @param {VideoListSource[]} sources
     * @param {boolean} resetSourceRoute
     * @returns {string | null}
     */
    resolveSourceRoute(sources, resetSourceRoute) {
      const availableKinds = new Set(sources.map((source) => source.kind));
      const hintedSourceKind = this.pendingSourceRouteHint;

      if (hintedSourceKind && availableKinds.has(hintedSourceKind)) {
        this.isDefaultSourceRoute = false;
        this.pendingSourceRouteHint = null;
        this.appliedSourceRouteOpenState =
          this.pendingSourceRouteOpenState ?? true;
        this.pendingSourceRouteOpenState = null;
        return hintedSourceKind;
      }

      /*
       * Note: account-backed sources may arrive after the first destination
       * render, so an unavailable hint stays pending for later reconciliation.
       */
      const current = this.selectedSource(sources);
      const unchosenFavorites = current?.kind === SourceKind.FAVORITES &&
        !current.folderId && this.isDefaultSourceRoute;
      if (
        !resetSourceRoute &&
        this.selectedSourceKind &&
        availableKinds.has(this.selectedSourceKind) && !unchosenFavorites
      ) {
        return this.selectedSourceKind;
      }

      const currentPageSource = this.currentPageSource(sources);
      this.isDefaultSourceRoute = true;

      if (currentPageSource && !this.hasUserInteractedWithSources) {
        return currentPageSource.kind;
      }

      return sources.find((source) => source.items.length)?.kind ?? sources[0]?.kind ?? null;
    }

    /**
     * Returns the first page-owned contextual source containing the current
     * watch route.
     *
     * @param {VideoListSource[]} sources
     * @returns {VideoListSource | null}
     */
    currentPageSource(sources) {
      const currentRouteKey = SourceAdapter.currentWatchRouteKey();
      if (!currentRouteKey) {
        return null;
      }

      return (
        sources.find((source) => {
          if (
            source.kind !== SourceKind.PARTS &&
            source.kind !== SourceKind.COLLECTION
          ) {
            return false;
          }

          return source.items.some((item) => {
            const itemRouteKey = SourceAdapter.watchRouteKeyForUrl(
              item.targetUrl
            );
            const matchReason = this.currentRailItemMatchReason(
              source.kind,
              item,
              currentRouteKey,
              itemRouteKey
            );

            return Boolean(matchReason);
          });
        }) ?? null
      );
    }

    /**
     * Preserves the rail state for the same route and applies the rail opening
     * preference when reconciliation chooses a new route.
     *
     * Hinted and restored routes carry their own open state; source buttons
     * open the rail through `routeSource`.
     *
     * @param {VideoListSource[]} sources
     * @param {string | null} previousSourceKind
     * @param {boolean} resetSourceRoute
     */
    resolveRailOpenState(sources, previousSourceKind, resetSourceRoute) {
      if (!this.selectedSourceKind) {
        this.isRailOpen = false;
        return;
      }

      if (this.appliedSourceRouteOpenState !== null) {
        this.isRailOpen = this.appliedSourceRouteOpenState;
        return;
      }

      if (resetSourceRoute || previousSourceKind !== this.selectedSourceKind) {
        this.isRailOpen = this.defaultRailOpenState(sources);
      }
    }

    /**
     * Returns the open state for an automatically chosen route. Contextual
     * opening requires the route to be the parts or collection source that
     * contains the current video.
     *
     * @param {VideoListSource[]} sources
     * @returns {boolean}
     */
    defaultRailOpenState(sources) {
      switch (this.preferences.railOpening) {
        case RailOpening.NEVER:
          return false;
        case RailOpening.CONTEXTUAL:
          return this.currentPageSource(sources)?.kind === this.selectedSourceKind;
        default:
          return true;
      }
    }

    /**
     * Returns the source for the current route.
     *
     * @param {VideoListSource[]} sources
     * @returns {VideoListSource | null}
     */
    selectedSource(sources) {
      return (
        sources.find((source) => source.kind === this.selectedSourceKind) ?? null
      );
    }

    /**
     * Routes the rail to one available source kind and opens it.
     *
     * @param {string} kind
     */
    routeSource(kind) {
      if (this.currentSources.some((source) => source.kind === kind)) {
        this.selectedSourceKind = kind;
        this.isRailOpen = true;
      }
    }

    /**
     * Moves a page-owned node into an extension pane and leaves a placeholder.
     *
     * The moved-node store owns the native restore target. Callers pass only
     * page-owned player or comment nodes; extension-owned children should be
     * recreated or removed instead of being restored through this path.
     *
     * @param {Element} node
     * @param {Element} pane
     * @param {string} placeholderName
     */
    movePageNode(node, pane, placeholderName) {
      this.movedPageNodes.move(node, pane, placeholderName);
    }

    /**
     * Restores a moved page-owned node to its original placeholder.
     *
     * Restoration is idempotent for null or already-restored nodes.
     * Note: Bilibili can remove the placeholder during navigation, so the
     * store uses the current layout root to detect whether the live node still
     * needs to be released.
     *
     * @param {Element | null} node
     */
    restoreNode(node) {
      this.movedPageNodes.restore(node, this.root);
    }

    /**
     * Marks page-owned source roots so CSS hides their original placement.
     *
     * @param {VideoListSource[]} sources
     */
    markSourceRoots(sources) {
      this.sourceRootMarker.mark(sources);
    }

    /**
     * Removes extension source markers from previously marked roots.
     */
    unmarkSourceRoots() {
      this.sourceRootMarker.unmark();
    }
  }

  /**
   * Coordinates discovery, layout updates, mutation observation, and same-tab
   * navigation detection.
   */
  class BibililiController {
    /**
     * Creates the extension controller.
     *
     * @param {Document} document
     */
    constructor(document) {
      this.document = document;
      this.performance = new RuntimePerformance();
      this.discovery = new RegionDiscovery(document);
      this.navigation = new NativeVideoNavigation(document);
      this.loadingCover = new LoadingCover(document, this.discovery,
        () => LanguageResolver.resolve(this.document, this.preferences.language));
      this.videoPreviews = new VideoPreviewStore(() => {
        this.layout.scheduleRailRender();
      }, this.performance);
      this.layout = new LayoutRoot(document, this.videoPreviews, this.performance);
      this.performanceMonitor = new PerformanceMonitor(document, this.performance, {
        media: () => this.layout.playerNode?.querySelector(PLAYER_MEDIA_SELECTOR) ?? null,
        route: () => SourceAdapter.currentWatchRouteKey(),
        onChange: () => this.settingsView?.performanceWidget.notify()
      });
      this.performance.monitor = this.performanceMonitor;
      this.videoLoading = new VideoLoadingState(document, this.layout, this.navigation, () => {
        this.performance.request(ReconcileCause.MEDIA);
        this.reconcile(false, this.performance.enabled ? [ReconcileCause.MEDIA] : null);
      }, this.performance);
      this.lazyPrimer = new PageLazyPrimer(document);
      this.accountSources = new AccountSourceStore(() => {
        this.scheduleReconcile(false, ReconcilePriority.LAZY, ReconcileCause.ACCOUNT);
      }, this.performance);
      this.layout.onBrowseScan = (source) => this.scanAccountSource(source);
      this.enabled = ActivationPreference.readEnabled();
      this.preferences = SettingsPreference.read();
      this.operationHistory = new OperationHistory(() => this.settingsView?.refreshOperationHistory(),
        this.preferences.operationHistoryLimit);
      /** @type {FavoriteActionState | null} */
      this.favoriteActionState = null;
      this.favoritesView = new FavoritesView(document, {
        statuses: AccountSourceStatus,
        onOpen: (choose) => this.openFavoriteFolders(choose),
        onSelect: (id) => this.selectFavoriteFolder(id),
        onRefresh: () => this.accountSources.loadFavoriteFolderDirectory(true),
        onSignIn: () => {
          const trigger = this.layout.accountControl ?? this.discovery.findAccountControl();
          if (trigger) LayoutRoot.activateNativeAccountControl(trigger);
        }
      });
      this.layout.favoritesView = this.favoritesView;
      this.currentAllSources = [];
      /** @type {(() => void) | null} Hook populated by Phase 3 Cache Panel overlay. */
      this.onOpenCachePanel = null;
      this.cacheController = new CacheController({
        getPreferences: () => this.preferences,
        onPreferencesChange: (preferences) => this.setPreferences(preferences),
        getContext: () => {
          const sources = this.currentAllSources.length
            ? this.currentAllSources : this.layout.currentSources;
          return {
            href: window.location.href,
            title: this.layout.currentTitle ?? null,
            uploader: this.layout.currentUploader?.name ?? null,
            partsItems: sources.find((source) => source.kind === SourceKind.PARTS)?.items ?? [],
            collectionItems: sources.find((source) => source.kind === SourceKind.COLLECTION)?.items ?? []
          };
        },
        onOpenPanel: () => this.openCachePanel(),
        onChange: () => this.layout.syncCacheActionButton()
      });
      this.cachePopupView = new CachePopupView(document, {
        controller: this.cacheController,
        onOpen: () => {
          this.settingsView?.panel.close();
          this.layout.morePanel?.close();
          this.layout.closeSharePopover();
          this.favoritesView.panel.close();
        },
        onClose: () => this.layout.syncCacheActionButton()
      });
      this.layout.cacheController = this.cacheController;
      this.layout.cachePopupView = this.cachePopupView;
      this.settingsView = new SettingsView(document, {
        sources: SOURCE_ORDER.map((kind) => ({ kind, message: SOURCE_LABEL_MESSAGE_NAMES[kind] })),
        actionGroups: [
          { message: UiMessage.RAIL_ACTIONS_LABEL, actions: RAIL_ACTION_ORDER.map((kind) => ({
            kind, message: RAIL_ACTION_MESSAGES[kind]
          })) },
          { message: UiMessage.WATCH_ACTIONS_LABEL, actions: WATCH_ACTION_ORDER.map((kind) => ({
            kind,
            message: kind === WatchActionKind.SHARE
              ? UiMessage.WATCH_ACTION_COPY_LINK_LABEL : WATCH_ACTION_LABEL_MESSAGE_NAMES[kind],
            ...(kind === WatchActionKind.CACHE ? { feature: "localCache" } : {})
          })) }
        ],
        onChange: (preferences) => this.setPreferences(preferences),
        onEnabledChange: (enabled) => this.setEnabled(enabled),
        cache: {
          controller: this.cacheController,
          getPreferences: () => this.preferences,
          onPreferencesChange: (preferences) => this.setPreferences(preferences)
        },
        operationHistory: {
          store: this.operationHistory,
          onLimitChange: (limit) => this.setPreferences({ ...this.preferences, operationHistoryLimit: limit }),
          onApply: (entry, undo) => this.applyHistoryOperation(entry, undo),
          createLoading: () => LoadingView.create(document, { inline: true })
        },
        performance: {
          onSnapshot: () => this.performanceSnapshot(),
          onReset: () => { this.performance.reset(); this.performanceMonitor.reset(); },
          onStatus: () => this.performanceMonitor.status(),
          onCopied: (report) => this.performanceMonitor.acknowledge(report.diagnostics),
          onCopy: (json) => LayoutRoot.copyTextToClipboard(this.document, json,
            this.settingsView.panel.isOpen ? this.settingsView.panel.root
              : this.settingsView.performanceWidget.button?.parentElement ?? this.document.body)
        },
        onOpen: () => {
          this.layout.morePanel?.close();
          this.layout.closeSharePopover();
          this.favoritesView.panel.close();
          this.cachePopupView.close();
        },
        renderIcon: (kind, visual) => this.layout.renderSettingsIcon(kind, visual)
      });
      this.layout.settingsView = this.settingsView;
      this.applyFeaturePreferences();
      this.storageHandler = null;
      this.onStorageChange = (event) => {
        if (event.storageArea !== window.localStorage) return;
        if (event.key === null || event.key === SettingsPreference.key) {
          this.setPreferences(SettingsPreference.read(), false);
          void this.cacheController.verifyEnabledPermission();
        }
        if (event.key === null || event.key === ActivationPreference.key) {
          const enabled = ActivationPreference.readEnabled();
          if (enabled !== this.enabled) this.setEnabled(enabled, false);
        }
      };
      this.activationControl = new ActivationControl(document, (enabled) => {
        this.setEnabled(enabled);
      });
      this.readyHandler = null;
      this.started = false;
      this.observer = null;
      this.sourceImageLoadHandler = (event) => {
        if (event.target instanceof HTMLImageElement) this.discovery.sourceItems.invalidateImage(event.target);
        else if (event.target.matches?.("link[rel='stylesheet']")) this.discovery.sourceItems.clear();
      };
      this.sourceResizeHandler = () => this.discovery.sourceItems.clear();
      this.reconcileScheduler = new ReconcileScheduler((resetSourceRoute, causes) => {
        this.reconcile(resetSourceRoute, causes);
      });
      this.urlTimer = null;
      this.playerRecoveryTimer = null;
      this.themePreference = null;
      this.themeChangeHandler = null;
      this.popstateHandler = null;
      this.hashchangeHandler = null;
      this.visibilityHandler = null;
      this.uiLanguage = DEFAULT_UI_LANGUAGE;
      this.pageKey = "";
      /** @type {CardNavigationOriginRecord | null} */
      this.pendingVideoCardNavigationOrigin = null;
      this.nextPageSourceRouteState = null;
      this.pendingSourceRouteReset = false;
      this.settlingTimers = [];
    }

    /** Covers startup while keeping an already mounted watch layout visible. */
    prepareMount() {
      if (this.enabled && !this.document.hidden && this.isWatchPage() && !this.layout.root?.isConnected) {
        this.loadingCover.start(this.currentPageKey());
      } else {
        this.loadingCover.stop();
      }
    }

    /**
     * Starts observers, account loading, and the first reconciliation pass.
     */
    start() {
      this.started = true;
      this.uiLanguage = LanguageResolver.resolve(this.document, this.preferences.language);
      this.pageKey = this.currentPageKey();
      this.nextPageSourceRouteState = this.initialSourceRouteState();
      this.observeNavigation();
      this.observeThemePreference();
      this.visibilityHandler = () => this.handleVisibilityChange();
      this.document.addEventListener("visibilitychange", this.visibilityHandler);
      this.storageHandler = this.onStorageChange;
      window.addEventListener("storage", this.storageHandler);
      this.updateRuntimeActivity();
      this.renderFloatingActivation();
      void this.cacheController.verifyEnabledPermission();
      this.startPageReconciliation(false);
    }

    /**
     * Stops observation, cancels asynchronous work, and restores page DOM.
     */
    stop() {
      this.performanceMonitor.stop();
      this.performance.setEnabled(false);
      this.started = false;
      if (this.visibilityHandler) {
        this.document.removeEventListener("visibilitychange", this.visibilityHandler);
        this.visibilityHandler = null;
      }
      if (this.storageHandler) {
        window.removeEventListener("storage", this.storageHandler);
        this.storageHandler = null;
      }
      this.settingsView.destroy();
      this.favoritesView.destroy();
      this.cachePopupView.dispose();
      this.cacheController.destroy();
      if (this.readyHandler) {
        this.document.removeEventListener("DOMContentLoaded", this.readyHandler);
        this.readyHandler = null;
      }
      this.stopMutationObservation();
      this.reconcileScheduler.cancel();

      this.stopUrlPolling();

      if (this.popstateHandler) {
        window.removeEventListener("popstate", this.popstateHandler);
        this.popstateHandler = null;
      }

      if (this.hashchangeHandler) {
        window.removeEventListener("hashchange", this.hashchangeHandler);
        this.hashchangeHandler = null;
      }

      if (this.themePreference && this.themeChangeHandler) {
        this.themePreference.removeEventListener("change", this.themeChangeHandler);
        this.themePreference = null;
        this.themeChangeHandler = null;
      }

      this.lazyPrimer.stop();
      this.cancelSettlingReconciles();
      this.accountSources.stop();
      this.clearRenderedPageState();
      this.navigation.stop();
      this.videoLoading.stop();
      this.activationControl.destroy();
    }

    /**
     * Clears rendered page state without changing observers or activation.
     */
    clearRenderedPageState() {
      this.currentAllSources = [];
      this.discovery.sourceItems.clear();
      this.cachePopupView.close();
      this.layout.cachePanel?.close(false);
      this.clearFavoriteActionState();
      this.navigation.cancel();
      this.videoLoading.cancel();
      this.cancelPlayerRecovery();
      this.loadingCover.stop();
      this.videoPreviews.stop();
      this.pendingVideoCardNavigationOrigin = null;
      this.nextPageSourceRouteState = null;
      this.pendingSourceRouteReset = false;
      this.layout.destroy();
    }

    /**
     * Starts account refresh and urgent reconciliation for the current page.
     *
     * @param {boolean} resetSourceRoute
     */
    startPageReconciliation(resetSourceRoute) {
      this.refreshAccountSources();
      this.scheduleReconcile(resetSourceRoute, ReconcilePriority.URGENT, ReconcileCause.PAGE);
      this.scheduleSettlingReconciles();
    }

    /**
     * Schedules a coalesced reconciliation pass.
     *
     * @param {boolean} [resetSourceRoute]
     * @param {string} [priority]
     * @param {string} [cause] Closed reason counted before scheduling.
     */
    scheduleReconcile(
      resetSourceRoute = false,
      priority = ReconcilePriority.LAZY,
      cause = ReconcileCause.ACTION
    ) {
      this.performance.request(cause);
      this.pendingSourceRouteReset ||= resetSourceRoute;
      this.reconcileScheduler.request(resetSourceRoute, priority, this.performance.enabled ? cause : null);
    }

    /**
     * Schedules bounded lazy passes while native page hydration settles.
     */
    scheduleSettlingReconciles() {
      this.cancelSettlingReconciles();
      if (!this.enabled || !this.isWatchPage()) return;

      for (const delay of LAZY_SETTLING_RECONCILE_DELAYS_MS) {
        const timer = window.setTimeout(() => {
          this.settlingTimers = this.settlingTimers.filter(
            (candidate) => candidate !== timer
          );

          if (!this.enabled || !this.isWatchPage()) {
            return;
          }

          this.scheduleReconcile(false, ReconcilePriority.LAZY, ReconcileCause.SETTLING);
        }, delay);

        this.settlingTimers.push(timer);
      }
    }

    /**
     * Cancels pending startup or navigation settling passes.
     */
    cancelSettlingReconciles() {
      for (const timer of this.settlingTimers) {
        window.clearTimeout(timer);
      }

      this.settlingTimers = [];
    }

    /**
     * Retries native comment hydration without reloading the watch page.
     *
     * Note: Bilibili may leave comments unhydrated until the native document
     * scrolls near the comment region.
     */
    reloadComments() {
      if (!this.enabled || !this.isWatchPage()) {
        return;
      }

      this.reconcileScheduler.cancel();
      this.cancelSettlingReconciles();
      this.layout.releaseForNativePrime();

      const afterPrime = () => {
        this.scheduleReconcile(false, ReconcilePriority.URGENT, ReconcileCause.COMMENTS);
        this.scheduleSettlingReconciles();
      };

      if (this.lazyPrimer.prime(this.pageKey, afterPrime, { force: true })) {
        return;
      }

      afterPrime();
    }

    /**
     * Rebuilds the transformed layout from current DOM regions.
     *
     * Reconciliation is the controller's only mount decision point. It handles
     * watch-page exit, disabled state, missing-player retry, lazy priming,
     * account-source merging, preview hydration, and the handoff into
     * LayoutRoot. User source-route state is captured before render because
     * account-backed sources may change the source list during later passes.
     *
     * @param {boolean} resetSourceRoute
     * @param {string[] | null} [causes] Requests merged into this pass, or a direct readiness update.
     */
    reconcile(resetSourceRoute, causes = null) {
      this.pendingSourceRouteReset ||= resetSourceRoute;
      const sample = this.performance.begin();
      const profile = sample ? new DiscoveryProfile(this.performance) : null;
      const details = sample ? {
        causes: causes ?? [], navigationPending: Boolean(this.navigation.pending), videoLoading: this.videoLoading.active
      } : null;
      try {
        this.reconcilePage(profile);
      } finally {
        if (details) details.discoveryMs = profile.snapshot();
        this.performance.end(PerformanceWork.RECONCILE, sample, details);
      }
    }

    /** Reconciles the current page with optional measurements scoped to this pass. */
    reconcilePage(profile = null) {
      BilibiliThemeSync.sync(this.document);

      if (!this.isWatchPage()) {
        this.settingsView.panel.close();
        this.clearRenderedPageState();
        this.activationControl.destroy();
        return;
      }

      if (!this.enabled) {
        this.clearRenderedPageState();
        this.renderFloatingActivation();
        return;
      }

      const language = this.resolveUiLanguage();
      const discoverySample = this.performance.begin();
      let regions;
      try {
        // Direct media-readiness updates can run before queued mutation delivery.
        this.discovery.sourceItems.invalidate(
          (this.observer?.takeRecords() ?? []).filter((mutation) => !DomProbe.isOwnedMutation(mutation))
        );
        regions = this.discovery.discover(profile);
      } finally {
        this.performance.end(PerformanceWork.DISCOVERY, discoverySample);
      }
      this.reconcileFavoriteAction(regions.actions);
      if (this.nextPageSourceRouteState?.sourceKind === SourceKind.FAVORITES) {
        this.accountSources.restoreFavoriteFolder(this.nextPageSourceRouteState.folderId);
      }
      this.favoritesView.update(this.accountSources.currentSource(SourceKind.FAVORITES),
        this.accountSources.favoriteFolders, language);
      this.loadingCover.update();
      const sources = SourceMerger.merge(
        regions.sources,
        this.accountSources.currentSources()
      );

      if (!regions.player) {
        if (this.layout.root?.isConnected) {
          this.waitForPlayerReplacement();
          return;
        }
        this.layout.destroy();
        this.renderFloatingActivation();
        return;
      }

      this.cancelPlayerRecovery();
      if (!this.videoLoading.active && !this.navigation.pending) {
        this.operationHistory.visit(window.location.href, regions.title);
      }
      regions.sources = sources;
      this.currentAllSources = sources;
      this.cachePopupView.setLanguage(language);
      const sourceRouteState = this.nextPageSourceRouteState;
      const mountedComments = this.layout.currentMountedComments();

      if (mountedComments && !regions.comments) {
        // Note: Bilibili can briefly empty the attached tree while reloading it.
        regions.comments = mountedComments;
        regions.commentState = CommentPaneState.LOADED;
      }

      if (
        !mountedComments &&
        (this.lazyPrimer.timer !== null ||
          this.lazyPrimer.prime(this.pageKey, () => {
            this.scheduleReconcile(false, ReconcilePriority.LAZY, ReconcileCause.COMMENTS);
          }))
      ) {
        /*
         * Note: Bilibili lazy priming needs the comment tree to stay in the
         * native page briefly, but the transformed frame should keep its
         * comment column reserved while the usable tree is withheld.
         */
        regions.comments = null;
        regions.commentState = CommentPaneState.RETRY;
      }

      const layoutSample = this.performance.begin();
      try {
        this.layout.render(
          regions,
          this.pendingSourceRouteReset,
          this.activationControl,
          language,
          this.accountSources.currentWatchLaterCount(),
          () => this.reloadComments(),
          () => this.scheduleReconcile(false, ReconcilePriority.LAZY, ReconcileCause.COMMENTS),
          (targetUrl) => this.addWatchLaterItem(targetUrl),
          (aid) => this.deleteWatchLaterItem(aid),
          (sourceKind, targetUrl, event, folderId) =>
            this.navigateVideoCard(sourceKind, targetUrl, event, folderId),
          (state) => this.storeSourceRouteState(state),
          sourceRouteState,
          (sourceKind) => this.loadMoreAccountSource(sourceKind),
          () => this.accountSources.revealWatchLaterItem(window.location.href),
          (source) => this.refreshRail(source),
          (action, event) => this.handleFavoriteAction(action, event)
        );
      } finally {
        this.performance.end(PerformanceWork.LAYOUT, layoutSample);
      }
      this.settingsView.update(this.preferences, this.enabled, language);
      this.loadShownFavoriteFolder();
      this.nextPageSourceRouteState = null;
      this.pendingSourceRouteReset = false;
      if (this.lazyPrimer.timer === null) {
        this.loadingCover.finish(() => Boolean(
          this.layout.root?.isConnected && this.layout.playerNode?.isConnected &&
          this.lazyPrimer.timer === null
        ));
      }
    }

    /**
     * Keeps the frame mounted during a bounded native player replacement.
     *
     * Note: A Bilibili route update may remove the old player before inserting
     * its replacement. A permanent loss still releases the native page.
     */
    waitForPlayerReplacement() {
      if (this.playerRecoveryTimer !== null) {
        return;
      }
      this.playerRecoveryTimer = window.setTimeout(() => {
        this.playerRecoveryTimer = null;
        if (!this.discovery.findPlayerRegion()) {
          this.performanceMonitor.event("player_recovery", { durationMs: PLAYER_RECOVERY_TIMEOUT_MS }, "warning");
          this.layout.destroy();
          this.renderFloatingActivation();
        }
        this.scheduleReconcile(false, ReconcilePriority.URGENT, ReconcileCause.RECOVERY);
      }, PLAYER_RECOVERY_TIMEOUT_MS);
    }

    /** Cancels the current player replacement deadline. */
    cancelPlayerRecovery() {
      window.clearTimeout(this.playerRecoveryTimer);
      this.playerRecoveryTimer = null;
    }

    /**
     * Reconciles player arrival urgently and other page mutations lazily.
     */
    observeMutations() {
      if (this.observer) return;
      this.observer = new MutationObserver((mutations) => {
        if (!this.enabled) return;
        const pageMutations = mutations.filter((mutation) => !DomProbe.isOwnedMutation(mutation));

        if (pageMutations.length) {
          this.discovery.sourceItems.invalidate(pageMutations);
          this.performance.count(PerformanceCounter.MUTATIONS);
          const playerArrived = this.enabled && this.isWatchPage() &&
            !this.layout.playerNode?.isConnected &&
            this.discovery.findPlayerRegion();
          this.scheduleReconcile(
            false,
            playerArrived ? ReconcilePriority.URGENT : ReconcilePriority.LAZY,
            ReconcileCause.MUTATION
          );
        }
      });

      this.observer.observe(this.document.documentElement, {
        attributes: true,
        attributeFilter: LAZY_MUTATION_ATTRIBUTE_FILTER,
        characterData: true,
        childList: true,
        subtree: true
      });
      this.document.addEventListener("load", this.sourceImageLoadHandler, true);
      window.addEventListener("resize", this.sourceResizeHandler);
    }

    /** Releases observation and cached sources together so reactivation reads fresh DOM. */
    stopMutationObservation() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
        this.document.removeEventListener("load", this.sourceImageLoadHandler, true);
        window.removeEventListener("resize", this.sourceResizeHandler);
      }
      this.discovery.sourceItems.clear();
    }

    /**
     * Watches same-tab navigation by polling the URL and listening to native
     * history events.
     */
    observeNavigation() {
      this.popstateHandler = () => {
        this.navigation.cancel();
        this.videoLoading.cancel();
        this.handlePotentialNavigation();
      };
      this.hashchangeHandler = () => this.handlePotentialNavigation();
      window.addEventListener("popstate", this.popstateHandler);
      window.addEventListener("hashchange", this.hashchangeHandler);
    }

    /** Stops the navigation fallback until the page can use reconciliation. */
    stopUrlPolling() {
      if (this.urlTimer !== null) window.clearInterval(this.urlTimer);
      this.urlTimer = null;
    }

    /** Shares one enabled-page timer between navigation and slow loading checks. */
    pollPageState() {
      this.performance.count(PerformanceCounter.NAVIGATION);
      this.performanceMonitor.tick();
      this.handlePotentialNavigation();
      if (this.videoLoading.timer === null) this.videoLoading.revealWhenReady();
    }

    /** @returns {PerformanceReport} Aggregates and owned resources captured only on user request. */
    performanceSnapshot() {
      return {
        ...this.performance.snapshot(), capturedAt: new Date().toISOString(),
        environment: {
          extensionVersion: UiStrings.extensionRuntime()?.getManifest?.().version ?? null,
          userAgent: window.navigator?.userAgent ?? null
        },
        diagnostics: this.performanceMonitor.snapshot(),
        resources: {
          mutationObserver: this.observer !== null,
          longTaskObserver: this.performanceMonitor.observer !== null,
          navigationTimer: this.urlTimer !== null,
          loadingTimer: this.videoLoading.timer !== null,
          renderedCards: this.layout.rail?.querySelectorAll(".bibilili-video-card").length ?? 0,
          listItems: this.layout.railEntries.length,
          previewRequests: this.videoPreviews.controllers.size,
          previewQueue: this.videoPreviews.queue.length,
          previewRecords: this.videoPreviews.records.size
        }
      };
    }

    /**
     * Keeps enabled pages synchronized through background navigation and hydration.
     * Hidden documents pause loading presentation while page observation continues.
     * Settings, storage, history, and visibility events remain available while off.
     */
    updateRuntimeActivity() {
      this.performance.setState(this.enabled, this.document.hidden);
      if (!this.started) return;
      this.performanceMonitor.setActive(this.enabled && this.isWatchPage());
      this.updateWatchLaterObservation();
      if (this.enabled) {
        this.navigation.start();
        this.videoLoading.start();
        this.observeMutations();
        if (this.urlTimer === null) {
          this.urlTimer = window.setInterval(
            () => this.pollPageState(), URL_POLL_INTERVAL_MS
          );
        }
        if (this.document.hidden) {
          this.loadingCover.stop();
          this.videoLoading.pause();
        }
        return;
      }

      this.stopMutationObservation();
      this.stopUrlPolling();
      this.reconcileScheduler.cancel();
      this.cancelSettlingReconciles();
      this.cancelPlayerRecovery();
      this.lazyPrimer.stop();
      this.loadingCover.stop();
      this.videoPreviews.setDemand([]);
      this.navigation.stop();
      this.videoLoading.stop();
    }

    /** Observes account additions only on active watch pages with Watch later enabled. */
    updateWatchLaterObservation() {
      this.accountSources.setWatchLaterObservationActive(
        Boolean(this.started && this.enabled && this.isWatchPage())
      );
    }

    /** Updates loading presentation on visibility changes and resamples returning pages. */
    handleVisibilityChange() {
      this.performance.setState(this.enabled, this.document.hidden);
      this.performanceMonitor.event(this.document.hidden ? "page_hidden" : "page_visible");
      this.updateRuntimeActivity();
      if (!this.document.hidden && !this.handlePotentialNavigation()) {
        this.prepareMount();
        this.scheduleReconcile(false, ReconcilePriority.URGENT, ReconcileCause.VISIBILITY);
      }
      this.videoLoading.revealWhenReady();
    }

    /**
     * Watches browser color-scheme changes used when the page has no explicit
     * appearance mode.
     */
    observeThemePreference() {
      this.themePreference = window.matchMedia(BROWSER_DARK_SCHEME_QUERY);
      this.themeChangeHandler = () => {
        this.discovery.sourceItems.clear();
        this.scheduleReconcile(false, ReconcilePriority.LAZY, ReconcileCause.THEME);
      };
      this.themePreference.addEventListener("change", this.themeChangeHandler);
    }

    /**
     * Resets per-page state when the visible watch page changes.
     *
     * In-page switching resets page-scoped state before urgent reconciliation
     * and retains native nodes while Bilibili updates them. Full-page switching
     * reloads the destination before consuming its source-route hint.
     *
     * @returns {boolean} Whether a route change was handled.
     */
    handlePotentialNavigation() {
      const nextPageKey = this.currentPageKey();

      if (nextPageKey === this.pageKey) {
        return false;
      }

      this.currentAllSources = [];
      this.discovery.sourceItems.clear();
      this.performanceMonitor.finishWaiting("route_change");
      this.performanceMonitor.event("route_change");
      this.performanceMonitor.setActive(this.enabled && this.isWatchPage());
      this.updateWatchLaterObservation();
      this.lazyPrimer.stop(false);
      this.clearFavoriteActionState();
      this.cancelPlayerRecovery();
      this.cancelSettlingReconciles();
      this.videoPreviews.stop();
      if (
        this.enabled && !this.preferences.features.inPageNavigation && this.pageKey &&
        this.isWatchPage() && SourceAdapter.currentWatchRouteKey()
      ) {
        // Note: Player recommendations and browser history can change the video in place.
        this.pageKey = nextPageKey;
        this.navigation.cancel();
        this.videoLoading.cancel();
        this.reconcileScheduler.cancel();
        this.performanceMonitor.checkpoint(true);
        window.location.reload();
        return true;
      }
      this.nextPageSourceRouteState = this.initialSourceRouteState();
      this.pageKey = nextPageKey;
      if (this.isWatchPage()) {
        this.videoLoading.followRoute(nextPageKey);
        this.layout.resetPageSession();
      } else {
        this.navigation.cancel();
        this.videoLoading.cancel();
        this.layout.destroy();
      }
      this.prepareMount();
      this.startPageReconciliation(true);
      return true;
    }

    /**
     * Opens archive cards in place or through a full-page load, as configured.
     * In-page switching uses Bilibili's native player with a document fallback.
     *
     * @param {string} sourceKind
     * @param {string} targetUrl
     * @param {MouseEvent} event
     * @param {string} [folderId] Folder captured on the clicked card.
     */
    navigateVideoCard(sourceKind, targetUrl, event, folderId) {
      const wasPending = Boolean(this.navigation.pending);
      this.navigation.cancel();
      const target = new URL(targetUrl, window.location.href);
      if (target.origin !== new URL(window.location.href).origin) {
        return;
      }
      if (
        !wasPending && !target.searchParams.has("t") &&
        SourceAdapter.watchRouteKeyForUrl(targetUrl) === SourceAdapter.currentWatchRouteKey()
      ) {
        event.preventDefault();
        return;
      }
      this.recordVideoCardNavigationSource(sourceKind, targetUrl, folderId);
      if (!this.preferences.features.inPageNavigation) {
        this.videoLoading.cancel();
        return;
      }
      this.videoLoading.begin(SourceAdapter.watchRouteKeyForUrl(target.href));
      this.performanceMonitor.event("navigation_start");
      const accepted = this.navigation.navigate(target.href, (success, landedUrl, reason) => {
        if (!this.enabled || !this.isWatchPage()) return;
        if (!success) {
          this.performanceMonitor.event("navigation_fallback", { reason }, "severe");
          this.performanceMonitor.checkpoint(true);
          window.location.assign(target.href);
          return;
        }
        this.performanceMonitor.event("navigation_success");
        this.videoLoading.confirm(landedUrl);
        if (
          SourceAdapter.watchRouteKeyForUrl(landedUrl) !==
          SourceAdapter.watchRouteKeyForUrl(target.href)
        ) {
          // Note: Bilibili can canonicalize an AV request to its BV watch URL.
          this.recordVideoCardNavigationSource(sourceKind, landedUrl, folderId);
          if (this.currentPageKey() === this.pageKey) {
            const state = this.initialSourceRouteState();
            if (!this.layout.hasUserInteractedWithSources) {
              this.nextPageSourceRouteState = state;
              this.scheduleReconcile(false, ReconcilePriority.URGENT);
            }
          }
        }
        this.handlePotentialNavigation();
      });
      if (accepted) {
        event.preventDefault();
      }
    }

    /**
     * Remembers the source route for a normal video-card navigation attempt.
     *
     * @param {string} sourceKind
     * @param {string} targetUrl
     * @param {string} [folderId] Favorite folder carried through native canonicalization.
     */
    recordVideoCardNavigationSource(sourceKind, targetUrl, folderId) {
      const targetRouteKey = SourceAdapter.watchRouteKeyForUrl(targetUrl);

      if (!SOURCE_ORDER.includes(sourceKind)) {
        return;
      }

      if (!targetRouteKey) {
        return;
      }

      const route = { sourceKind };
      if (sourceKind === SourceKind.FAVORITES && FavoriteFolderPreference.normalizeId(folderId)) {
        route.folderId = folderId;
      }
      this.pendingVideoCardNavigationOrigin = {
        ...route,
        targetRouteKey,
        createdAt: Date.now()
      };
      const geometry = this.layout.root?.isConnected ? {
        commentWidth: this.layout.commentPane?.getBoundingClientRect().width ?? 0,
        dockHeight: this.layout.dock?.getBoundingClientRect().height ?? 0
      } : null;
      CardNavigationOriginStore.write(route, targetRouteKey, geometry);
    }

    /**
     * Converts the latest card click into a one-navigation source route hint.
     *
     * @returns {{ sourceKind: string, folderId?: string } | null}
     */
    consumeVideoCardNavigationSource() {
      const currentRouteKey = SourceAdapter.currentWatchRouteKey();
      const origin = this.pendingVideoCardNavigationOrigin;
      this.pendingVideoCardNavigationOrigin = null;

      if (
        origin &&
        currentRouteKey &&
        origin.targetRouteKey === currentRouteKey &&
        CardNavigationOriginStore.isFresh(origin)
      ) {
        CardNavigationOriginStore.clear();
        return SourceRoute.normalize(origin);
      }

      if (origin) {
        CardNavigationOriginStore.clear();
        return null;
      }

      return CardNavigationOriginStore.take(currentRouteKey);
    }

    /**
     * Returns the source route state to apply on a new page session.
     *
     * @returns {SourceRouteState | null}
     */
    initialSourceRouteState() {
      const pageRouteKey = SourceAdapter.currentWatchRouteKey();
      const originRoute = this.consumeVideoCardNavigationSource();

      if (originRoute) {
        return {
          ...originRoute,
          isRailOpen: true
        };
      }

      return SourceRouteStateStore.read(pageRouteKey);
    }

    /**
     * Stores the selected source route for refreshes of the current page.
     *
     * @param {SourceRouteState} state
     */
    storeSourceRouteState(state) {
      const requestedFolderId = this.accountSources.favoriteFolders.requestedFolderId;
      if (state.sourceKind === SourceKind.FAVORITES && requestedFolderId) {
        // Preserve a navigation hint while its account membership is being checked.
        state = { ...state, folderId: requestedFolderId };
      }
      SourceRouteStateStore.write(SourceAdapter.currentWatchRouteKey(), state);
      this.loadShownFavoriteFolder();
    }

    /** Requests the selected folder's cards while the Favorites rail is the open route. */
    loadShownFavoriteFolder() {
      if (this.layout.selectedSourceKind === SourceKind.FAVORITES && this.layout.isRailOpen) {
        this.accountSources.loadSelectedFavoriteFolder();
      }
    }

    /**
     * Persists and applies the global activation state.
     *
     * @param {boolean} enabled
     * @param {boolean} [persist] False applies another tab's activation state.
     */
    setEnabled(enabled, persist = true) {
      this.enabled = enabled;
      this.accountSources.setFavoriteActionsEnabled(enabled);
      if (persist) this.settingsView.showSaveResult(ActivationPreference.writeEnabled(enabled));
      this.reconcileScheduler.cancel();
      this.updateRuntimeActivity();

      if (!enabled) {
        this.lazyPrimer.stop();
        this.cancelSettlingReconciles();
        this.accountSources.stop();
        this.clearRenderedPageState();
        this.renderFloatingActivation();
        return;
      }

      if (!this.handlePotentialNavigation()) {
        this.prepareMount();
        this.startPageReconciliation(true);
      }
    }

    /**
     * Applies saved preferences through the existing stores and reconciliation path.
     * @param {SettingsPreferenceRecord} preferences
     * @param {boolean} [persist] False applies another tab's storage event.
     */
    setPreferences(preferences, persist = true) {
      const previous = this.preferences;
      this.preferences = SettingsPreference.normalize(preferences);
      const runtimeChanged = previous.language !== this.preferences.language ||
        ["features", "sources", "pinnedActions"].some((group) =>
          Object.keys(this.preferences[group]).some((key) =>
            !(group === "features" && (key === "performance" || key === "operationHistory" || key === "localCache" ||
              key === "inPageNavigation" || key === "refreshRailOnStart" || key === "silentRailLoading")) &&
            previous[group][key] !== this.preferences[group][key]));
      /*
       * Note: Silent rail loading, localCache, and source order change only the
       * dock presentation; they reconcile without refreshing loaded account lists.
       */
      const railPresentationChanged =
        previous.features.silentRailLoading !== this.preferences.features.silentRailLoading ||
        previous.features.localCache !== this.preferences.features.localCache ||
        previous.sourceOrder.some((kind, index) => kind !== this.preferences.sourceOrder[index]);
      const saved = !persist || SettingsPreference.write(this.preferences);
      this.applyFeaturePreferences();
      const language = this.resolveUiLanguage();
      this.settingsView.update(this.preferences, this.enabled, language);
      this.cachePopupView.setLanguage(language);
      this.layout.cachePanel?.setLanguage(language);
      this.layout.syncCacheActionButton();
      if (persist) this.settingsView.showSaveResult(saved);
      if (!runtimeChanged && !railPresentationChanged) return;
      if (runtimeChanged) this.refreshAccountSources();
      this.scheduleReconcile(false, ReconcilePriority.URGENT, ReconcileCause.SETTINGS);
    }

    /** Shares one preference snapshot with layout and demand-driven stores. */
    applyFeaturePreferences() {
      this.cacheController.setEnabled(this.preferences.features.localCache);
      if (!this.preferences.features.localCache) {
        this.cachePopupView.close();
        this.layout.cachePanel?.close(false);
      }
      this.operationHistory.setEnabled(this.preferences.features.operationHistory);
      this.operationHistory.setLimit(this.preferences.operationHistoryLimit);
      this.performance.setState(this.enabled, this.document.hidden);
      this.performance.setEnabled(this.preferences.features.performance);
      this.performanceMonitor.setEnabled(this.preferences.features.performance);
      this.performanceMonitor.setActive(Boolean(this.started && this.enabled && this.isWatchPage()));
      this.layout.preferences = this.preferences;
      if (this.favoriteActionState && (this.favoriteActionState.pending ||
          this.favoriteActionState.clickTimer !== null || !this.favoriteActionState.confirmed) &&
          this.favoriteActionState.directOnSingle !== this.preferences.features.favoriteToSelectedFolder) {
        this.clearFavoriteActionState();
      }
      if (!this.preferences.sources[SourceKind.FAVORITES]) this.favoritesView.panel.close();
      this.videoPreviews.setEnabled(this.preferences.features.thumbnails);
      this.accountSources.setFavoriteActionsEnabled(this.enabled);
      this.accountSources.setEnabledKinds(ACCOUNT_SOURCE_ORDER.filter((kind) => this.preferences.sources[kind]));
      this.updateWatchLaterObservation();
    }

    /**
     * Distinguishes single and double clicks on an inactive star before acting.
     * The preference selects the single-click action; double click uses its opposite.
     * Active stars and keyboard activation retain immediate handling.
     * @param {WatchAction} action
     * @param {MouseEvent} [event] Keyboard and programmatic clicks have no click count.
     * @returns {boolean} Whether favorite handling consumed the click.
     */
    handleFavoriteAction(action, event) {
      if (this.favoriteActionState && !this.isFavoriteActionCurrent(this.favoriteActionState)) {
        this.clearFavoriteActionState();
      }
      const previous = this.favoriteActionState;
      if (previous?.pending) return true;
      if (previous?.saved || (!previous?.confirmed && BibililiController.isFavoriteActionActive(action))) {
        if (previous?.saved) this.expectNativeFavoriteDialog(previous);
        else if (previous) this.clearFavoriteActionState();
        return false;
      }
      const targetUrl = window.location.href;
      if (!this.enabled || this.layout.isVideoLoading ||
          !SourceAdapter.archiveIdentityForUrl(targetUrl)) return false;

      const clickCount = event?.detail ?? 0;
      if (clickCount > 1) {
        if (clickCount === 2 && previous && previous.clickTimer !== null) {
          this.resolveFavoriteAction(action, previous, !previous.directOnSingle);
        }
        return true;
      }
      if (previous) this.clearFavoriteActionState();
      const state = {
        pageKey: this.currentPageKey(), accountId: this.accountSources.favoriteFolders.accountId,
        targetUrl, folderId: this.accountSources.currentFavoriteFolderId(),
        directOnSingle: this.preferences.features.favoriteToSelectedFolder, clickTimer: null,
        aid: null, pending: false, saved: false, confirmed: Boolean(previous?.confirmed), controller: new AbortController(),
        waitingForNative: false, nativeDialog: null, nativeRevision: 0
      };
      this.favoriteActionState = state;
      if (clickCount === 1) {
        state.clickTimer = window.setTimeout(() => {
          this.resolveFavoriteAction(action, state, state.directOnSingle);
        }, FAVORITE_DOUBLE_CLICK_DELAY_MS);
      } else {
        this.resolveFavoriteAction(action, state, state.directOnSingle);
      }
      return true;
    }

    /**
     * Runs one resolved gesture using its original route, folder, and preference.
     * @param {WatchAction} action
     * @param {FavoriteActionState} state
     * @param {boolean} direct Saves to the captured folder instead of opening native controls.
     */
    resolveFavoriteAction(action, state, direct) {
      window.clearTimeout(state.clickTimer);
      state.clickTimer = null;
      if (!this.isFavoriteActionCurrent(state) || this.layout.isVideoLoading || !action.trigger.isConnected) {
        if (this.favoriteActionState === state) this.clearFavoriteActionState();
        return;
      }
      if (!direct || (!state.confirmed && BibililiController.isFavoriteActionActive(action))) {
        this.clearFavoriteActionState();
        this.layout.forwardWatchAction(action);
        return;
      }

      this.layout.morePanel?.close(true);
      state.pending = true;
      this.updateFavoriteActionButton();
      const historyDetails = this.operationHistory.enabled ? {
        targetUrl: state.targetUrl, title: this.discovery.findWatchTitle() || state.targetUrl
      } : null;
      const canAdd = () => this.isFavoriteActionCurrent(state) &&
        !this.layout.isVideoLoading && action.trigger.isConnected &&
        (state.confirmed || !BibililiController.isFavoriteActionActive(action));
      void this.accountSources.addFavoriteItem(state.targetUrl, state.folderId, canAdd, state.controller.signal)
        .then((result) => {
          if (historyDetails && result && !result.alreadySaved) {
            this.operationHistory.record(OperationKind.FAVORITE, { ...historyDetails, ...result });
          }
          if (!this.isFavoriteActionCurrent(state) ||
              (result && result.accountId !== this.accountSources.favoriteFolders.accountId)) return;
          if (result) {
            state.aid = result.aid;
            state.accountId = result.accountId;
            state.saved = true;
            state.confirmed = true;
          }
          if (!this.layout.isVideoLoading && action.trigger.isConnected && (result?.alreadySaved || !result)) {
            if (state.saved) this.expectNativeFavoriteDialog(state);
            this.layout.forwardWatchAction(action);
          }
        })
        .catch(() => {
          if (this.isFavoriteActionCurrent(state) && !this.layout.isVideoLoading && action.trigger.isConnected) {
            this.layout.forwardWatchAction(action);
          }
        })
        .finally(() => {
          if (this.favoriteActionState !== state) return;
          state.pending = false;
          if (!state.saved) this.clearFavoriteActionState();
          this.updateFavoriteActionButton();
          this.scheduleReconcile(false, ReconcilePriority.URGENT);
        });
    }

    /**
     * Checks current native state again before a prepared save is submitted.
     * @param {WatchAction} action
     * @returns {boolean}
     */
    static isFavoriteActionActive(action) {
      const definition = WATCH_ACTION_DEFINITIONS.find(({ kind }) => kind === WatchActionKind.FAVORITE);
      return action.isActive || RegionDiscovery.isWatchActionActive(action.trigger, definition);
    }

    /** @param {FavoriteActionState} state @returns {boolean} The originating page, account, and gesture remain current. */
    isFavoriteActionCurrent(state) {
      return this.favoriteActionState === state && !state.controller.signal.aborted && this.enabled &&
        (!state.accountId || !this.accountSources.favoriteFolders.accountId ||
          state.accountId === this.accountSources.favoriteFolders.accountId) &&
        (state.saved || (state.confirmed && !state.pending && state.clickTimer === null) ||
          state.directOnSingle === this.preferences.features.favoriteToSelectedFolder) &&
        this.currentPageKey() === state.pageKey && Boolean(this.layout.root?.isConnected);
    }

    /** Publishes direct-save state through the existing counted-button renderer. */
    updateFavoriteActionButton() {
      this.layout.favoriteActionState = this.favoriteActionState;
      const button = this.layout.actionButtons.get(WatchActionKind.FAVORITE);
      if (button) this.layout.syncWatchActionButtonState(button);
    }

    /** Cancels click timing and preparatory reads, then releases the saved-state override. */
    clearFavoriteActionState() {
      window.clearTimeout(this.favoriteActionState?.clickTimer);
      this.favoriteActionState?.controller.abort();
      this.favoriteActionState = null;
      this.updateFavoriteActionButton();
    }

    /**
     * Tracks the native dialog before refreshing a directly saved video's state.
     * @param {FavoriteActionState} state
     */
    expectNativeFavoriteDialog(state) {
      state.waitingForNative = true;
      state.nativeDialog = null;
      state.nativeRevision += 1;
    }

    /**
     * Releases the saved override when native state catches up or a dialog removes it.
     * Note: a direct API save does not update Bilibili's in-memory star state.
     * @param {WatchAction[]} actions
     */
    reconcileFavoriteAction(actions) {
      const state = this.favoriteActionState;
      if (!state) return;
      if (!this.isFavoriteActionCurrent(state)) {
        this.clearFavoriteActionState();
        return;
      }
      const action = actions.find(({ kind }) => kind === WatchActionKind.FAVORITE);
      if (!state.pending && !state.waitingForNative && action &&
          (state.confirmed ? state.clickTimer === null && action.isActive === state.saved : action.isActive)) {
        this.clearFavoriteActionState();
        return;
      }
      if (!state.waitingForNative) return;
      const dialog = LayoutRoot.favoriteDialog(this.document);
      if (dialog && DomProbe.hasBox(dialog)) {
        state.nativeDialog = dialog;
      } else if (state.nativeDialog) {
        state.nativeDialog = null;
        state.waitingForNative = false;
        const revision = state.nativeRevision;
        void AccountSourceStore.isFavorite(state.aid, state.controller.signal, this.performance).then((saved) => {
          if (!this.isFavoriteActionCurrent(state) || revision !== state.nativeRevision ||
              state.accountId !== this.accountSources.favoriteFolders.accountId) return;
          state.saved = saved;
          state.confirmed = true;
          if (action?.isActive === saved) this.clearFavoriteActionState();
          this.updateFavoriteActionButton();
          this.scheduleReconcile(false, ReconcilePriority.URGENT);
        }).catch(() => {});
      }
    }

    /** Opens owned folders and resumes the saved folder only for a source-label click. */
    async openFavoriteFolders(choose) {
      const request = this.favoriteOpenSequence = (this.favoriteOpenSequence ?? 0) + 1;
      if (!this.enabled || !this.preferences.sources[SourceKind.FAVORITES]) return;
      this.settingsView.panel.close();
      this.layout.morePanel?.close();
      this.cachePopupView.close();
      this.layout.closeSharePopover();
      await this.accountSources.loadFavoriteFolderDirectory(true);
      if (request !== this.favoriteOpenSequence || !this.enabled ||
          !this.preferences.sources[SourceKind.FAVORITES] || !this.favoritesView.panel.isOpen) return;
      const folderId = this.accountSources.currentSource(SourceKind.FAVORITES)?.folderId;
      if (!choose && folderId) {
        this.favoritesView.panel.close(true);
        this.selectFavoriteFolder(folderId);
      }
    }

    /** Opens the full Cache Panel overlay, or a registered override when present. */
    openCachePanel() {
      if (!this.preferences.features.localCache) return false;
      if (this.onOpenCachePanel) {
        this.layout.closeExtensionPopups();
        return Boolean(this.onOpenCachePanel());
      }
      return this.layout.openCachePanel();
    }

    /** Selects a folder immediately, then lets the shared account completion reconcile it. */
    selectFavoriteFolder(folderId) {
      if (!this.enabled || !this.preferences.sources[SourceKind.FAVORITES] ||
          !this.accountSources.favoriteFolders.items.some((folder) => folder.id === folderId)) return;
      void this.accountSources.selectFavoriteFolder(folderId);
      this.nextPageSourceRouteState = { sourceKind: SourceKind.FAVORITES, folderId, isRailOpen: true };
      this.layout.hasUserInteractedWithSources = true;
      this.scheduleReconcile(false, ReconcilePriority.URGENT);
    }

    /**
     * Refreshes account-backed sources when the transformed page can use them.
     * The favorite-folder directory preloads here; folder videos wait for their rail.
     */
    refreshAccountSources() {
      if (!this.enabled || !this.isWatchPage()) {
        return;
      }
      this.accountSources.refresh(this.resolveUiLanguage());
      void this.accountSources.loadFavoriteFolderDirectory();
    }

    /**
     * Refreshes the selected rail source without remounting page-owned regions.
     * Loaded account lists use one request; page sources are re-extracted from DOM.
     * History and Favorites restart at their first page.
     *
     * @param {VideoListSource} source
     * @returns {Promise<void>}
     */
    async refreshRail(source) {
      if (!this.enabled || !this.isWatchPage()) return;
      const pageKey = this.currentPageKey();
      if (source.root === null && ACCOUNT_SOURCE_ORDER.includes(source.kind)) {
        await this.accountSources.refreshSource(source.kind);
      }
      if (!this.enabled || !this.isWatchPage() || this.currentPageKey() !== pageKey) return;
      this.discovery.sourceItems.clear();
      const sources = SourceMerger.merge(
        this.discovery.findSources(),
        this.accountSources.currentSources()
      );
      this.layout.watchLaterAccountCount = this.accountSources.currentWatchLaterCount();
      this.layout.setSources(sources, false, this.activationControl, null);
    }

    /**
     * Expands an account source and reconciles its current rail.
     *
     * @param {string} sourceKind
     * @returns {Promise<number>} Revealed item count after the request.
     */
    async loadMoreAccountSource(sourceKind) {
      await this.accountSources.loadMore(sourceKind);
      this.scheduleReconcile(false, ReconcilePriority.URGENT);
      return this.accountSources.currentSource(sourceKind)?.items.length ?? 0;
    }

    /**
     * Loads one account continuation page for an open browse-panel search scan.
     * The page is retained without a discovery pass; the panel renders the
     * returned source and the rail syncs its expanded list when the panel closes.
     *
     * @param {VideoListSource} source
     * @returns {Promise<VideoListSource | null>}
     */
    async scanAccountSource(source) {
      if (!this.enabled || !this.isWatchPage() || !source ||
          source.root !== null || !source.pagination?.hasMore ||
          !ACCOUNT_SOURCE_ORDER.includes(source.kind)) {
        return null;
      }
      const kind = source.kind;
      const pageKey = this.currentPageKey();
      await this.accountSources.loadMore(kind, { notify: false });
      if (!this.enabled || !this.isWatchPage() || this.currentPageKey() !== pageKey) {
        return null;
      }
      const next = this.accountSources.currentSource(kind);
      if (!next) return null;
      if (kind === SourceKind.FAVORITES && next.folderId !== source.folderId) {
        return null;
      }
      this.layout.syncSourceItems(next);
      this.layout.refreshBrowsePanelSource(next);
      return next;
    }

    /**
     * Adds one card target to watch later without changing the current page.
     *
     * @param {string} targetUrl
     * @returns {Promise<void>}
     */
    async addWatchLaterItem(targetUrl) {
      await this.accountSources.addWatchLaterItem(
        targetUrl,
        this.resolveUiLanguage()
      );
      this.scheduleReconcile(false, ReconcilePriority.URGENT);
    }

    /**
     * Deletes one watch-later item without changing the current watch page.
     *
     * @param {string} aid
     * @param {OperationHistoryEntry | null} [redoEntry] Reapply a verified removal without recording it again.
     * @returns {Promise<void>}
     */
    async deleteWatchLaterItem(aid, redoEntry = null) {
      const recording = this.operationHistory.enabled && !redoEntry;
      const item = this.accountSources.records.get(SourceKind.WATCH_LATER).items
        .find((candidate) => candidate.watchLaterAid === aid);
      const targetUrl = item?.targetUrl ?? redoEntry?.targetUrl ?? BilibiliRoute.videoUrl({ aid });
      const accountId = recording ? await this.operationAccountId() : null;
      await this.accountSources.deleteWatchLaterItem(aid, () => {
        if (!this.layout.isRailLocated) return;
        const current = SourceAdapter.archiveIdentityForUrl(window.location.href);
        if (current && (current.key === SourceAdapter.archiveIdentityForUrl(targetUrl)?.key ||
            (current.queryName === "aid" && current.queryValue === aid))) {
          this.layout.cancelRailLocate();
        }
      });
      if (recording) this.operationHistory.record(OperationKind.REMOVE, {
        aid, accountId, targetUrl, title: item?.title || `av${aid}`
      });
      this.scheduleReconcile(false, ReconcilePriority.URGENT);
    }

    /** Verifies the signed-in account before recording or reversing an account operation. */
    async operationAccountId(expected = null) {
      const payload = await AccountSourceStore.fetchApiPayload(ACCOUNT_NAV_URL, undefined, this.performance);
      const accountId = FavoriteFolderPreference.normalizeId(payload?.data?.mid);
      if (payload?.code !== 0 || payload.data?.isLogin !== true || !accountId ||
          (expected && accountId !== expected)) {
        throw new Error(UiStrings.message(UiMessage.OPERATION_HISTORY_ACCOUNT_CHANGED, this.uiLanguage));
      }
      return accountId;
    }

    /**
     * Applies undo or redo to the original account target without creating another history entry.
     * @param {OperationHistoryEntry} entry
     * @param {boolean} undo
     */
    async applyHistoryOperation(entry, undo) {
      await this.operationAccountId(entry.accountId);
      if (!this.operationHistory.enabled) {
        throw new Error(UiStrings.message(UiMessage.OPERATION_HISTORY_DISABLED, this.uiLanguage));
      }
      if (entry.kind === OperationKind.FAVORITE) {
        await this.accountSources.setFavoriteMembership(entry.aid, entry.folderId, !undo);
        await this.syncHistoryFavoriteAction(entry, !undo);
      } else if (entry.kind === OperationKind.REMOVE) {
        if (undo) {
          await this.accountSources.addWatchLaterItem(BilibiliRoute.videoUrl({ aid: entry.aid }), this.uiLanguage);
        } else {
          return this.deleteWatchLaterItem(entry.aid, entry);
        }
      } else {
        throw new Error("Unknown reversible operation");
      }
      this.scheduleReconcile(false, ReconcilePriority.URGENT);
    }

    /** Keeps the current extension star consistent with a completed history operation. */
    async syncHistoryFavoriteAction(entry, saved) {
      const pageKey = this.currentPageKey();
      if (!this.enabled || this.layout.isVideoLoading ||
          (this.favoriteActionState?.aid !== entry.aid &&
            BilibiliRoute.playableIdentityForUrl(window.location.href) !==
              BilibiliRoute.playableIdentityForUrl(entry.targetUrl))) return;
      if (!saved) {
        try {
          // Another native save may have added the archive to a different folder.
          saved = await AccountSourceStore.isFavorite(entry.aid, undefined, this.performance);
        } catch (_error) {
          // The membership mutation already succeeded; a status read cannot undo it.
        }
      }
      if (!this.enabled || this.layout.isVideoLoading || this.currentPageKey() !== pageKey) return;
      this.clearFavoriteActionState();
      this.favoriteActionState = {
        pageKey, targetUrl: entry.targetUrl, accountId: entry.accountId, folderId: entry.folderId,
        directOnSingle: this.preferences.features.favoriteToSelectedFolder, clickTimer: null,
        aid: entry.aid, pending: false, saved, confirmed: true, controller: new AbortController(),
        waitingForNative: false, nativeDialog: null, nativeRevision: 0
      };
      this.updateFavoriteActionButton();
    }

    /**
     * Resolves and tracks the language used by extension-owned UI.
     *
     * @returns {string}
     */
    resolveUiLanguage() {
      const nextLanguage = LanguageResolver.resolve(this.document, this.preferences.language);

      if (nextLanguage !== this.uiLanguage) {
        this.uiLanguage = nextLanguage;

        if (this.enabled && this.isWatchPage()) {
          this.accountSources.refresh(nextLanguage, true);
        }
      }

      return this.uiLanguage;
    }

    /**
     * Renders the activation button as a floating start or retry control.
     */
    renderFloatingActivation() {
      if (this.document.hidden) return;
      if (!this.isWatchPage()) {
        this.activationControl.destroy();
        return;
      }

      BilibiliThemeSync.sync(this.document);
      this.activationControl.mountFloating(this.resolveUiLanguage());
      this.settingsView.update(this.preferences, this.enabled, this.uiLanguage);
      const settingsButton = this.settingsView.launcher();
      const performanceButton = this.settingsView.performanceWidget.launcher();
      UiControl.place(this.activationControl.floatingRoot, performanceButton, this.activationControl.button);
      UiControl.place(this.activationControl.floatingRoot, settingsButton, performanceButton);
    }

    /**
     * Returns true for Bilibili watch pages covered by this content script.
     *
     * @returns {boolean}
     */
    isWatchPage() {
      return BilibiliRoute.isWatchPage(window.location);
    }

    /**
     * Returns the navigation identity for a page session.
     *
     * @returns {string}
     */
    currentPageKey() {
      return (
        SourceAdapter.currentWatchRouteKey() ??
        `${window.location.origin}${window.location.pathname}${window.location.search}`
      );
    }
  }

  /**
   * @typedef {object} VideoItem
   * @property {string} targetUrl Required navigation target.
   * @property {string} title Required display title.
   * @property {string | null} thumbnailUrl Optional thumbnail image.
   * @property {string} sourceKind Closed source kind, or the site search card kind.
   * @property {boolean} [isCurrent] Native collection current-row marker.
   * @property {string | null} duration Optional compact duration.
   * @property {string | null} author Optional author label.
   * @property {string | null} viewCount Optional view count label.
   * @property {string | null} progress Optional watch progress label.
   * @property {number} [timestamp] Source ordering time in Unix milliseconds.
   * @property {number} [durationSeconds] Duration in whole seconds for filtering.
   * @property {string} [watchState] Closed WatchState value for account progress.
   * @property {string} [watchLaterAid] Archive id for watch-later removal.
   */

  /**
   * @typedef {object} VideoCardParts
   * @property {HTMLAnchorElement} link Main card navigation link.
   * @property {HTMLElement} thumb Thumbnail frame.
   * @property {HTMLImageElement} image Thumbnail image node.
   * @property {HTMLElement} placeholder Title fallback shown without an image.
   * @property {HTMLElement} duration Duration badge.
   * @property {HTMLElement} title Card title node.
   * @property {HTMLElement} meta Card metadata node.
   * @property {HTMLButtonElement} watchLaterButton Watch-later mutation button.
   */

  /**
   * @typedef {object} VideoCardRenderState
   * @property {string} targetUrl Current anchor navigation target.
   * @property {string} title Current title and fallback thumbnail text.
   * @property {string} thumbnailUrl Secure thumbnail URL or empty string.
   * @property {string} duration Compact duration text or empty string.
   * @property {string} metaText Rendered metadata line.
   * @property {string} watchLaterAction Watch-later card action or empty string.
   * @property {string} watchLaterActionKey Stable mutation key or empty string.
   * @property {string} watchLaterActionTargetUrl Add target URL or empty string.
   * @property {string} watchLaterActionLabel Accessible mutation label.
   * @property {boolean} isCurrent Whether the card matches the current target.
   */

  /**
   * @typedef {object} VideoListSource
   * @property {string} kind Closed source kind.
   * @property {string | null} [folderId] Account-validated favorite folder identity.
   * @property {string} [title] Selected folder title.
   * @property {boolean} [isDefaultFolder] Selected folder is Bilibili's default favorites.
   * @property {string} [status] Closed account-source loading state.
   * @property {boolean} [loaded] Initial folder request has completed.
   * @property {Element | null} root Page-owned source root for DOM sources.
   * @property {VideoItem[]} items Extracted ordered video items.
   * @property {SourcePagination} [pagination] Account-source continuation state.
   */

  /**
   * @typedef {object} SourcePagination
   * @property {boolean} hasMore Retained items or an account continuation remain.
   * @property {string} status Closed AccountSourceStatus value.
   */

  /**
   * @typedef {object} RailCardEntry
   * @property {VideoItem} item Source metadata, independent of rendered DOM.
   * @property {string} key Stable key including duplicate-route occurrence.
   * @property {boolean} isCurrent Whether this item matches the current target.
   */

  /**
   * @typedef {object} SourceMoreInteraction
   * @property {string} key Source instance being expanded.
   * @property {HTMLButtonElement} button Activated continuation control.
   * @property {boolean} keyboard Move focus if it remains on this control.
   * @property {Set<string>} cardKeys All revealed item keys before activation.
   */

  /**
   * @typedef {object} FavoriteActionState
   * @property {string} pageKey Originating watch route.
   * @property {string | null} accountId Account owning the selection, pending initial restoration.
   * @property {string} targetUrl Archive URL captured on the first click.
   * @property {string | null} folderId Selected folder captured on the first click, or restored on demand.
   * @property {boolean} directOnSingle Gesture mapping captured on the first click.
   * @property {number | null} clickTimer Delays the single-click action while a double click remains possible.
   * @property {string | null} aid Resolved archive id after a successful check or save.
   * @property {boolean} pending Disables duplicate direct saves.
   * @property {boolean} saved Confirmed favorite state until native state catches up.
   * @property {boolean} confirmed Whether the API result also overrides a stale native active star.
   * @property {AbortController} controller Cancels preparatory and status reads.
   * @property {boolean} waitingForNative A native dialog has been requested.
   * @property {Element | null} nativeDialog Observed page-owned dialog.
   * @property {number} nativeRevision Rejects status responses from an earlier dialog.
   */

  /**
   * @typedef {object} WatchAction
   * @property {string} kind Closed watch action kind.
   * @property {Element | null} trigger Page-owned native action trigger when present.
   * @property {Element | null} visualSource Native source for visual cloning.
   * @property {string[]} countSelectors Native count text probes.
   * @property {string | null} countText Displayed count text.
   * @property {string | null} [nativeCountText] Native count text inside cloned visuals.
   * @property {RegExp | null} [labelPattern] Native action label matcher.
   * @property {boolean} isActive Native active state.
   * @property {string} [watchLaterAddKey] Account watch-later add identity key.
   * @property {string} [watchLaterAddTargetUrl] Current archive URL to add.
   */

  /**
   * @typedef {object} HistoryCursor
   * @property {number} max Last history record identity.
   * @property {number} viewAt Last history view timestamp.
   * @property {string} business Bilibili cursor business value.
   */

  /**
   * @typedef {object} FavoriteFolder
   * @property {string} id Positive decimal media-list id.
   * @property {string} title Account-owned folder title.
   * @property {number | null} count Account media count, including unplayable entries.
   * @property {boolean} isDefault Bilibili's default-folder attribute.
   */

  /**
   * @typedef {object} FavoriteFolderDirectory
   * @property {string | null} accountId Authenticated account that owns these folders.
   * @property {FavoriteFolder[]} items Folders in Bilibili's returned order.
   * @property {boolean} requested The Favorites source has requested folder loading this session.
   * @property {string | null} requestedFolderId Navigation hint awaiting membership validation.
   * @property {boolean} loaded The directory has loaded successfully.
   * @property {string} status Closed AccountSourceStatus value.
   * @property {AbortController | null} controller Active directory request.
   * @property {Promise<void> | null} promise Shared completion for concurrent openings.
   */

  /**
   * @typedef {object} AccountSourceRecord
   * @property {string} kind Closed account source kind.
   * @property {VideoItem[]} items All retained valid items in API order.
   * @property {number} visibleCount Maximum number of retained items revealed in the rail.
   * @property {string | null} folderId Favorite folder identity.
   * @property {HistoryCursor | number | null} cursor Next history cursor or favorite page.
   * @property {Set<string>} cursorKeys Successfully consumed account continuations.
   * @property {number | null} watchLaterCount Full watch-later count when available.
   * @property {WatchLaterChanges | null} watchLaterChanges Add observation and refresh state.
   * @property {boolean} loaded Initial load completed, including advisory failure.
   * @property {string} status Closed AccountSourceStatus value.
   * @property {AbortController | null} controller Current source request.
   */

  /**
   * @typedef {object} WatchLaterChanges
   * @property {number} refreshStartedAt Latest list-request time in the document performance timeline.
   * @property {boolean} pendingRefresh An observed addition needs a newer list request.
   * @property {number} pendingAdditions Extension additions that will refresh on success.
   */

  /**
   * @typedef {object} AccountSourceFetchRecord
   * @property {string} kind Closed source kind.
   * @property {VideoListSource | null} source Account-backed source when the payload has valid items.
   * @property {HistoryCursor | number | null} cursor Next history cursor or favorite page.
   * @property {number | null} watchLaterCount Full watch-later count for the watch-later source.
   */

  /**
   * @typedef {object} UploaderInfo
   * @property {string} name Page-owned uploader display name.
   * @property {string | null} profileUrl Optional uploader profile URL.
   * @property {string | null} avatarUrl Optional secure avatar image URL.
   * @property {string | null} metaText Optional secondary uploader metadata.
   */

  /**
   * @typedef {object} VideoTag
   * @property {string} text Page-owned video tag label.
   * @property {string} href Safe absolute search URL.
   */

  /**
   * @typedef {object} AccountControl
   * @property {Element} trigger Page-owned native account trigger.
   */

  /**
   * @typedef {object} DiscoveredRegions
   * @property {Element | null} player Page-owned player region.
   * @property {string | null} title Current watch title.
   * @property {Element | null} description Page-owned video description region.
   * @property {VideoTag[]} tags Current watch video tag links.
   * @property {UploaderInfo | null} uploader Current watch uploader metadata.
   * @property {string | null} publishedAt Current watch publish date text.
   * @property {WatchAction[]} actions Page-owned watch action controls.
   * @property {AccountControl | null} accountControl Page-owned account control.
   * @property {Element | null} comments Page-owned comment region.
   * @property {string} commentState Closed comment pane render state.
   * @property {VideoListSource[]} sources Valid video-list sources.
   */

  /**
   * @typedef {object} SourceDefinition
   * @property {string} kind Closed source kind.
   * @property {string[]} selectors Root selector probes.
   * @property {RegExp} pattern Heading text pattern.
   */

  /**
   * @typedef {object} WatchActionDefinition
   * @property {string} kind Closed watch action kind.
   * @property {string[]} selectors Native action trigger probes.
   * @property {string[]} countSelectors Native count text probes.
   * @property {RegExp} labelPattern Native action label pattern.
   * @property {RegExp} activePattern Native active-state pattern.
   */

  /**
   * @typedef {object} ArchiveVideoIdentity
   * @property {string} key Per-session preview cache key.
   * @property {"bvid" | "aid"} queryName Bilibili video-info query name.
   * @property {string} queryValue Bilibili archive id query value.
   */

  /**
   * @typedef {object} VideoPreviewRecord
   * @property {"queued" | "loading" | "available" | "unavailable"} state
   * @property {ArchiveVideoIdentity} [identity] Queued or loading identity.
   * @property {string} [thumbnailUrl] Fetched archive cover URL.
   */

  /*
   * Node tests set this flag before loading the content script so pure
   * adapters can be exercised while the document stays in loading state.
   */
  if (window.__bibililiExposeInternals) {
    window.__bibililiInternals = Object.freeze({
      AccountSourceAdapter,
      AccountSourceStore,
      AccountSourceStatus,
      BibililiController,
      BrowseDateGrouping,
      BrowseDurationFilter,
      BrowseFilters,
      BrowseGrid,
      BrowsePanel,
      BrowseRowLayout,
      BrowseScope,
      BrowseStatusFilter,
      ListSearch,
      LayoutRoot,
      RailWindow,
      RegionDiscovery,
      SiteMode,
      SiteSearchSession,
      SourceAdapter,
      WatchActionKind,
      SourceKind,
      SourceMerger,
      VideoPreviewStore,
      WatchState
    });
  }

  if (!BilibiliRoute.isWatchPage(window.location)) {
    return;
  }

  const previousController = window.__bibililiController;
  if (previousController) {
    previousController.stop();
  }

  const startToken = Symbol("bibilili-start");
  window.__bibililiStartToken = startToken;
  const controller = new BibililiController(document);
  window.__bibililiController = controller;
  controller.prepareMount();

  const start = () => {
    if (window.__bibililiStartToken !== startToken) {
      return;
    }

    controller.readyHandler = null;
    controller.start();

    const refreshAfterCatalogLoad = () => {
      if (
        window.__bibililiStartToken !== startToken ||
        window.__bibililiController !== controller
      ) {
        return;
      }

      controller.scheduleReconcile(false, ReconcilePriority.LAZY, ReconcileCause.CATALOG);
    };

    void UiStrings.loadSupported().then(
      refreshAfterCatalogLoad,
      refreshAfterCatalogLoad
    );
  };

  if (document.readyState === "loading") {
    controller.readyHandler = start;
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
