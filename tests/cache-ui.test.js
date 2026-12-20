const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const { FakeStorage, loadContentRuntime } = require("./helpers/content-runtime.js");
const { railFixture } = require("./helpers/rail-dom.js");

const { BibililiController, LayoutRoot, SourceKind, WatchActionKind } = loadContentRuntime();
const {
  SettingsPreference, SettingsViewMode, SettingsTab, SettingsTabPreference,
  CacheQuality, CacheContainer
} = global.__bibililiStorageState;
const {
  CacheReadiness, CacheScope, CacheJobState, CacheLoginMode, CacheErrorCode,
  CacheClient, CachePoller
} = global.__bibililiCacheClient;
const { CacheController, CachePopupView, CacheUiHelpers } = global.__bibililiCache;
const { formatEta } = CacheUiHelpers;
const { UiLanguage, UiMessage, UiStrings } = global.__bibililiI18n;

const WATCH_HREF = "https://www.bilibili.com/video/BV1xx411c7mD?p=1";

/** Builds a ready StatusResponse matching `bibilili-cache`. */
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

/** Creates a wired BibililiController + fake relay responder using RailElement. */
async function cacheUiFixture(t, {
  href = WATCH_HREF,
  viewMode = SettingsViewMode.FULLY_FLEDGED,
  localCache = true,
  responder = null,
  partsItems = [],
  collectionItems = []
} = {}) {
  t.mock.method(global, "fetch", async (url) => ({ ok: true, json: async () => require(`../${url}`) }));
  await UiStrings.loadSupported();

  const fixture = railFixture(LayoutRoot, 2, SourceKind.PARTS);
  const { document } = fixture;
  document.documentElement = document.createElement("html");
  document.documentElement.clientWidth = 1280;
  document.documentElement.clientHeight = 720;
  document.documentElement.append(document.body);

  const prevStorage = global.localStorage;
  const prevSession = global.sessionStorage;
  const prevLocation = global.location;
  const prevAdd = global.addEventListener;
  const prevRemove = global.removeEventListener;
  global.localStorage = new FakeStorage();
  global.sessionStorage = new FakeStorage();
  global.location = { href };
  global.addEventListener = () => {};
  global.removeEventListener = () => {};

  const prefs = SettingsPreference.defaults();
  prefs.viewMode = viewMode;
  prefs.features.localCache = localCache;
  SettingsPreference.write(prefs);

  const sent = [];
  const defaultResponder = async (message) => {
    if (message.op === "hasPermission") return { ok: true, data: { granted: true } };
    if (message.op === "requestPermission") return { ok: true, data: { granted: true } };
    if (message.op === "getPairingState") return { ok: true, data: { paired: true, port: 47123 } };
    if (message.op === "setPairing") {
      return { ok: true, data: { paired: Boolean(message.payload?.token ?? true), port: message.payload?.port ?? 47123 } };
    }
    if (message.op === "request") {
      const { method, path: apiPath, body } = message.payload;
      if (method === "GET" && apiPath === "/api/v1/status") return { ok: true, data: readyStatus() };
      if (method === "GET" && apiPath === "/api/v1/jobs") return { ok: true, data: { jobs: [] } };
      if (method === "GET" && apiPath === "/api/v1/entries") return { ok: true, data: { entries: [] } };
      if (method === "PATCH" && apiPath === "/api/v1/config") {
        return {
          ok: true,
          data: readyStatus({
            ...(body.login ? { login: { ...body.login, error: null } } : {}),
            ...(body.concurrency ? { concurrency: body.concurrency } : {}),
            ...(body.cacheDir ? { cacheDir: body.cacheDir } : {})
          })
        };
      }
      if (method === "POST" && apiPath === "/api/v1/folder/reveal") return { ok: true, data: { ok: true } };
      if (method === "POST" && apiPath === "/api/v1/temp/clear") return { ok: true, data: { removedCount: 3 } };
    }
    return { ok: true, data: {} };
  };

  const client = new CacheClient(async (message) => {
    sent.push(message);
    if (responder) {
      const custom = await responder(message);
      if (custom !== undefined) return custom;
    }
    return defaultResponder(message);
  });

  const timers = new Map();
  let nextTimerId = 1;
  const fakeSetTimeout = (fn, delay) => {
    const id = nextTimerId++;
    timers.set(id, { fn, delay });
    return id;
  };
  const fakeClearTimeout = (id) => timers.delete(id);

  const controller = new BibililiController(document);
  // Replace default client & poller so zero real timers or runtime calls happen.
  controller.cacheController.poller.dispose();
  controller.cacheController.client = client;
  controller.cacheController.poller = new CachePoller(client, {
    intervalMs: 1000,
    onSnapshot: (response) => controller.cacheController.handleJobsSnapshot(response),
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout
  });

  t.after(() => {
    controller.stop();
    global.localStorage = prevStorage;
    global.sessionStorage = prevSession;
    global.location = prevLocation;
    global.addEventListener = prevAdd;
    global.removeEventListener = prevRemove;
  });

  t.mock.method(controller, "refreshAccountSources", () => {});
  t.mock.method(controller, "scheduleReconcile", () => {});

  const layout = controller.layout;
  layout.root = document.body;
  layout.sourceBar = document.createElement("div");
  layout.actionGroup = document.createElement("div");
  layout.rail = fixture.rail;
  layout.currentTitle = "Test Watch Video";
  layout.currentUploader = { name: "Test Creator" };
  layout.currentSources = [
    ...(partsItems.length ? [{ kind: SourceKind.PARTS, root: null, items: partsItems }] : []),
    ...(collectionItems.length ? [{ kind: SourceKind.COLLECTION, root: null, items: collectionItems }] : [])
  ];
  document.body.append(layout.sourceBar);
  layout.createRailControls();
  layout.createDockUtilities();
  const anchor = document.createElement("button");
  layout.sourceBar.append(anchor);
  layout.currentActions = [WatchActionKind.LIKE, WatchActionKind.SHARE].map((kind) => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    return { kind, trigger, countText: "10" };
  });
  t.mock.method(layout, "updateActionVisual", () => true);
  controller.settingsView.update(controller.preferences, true, UiLanguage.ENGLISH);
  layout.renderWatchActionGroup(layout.currentActions, anchor);
  layout.renderControlPlacement();

  const fireNextPoll = async () => {
    const entry = timers.entries().next().value;
    if (!entry) return false;
    const [id, timer] = entry;
    timers.delete(id);
    timer.fn();
    await controller.cacheController.poller.inFlight;
    return true;
  };

  return {
    controller,
    cacheController: controller.cacheController,
    cachePopup: controller.cachePopupView,
    settingsView: controller.settingsView,
    layout,
    document,
    anchor,
    sent,
    timers,
    fireNextPoll
  };
}

/** Flushes queued microtasks so async controller retest/entry fetches settle. */
async function flushAsync() {
  for (let i = 0; i < 6; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

test("manifest loads content-cache.js right after content-controls.js and before content-settings.js", () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../manifest.json"), "utf8"));
  const scripts = manifest.content_scripts[0].js;
  const controlsIndex = scripts.indexOf("src/content-controls.js");
  const cacheIndex = scripts.indexOf("src/content-cache.js");
  const settingsIndex = scripts.indexOf("src/content-settings.js");
  assert.ok(controlsIndex >= 0);
  assert.equal(cacheIndex, controlsIndex + 1);
  assert.ok(cacheIndex < settingsIndex);
});

test("localCache defaults off: Cache tab and dock action stay absent with zero cache requests", async (t) => {
  const { controller, cachePopup, settingsView, layout, anchor, sent, timers } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.CONCISE,
    localCache: false
  });

  assert.equal(SettingsPreference.defaults().features.localCache, false);
  assert.equal(controller.preferences.features.localCache, false);
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE), undefined);

  layout.renderWatchActionGroup(layout.currentActions, anchor);
  layout.syncCacheActionButton();
  layout.toggleCachePopup();
  assert.equal(cachePopup.isOpen, false);
  assert.equal(controller.openCachePanel(), false);
  controller.setPreferences({
    ...controller.preferences,
    features: { ...controller.preferences.features, thumbnails: false }
  });
  // Opening Settings on the Features tab must still make zero cache requests and retain Action bar row.
  settingsView.toggle(anchor);
  await flushAsync();
  assert.equal((await controller.cacheController.savePairing("tok", 47123)).error.code, CacheErrorCode.PERMISSION_REQUIRED);
  assert.equal((await controller.cacheController.updateServiceConfig({ concurrency: 2 })).error.code, CacheErrorCode.PERMISSION_REQUIRED);
  assert.equal((await controller.cacheController.revealFolder()).error.code, CacheErrorCode.PERMISSION_REQUIRED);
  assert.equal(sent.length, 0);
  assert.equal(timers.size, 0);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, true);
  assert.equal(settingsView.cacheView.root, null);
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, true, "Action bar hides Cache row while disabled");
  assert.equal(controller.preferences.pinnedActions.cache, true, "Cache placement preference remains preserved");
});

test("Local cache switch requests permission synchronously on enable, reverts on denial, and cleans up on disable", async (t) => {
  let resolvePermission = null;
  let requestCalls = 0;
  const { controller, cacheController, cachePopup, settingsView, layout, document, anchor, sent, timers } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    localCache: false,
    responder: (message) => {
      if (message.op === "requestPermission") {
        requestCalls += 1;
        return new Promise((resolve) => { resolvePermission = resolve; });
      }
      if (message.op === "request" && message.payload.path === "/api/v1/jobs") {
        return {
          ok: true,
          data: {
            jobs: [{
              id: "job-active",
              watchId: "BV1xx411c7mD",
              page: 1,
              title: "Active Video",
              scope: CacheScope.CURRENT_PART,
              requestedQuality: CacheQuality.BEST,
              state: CacheJobState.DOWNLOADING,
              progress: 25
            }]
          }
        };
      }
      return undefined;
    }
  });
  t.mock.method(cachePopup.panel, "position", () => {});
  t.mock.method(settingsView.panel, "position", () => {});

  settingsView.toggle(anchor);
  const toggle = settingsView.localCacheInput;
  assert.ok(toggle, "Local cache switch exists in Features");
  assert.equal(toggle.checked, false);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, true);

  // Turning ON invokes requestPermission synchronously inside the change event and disables switch while pending.
  toggle.checked = true;
  toggle.dispatch("change");
  assert.equal(requestCalls, 1, "requestPermission must be sent synchronously before any await");
  assert.equal(toggle.disabled, true);
  assert.equal(controller.preferences.features.localCache, false);
  settingsView.render();
  assert.equal(toggle.checked, true, "intervening render preserves pending checked visual state");

  // Denied permission reverts switch cleanly and leaves Cache tab and dock action hidden.
  resolvePermission({ ok: true, data: { granted: false } });
  await flushAsync();
  assert.equal(toggle.disabled, false);
  assert.equal(toggle.checked, false);
  assert.equal(controller.preferences.features.localCache, false);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, true);
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE), undefined);
  assert.equal(sent.filter((m) => m.op === "request").length, 0);

  // Granted permission persists localCache: true, reveals Cache tab between Actions and History, and mounts dock button.
  toggle.checked = true;
  toggle.dispatch("change");
  assert.equal(requestCalls, 2);
  resolvePermission({ ok: true, data: { granted: true } });
  await flushAsync();
  assert.equal(toggle.disabled, false);
  assert.equal(toggle.checked, true);
  assert.equal(controller.preferences.features.localCache, true);
  assert.equal(SettingsPreference.read().features.localCache, true);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, false);
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, false, "Action bar shows Cache row once enabled");
  const tabKeys = [...settingsView.tabs.keys()];
  assert.equal(tabKeys.indexOf(SettingsTab.CACHE), tabKeys.indexOf(SettingsTab.ACTIONS) + 1);
  assert.equal(tabKeys.indexOf(SettingsTab.OPERATION_HISTORY), tabKeys.indexOf(SettingsTab.CACHE) + 1);

  layout.renderWatchActionGroup(layout.currentActions, anchor);
  assert.ok(layout.actionButtons.get(WatchActionKind.CACHE), "dock cache button mounts once enabled");

  // Switching to Concise keeps Cache tab available while localCache is enabled.
  controller.setPreferences({ ...controller.preferences, viewMode: SettingsViewMode.CONCISE });
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, false);

  // Open Cache Popup to start active polling, then open Settings on Cache tab and focus inside it.
  layout.actionButtons.get(WatchActionKind.CACHE).dispatch("click");
  await flushAsync();
  assert.equal(cachePopup.isOpen, true);
  assert.ok(timers.size > 0, "active job armed poller");

  settingsView.toggle(anchor);
  settingsView.selectTab(SettingsTab.CACHE);
  await flushAsync();
  assert.equal(settingsView.cacheView.active, true);
  settingsView.cacheView.retestButton.focus();
  assert.equal(document.activeElement, settingsView.cacheView.retestButton);

  // Turning OFF immediately hides Cache tab (returning to Features + focus), removes dock button, closes popup, stops polling.
  const callsBeforeDisable = requestCalls;
  toggle.checked = false;
  toggle.dispatch("change");
  assert.equal(requestCalls, callsBeforeDisable, "disabling must not prompt for permission");
  assert.equal(controller.preferences.features.localCache, false);
  assert.equal(settingsView.tab, SettingsTab.FEATURES);
  assert.equal(SettingsTabPreference.read(), SettingsTab.FEATURES);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, true);
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, true, "Action bar hides Cache row when disabled");
  assert.equal(document.activeElement, settingsView.tabs.get(SettingsTab.FEATURES));
  assert.equal(settingsView.cacheView.active, false);
  assert.equal(cachePopup.isOpen, false);
  assert.equal(timers.size, 0, "disabling Local cache halts polling immediately");
  assert.equal(cacheController.jobs.length, 0);

  layout.renderWatchActionGroup(layout.currentActions, anchor);
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE), undefined, "dock cache button is removed when off");

  // Re-enable, move Cache to More, focus its Action bar button, then disable via storage sync.
  toggle.checked = true;
  toggle.dispatch("change");
  resolvePermission({ ok: true, data: { granted: true } });
  await flushAsync();
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, false);
  settingsView.selectTab(SettingsTab.ACTIONS);
  const cachePlacementButton = settingsView.actions.get(WatchActionKind.CACHE).button;
  cachePlacementButton.dispatch("click");
  assert.equal(controller.preferences.pinnedActions.cache, false);
  cachePlacementButton.focus();
  assert.equal(document.activeElement, cachePlacementButton);

  SettingsPreference.write({
    ...controller.preferences,
    features: { ...controller.preferences.features, localCache: false }
  });
  controller.onStorageChange({ key: SettingsPreference.key, storageArea: global.localStorage });
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, true);
  assert.equal(document.activeElement, settingsView.tabs.get(SettingsTab.ACTIONS));
  assert.equal(controller.preferences.pinnedActions.cache, false, "hidden row retains saved placement");
});

test("startup permission check disables stale localCache without sending HTTP requests", async (t) => {
  const { controller, cacheController, settingsView, layout, anchor, sent, timers } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    localCache: true,
    responder: async (message) => {
      if (message.op === "hasPermission") return { ok: true, data: { granted: false } };
      return undefined;
    }
  });
  t.mock.method(settingsView.panel, "position", () => {});

  assert.equal(controller.preferences.features.localCache, true);
  assert.ok(layout.actionButtons.get(WatchActionKind.CACHE));
  settingsView.toggle(anchor);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, false);
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, false);

  const ok = await cacheController.verifyEnabledPermission();
  assert.equal(ok, false);
  assert.equal(controller.preferences.features.localCache, false);
  assert.equal(SettingsPreference.read().features.localCache, false);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, true);
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).row.hidden, true);
  assert.equal(settingsView.localCacheInput.checked, false);
  assert.equal(timers.size, 0);
  assert.equal(sent.filter((m) => m.op === "request").length, 0);

  layout.renderWatchActionGroup(layout.currentActions, anchor);
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE), undefined);
});

test("external permission revocation turns localCache off cleanly on retest and hides Cache surfaces", async (t) => {
  let revoked = false;
  const { controller, cachePopup, settingsView, layout, anchor, timers } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    localCache: true,
    responder: async (message) => {
      if (revoked && message.op === "request") {
        return { ok: false, error: { code: CacheErrorCode.PERMISSION_REQUIRED, detail: null } };
      }
      return undefined;
    }
  });
  t.mock.method(cachePopup.panel, "position", () => {});
  t.mock.method(settingsView.panel, "position", () => {});

  settingsView.toggle(anchor);
  settingsView.selectTab(SettingsTab.CACHE);
  await flushAsync();
  assert.equal(settingsView.tab, SettingsTab.CACHE);
  assert.equal(controller.preferences.features.localCache, true);

  // Simulate external permission revocation in browser settings, then retest.
  revoked = true;
  settingsView.cacheView.retestButton.dispatch("click");
  await flushAsync();

  assert.equal(controller.preferences.features.localCache, false);
  assert.equal(SettingsPreference.read().features.localCache, false);
  assert.equal(settingsView.tab, SettingsTab.FEATURES);
  assert.equal(settingsView.tabs.get(SettingsTab.CACHE).hidden, true);
  assert.equal(settingsView.localCacheInput.checked, false);
  assert.equal(settingsView.cacheView.active, false);
  assert.equal(timers.size, 0);
  layout.renderWatchActionGroup(layout.currentActions, anchor);
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE), undefined);
});

test("CacheSettingsView renders readiness remedies, pairing without leaking tokens, login errors, tools, defaults, and folder actions", async (t) => {
  let currentStatus = {
    ok: false,
    error: { code: CacheErrorCode.UNAUTHORIZED, detail: "Bearer mismatch" }
  };
  let pairingState = { paired: false, port: 47123 };

  const { controller, settingsView, anchor, sent } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    responder: async (message) => {
      if (message.op === "getPairingState") return { ok: true, data: pairingState };
      if (message.op === "setPairing") {
        pairingState = {
          paired: Boolean(message.payload.token || pairingState.paired),
          port: message.payload.port ?? pairingState.port
        };
        currentStatus = {
          ok: true,
          data: readyStatus({
            readiness: CacheReadiness.MISSING_DOWNLOADER,
            tools: {
              downloader: { name: "yt-dlp", available: false, version: null },
              ffmpeg: { name: "ffmpeg", available: false, version: null }
            },
            login: {
              mode: CacheLoginMode.COOKIES_FILE,
              browser: null,
              cookiesFile: "/missing/cookies.txt",
              error: { code: CacheErrorCode.COOKIE_SOURCE_ERROR, detail: "cookies file not found" }
            }
          })
        };
        return { ok: true, data: pairingState };
      }
      if (message.op === "request" && message.payload.path === "/api/v1/status") return currentStatus;
      return undefined;
    }
  });

  settingsView.toggle(anchor);
  settingsView.selectTab(SettingsTab.CACHE);
  await flushAsync();

  const view = settingsView.cacheView;
  // Unauthorized state shows label, remedy, and expandable raw detail.
  assert.equal(view.readinessBadge.dataset.readiness, CacheReadiness.UNAUTHORIZED);
  assert.equal(view.statusNotice.box.hidden, false);
  assert.equal(view.statusNotice.text.textContent, UiStrings.message(UiMessage.CACHE_UNAUTHORIZED_REMEDY, "en"));
  assert.equal(view.statusNotice.details.details.hidden, false);
  assert.equal(view.statusNotice.details.body.textContent, "Bearer mismatch");
  assert.equal(view.tokenInput.type, "password");
  assert.equal(view.tokenInput.value, "");

  // Save pairing: sends token & port, clears input immediately, never exposes saved token, and retests.
  view.tokenInput.value = "  secret-token-xyz  ";
  view.portInput.value = "47125";
  view.pairingButton.dispatch("click");
  await flushAsync();

  const setPairingMsg = sent.find((msg) => msg.op === "setPairing");
  assert.deepEqual(setPairingMsg.payload, { token: "secret-token-xyz", port: 47125 });
  assert.equal(view.tokenInput.value, "", "pairing token must be cleared after save");
  assert.equal(view.pairingButton.textContent, UiStrings.message(UiMessage.CACHE_PAIRING_REPAIR_BUTTON, "en"));

  // Missing tools show install hints, login failure shows error & detail, version & folder path display.
  assert.equal(view.readinessBadge.dataset.readiness, CacheReadiness.MISSING_DOWNLOADER);
  assert.equal(view.ytdlpHint.hidden, false);
  assert.equal(view.ffmpegHint.hidden, false);
  assert.equal(view.versionText.textContent.includes("0.2.0"), true);
  assert.equal(view.folderInput.value, "/Users/test/Movies/Bibilili");
  assert.equal(view.statusNotice.link.hidden, true);
  assert.equal(view.loginStatus.dataset.state, "error");
  assert.equal(view.loginDetails.body.textContent, "cookies file not found");

  // Apply login source change -> PATCH /api/v1/config.
  view.loginModeSelect.value = CacheLoginMode.BROWSER;
  view.loginModeSelect.dispatch("change");
  assert.equal(view.browserRow.hidden, false);
  assert.equal(view.cookiesFileRow.hidden, true);
  view.browserInput.value = "chrome:Default";
  view.loginSaveButton.dispatch("click");
  await flushAsync();
  const loginPatch = sent.find((msg) => msg.op === "request" && msg.payload.method === "PATCH" && msg.payload.body?.login);
  assert.deepEqual(loginPatch.payload.body.login, { mode: "browser", browser: "chrome:Default", cookiesFile: null });

  // Default preferences persist in SettingsPreference.cache, and concurrency syncs to service config.
  view.qualitySelect.value = CacheQuality.P1080;
  view.qualitySelect.dispatch("change");
  view.containerSelect.value = CacheContainer.MKV;
  view.containerSelect.dispatch("change");
  view.subtitlesSwitch.checked = false;
  view.subtitlesSwitch.dispatch("change");
  view.coverSwitch.checked = false;
  view.coverSwitch.dispatch("change");
  view.concurrencySelect.value = "2";
  view.concurrencySelect.dispatch("change");
  await flushAsync();

  assert.deepEqual(SettingsPreference.read().cache, {
    quality: CacheQuality.P1080,
    container: CacheContainer.MKV,
    subtitles: false,
    cover: false,
    concurrency: 2
  });
  const concPatch = sent.find((msg) => msg.op === "request" && msg.payload.method === "PATCH" && msg.payload.body?.concurrency === 2);
  assert.ok(concPatch, "concurrency change syncs to service config when connected");

  // Reveal folder & Clear temporary files.
  view.revealFolderButton.dispatch("click");
  view.clearTempButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((msg) => msg.op === "request" && msg.payload.path === "/api/v1/folder/reveal"));
  assert.ok(sent.some((msg) => msg.op === "request" && msg.payload.path === "/api/v1/temp/clear"));
  assert.equal(view.folderStatus.textContent, "Cleared 3 temporary item(s).");
});

test("WatchActionKind.CACHE sits after Watch Later, follows Action bar/More placement, and prioritizes active progress over cached mark", async (t) => {
  const { controller, cacheController, layout, settingsView, anchor } = await cacheUiFixture(t);

  // Present on playable watch routes after watch later in WATCH_ACTION_ORDER.
  const button = layout.actionButtons.get(WatchActionKind.CACHE);
  assert.ok(button, "cache button mounts on playable routes");
  assert.equal(button.parentElement, layout.actionGroup);
  assert.equal(button.dataset.cacheState, "idle");
  assert.equal(button.getAttribute("aria-label"), "Cache");
  assert.equal(button.querySelector(".bibilili-cache-action-badge").hidden, true);

  // Settings Action bar lists Cache last in Watch actions with extension icon.
  settingsView.ensure();
  settingsView.render();
  const actionKinds = [...settingsView.actions.keys()];
  assert.equal(actionKinds.at(-1), WatchActionKind.CACHE);
  assert.equal(actionKinds.at(-2), WatchActionKind.WATCH_LATER);
  assert.equal(settingsView.actions.get(WatchActionKind.CACHE).visual.dataset.iconKind, WatchActionKind.CACHE);

  // Completed entry shows non-color checkmark badge + localized accessible label.
  cacheController.entries = [{
    id: "entry-1",
    recognized: true,
    watchId: "BV1xx411c7mD",
    page: 1,
    title: "Test Watch Video",
    actualQuality: "1080P",
    qualityNote: null
  }];
  cacheController.notify();
  assert.equal(button.dataset.cacheState, "cached");
  assert.equal(button.querySelector(".bibilili-cache-action-badge").hidden, false, "non-color checkmark mark is visible");
  assert.equal(button.getAttribute("aria-label"), "Cache: Cached · 1080P");

  // Active job takes precedence over cached mark with non-color percentage text + accessible state.
  cacheController.jobs = [{
    id: "job-1",
    watchId: "BV1xx411c7mD",
    page: 1,
    title: "Test Watch Video",
    scope: CacheScope.CURRENT_PART,
    requestedQuality: CacheQuality.BEST,
    state: CacheJobState.DOWNLOADING,
    progress: 45.6,
    speed: "4.2MiB/s",
    eta: 18
  }];
  cacheController.notify();
  assert.equal(button.dataset.cacheState, "active");
  assert.equal(button.querySelector(".bibilili-cache-action-badge").hidden, true);
  assert.equal(button.querySelector(".bibilili-action-count").textContent, "46%");
  assert.equal(button.querySelector(".bibilili-action-count").hidden, false);
  assert.equal(button.getAttribute("aria-label"), "Cache: Downloading 46%");

  // Moving Cache to More keeps the same button node and anchors popup to More button.
  controller.setPreferences({
    ...controller.preferences,
    pinnedActions: { ...controller.preferences.pinnedActions, cache: false }
  });
  layout.renderWatchActionGroup(layout.currentActions, anchor);
  layout.renderControlPlacement();
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE), button);
  assert.equal(button.parentElement, layout.moreWatchGroup);
  assert.equal(layout.cacheAnchor(), layout.moreButton);

  // Non-playable URL omits the cache action.
  global.location = { href: "https://www.bilibili.com/list/watchlater" };
  assert.equal(layout.currentCacheAction(), null);

  // Bangumi episode route exposes the cache action.
  global.location = { href: "https://www.bilibili.com/bangumi/play/ep12345" };
  assert.deepEqual(layout.currentCacheAction().cacheTarget, { watchId: "ep12345", page: null });
});

test("CachePopupView handles readiness states, scope counts, >20 confirmation, cached entry actions, queue actions, raw error details, and footer hooks", async (t) => {
  const partsItems = Array.from({ length: 3 }, (_, idx) => ({
    targetUrl: `https://www.bilibili.com/video/BV1xx411c7mD?p=${idx + 1}`,
    title: `Part ${idx + 1}`
  }));
  const collectionItems = Array.from({ length: 25 }, (_, idx) => ({
    targetUrl: `https://www.bilibili.com/video/BV1col0000${String(idx + 1).padStart(2, "0")}`,
    title: `Collection Video ${idx + 1}`
  }));

  let serviceStatus = readyStatus({ readiness: CacheReadiness.MISSING_FFMPEG });
  let jobsSnapshot = [
    {
      id: "job-active",
      watchId: "BV1other00001",
      page: 1,
      title: "Active Download",
      scope: CacheScope.CURRENT_PART,
      requestedQuality: CacheQuality.P1080,
      state: CacheJobState.DOWNLOADING,
      progress: 62,
      speed: "5.5MiB/s",
      eta: 75,
      entryId: null,
      error: null
    },
    {
      id: "job-failed",
      watchId: "BV1other00002",
      page: 1,
      title: "Failed Video",
      scope: CacheScope.ALL_PARTS,
      requestedQuality: CacheQuality.BEST,
      state: CacheJobState.FAILED,
      progress: 20,
      speed: null,
      eta: null,
      entryId: null,
      error: { code: CacheErrorCode.DOWNLOADER_FAILED, detail: "HTTP Error 412: Precondition Failed" }
    },
    {
      id: "job-done",
      watchId: "BV1xx411c7mD",
      page: 1,
      title: "Test Watch Video",
      scope: CacheScope.CURRENT_PART,
      requestedQuality: CacheQuality.P1080,
      state: CacheJobState.COMPLETED,
      progress: 100,
      speed: null,
      eta: 0,
      entryId: "entry-current",
      actualQuality: "480P",
      qualityNote: "Downloaded 480P without Bilibili login; configure a browser profile or cookies file for 1080P and higher streams.",
      error: null
    }
  ];
  let entriesSnapshot = [{
    id: "entry-current",
    recognized: true,
    watchId: "BV1xx411c7mD",
    page: 1,
    title: "Test Watch Video",
    requestedQuality: CacheQuality.P1080,
    actualQuality: "480P",
    qualityNote: "Downloaded 480P without Bilibili login; configure a browser profile or cookies file for 1080P and higher streams."
  }];

  const { controller, cachePopup, layout, sent, timers, fireNextPoll } = await cacheUiFixture(t, {
    partsItems,
    collectionItems,
    responder: async (message) => {
      if (message.op !== "request") return undefined;
      const { method, path: apiPath, body } = message.payload;
      if (method === "GET" && apiPath === "/api/v1/status") return { ok: true, data: serviceStatus };
      if (method === "GET" && apiPath === "/api/v1/jobs") return { ok: true, data: { jobs: jobsSnapshot } };
      if (method === "GET" && apiPath === "/api/v1/entries") return { ok: true, data: { entries: entriesSnapshot } };
      if (method === "POST" && apiPath === "/api/v1/jobs") {
        const created = body.items.map((item, index) => ({
          id: `job-new-${index}`,
          watchId: item.watchId,
          page: item.page ?? null,
          title: item.title ?? item.watchId,
          scope: body.scope,
          requestedQuality: body.quality,
          state: CacheJobState.QUEUED,
          progress: null,
          speed: null,
          eta: null,
          entryId: null,
          error: null
        }));
        jobsSnapshot = [...created, ...jobsSnapshot];
        return { ok: true, data: { jobs: created } };
      }
      if (method === "POST" && apiPath === "/api/v1/jobs/job-active/cancel") {
        jobsSnapshot = jobsSnapshot.filter((j) => j.id !== "job-active");
        return { ok: true, data: { canceled: true } };
      }
      if (method === "POST" && apiPath === "/api/v1/jobs/job-failed/retry") {
        const retried = { ...jobsSnapshot.find((j) => j.id === "job-failed"), state: CacheJobState.QUEUED, error: null };
        jobsSnapshot = jobsSnapshot.map((j) => (j.id === "job-failed" ? retried : j));
        return { ok: true, data: { job: retried } };
      }
      if (method === "POST" && /\/api\/v1\/entries\/.+\/(open|reveal)$/.test(apiPath)) {
        return { ok: true, data: { ok: true } };
      }
      return undefined;
    }
  });

  t.mock.method(cachePopup.panel, "position", () => {});

  // Click watch action button to open CachePopupView.
  layout.actionButtons.get(WatchActionKind.CACHE).dispatch("click");
  await flushAsync();
  assert.equal(cachePopup.isOpen, true);

  // Non-ready state shows badge + remedy and disables primary Cache button.
  assert.equal(cachePopup.readinessBadge.dataset.readiness, CacheReadiness.MISSING_FFMPEG);
  assert.equal(cachePopup.statusNotice.box.hidden, false);
  assert.equal(cachePopup.statusNotice.text.textContent, UiStrings.message(UiMessage.CACHE_MISSING_FFMPEG_REMEDY, "en"));
  assert.equal(cachePopup.startButton.disabled, true);

  // Retest transitions to Ready -> notice hides, Cache button enables.
  serviceStatus = readyStatus();
  cachePopup.retestButton.dispatch("click");
  await flushAsync();
  assert.equal(cachePopup.readinessBadge.dataset.readiness, CacheReadiness.READY);
  assert.equal(cachePopup.statusNotice.box.hidden, true);
  assert.equal(cachePopup.startButton.disabled, false);

  // Completed entry banner shows actual quality, qualityNote, and Open/Reveal/Re-cache actions.
  assert.equal(cachePopup.cachedBox.hidden, false);
  assert.equal(cachePopup.cachedSummary.textContent, "Cached · 480P");
  assert.ok(cachePopup.cachedQualityNote.textContent.includes("without Bilibili login"));
  cachePopup.cachedOpenButton.dispatch("click");
  cachePopup.cachedRevealButton.dispatch("click");
  cachePopup.cachedRecacheButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.op === "request" && m.payload.path === "/api/v1/entries/entry-current/open"));
  assert.ok(sent.some((m) => m.op === "request" && m.payload.path === "/api/v1/entries/entry-current/reveal"));
  const recachePost = sent.find(
    (m) => m.op === "request" && m.payload.method === "POST" && m.payload.path === "/api/v1/jobs" && m.payload.body?.recache === true
  );
  assert.ok(recachePost);
  assert.deepEqual(recachePost.payload.body.items[0].watchId, "BV1xx411c7mD");

  // Scope options display exact counts for All parts (3) and Collection (25).
  const scopeTexts = [...cachePopup.scopeSelect.children].map((opt) => [opt.value, opt.textContent]);
  assert.deepEqual(scopeTexts, [
    [CacheScope.CURRENT_PART, "Current part"],
    [CacheScope.ALL_PARTS, "All parts (3 videos)"],
    [CacheScope.COLLECTION, "Collection (25 videos)"]
  ]);

  // Selecting Collection (25 > 20) requires inline confirmation before enqueueing.
  cachePopup.scopeSelect.value = CacheScope.COLLECTION;
  cachePopup.scopeSelect.dispatch("change");
  assert.equal(cachePopup.startButton.textContent, "Cache 25 videos");
  const postsBefore = sent.filter((m) => m.op === "request" && m.payload.method === "POST" && m.payload.path === "/api/v1/jobs").length;
  cachePopup.startButton.dispatch("click");
  await flushAsync();
  assert.equal(cachePopup.confirmBar.hidden, false);
  assert.equal(cachePopup.confirmText.textContent, "Add 25 videos to the cache queue?");
  assert.equal(sent.filter((m) => m.op === "request" && m.payload.method === "POST" && m.payload.path === "/api/v1/jobs").length, postsBefore);

  // Confirming submits all 25 items.
  cachePopup.confirmAcceptButton.dispatch("click");
  await flushAsync();
  assert.equal(cachePopup.confirmBar.hidden, true);
  const batchPost = sent.filter((m) => m.op === "request" && m.payload.method === "POST" && m.payload.path === "/api/v1/jobs").at(-1);
  assert.equal(batchPost.payload.body.scope, CacheScope.COLLECTION);
  assert.equal(batchPost.payload.body.items.length, 25);

  // Queue rows show progress/speed/ETA, Cancel on active, Retry + expandable raw detail on failed, Open/Reveal on completed.
  const activeRow = cachePopup.jobRows.get("job-active");
  assert.ok(activeRow.meta.textContent.includes("62%"));
  assert.ok(activeRow.meta.textContent.includes("5.5MiB/s"));
  assert.ok(activeRow.meta.textContent.includes("ETA 1:15"));
  assert.equal(activeRow.cancelButton.hidden, false);
  assert.equal(activeRow.retryButton.hidden, true);

  const failedRow = cachePopup.jobRows.get("job-failed");
  assert.equal(failedRow.retryButton.hidden, false);
  assert.equal(failedRow.errorText.textContent, UiStrings.message(UiMessage.CACHE_ERROR_DOWNLOADER_FAILED, "en"));
  assert.equal(failedRow.errorDetails.details.hidden, false);
  assert.equal(failedRow.errorDetails.body.textContent, "HTTP Error 412: Precondition Failed");

  const doneRow = cachePopup.jobRows.get("job-done");
  assert.equal(doneRow.openButton.hidden, false);
  assert.equal(doneRow.revealButton.hidden, false);

  activeRow.cancelButton.dispatch("click");
  failedRow.retryButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.op === "request" && m.payload.path === "/api/v1/jobs/job-active/cancel"));
  assert.ok(sent.some((m) => m.op === "request" && m.payload.path === "/api/v1/jobs/job-failed/retry"));

  // Footer buttons: Open cache library invokes Phase 3 hook and closes popup; Open cache folder reveals folder.
  let panelOpened = 0;
  controller.onOpenCachePanel = () => { panelOpened += 1; return true; };
  cachePopup.openFolderButton.dispatch("click");
  await flushAsync();
  assert.ok(sent.some((m) => m.op === "request" && m.payload.path === "/api/v1/folder/reveal"));

  cachePopup.openPanelButton.dispatch("click");
  assert.equal(panelOpened, 1);
  assert.equal(cachePopup.isOpen, false);

  // Closing the popup leaves active jobs polling until all jobs settle.
  assert.ok(timers.size > 0, "active jobs keep polling after popup closes");
  jobsSnapshot = jobsSnapshot.map((job) => ({ ...job, state: CacheJobState.COMPLETED, entryId: "entry-current" }));
  await fireNextPoll();
  await flushAsync();
  assert.equal(timers.size, 0, "poller stops once no active jobs or open surfaces remain");
});

test("formatEta formats durations cleanly", () => {
  assert.equal(formatEta(null), "");
  assert.equal(formatEta(0), "");
  assert.equal(formatEta(9), "0:09");
  assert.equal(formatEta(75), "1:15");
  assert.equal(formatEta(3665), "1:01:05");
});

test("Local Cache action labels and popup UI update in place for zh-Hans and zh-Hant", async (t) => {
  const { controller, cachePopup, layout } = await cacheUiFixture(t, {
    responder: async (message) => {
      if (message.op === "request" && message.payload.path === "/api/v1/entries") {
        return {
          ok: true,
          data: {
            entries: [{
              id: "e1",
              recognized: true,
              watchId: "BV1xx411c7mD",
              page: 1,
              title: "Test",
              actualQuality: "1080P",
              qualityNote: null
            }]
          }
        };
      }
      return undefined;
    }
  });
  t.mock.method(cachePopup.panel, "position", () => {});
  const button = layout.actionButtons.get(WatchActionKind.CACHE);
  button.dispatch("click");
  await flushAsync();

  for (const [language, expectedActionLabel, expectedPanelButton] of [
    [UiLanguage.SIMPLIFIED_CHINESE, "缓存：已缓存 · 1080P", "打开缓存库"],
    [UiLanguage.TRADITIONAL_CHINESE, "快取：已快取 · 1080P", "開啟快取庫"]
  ]) {
    layout.setLanguage(language);
    controller.setPreferences({ ...controller.preferences, language });
    assert.equal(button.getAttribute("aria-label"), expectedActionLabel);
    assert.equal(cachePopup.openPanelButton.textContent, expectedPanelButton);
  }
});

test("completed jobs with deleted entries do not loop GET /api/v1/entries or resurrect deleted entries", async (t) => {
  let entriesCalls = 0;
  let resolveEntries = null;
  let jobsSnapshot = [{
    id: "job-1",
    watchId: "BV1xx411c7mD",
    page: 1,
    title: "Test Watch Video",
    scope: CacheScope.CURRENT_PART,
    requestedQuality: CacheQuality.P1080,
    state: CacheJobState.COMPLETED,
    progress: 100,
    entryId: "entry-deleted",
    actualQuality: "1080P",
    qualityNote: null,
    error: null
  }];
  let entriesSnapshot = [];

  const { cacheController, cachePopup, layout, fireNextPoll } = await cacheUiFixture(t, {
    responder: async (message) => {
      if (message.op !== "request") return undefined;
      if (message.payload.path === "/api/v1/jobs") return { ok: true, data: { jobs: jobsSnapshot } };
      if (message.payload.path === "/api/v1/entries") {
        entriesCalls += 1;
        if (resolveEntries === "defer") {
          return new Promise((resolve) => { resolveEntries = () => resolve({ ok: true, data: { entries: entriesSnapshot } }); });
        }
        return { ok: true, data: { entries: entriesSnapshot } };
      }
      return undefined;
    }
  });
  t.mock.method(cachePopup.panel, "position", () => {});

  // Open popup when a completed job exists whose file was deleted on disk.
  layout.actionButtons.get(WatchActionKind.CACHE).dispatch("click");
  await flushAsync();
  const initialCalls = entriesCalls;
  assert.ok(initialCalls >= 1);
  assert.equal(cacheController.entriesLoaded, true);
  assert.equal(cacheController.pendingEntryRefresh, false);

  // Deleted entry must NOT be resurrected from completed job history once entries are loaded.
  assert.equal(cacheController.currentRouteMatch().completedEntry, null);
  assert.equal(layout.actionButtons.get(WatchActionKind.CACHE).dataset.cacheState, "idle");
  assert.equal(cachePopup.cachedBox.hidden, true);

  // Subsequent poll ticks must NOT re-request GET /api/v1/entries for the already-seen completed job.
  await fireNextPoll();
  await flushAsync();
  await fireNextPoll();
  await flushAsync();
  assert.equal(entriesCalls, initialCalls, "no repeated entries scans for already-seen completed jobs");

  // While a brand-new job completes and its entries refresh is still pending, fallback temporarily shows it,
  // then defers to scanned entries once refreshEntries resolves.
  resolveEntries = "defer";
  jobsSnapshot = [
    {
      id: "job-2",
      watchId: "BV1xx411c7mD",
      page: 1,
      title: "Test Watch Video",
      scope: CacheScope.CURRENT_PART,
      requestedQuality: CacheQuality.P1080,
      state: CacheJobState.COMPLETED,
      progress: 100,
      entryId: "entry-new",
      actualQuality: "1080P",
      qualityNote: null,
      error: null
    },
    ...jobsSnapshot
  ];
  await fireNextPoll();
  assert.equal(entriesCalls, initialCalls + 1, "newly completed job triggers one entries refresh");
  assert.equal(cacheController.pendingEntryRefresh, true);
  assert.equal(cacheController.currentRouteMatch().completedEntry?.id, "entry-new");

  // Resolve entries with the new file absent (e.g. deleted immediately) -> fallback clears and no loop occurs.
  resolveEntries();
  await flushAsync();
  assert.equal(cacheController.pendingEntryRefresh, false);
  assert.equal(cacheController.currentRouteMatch().completedEntry, null);
  await fireNextPoll();
  await flushAsync();
  assert.equal(entriesCalls, initialCalls + 1);
});

test("closed cache surfaces skip re-renders on poll ticks and active CacheSettingsView renders once per notification", async (t) => {
  const { cacheController, cachePopup, settingsView, layout, anchor, fireNextPoll } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    responder: async (message) => {
      if (message.op === "request" && message.payload.path === "/api/v1/jobs") {
        return {
          ok: true,
          data: {
            jobs: [{
              id: "job-run",
              watchId: "BV1xx411c7mD",
              page: 1,
              title: "Running Video",
              scope: CacheScope.CURRENT_PART,
              requestedQuality: CacheQuality.BEST,
              state: CacheJobState.DOWNLOADING,
              progress: 30,
              speed: "2.0MiB/s",
              eta: 20,
              entryId: null,
              error: null
            }]
          }
        };
      }
      return undefined;
    }
  });
  t.mock.method(cachePopup.panel, "position", () => {});
  t.mock.method(settingsView.panel, "position", () => {});

  // Open then close popup while a job stays active; mount then close settings Cache tab.
  layout.actionButtons.get(WatchActionKind.CACHE).dispatch("click");
  await flushAsync();
  cachePopup.close();

  settingsView.toggle(anchor);
  settingsView.selectTab(SettingsTab.CACHE);
  await flushAsync();
  settingsView.panel.close();

  const popupRender = t.mock.method(cachePopup, "render");
  const settingsRender = t.mock.method(settingsView.cacheView, "render");

  // Background poll while both surfaces are closed must trigger zero view renders.
  await fireNextPoll();
  await flushAsync();
  assert.equal(popupRender.mock.callCount(), 0);
  assert.equal(settingsRender.mock.callCount(), 0);

  // Reopen Settings Cache tab: each controller notify must render CacheSettingsView exactly once.
  settingsView.toggle(anchor);
  await flushAsync();
  settingsRender.mock.resetCalls();
  cacheController.notify();
  assert.equal(settingsRender.mock.callCount(), 1, "active CacheSettingsView renders once per notification");
  assert.equal(popupRender.mock.callCount(), 0, "closed CachePopupView stays silent");
});

test("disconnected readiness shows safe Releases download link in Settings and Popup and hides it once connected", async (t) => {
  let connected = false;
  const { settingsView, cachePopup, layout, anchor } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    responder: async (message) => {
      if (message.op === "request" && message.payload.path === "/api/v1/status") {
        return connected
          ? { ok: true, data: readyStatus() }
          : { ok: false, error: { code: CacheErrorCode.DISCONNECTED, detail: "ECONNREFUSED" } };
      }
      return undefined;
    }
  });
  t.mock.method(cachePopup.panel, "position", () => {});
  t.mock.method(settingsView.panel, "position", () => {});

  settingsView.toggle(anchor);
  settingsView.selectTab(SettingsTab.CACHE);
  await flushAsync();

  const settingsLink = settingsView.cacheView.statusNotice.link;
  assert.equal(settingsLink.hidden, false);
  assert.equal(settingsLink.href, "https://github.com/LighghtEeloo/bibilili/releases");
  assert.equal(settingsLink.target, "_blank");
  assert.equal(settingsLink.rel, "noopener noreferrer");
  assert.equal(settingsLink.textContent, UiStrings.message(UiMessage.CACHE_DOWNLOAD_LINK_LABEL, "en"));
  assert.equal(settingsView.cacheView.folderInput.disabled, true);
  assert.equal(settingsView.cacheView.folderSaveButton.disabled, true);

  layout.actionButtons.get(WatchActionKind.CACHE).dispatch("click");
  await flushAsync();
  const popupLink = cachePopup.statusNotice.link;
  assert.equal(popupLink.hidden, false);
  assert.equal(popupLink.href, "https://github.com/LighghtEeloo/bibilili/releases");
  assert.equal(popupLink.target, "_blank");
  assert.equal(popupLink.rel, "noopener noreferrer");
  assert.equal(popupLink.textContent, UiStrings.message(UiMessage.CACHE_DOWNLOAD_LINK_LABEL, "en"));

  connected = true;
  cachePopup.retestButton.dispatch("click");
  await flushAsync();
  assert.equal(popupLink.hidden, true);

  settingsView.toggle(anchor);
  await flushAsync();
  assert.equal(settingsLink.hidden, true);
  assert.equal(settingsView.cacheView.folderInput.disabled, false);
  assert.equal(settingsView.cacheView.folderSaveButton.disabled, false);
});

test("CacheSettingsView editable cache folder saves via PATCH, shows errors, and preserves focused/unsaved typing on polls", async (t) => {
  let serverDir = "/Users/test/Movies/Bibilili";
  let rejectNext = false;
  const { cacheController, settingsView, document, anchor, sent } = await cacheUiFixture(t, {
    viewMode: SettingsViewMode.FULLY_FLEDGED,
    responder: async (message) => {
      if (message.op !== "request") return undefined;
      if (message.payload.method === "GET" && message.payload.path === "/api/v1/status") {
        return { ok: true, data: readyStatus({ cacheDir: serverDir }) };
      }
      if (message.payload.method === "PATCH" && message.payload.path === "/api/v1/config") {
        if (rejectNext) {
          return { ok: false, error: { code: CacheErrorCode.INVALID_REQUEST, detail: "cacheDir must be an absolute path" } };
        }
        serverDir = message.payload.body.cacheDir;
        return { ok: true, data: readyStatus({ cacheDir: serverDir }) };
      }
      return undefined;
    }
  });
  t.mock.method(settingsView.panel, "position", () => {});

  settingsView.toggle(anchor);
  settingsView.selectTab(SettingsTab.CACHE);
  await flushAsync();

  const view = settingsView.cacheView;
  assert.equal(view.folderInput.value, "/Users/test/Movies/Bibilili");

  // Unsaved typing while focused survives poll/status notifications.
  view.folderInput.focus();
  view.folderInput.value = "/Volumes/Media/Bibilili";
  view.folderInput.dispatch("input");
  assert.equal(document.activeElement, view.folderInput);
  cacheController.notify();
  assert.equal(view.folderInput.value, "/Volumes/Media/Bibilili");

  // Saving an invalid path surfaces inline error + details without wiping user input.
  rejectNext = true;
  view.folderInput.value = "relative/path";
  view.folderSaveButton.dispatch("click");
  await flushAsync();
  assert.equal(view.folderStatus.dataset.state, "error");
  assert.equal(view.folderDetails.body.textContent, "cacheDir must be an absolute path");
  assert.equal(view.folderInput.value, "relative/path");

  // Saving a valid absolute path sends PATCH { cacheDir }, updates status, and shows saved feedback.
  rejectNext = false;
  view.folderInput.value = "  /Volumes/Media/Bibilili  ";
  view.folderSaveButton.dispatch("click");
  await flushAsync();
  const folderPatch = sent.filter((m) => m.op === "request" && m.payload.method === "PATCH" && m.payload.body?.cacheDir).at(-1);
  assert.deepEqual(folderPatch.payload.body, { cacheDir: "/Volumes/Media/Bibilili" });
  assert.equal(view.folderStatus.dataset.state, "ok");
  assert.equal(view.folderStatus.textContent, UiStrings.message(UiMessage.CACHE_CONFIG_SAVED, "en"));
  assert.equal(view.folderInput.value, "/Volumes/Media/Bibilili");

  // Once unfocused and clean, subsequent server updates sync into the input.
  document.activeElement = document.body;
  serverDir = "/Volumes/Media/Updated";
  await cacheController.retest();
  await flushAsync();
  assert.equal(view.folderInput.value, "/Volumes/Media/Updated");
});
