const assert = require("node:assert/strict");
const test = require("node:test");

const {
  TEST_SOURCE_KIND: SourceKind,
  ThrowingStorage,
  loadStorageState,
  resetStorageState
} = require("./helpers/content-runtime.js");

const {
  ActivationPreference,
  CACHE_CONCURRENCIES,
  CacheContainer,
  CacheQuality,
  CardNavigationOriginStore,
  CommentPaneWidthPreference,
  SettingsPreference,
  SettingsTab,
  SettingsTabPreference,
  SourceRouteStateStore
} = loadStorageState();

test("ActivationPreference defaults on and persists off state", () => {
  resetStorageState();

  assert.equal(ActivationPreference.readEnabled(), true);

  ActivationPreference.writeEnabled(false);
  assert.equal(ActivationPreference.readEnabled(), false);

  ActivationPreference.writeEnabled(true);
  assert.equal(ActivationPreference.readEnabled(), true);
});

test("CommentPaneWidthPreference stores only supported widths", () => {
  resetStorageState();

  CommentPaneWidthPreference.write(320.6);
  assert.equal(CommentPaneWidthPreference.read(), 321);

  CommentPaneWidthPreference.write(120);
  assert.equal(CommentPaneWidthPreference.read(), 321);

  CommentPaneWidthPreference.write(800);
  assert.equal(CommentPaneWidthPreference.read(), 321);
});

test("SourceRouteStateStore persists state for the matching page route", () => {
  resetStorageState();

  SourceRouteStateStore.write("video:BV1:p1", {
    sourceKind: SourceKind.HISTORY,
    isRailOpen: false
  });

  assert.deepEqual(SourceRouteStateStore.read("video:BV1:p1"), {
    sourceKind: SourceKind.HISTORY,
    isRailOpen: false
  });
  assert.equal(SourceRouteStateStore.read("video:BV2:p1"), null);
});

test("SourceRouteStateStore ignores invalid source state", () => {
  resetStorageState();

  SourceRouteStateStore.write("video:BV1:p1", {
    sourceKind: "unknown",
    isRailOpen: true
  });

  assert.equal(SourceRouteStateStore.read("video:BV1:p1"), null);
});

test("CardNavigationOriginStore consumes matching card origins once", () => {
  resetStorageState();

  CardNavigationOriginStore.write(
    { sourceKind: SourceKind.RECOMMENDATIONS },
    "video:BV1:p1"
  );

  assert.deepEqual(
    CardNavigationOriginStore.take("video:BV1:p1"),
    { sourceKind: SourceKind.RECOMMENDATIONS }
  );
  assert.equal(CardNavigationOriginStore.take("video:BV1:p1"), null);
});

test("CardNavigationOriginStore clears mismatched and expired origins", () => {
  resetStorageState();

  CardNavigationOriginStore.write({ sourceKind: SourceKind.COLLECTION }, "video:BV1:p1");

  assert.equal(CardNavigationOriginStore.take("video:BV2:p1"), null);
  assert.equal(CardNavigationOriginStore.take("video:BV1:p1"), null);

  const originalNow = Date.now;
  Date.now = () => 1000;
  CardNavigationOriginStore.write({ sourceKind: SourceKind.HISTORY }, "video:BV3:p1");
  Date.now = () => 123001;

  try {
    assert.equal(CardNavigationOriginStore.take("video:BV3:p1"), null);
  } finally {
    Date.now = originalNow;
  }
});

test("card origins carry only bounded navigation geometry", () => {
  resetStorageState();
  const geometry = { commentWidth: 399, dockHeight: 242 };
  CardNavigationOriginStore.write({ sourceKind: SourceKind.HISTORY }, "video:BV1:p1", geometry);
  assert.deepEqual(CardNavigationOriginStore.read().geometry, geometry);
  for (const invalid of [
    { commentWidth: -1, dockHeight: 242 },
    { commentWidth: 9000, dockHeight: 242 },
    { commentWidth: 399, dockHeight: "242" },
    { commentWidth: 399, dockHeight: 9000 }
  ]) {
    CardNavigationOriginStore.write({ sourceKind: SourceKind.HISTORY }, "video:BV1:p1", invalid);
    assert.equal(CardNavigationOriginStore.read().geometry, null);
    assert.deepEqual(CardNavigationOriginStore.take("video:BV1:p1"), { sourceKind: SourceKind.HISTORY });
  }
});

test("storage helpers tolerate blocked browser storage", () => {
  resetStorageState();
  global.localStorage = new ThrowingStorage();
  global.sessionStorage = new ThrowingStorage();

  assert.equal(ActivationPreference.readEnabled(), true);
  assert.equal(CommentPaneWidthPreference.read(), null);
  assert.equal(SourceRouteStateStore.read("video:BV1:p1"), null);
  assert.equal(CardNavigationOriginStore.take("video:BV1:p1"), null);

  assert.doesNotThrow(() => {
    ActivationPreference.writeEnabled(false);
    CommentPaneWidthPreference.write(320);
    SourceRouteStateStore.write("video:BV1:p1", {
      sourceKind: SourceKind.COLLECTION,
      isRailOpen: true
    });
    CardNavigationOriginStore.write({ sourceKind: SourceKind.COLLECTION }, "video:BV1:p1");
  });
});

test("SettingsTab includes Cache between Actions and Operation history", () => {
  resetStorageState();

  assert.deepEqual(Object.values(SettingsTab), [
    "features",
    "rail",
    "actions",
    "cache",
    "operation_history",
    "performance"
  ]);
  assert.equal(SettingsTab.CACHE, "cache");

  SettingsTabPreference.write(SettingsTab.CACHE);
  assert.equal(SettingsTabPreference.read(), SettingsTab.CACHE);
});

test("SettingsPreference normalizes, persists, and resets local cache defaults", () => {
  resetStorageState();

  assert.deepEqual(Object.values(CacheQuality), ["best", "1080p", "720p", "480p", "audio"]);
  assert.deepEqual(Object.values(CacheContainer), ["auto", "mp4", "mkv"]);
  assert.deepEqual(CACHE_CONCURRENCIES, [1, 2]);

  const defaults = SettingsPreference.defaults();
  assert.equal(defaults.features.localCache, false);
  assert.deepEqual(defaults.cache, {
    quality: "best",
    container: "auto",
    subtitles: true,
    cover: true,
    concurrency: 1
  });

  // Backwards-compatibility with saved records that predate cache preferences.
  const legacy = SettingsPreference.normalize({
    viewMode: "fully_fledged",
    features: { description: false }
  });
  assert.deepEqual(legacy.cache, defaults.cache);
  assert.equal(legacy.features.description, false);
  assert.equal(legacy.features.localCache, false);
  assert.equal(SettingsPreference.normalize({ features: { localCache: true } }).features.localCache, true);
  assert.equal(SettingsPreference.normalize({ features: { localCache: "true" } }).features.localCache, false);

  const customized = SettingsPreference.normalize({
    cache: {
      quality: CacheQuality.P1080,
      container: CacheContainer.MKV,
      subtitles: false,
      cover: false,
      concurrency: 2,
      extra: "ignored"
    }
  });
  assert.deepEqual(customized.cache, {
    quality: "1080p",
    container: "mkv",
    subtitles: false,
    cover: false,
    concurrency: 2
  });
  assert.equal("extra" in customized.cache, false);

  const sanitized = SettingsPreference.normalize({
    cache: {
      quality: "4k",
      container: "toString",
      subtitles: "false",
      cover: 0,
      concurrency: 3
    }
  });
  assert.deepEqual(sanitized.cache, defaults.cache);

  assert.equal(SettingsPreference.write(customized), true);
  assert.deepEqual(SettingsPreference.read().cache, customized.cache);

  assert.equal(SettingsPreference.write(SettingsPreference.defaults()), true);
  assert.deepEqual(SettingsPreference.read().cache, defaults.cache);
});
