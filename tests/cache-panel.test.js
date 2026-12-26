const assert = require("node:assert/strict");
const test = require("node:test");

const { FakeStorage, loadContentRuntime } = require("./helpers/content-runtime.js");
const { railFixture } = require("./helpers/rail-dom.js");

const { BibililiController, LayoutRoot, SourceKind, WatchActionKind } = loadContentRuntime();
const { SettingsPreference, CacheQuality, CacheContainer } = global.__bibililiStorageState;
const {
  CacheReadiness, CacheScope, CacheJobState, CacheLoginMode, CacheQualityNoteCode,
  CacheErrorCode, CacheClient, CachePoller
} = global.__bibililiCacheClient;
const { CacheController, CachePopupView } = global.__bibililiCache;
const {
  CACHE_PANEL_ID, CachePanel, sortEntriesNewestFirst, matchesEntryQuery, formatBytes
} = global.__bibililiCachePanel;
const { UiLanguage, UiMessage, UiStrings } = global.__bibililiI18n;

const WATCH_HREF = "https://www.bilibili.com/video/BV1xx411c7mD?p=1";

function readyStatus(overrides = {}) {
  return {
    serviceVersion: "0.2.0",
    readiness: CacheReadiness.READY,
    tools: {
      downloader: { name: "yt-dlp", available: true, version: "2025.03.01" },
      ffmpeg: { name: "ffmpeg", available: true, version: "7.1" }
    },
    cacheDir: "/Users/test/Movies/Bibilili",
    cacheDirAvailable: true,
    login: { mode: CacheLoginMode.NONE, browser: null, cookiesFile: null, error: null },
    concurrency: 1,
    activeJobs: 0,
    ...overrides
  };
}

function sampleEntries() {
  return [
    {
      id: "entry-old",
      recognized: true,
      watchId: "BV1older411c11",
      page: 1,
      title: "Older Rust Guide",
      uploader: "Alice",
      actualQuality: "720P",
      qualityNote: "480P–720P without login. Configure a login source in Settings → Cache.",
      container: "mp4",
      durationSeconds: 185,
      fileSizeBytes: 12 * 1024 * 1024,
      completedAt: "2026-12-17T08:00:00Z",
      mediaFilename: "Older Rust Guide [BV1older411c11-p1].mp4",
      mediaPath: "/Users/test/Movies/Bibilili/Older Rust Guide [BV1older411c11-p1].mp4",
      companions: { subtitles: [], cover: null }
    },
    {
      id: "entry-local",
      recognized: false,
      watchId: null,
      page: null,
      title: "Manual Recording Clip",
      uploader: null,
      actualQuality: null,
      qualityNote: null,
      container: "mkv",
      durationSeconds: null,
      fileSizeBytes: 512 * 1024,
      completedAt: "2026-12-18T12:30:00Z",
      mediaFilename: "Manual Recording Clip.mkv",
      mediaPath: "/Users/test/Movies/Bibilili/Manual Recording Clip.mkv",
      companions: { subtitles: [], cover: null }
    },
    {
      id: "entry-newest",
      recognized: true,
      watchId: "BV1xx411c7mD",
      page: 2,
      title: "Async Runtime Deep Dive",
      uploader: "Bob",
      actualQuality: "1080P",
      qualityNote: null,
      container: "mp4",
      durationSeconds: 3725,
      fileSizeBytes: 1610612736,
      completedAt: "2026-12-19T09:15:00Z",
      mediaFilename: "Async Runtime Deep Dive [BV1xx411c7mD-p2].mp4",
      mediaPath: "/Users/test/Movies/Bibilili/Async Runtime Deep Dive [BV1xx411c7mD-p2].mp4",
      companions: {
        subtitles: ["Async Runtime Deep Dive [BV1xx411c7mD-p2].zh-CN.srt"],
        cover: "Async Runtime Deep Dive [BV1xx411c7mD-p2].jpg"
      }
    }
  ];
}

function keyEvent(key, overrides = {}) {
  const event = {
    key,
    shiftKey: false,
    isComposing: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    defaultPrevented: false,
    propagationStopped: false,
    preventDefault() { event.defaultPrevented = true; },
    stopPropagation() { event.propagationStopped = true; },
    ...overrides
  };
  return event;
}

async function flushAsync(turns = 5) {
  for (let i = 0; i < turns; i += 1) await Promise.resolve();
}

async function cachePanelFixture(t, { entries = sampleEntries(), responder = null } = {}) {
  t.mock.method(global, "fetch", async (url) => ({ ok: true, json: async () => require(`../${url}`) }));
  await UiStrings.loadSupported();

  const fixture = railFixture(LayoutRoot, 2, SourceKind.PARTS);
  const { document } = fixture;
  document.documentElement = document.createElement("html");
  document.documentElement.clientWidth = 1280;
  document.documentElement.clientHeight = 720;
  document.documentElement.append(document.body);
  document.body.prepend = (...nodes) => {
    for (const node of nodes.reverse()) {
      node.parentElement = document.body;
      document.body.children.unshift(node);
    }
  };
  document.getElementById = (id) => {
    const walk = (node) => {
      if (node.id === id) return node;
      for (const child of node.children ?? []) {
        const hit = walk(child);
        if (hit) return hit;
      }
      return null;
    };
    return walk(document.documentElement);
  };
  document.querySelector = () => null;
  document.querySelectorAll = () => [];
  document.activeElement = document.body;

  const prevStorage = global.localStorage;
  const prevSession = global.sessionStorage;
  const prevLocation = global.location;
  const prevAdd = global.addEventListener;
  const prevRemove = global.removeEventListener;
  const prevResizeObserver = global.ResizeObserver;
  global.localStorage = new FakeStorage();
  global.sessionStorage = new FakeStorage();
  global.location = { href: WATCH_HREF };
  global.addEventListener = () => {};
  global.removeEventListener = () => {};
  global.ResizeObserver = class { observe() {} disconnect() {} };
  const prefs = SettingsPreference.defaults();
  prefs.features.localCache = true;
  SettingsPreference.write(prefs);

  const sent = [];
  const copied = [];
  let currentEntries = [...entries];

  const client = new CacheClient(async (message) => {
    sent.push(message);
    if (responder) {
      const custom = await responder(message);
      if (custom !== undefined) return custom;
    }
    if (message.op === "getPairingState") return { ok: true, data: { paired: true, port: 47123 } };
    if (message.op === "request") {
      const { method, path: apiPath, body } = message.payload;
      if (method === "GET" && apiPath === "/api/v1/status") return { ok: true, data: readyStatus() };
      if (method === "GET" && apiPath === "/api/v1/jobs") return { ok: true, data: { jobs: [] } };
      if (method === "GET" && apiPath === "/api/v1/entries") return { ok: true, data: { entries: currentEntries } };
      if (method === "POST" && apiPath === "/api/v1/jobs") {
        return {
          ok: true,
          data: {
            jobs: body.items.map((item, idx) => ({
              id: `job-recache-${idx + 1}`,
              watchId: item.watchId,
              page: item.page ?? null,
              title: item.title ?? item.watchId,
              scope: body.scope,
              requestedQuality: body.quality,
              state: CacheJobState.QUEUED,
              progress: 0,
              entryId: null,
              error: null
            }))
          }
        };
      }
      if (method === "DELETE" && apiPath.startsWith("/api/v1/entries/")) {
        const entryId = apiPath.slice("/api/v1/entries/".length);
        currentEntries = currentEntries.filter((entry) => entry.id !== entryId);
        return { ok: true, data: { ok: true } };
      }
    }
    return { ok: true, data: { ok: true } };
  });

  const timers = new Map();
  let nextTimerId = 1;
  const poller = new CachePoller(client, {
    intervalMs: 1500,
    setTimeout: (fn) => {
      const id = nextTimerId++;
      timers.set(id, fn);
      return id;
    },
    clearTimeout: (id) => timers.delete(id)
  });

  const controller = new BibililiController(document);
  controller.cacheController.destroy();
  controller.cachePopupView.dispose();

  const cacheController = new CacheController({
    client,
    poller,
    getPreferences: () => controller.preferences,
    onPreferencesChange: (next) => controller.setPreferences(next),
    getContext: () => ({
      href: global.location.href,
      title: "Current Video",
      uploader: "Uploader",
      partsItems: [],
      collectionItems: []
    }),
    onOpenPanel: () => controller.openCachePanel(),
    onChange: () => controller.layout.syncCacheActionButton()
  });
  poller.onSnapshot = (response) => cacheController.handleJobsSnapshot(response);

  const cachePopup = new CachePopupView(document, {
    controller: cacheController,
    onClose: () => controller.layout.syncCacheActionButton()
  });
  t.mock.method(cachePopup.panel, "position", () => {});

  controller.cacheController = cacheController;
  controller.cachePopupView = cachePopup;
  controller.layout.cacheController = cacheController;
  controller.layout.cachePopupView = cachePopup;

  // Mount real layout root with playable watch action button.
  controller.layout.ensure();
  const barAnchor = document.createElement("button");
  controller.layout.sourceBar.append(barAnchor);
  controller.layout.currentSources = [{ kind: SourceKind.PARTS, root: null, items: [] }];
  controller.layout.selectedSourceKind = SourceKind.PARTS;
  controller.layout.renderWatchActionGroup([], barAnchor);
  controller.layout.renderControlPlacement();
  controller.layout.cachePanel.copyText = async (_doc, text) => { copied.push(text); };

  t.after(() => {
    controller.stop();
    global.localStorage = prevStorage;
    global.sessionStorage = prevSession;
    global.location = prevLocation;
    global.addEventListener = prevAdd;
    global.removeEventListener = prevRemove;
    global.ResizeObserver = prevResizeObserver;
  });

  return {
    document,
    controller,
    layout: controller.layout,
    cacheController,
    cachePopup,
    cachePanel: controller.layout.cachePanel,
    sent,
    copied,
    timers,
    setEntries: (next) => { currentEntries = [...next]; }
  };
}

test("pure CachePanel helpers format bytes, sort newest first, and match normalized queries", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(1536), "1.5 KB");
  assert.equal(formatBytes(1610612736), "1.50 GB");

  const sorted = sortEntriesNewestFirst(sampleEntries());
  assert.deepEqual(sorted.map((e) => e.id), ["entry-newest", "entry-local", "entry-old"]);

  assert.equal(matchesEntryQuery(sorted[0], "async runtime"), true);
  assert.equal(matchesEntryQuery(sorted[0], "bv1xx411c7md"), true);
  assert.equal(matchesEntryQuery(sorted[1], "manual"), true);
  assert.equal(matchesEntryQuery(sorted[1], "bv1"), false);
  // Full-width characters normalize cleanly through NFKC.
  assert.equal(matchesEntryQuery(sorted[0], "ｂｖ１ｘｘ".normalize("NFKC").toLowerCase()), true);
});

test("opening from Cache Popup closes popup, loads entries newest first, and closing/disabling returns to idle zero requests", async (t) => {
  const { controller, layout, cacheController, cachePopup, cachePanel, sent, timers } = await cachePanelFixture(t);

  // Idle mounted watch page makes zero cache requests and panel stays closed & inert.
  assert.equal(sent.length, 0);
  assert.equal(cachePanel.isOpen, false);
  assert.equal(cachePanel.panel.id, CACHE_PANEL_ID);
  assert.equal(cachePanel.panel.getAttribute("aria-hidden"), "true");
  assert.equal(cachePanel.panel.getAttribute("inert"), "");
  assert.equal(cachePanel.panel.parentElement, layout.root);
  assert.ok(!Object.values(SourceKind).includes("cache"));

  // Open popup, then click "Open cache library".
  layout.actionButtons.get(WatchActionKind.CACHE).dispatch("click");
  await flushAsync();
  assert.equal(cachePopup.isOpen, true);

  cachePopup.openPanelButton.dispatch("click");
  await flushAsync();

  assert.equal(cachePopup.isOpen, false);
  assert.equal(cachePanel.isOpen, true);
  assert.equal(cachePanel.panel.dataset.open, "true");
  assert.equal(cachePanel.scrim.dataset.open, "true");
  assert.equal(cachePanel.panel.getAttribute("aria-hidden"), "false");
  assert.equal(cachePanel.panel.getAttribute("inert"), null);
  assert.equal(cacheController.openSurfaces.has("panel"), true);
  assert.equal(cachePanel.document.activeElement, cachePanel.searchInput);

  // Entries render newest first: entry-newest -> entry-local -> entry-old.
  const rows = [...cachePanel.list.children];
  assert.deepEqual(rows.map((row) => row.dataset.entryId), ["entry-newest", "entry-local", "entry-old"]);
  assert.equal(cachePanel.count.textContent, UiStrings.message(UiMessage.BROWSE_ITEM_COUNT_LABEL, "en", ["3"]));

  // Recognized entry shows clickable watch title, Watch page link, P2, watchId, quality, size, duration, companions, and Re-cache.
  const newest = cachePanel.entryRows.get("entry-newest");
  assert.equal(newest.row.dataset.recognized, "true");
  assert.equal(newest.title.tagName, "a");
  assert.equal(newest.title.target, "_blank");
  assert.equal(newest.title.rel, "noopener noreferrer");
  assert.equal(newest.title.href, "https://www.bilibili.com/video/BV1xx411c7mD?p=2");
  assert.equal(newest.title.textContent, "Async Runtime Deep Dive");
  assert.equal(newest.watchLink.hidden, false);
  assert.equal(newest.watchLink.href, "https://www.bilibili.com/video/BV1xx411c7mD?p=2");
  assert.equal(newest.watchLink.target, "_blank");
  assert.equal(newest.watchLink.rel, "noopener noreferrer");
  assert.equal(newest.watchLink.textContent, UiStrings.message(UiMessage.CACHE_OPEN_VIDEO_BUTTON, "en"));
  assert.equal(newest.pageBadge.hidden, false);
  assert.equal(newest.pageBadge.textContent, "P2");
  assert.equal(newest.idBadge.textContent, "BV1xx411c7mD");
  assert.equal(newest.localBadge.hidden, true);
  assert.match(newest.meta.textContent, /1080P/);
  assert.match(newest.meta.textContent, /1\.50 GB/);
  assert.match(newest.meta.textContent, /1:02:05/);
  assert.equal(newest.companions.hidden, false);
  assert.equal(newest.subtitlesBadge.hidden, false);
  assert.equal(newest.coverBadge.hidden, false);
  assert.equal(newest.recacheButton.hidden, false);

  // Recognized entry with qualityNote renders it visibly.
  const older = cachePanel.entryRows.get("entry-old");
  assert.equal(older.qualityNote.hidden, false);
  assert.match(older.qualityNote.textContent, /Configure a login source/);

  // Unrecognized local file shows plain title, hidden watch link, Local file badge & container/size metadata, NO watchId/page/companions/Re-cache.
  const local = cachePanel.entryRows.get("entry-local");
  assert.equal(local.row.dataset.recognized, "false");
  assert.equal(local.title.tagName, "span");
  assert.equal(local.watchLink.hidden, true);
  assert.equal(local.localBadge.hidden, false);
  assert.equal(local.localBadge.textContent, UiStrings.message(UiMessage.CACHE_LOCAL_FILE_BADGE, "en"));
  assert.equal(local.pageBadge.hidden, true);
  assert.equal(local.idBadge.hidden, true);
  assert.equal(local.companions.hidden, true);
  assert.equal(local.recacheButton.hidden, true);
  assert.match(local.meta.textContent, /MKV/);
  assert.match(local.meta.textContent, /512 KB/);

  // Closing panel releases surface and stops polling so idle page sends zero more requests.
  cachePanel.close(false);
  assert.equal(cachePanel.isOpen, false);
  assert.equal(cacheController.openSurfaces.has("panel"), false);
  assert.equal(timers.size, 0);
  const countAfterClose = sent.length;
  await flushAsync();
  assert.equal(sent.length, countAfterClose);

  // Turning Local Cache off closes an open CachePanel and prevents reopening.
  layout.openCachePanel();
  await flushAsync();
  assert.equal(cachePanel.isOpen, true);
  controller.setPreferences({
    ...controller.preferences,
    features: { ...controller.preferences.features, localCache: false }
  });
  assert.equal(cachePanel.isOpen, false);
  assert.equal(layout.openCachePanel(), false);
  cachePanel.open();
  assert.equal(cachePanel.isOpen, false, "direct CachePanel.open stays closed when localCache is off");
  controller.setPreferences({
    ...controller.preferences,
    features: { ...controller.preferences.features, localCache: true }
  });

  // Reopening and then disabling/destroying layout cleanly closes & removes panel and stays usable on re-enable.
  layout.openCachePanel();
  await flushAsync();
  assert.equal(cachePanel.isOpen, true);
  layout.destroy();
  assert.equal(cachePanel.isOpen, false);
  assert.equal(cacheController.openSurfaces.has("panel"), false);
  assert.equal(layout.cacheController, cacheController, "layout retains cacheController across disable/re-enable");
});

test("search filters by title and watchId with Unicode normalization, live count, empty state, and clear", async (t) => {
  const { layout, cachePanel } = await cachePanelFixture(t);
  layout.openCachePanel();
  await flushAsync();

  // Match by case-insensitive watchId (including full-width NFKC normalization).
  cachePanel.searchInput.value = "ＢＶ１ＯＬＤＥＲ";
  cachePanel.searchInput.dispatch("input");
  assert.deepEqual([...cachePanel.list.children].map((r) => r.dataset.entryId), ["entry-old"]);
  assert.equal(cachePanel.count.textContent, "1 of 3");
  assert.equal(cachePanel.emptyState.hidden, true);

  // Match by title substring (including unrecognized local files).
  cachePanel.searchInput.value = "recording";
  cachePanel.searchInput.dispatch("input");
  assert.deepEqual([...cachePanel.list.children].map((r) => r.dataset.entryId), ["entry-local"]);
  assert.equal(cachePanel.count.textContent, "1 of 3");

  // No matches shows empty state and Clear search button.
  cachePanel.searchInput.value = "does-not-exist";
  cachePanel.searchInput.dispatch("input");
  assert.equal(cachePanel.list.hidden, true);
  assert.equal(cachePanel.emptyState.hidden, false);
  assert.equal(cachePanel.emptyText.textContent, UiStrings.message(UiMessage.CACHE_PANEL_NO_MATCHES, "en"));
  assert.equal(cachePanel.clearSearchButton.hidden, false);
  assert.equal(cachePanel.count.textContent, "0 of 3");

  // Clicking Clear search restores all entries and focuses the search input.
  cachePanel.clearSearchButton.dispatch("click");
  assert.equal(cachePanel.searchInput.value, "");
  assert.equal(cachePanel.list.hidden, false);
  assert.equal([...cachePanel.list.children].length, 3);
  assert.equal(cachePanel.document.activeElement, cachePanel.searchInput);
});

test("keyboard isolation, Escape two-step close with focus restoration, Tab trap, and scrim dismissal", async (t) => {
  const { document, layout, cachePanel } = await cachePanelFixture(t);
  const cacheButton = layout.actionButtons.get(WatchActionKind.CACHE);

  layout.openCachePanel();
  await flushAsync();

  // Regular keys stop propagation so Bilibili player shortcuts never fire.
  const spaceDown = keyEvent(" ");
  cachePanel.panel.dispatch("keydown", spaceDown);
  assert.equal(spaceDown.propagationStopped, true);

  const spaceUp = keyEvent(" ");
  cachePanel.panel.dispatch("keyup", spaceUp);
  assert.equal(spaceUp.propagationStopped, true);

  // Tab wraps from last visible control back to first, and Shift+Tab wraps first to last.
  const controls = cachePanel.focusableControls();
  assert.ok(controls.length >= 3);
  document.activeElement = controls[controls.length - 1];
  const tabForward = keyEvent("Tab");
  cachePanel.panel.dispatch("keydown", tabForward);
  assert.equal(tabForward.defaultPrevented, true);
  assert.equal(document.activeElement, controls[0]);

  const tabBackward = keyEvent("Tab", { shiftKey: true });
  cachePanel.panel.dispatch("keydown", tabBackward);
  assert.equal(tabBackward.defaultPrevented, true);
  assert.equal(document.activeElement, controls[controls.length - 1]);

  // First Escape clears non-empty search without closing panel.
  cachePanel.searchInput.value = "rust";
  cachePanel.searchInput.dispatch("input");
  const firstEsc = keyEvent("Escape");
  cachePanel.panel.dispatch("keydown", firstEsc);
  assert.equal(firstEsc.defaultPrevented, true);
  assert.equal(cachePanel.isOpen, true);
  assert.equal(cachePanel.searchInput.value, "");
  assert.equal(document.activeElement, cachePanel.searchInput);

  // Second Escape closes panel and restores focus to the launching watch action button.
  const secondEsc = keyEvent("Escape");
  cachePanel.panel.dispatch("keydown", secondEsc);
  assert.equal(cachePanel.isOpen, false);
  assert.equal(document.activeElement, cacheButton);

  // Reopen and verify scrim click stops propagation and dismisses panel without hitting underlying player.
  layout.openCachePanel();
  await flushAsync();
  const findEvent = keyEvent("f", { metaKey: true });
  let selected = false;
  cachePanel.searchInput.select = () => { selected = true; };
  layout.handleBrowseShortcut(findEvent);
  assert.equal(findEvent.defaultPrevented, true);
  assert.equal(findEvent.propagationStopped, true);
  assert.equal(selected, true);
  assert.equal(layout.browsePanel.isOpen, false);

  const scrimPointer = keyEvent("");
  cachePanel.scrim.dispatch("pointerdown", scrimPointer);
  assert.equal(scrimPointer.propagationStopped, true);
  const scrimClick = keyEvent("");
  cachePanel.scrim.dispatch("click", scrimClick);
  assert.equal(scrimClick.propagationStopped, true);
  assert.equal(cachePanel.isOpen, false);
});

test("row actions Open, Reveal, Copy path, Re-cache, and Delete confirmation never navigate or change selected source", async (t) => {
  const { document, layout, cacheController, cachePanel, sent, copied } = await cachePanelFixture(t);
  let navigated = false;
  layout.onVideoCardNavigate = () => { navigated = true; };

  layout.openCachePanel();
  await flushAsync();

  const newest = cachePanel.entryRows.get("entry-newest");
  const local = cachePanel.entryRows.get("entry-local");
  const initialSource = layout.selectedSourceKind;

  // Open & Reveal call service endpoints without navigating or changing source.
  newest.openButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.payload?.method === "POST" && m.payload?.path === "/api/v1/entries/entry-newest/open"));

  local.revealButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.payload?.method === "POST" && m.payload?.path === "/api/v1/entries/entry-local/reveal"));

  // Copy path copies exact local mediaPath and displays confirmation banner.
  newest.copyPathButton.dispatch("click");
  await flushAsync();
  assert.deepEqual(copied, ["/Users/test/Movies/Bibilili/Async Runtime Deep Dive [BV1xx411c7mD-p2].mp4"]);
  assert.equal(cachePanel.statusBanner.hidden, false);
  assert.equal(cachePanel.statusBanner.textContent, UiStrings.message(UiMessage.CACHE_PATH_COPIED, "en"));

  // Re-cache submits recache:true for the recognized entry and keeps existing entry intact.
  newest.recacheButton.dispatch("click");
  await flushAsync();
  const recacheReq = sent.find((m) => m.payload?.method === "POST" && m.payload?.path === "/api/v1/jobs");
  assert.ok(recacheReq);
  assert.equal(recacheReq.payload.body.recache, true);
  assert.deepEqual(recacheReq.payload.body.items[0], {
    watchId: "BV1xx411c7mD", page: 2, title: "Async Runtime Deep Dive", uploader: "Bob"
  });
  assert.equal(cachePanel.statusBanner.textContent, UiStrings.message(UiMessage.CACHE_RECACHE_QUEUED, "en"));
  assert.ok(cacheController.entries.some((e) => e.id === "entry-newest"));

  // Delete requires inline confirmation: first click opens confirm bar without calling DELETE.
  local.deleteButton.dispatch("click");
  assert.equal(local.confirmBar.hidden, false);
  assert.equal(sent.some((m) => m.payload?.method === "DELETE"), false);

  // Cancel dismisses confirmation without deleting.
  local.cancelDeleteButton.dispatch("click");
  assert.equal(local.confirmBar.hidden, true);
  assert.equal(sent.some((m) => m.payload?.method === "DELETE"), false);

  // Confirm calls DELETE, removes row immediately, and moves focus out of removed row to search input.
  local.deleteButton.dispatch("click");
  document.activeElement = local.confirmDeleteButton;
  local.confirmDeleteButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.payload?.method === "DELETE" && m.payload?.path === "/api/v1/entries/entry-local"));
  assert.equal(cacheController.entries.some((e) => e.id === "entry-local"), false);
  assert.equal(cachePanel.entryRows.has("entry-local"), false);
  assert.equal(document.activeElement, cachePanel.searchInput);

  // Verify zero navigation and unchanged video-list source throughout all actions.
  assert.equal(navigated, false);
  assert.equal(global.location.href, WATCH_HREF);
  assert.equal(layout.selectedSourceKind, initialSource);
});

test("CachePanel renders non-ready remedy, expandable error details, and localized zh-Hans/zh-Hant labels", async (t) => {
  const { layout, cachePanel } = await cachePanelFixture(t, {
    responder: async (message) => {
      if (message.op === "request" && message.payload.path === "/api/v1/status") {
        return { ok: false, error: { code: CacheErrorCode.DISCONNECTED, detail: "connect ECONNREFUSED 127.0.0.1:47123" } };
      }
      return undefined;
    }
  });

  layout.setLanguage(UiLanguage.SIMPLIFIED_CHINESE);
  layout.openCachePanel();
  await flushAsync();

  assert.equal(cachePanel.title.textContent, UiStrings.message(UiMessage.CACHE_PANEL_TITLE, UiLanguage.SIMPLIFIED_CHINESE));
  assert.equal(cachePanel.statusNotice.box.hidden, false);
  assert.equal(cachePanel.statusNotice.text.textContent, UiStrings.message(UiMessage.CACHE_DISCONNECTED_REMEDY, UiLanguage.SIMPLIFIED_CHINESE));
  assert.equal(cachePanel.statusNotice.details.details.hidden, false);
  assert.equal(cachePanel.statusNotice.details.body.textContent, "connect ECONNREFUSED 127.0.0.1:47123");
  assert.equal(cachePanel.openFolderButton.disabled, true);

  layout.setLanguage(UiLanguage.TRADITIONAL_CHINESE);
  assert.equal(cachePanel.title.textContent, UiStrings.message(UiMessage.CACHE_PANEL_TITLE, UiLanguage.TRADITIONAL_CHINESE));
  assert.equal(cachePanel.emptyText.textContent, UiStrings.message(UiMessage.CACHE_PANEL_EMPTY, UiLanguage.TRADITIONAL_CHINESE));
});

test("CachePanel renders shared live queue above entries, filters jobs by query, validates watch URLs, localizes quality notes, disables active re-cache, and opens Cache settings", async (t) => {
  const entries = [
    {
      id: "entry-coded",
      recognized: true,
      watchId: "BV1xx411c7mD",
      page: 2,
      title: "Async Runtime Deep Dive",
      actualQuality: "480P",
      requestedQuality: CacheQuality.P1080,
      qualityNoteCode: CacheQualityNoteCode.BELOW_CEILING_NO_LOGIN,
      container: "mp4",
      fileSizeBytes: 1024,
      completedAt: "2026-12-19T09:15:00Z",
      mediaFilename: "a.mp4",
      mediaPath: "/tmp/a.mp4",
      companions: {}
    },
    {
      id: "entry-unsafe",
      recognized: true,
      watchId: "BV1safe00001",
      page: 1,
      sourceUrl: "https://evil.example/video/BV1safe00001",
      title: "Unsafe Source URL",
      container: "mp4",
      fileSizeBytes: 1024,
      completedAt: "2026-12-18T09:15:00Z",
      mediaFilename: "b.mp4",
      mediaPath: "/tmp/b.mp4",
      companions: {}
    }
  ];
  let jobsSnapshot = [
    {
      id: "job-recaching",
      watchId: "BV1xx411c7mD",
      page: 2,
      title: "Async Runtime Deep Dive",
      scope: CacheScope.CURRENT_PART,
      requestedQuality: CacheQuality.P1080,
      state: CacheJobState.DOWNLOADING,
      progress: 45.2,
      speed: "3.0MiB/s",
      eta: 30
    },
    {
      id: "job-failed-only",
      watchId: "BV1onlyfail1",
      page: 1,
      title: "Only Failed Job",
      scope: CacheScope.CURRENT_PART,
      requestedQuality: CacheQuality.BEST,
      state: CacheJobState.FAILED,
      error: { code: CacheErrorCode.LOGIN_REQUIRED, detail: "expired cookies" }
    }
  ];
  let settingsOpened = 0;
  const { layout, cacheController, cachePanel, sent } = await cachePanelFixture(t, {
    entries,
    responder: async (message) => {
      if (message.op !== "request") return undefined;
      if (message.payload.method === "GET" && message.payload.path === "/api/v1/jobs") {
        return { ok: true, data: { jobs: jobsSnapshot } };
      }
      if (message.payload.method === "POST" && message.payload.path === "/api/v1/jobs/clear-finished") {
        jobsSnapshot = jobsSnapshot.filter((j) => j.state !== CacheJobState.FAILED && j.state !== CacheJobState.COMPLETED);
        return { ok: true, data: { removedCount: 1 } };
      }
      return undefined;
    }
  });
  cacheController.options.onOpenSettings = () => { settingsOpened += 1; };

  layout.setLanguage(UiLanguage.SIMPLIFIED_CHINESE);
  layout.openCachePanel();
  await flushAsync(20);

  // Queue renders above entries list inside scroll.
  assert.equal(cachePanel.queue.section.hidden, false);
  assert.equal(cachePanel.scroll.children[0], cachePanel.queue.section);
  assert.equal(cachePanel.queue.clearFinishedButton.hidden, false);

  // Active job disables matching entry's Re-cache button and displays live progress.
  const coded = cachePanel.entryRows.get("entry-coded");
  assert.equal(coded.recacheButton.disabled, true);
  assert.equal(coded.recacheButton.textContent, "下载中 45%");
  assert.equal(coded.qualityNote.textContent, "已下载 480P（目标 1080P）；在缓存设置中配置 Bilibili 登录来源可获取更高画质。");
  assert.equal(coded.qualityNoteSettingsButton.hidden, false);

  // Unsafe external sourceUrl is rejected -> plain span title and hidden Watch page button.
  const unsafe = cachePanel.entryRows.get("entry-unsafe");
  assert.equal(unsafe.title.tagName, "span");
  assert.equal(unsafe.watchLink.hidden, true);

  // Searching a job-only match keeps emptyState hidden even when zero entries match.
  cachePanel.searchInput.value = "onlyfail";
  cachePanel.searchInput.dispatch("input");
  assert.equal(cachePanel.list.hidden, true);
  assert.equal(cachePanel.queue.section.hidden, false);
  assert.deepEqual([...cachePanel.queue.rows.keys()], ["job-failed-only"]);
  assert.equal(cachePanel.emptyState.hidden, true);

  // Clear finished works from the panel queue header.
  cachePanel.queue.clearFinishedButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.op === "request" && m.payload.method === "POST" && m.payload.path === "/api/v1/jobs/clear-finished"));
  assert.equal(cachePanel.queue.section.hidden, true);
  assert.equal(cachePanel.emptyState.hidden, false);

  // Panel header Cache settings button closes panel and delegates to controller.openSettings().
  cachePanel.settingsButton.dispatch("click");
  assert.equal(cachePanel.isOpen, false);
  assert.equal(settingsOpened, 1);

  // Inline Cache settings button on entry quality note also closes panel and opens settings.
  cachePanel.clearSearch();
  layout.openCachePanel();
  await flushAsync();
  cachePanel.entryRows.get("entry-coded").qualityNoteSettingsButton.dispatch("click");
  assert.equal(cachePanel.isOpen, false);
  assert.equal(settingsOpened, 2);
});
