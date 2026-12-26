const assert = require("node:assert/strict");
const test = require("node:test");

global.window = globalThis;
require("../src/content-route.js");
require("../src/content-cache-client.js");

const {
  CACHE_MESSAGE_TYPE,
  CacheReadiness,
  CacheScope,
  CacheJobState,
  CacheLoginMode,
  CacheQualityNoteCode,
  CacheErrorCode,
  CacheTarget,
  CacheClient,
  CachePoller
} = globalThis.__bibililiCacheClient;

const BASE_HREF = "https://www.bilibili.com/video/BV1aa411c7mD";

test("closed cache enums match the bibilili-cache HTTP contract", () => {
  assert.deepEqual(Object.values(CacheReadiness), [
    "disconnected",
    "unauthorized",
    "missing_downloader",
    "missing_ffmpeg",
    "cache_folder_unavailable",
    "ready"
  ]);
  assert.deepEqual(Object.values(CacheScope), ["current_part", "all_parts", "collection"]);
  assert.deepEqual(Object.values(CacheJobState), [
    "queued",
    "downloading",
    "merging",
    "completed",
    "failed",
    "canceled"
  ]);
  assert.deepEqual(Object.values(CacheLoginMode), ["none", "browser", "cookies_file"]);
  assert.deepEqual(Object.values(CacheQualityNoteCode), [
    "below_ceiling_no_login",
    "below_ceiling_unavailable",
    "best_without_login"
  ]);
  assert.deepEqual(Object.values(CacheErrorCode), [
    "disconnected",
    "unauthorized",
    "missing_downloader",
    "missing_ffmpeg",
    "cache_folder_unavailable",
    "invalid_request",
    "invalid_watch_identity",
    "cookie_source_error",
    "login_required",
    "downloader_failed",
    "merge_failed",
    "entry_not_found",
    "job_not_found",
    "file_action_failed",
    "permission_required",
    "internal_error"
  ]);
});

test("CacheTarget derives canonical watch identities and archive pages from BilibiliRoute", () => {
  assert.deepEqual(CacheTarget.fromUrl("https://www.bilibili.com/video/BV1xx411c7mD", BASE_HREF), {
    watchId: "BV1xx411c7mD",
    page: 1
  });
  assert.deepEqual(CacheTarget.fromUrl("https://www.bilibili.com/video/bv1xx411c7mD?p=2", BASE_HREF), {
    watchId: "BV1xx411c7mD",
    page: 2
  });
  assert.deepEqual(CacheTarget.fromUrl("https://www.bilibili.com/video/Bv1xx411c7mD", BASE_HREF), {
    watchId: "BV1xx411c7mD",
    page: 1
  });
  assert.deepEqual(
    CacheTarget.fromUrl("/zh-Hans/video/BV1xx411c7mD/?p=4&vd_source=abc#reply", BASE_HREF),
    { watchId: "BV1xx411c7mD", page: 4 }
  );
  assert.deepEqual(CacheTarget.fromUrl("https://www.bilibili.com/video/AV12345?p=0", BASE_HREF), {
    watchId: "av12345",
    page: 1
  });
  assert.deepEqual(CacheTarget.fromUrl("https://www.bilibili.com/bangumi/play/EP9876", BASE_HREF), {
    watchId: "ep9876",
    page: null
  });
  assert.deepEqual(CacheTarget.fromUrl("/bangumi/play/SS42", BASE_HREF), {
    watchId: "ss42",
    page: null
  });
  assert.deepEqual(CacheTarget.fromUrl("/bangumi/play/md100", BASE_HREF), {
    watchId: "md100",
    page: null
  });

  for (const invalid of [
    null,
    "",
    "javascript:alert(1)",
    "https://space.bilibili.com/123",
    "https://www.bilibili.com/read/cv1",
    "https://www.bilibili.com/list/watchlater"
  ]) {
    assert.equal(CacheTarget.fromUrl(invalid, BASE_HREF), null);
  }

  assert.equal(
    CacheTarget.matches({ watchId: "BV1xx411c7mD", page: 2 }, { watchId: "BV1xx411c7mD", page: 2 }),
    true
  );
  assert.equal(
    CacheTarget.matches({ watchId: "BV1xx411c7mD", page: 1 }, { watchId: "BV1xx411c7mD", page: 2 }),
    false
  );
  assert.equal(
    CacheTarget.matches({ watchId: "ep9876", page: null }, { watchId: "ep9876" }),
    true
  );

  assert.equal(CacheTarget.watchUrl({ watchId: "BV1xx411c7mD", page: 1 }), "https://www.bilibili.com/video/BV1xx411c7mD");
  assert.equal(CacheTarget.watchUrl({ watchId: "BV1xx411c7mD", page: null }), "https://www.bilibili.com/video/BV1xx411c7mD");
  assert.equal(CacheTarget.watchUrl({ watchId: "BV1xx411c7mD", page: 3 }), "https://www.bilibili.com/video/BV1xx411c7mD?p=3");
  assert.equal(CacheTarget.watchUrl({ watchId: "av12345", page: 2 }), "https://www.bilibili.com/video/av12345?p=2");
  assert.equal(CacheTarget.watchUrl({ watchId: "md100", page: null }), "https://www.bilibili.com/bangumi/media/md100");
  assert.equal(CacheTarget.watchUrl({ watchId: "ep9876", page: null }), "https://www.bilibili.com/bangumi/play/ep9876");
  assert.equal(CacheTarget.watchUrl({ watchId: "ss42", page: null }), "https://www.bilibili.com/bangumi/play/ss42");

  for (const invalid of [
    null,
    {},
    { watchId: "" },
    { watchId: "bv1xx411c7mD" },
    { watchId: "av0" },
    { watchId: "BV1xx/../../evil" },
    { watchId: "ep12?x=1" },
    { watchId: "md" },
    { watchId: "other123" }
  ]) {
    assert.equal(CacheTarget.watchUrl(invalid), null);
  }
});

test("CacheClient routes all pairing ops and all 12 service endpoints through the background relay", async () => {
  const sent = [];
  const client = new CacheClient(async (message) => {
    sent.push(message);
    return { ok: true, data: {} };
  });

  await client.hasPermission();
  await client.requestPermission("zh-Hans");
  await client.requestPermission();
  await client.getPairingState();
  await client.setPairing({ token: "tok", port: 47123 });
  await client.status();
  await client.browserProfiles();
  await client.updateConfig({ concurrency: 2 });
  await client.jobs();
  await client.createJobs({ items: [{ watchId: "BV1xx411c7mD", page: 1 }], scope: CacheScope.CURRENT_PART });
  await client.cancelJob("job_1");
  await client.retryJob("job_1");
  await client.removeJob("job_1");
  await client.clearFinishedJobs();
  await client.entries();
  await client.openEntry("entry_1");
  await client.revealEntry("entry_1");
  await client.deleteEntry("entry_1");
  await client.revealFolder();
  await client.clearTemp();

  assert.deepEqual(sent, [
    { type: CACHE_MESSAGE_TYPE, op: "hasPermission" },
    { type: CACHE_MESSAGE_TYPE, op: "requestPermission", payload: { language: "zh-Hans" } },
    { type: CACHE_MESSAGE_TYPE, op: "requestPermission" },
    { type: CACHE_MESSAGE_TYPE, op: "getPairingState" },
    { type: CACHE_MESSAGE_TYPE, op: "setPairing", payload: { token: "tok", port: 47123 } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "GET", path: "/api/v1/status" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "GET", path: "/api/v1/browser-profiles" } },
    {
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "PATCH", path: "/api/v1/config", body: { concurrency: 2 } }
    },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "GET", path: "/api/v1/jobs" } },
    {
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: {
        method: "POST",
        path: "/api/v1/jobs",
        body: { items: [{ watchId: "BV1xx411c7mD", page: 1 }], scope: "current_part" }
      }
    },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/jobs/job_1/cancel" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/jobs/job_1/retry" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "DELETE", path: "/api/v1/jobs/job_1" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/jobs/clear-finished" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "GET", path: "/api/v1/entries" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/entries/entry_1/open" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/entries/entry_1/reveal" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "DELETE", path: "/api/v1/entries/entry_1" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/folder/reveal" } },
    { type: CACHE_MESSAGE_TYPE, op: "request", payload: { method: "POST", path: "/api/v1/temp/clear" } }
  ]);
});

test("CacheClient rejects unsafe resource ids before messaging and handles runtime errors", async (t) => {
  let called = 0;
  const client = new CacheClient(async () => {
    called += 1;
    return { ok: true, data: {} };
  });

  for (const invalid of ["", ".", "..", "a/b", "id?x=1", null]) {
    for (const method of ["cancelJob", "retryJob", "removeJob", "openEntry", "revealEntry", "deleteEntry"]) {
      const response = await client[method](invalid);
      assert.equal(response.ok, false);
      assert.equal(response.error.code, CacheErrorCode.INVALID_REQUEST);
    }
  }
  assert.equal(called, 0);

  const prevBrowser = globalThis.browser;
  const prevChrome = globalThis.chrome;
  t.after(() => {
    globalThis.browser = prevBrowser;
    globalThis.chrome = prevChrome;
  });

  globalThis.browser = undefined;
  globalThis.chrome = undefined;
  const defaultClient = new CacheClient();
  assert.equal((await defaultClient.status()).error.code, CacheErrorCode.DISCONNECTED);

  globalThis.chrome = {
    runtime: {
      sendMessage: async (msg) => ({ ok: true, data: { echo: msg.op } })
    }
  };
  assert.deepEqual(await defaultClient.getPairingState(), { ok: true, data: { echo: "getPairingState" } });

  globalThis.browser = {
    runtime: {
      sendMessage: async () => {
        throw new Error("Extension context invalidated.");
      }
    }
  };
  assert.deepEqual(await defaultClient.status(), {
    ok: false,
    error: { code: CacheErrorCode.DISCONNECTED, detail: "Extension context invalidated." }
  });
});

test("CachePoller stays idle until a surface opens or a job is active and stops immediately when idle", async () => {
  const scheduled = new Map();
  let nextTimerId = 1;
  const fakeTimers = {
    setTimeout(fn, delay) {
      const id = nextTimerId++;
      scheduled.set(id, { fn, delay });
      return id;
    },
    clearTimeout(id) {
      scheduled.delete(id);
    }
  };
  const fireNext = async () => {
    const [id, entry] = scheduled.entries().next().value;
    scheduled.delete(id);
    entry.fn();
    await poller.inFlight;
  };

  const responses = [
    { ok: true, data: { jobs: [] } },
    { ok: true, data: { jobs: [{ id: "j1", state: CacheJobState.DOWNLOADING }] } },
    { ok: true, data: { jobs: [{ id: "j1", state: CacheJobState.MERGING }] } },
    { ok: true, data: { jobs: [{ id: "j1", state: CacheJobState.COMPLETED }] } }
  ];
  let polls = 0;
  const snapshots = [];
  const client = {
    async jobs() {
      polls += 1;
      return responses.shift() ?? { ok: true, data: { jobs: [] } };
    }
  };

  const poller = new CachePoller(client, {
    intervalMs: 1000,
    onSnapshot: (snapshot) => snapshots.push(snapshot),
    setTimeout: fakeTimers.setTimeout,
    clearTimeout: fakeTimers.clearTimeout
  });

  // Idle watch page makes zero requests and schedules zero timers.
  assert.equal(polls, 0);
  assert.equal(scheduled.size, 0);
  assert.equal(poller.timerId, null);
  assert.equal(poller.inFlight, null);

  // Opening a surface triggers an immediate poll and schedules the next tick.
  poller.setSurfaceOpen("popup", true);
  await poller.inFlight;
  assert.equal(polls, 1);
  assert.equal(snapshots.length, 1);
  assert.equal(scheduled.size, 1);

  // Closing the only surface with no active jobs stops immediately.
  poller.setSurfaceOpen("popup", false);
  assert.equal(scheduled.size, 0);
  assert.equal(poller.timerId, null);
  assert.equal(poller.inFlight, null);

  // Opening two surfaces and finding an active job keeps polling after both close until completion.
  poller.setSurfaceOpen("popup", true);
  poller.setSurfaceOpen("panel", true);
  await poller.inFlight;
  assert.equal(polls, 2);
  assert.equal(scheduled.size, 1);

  poller.setSurfaceOpen("popup", false);
  assert.equal(scheduled.size, 1);
  poller.setSurfaceOpen("panel", false);
  assert.equal(scheduled.size, 1, "active downloading job keeps polling after surfaces close");

  await fireNext(); // merging
  assert.equal(polls, 3);
  assert.equal(scheduled.size, 1);

  await fireNext(); // completed -> no active jobs and no open surfaces -> stops immediately
  assert.equal(polls, 4);
  assert.equal(scheduled.size, 0);
  assert.equal(poller.timerId, null);
  assert.equal(poller.inFlight, null);
});

test("CachePoller deduplicates in-flight polls, stops on background errors, and ignores stale completions after stop", async () => {
  const scheduled = new Map();
  let nextTimerId = 1;
  let resolveJob;
  let calls = 0;
  const snapshots = [];

  const client = {
    jobs() {
      calls += 1;
      return new Promise((resolve) => {
        resolveJob = resolve;
      });
    }
  };

  const poller = new CachePoller(client, {
    intervalMs: 500,
    onSnapshot: (snapshot) => snapshots.push(snapshot),
    setTimeout(fn) {
      const id = nextTimerId++;
      scheduled.set(id, fn);
      return id;
    },
    clearTimeout(id) {
      scheduled.delete(id);
    }
  });

  // Deduplicates overlapping pollNow calls.
  poller.setSurfaceOpen("popup", true);
  const first = poller.pollNow();
  const second = poller.pollNow();
  assert.equal(first, second);
  assert.equal(calls, 1);

  // stop() discards the stale in-flight completion and prevents re-arming.
  poller.stop();
  resolveJob({ ok: true, data: { jobs: [{ id: "j1", state: CacheJobState.QUEUED }] } });
  await first;
  assert.equal(snapshots.length, 0);
  assert.equal(scheduled.size, 0);

  // Active-job background polling stops on disconnect when no surface is open.
  poller.setHasActiveJobs(true);
  assert.equal(scheduled.size, 1);
  const [timerId, tick] = scheduled.entries().next().value;
  scheduled.delete(timerId);
  tick();
  resolveJob({ ok: false, error: { code: CacheErrorCode.DISCONNECTED, detail: "down" } });
  await poller.inFlight;
  assert.equal(snapshots.length, 1);
  assert.equal(scheduled.size, 0);
  assert.equal(poller.timerId, null);
  assert.equal(poller.inFlight, null);

  // dispose() permanently prevents future polling.
  poller.dispose();
  poller.setSurfaceOpen("popup", true);
  poller.setHasActiveJobs(true);
  assert.equal(await poller.pollNow(), null);
  assert.equal(calls, 2);
  assert.equal(scheduled.size, 0);
});
