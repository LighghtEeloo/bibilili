const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

require("../src/background.js");

const {
  CACHE_MESSAGE_TYPE,
  PERMISSION_RESULT_TYPE,
  LOCAL_CACHE_ORIGIN,
  PERMISSION_PAGE_PATH,
  STORAGE_TOKEN_KEY,
  STORAGE_PORT_KEY,
  DEFAULT_CACHE_PORT,
  CacheBackgroundRelay,
  attachRuntimeListener,
  isAllowedRoute,
  isUserGestureError,
  parsePort
} = globalThis.__bibililiBackground;

class FakeExtensionStorage {
  constructor(initial = {}) {
    this.data = new Map(Object.entries(initial));
  }

  async get(keys) {
    const result = {};
    for (const key of Array.isArray(keys) ? keys : [keys]) {
      if (this.data.has(key)) result[key] = this.data.get(key);
    }
    return result;
  }

  async set(values) {
    for (const [key, value] of Object.entries(values)) {
      this.data.set(key, value);
    }
  }

  async remove(keys) {
    for (const key of Array.isArray(keys) ? keys : [keys]) {
      this.data.delete(key);
    }
  }
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

test("pairing state reads defaults, persists trimmed token and port, and never leaks raw token", async () => {
  const storage = new FakeExtensionStorage();
  const relay = new CacheBackgroundRelay(storage, async () => {
    throw new Error("unexpected fetch");
  });

  assert.deepEqual(await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "getPairingState" }), {
    ok: true,
    data: { paired: false, port: DEFAULT_CACHE_PORT }
  });

  const saved = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "setPairing",
    payload: { token: "  secret-token-123  ", port: 48123 }
  });
  assert.deepEqual(saved, { ok: true, data: { paired: true, port: 48123 } });
  assert.equal(storage.data.get(STORAGE_TOKEN_KEY), "secret-token-123");
  assert.equal(storage.data.get(STORAGE_PORT_KEY), 48123);

  const state = await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "getPairingState" });
  assert.deepEqual(state, { ok: true, data: { paired: true, port: 48123 } });
  assert.equal(JSON.stringify(state).includes("secret-token-123"), false);

  const portOnly = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "setPairing",
    payload: { port: "49000" }
  });
  assert.deepEqual(portOnly, { ok: true, data: { paired: true, port: 49000 } });
  assert.equal(storage.data.get(STORAGE_TOKEN_KEY), "secret-token-123");
});

test("setPairing rejects invalid ports and tokens without mutating storage", async () => {
  const storage = new FakeExtensionStorage({
    [STORAGE_TOKEN_KEY]: "existing",
    [STORAGE_PORT_KEY]: 47500
  });
  const relay = new CacheBackgroundRelay(storage, async () => {
    throw new Error("unexpected fetch");
  });

  for (const port of [0, 80, 1023, 65536, 47123.5, "abc", "", null, {}]) {
    assert.equal(parsePort(port), null);
    const result = await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "setPairing",
      payload: { token: "new-token", port }
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, "invalid_request");
  }

  for (const payload of [null, {}, { token: 123 }, { token: "" }, { token: "   " }]) {
    const result = await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "setPairing",
      payload
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, "invalid_request");
  }

  assert.equal(storage.data.get(STORAGE_TOKEN_KEY), "existing");
  assert.equal(storage.data.get(STORAGE_PORT_KEY), 47500);
});

test("request strictly allowlists coupled HTTP method and cache service path pairs", async () => {
  const storage = new FakeExtensionStorage({ [STORAGE_TOKEN_KEY]: "tok" });
  const calls = [];
  const relay = new CacheBackgroundRelay(storage, async (url, init) => {
    calls.push({ url, init });
    return jsonResponse({ ok: true });
  });

  const validRoutes = [
    ["GET", "/api/v1/status"],
    ["GET", "/api/v1/browser-profiles"],
    ["PATCH", "/api/v1/config"],
    ["GET", "/api/v1/jobs"],
    ["POST", "/api/v1/jobs"],
    ["POST", "/api/v1/jobs/clear-finished"],
    ["POST", "/api/v1/jobs/job_1-a.2/cancel"],
    ["POST", "/api/v1/jobs/job_1-a.2/retry"],
    ["DELETE", "/api/v1/jobs/job_1-a.2"],
    ["GET", "/api/v1/entries"],
    ["POST", "/api/v1/entries/entry_1-a.2/open"],
    ["POST", "/api/v1/entries/entry_1-a.2/reveal"],
    ["DELETE", "/api/v1/entries/entry_1-a.2"],
    ["POST", "/api/v1/folder/reveal"],
    ["POST", "/api/v1/temp/clear"]
  ];
  for (const [method, validPath] of validRoutes) {
    assert.equal(isAllowedRoute(method, validPath), true, `${method} ${validPath}`);
  }

  const invalidRequests = [
    { method: "DELETE", path: "/api/v1/status" },
    { method: "POST", path: "/api/v1/browser-profiles" },
    { method: "GET", path: "/api/v1/browser-profiles/chrome" },
    { method: "POST", path: "/api/v1/entries/entry_1" },
    { method: "GET", path: "/api/v1/entries/entry_1" },
    { method: "GET", path: "/api/v1/config" },
    { method: "DELETE", path: "/api/v1/jobs" },
    { method: "GET", path: "/api/v1/jobs/job_1-a.2" },
    { method: "DELETE", path: "/api/v1/jobs/clear-finished" },
    { method: "POST", path: "/api/v1/jobs/clear-finished/extra" },
    { method: "PUT", path: "/api/v1/config" },
    { method: "HEAD", path: "/api/v1/status" },
    { method: "get", path: "/api/v1/status" },
    { method: "GET", path: "http://127.0.0.1:47123/api/v1/status" },
    { method: "GET", path: "/api/v1/status?foo=1" },
    { method: "GET", path: "/api/v1/status#frag" },
    { method: "GET", path: "/api/v2/status" },
    { method: "POST", path: "/api/v1/jobs/../cancel" },
    { method: "POST", path: "/api/v1/jobs/./retry" },
    { method: "DELETE", path: "/api/v1/jobs/.." },
    { method: "DELETE", path: "/api/v1/jobs/." },
    { method: "DELETE", path: "/api/v1/entries/.." },
    { method: "DELETE", path: "/api/v1/entries/." },
    { method: "POST", path: "/api/v1/entries/abc%2Fdef/open" },
    { method: "POST", path: "/api/v1/entries/abc/delete" },
    { method: "POST", path: "//evil.example/api/v1/status" }
  ];

  for (const payload of invalidRequests) {
    const result = await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, "invalid_request");
  }
  assert.equal(calls.length, 0);

  const unsupported = await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "unknown" });
  assert.equal(unsupported.ok, false);
  assert.equal(unsupported.error.code, "invalid_request");
});

test("request attaches bearer auth and JSON body and maps service/network errors", async () => {
  const storage = new FakeExtensionStorage({
    [STORAGE_TOKEN_KEY]: "pair-token",
    [STORAGE_PORT_KEY]: 47200
  });
  const calls = [];
  const queue = [
    jsonResponse({ readiness: "ready", serviceVersion: "0.1.0" }, 200),
    jsonResponse({ jobs: [{ id: "j1" }] }, 200),
    new Response(null, { status: 204 }),
    jsonResponse({ error: { code: "unauthorized", detail: "bad token" } }, 401),
    jsonResponse({ error: { code: "entry_not_found", detail: "missing file" } }, 404),
    new Response("upstream crash", { status: 500 }),
    new Response("not-json", { status: 200 }),
    new TypeError("fetch failed")
  ];
  const relay = new CacheBackgroundRelay(storage, async (url, init) => {
    calls.push({ url, init });
    const next = queue.shift();
    if (next instanceof Error) throw next;
    return next;
  });

  const statusResult = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "request",
    payload: { method: "GET", path: "/api/v1/status" }
  });
  assert.deepEqual(statusResult, { ok: true, data: { readiness: "ready", serviceVersion: "0.1.0" } });
  assert.equal(calls[0].url, "http://127.0.0.1:47200/api/v1/status");
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.redirect, "error");
  assert.deepEqual(calls[0].init.headers, { Authorization: "Bearer pair-token" });
  assert.equal(calls[0].init.body, undefined);

  const postResult = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "request",
    payload: { method: "POST", path: "/api/v1/jobs", body: { items: [], scope: "current_part" } }
  });
  assert.deepEqual(postResult, { ok: true, data: { jobs: [{ id: "j1" }] } });
  assert.deepEqual(calls[1].init.headers, {
    Authorization: "Bearer pair-token",
    "Content-Type": "application/json"
  });
  assert.deepEqual(JSON.parse(calls[1].init.body), { items: [], scope: "current_part" });

  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "DELETE", path: "/api/v1/entries/entry-1" }
    }),
    { ok: true, data: null }
  );

  // HTTP 401 always normalizes to { code: "unauthorized", detail: null }.
  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "GET", path: "/api/v1/status" }
    }),
    { ok: false, error: { code: "unauthorized", detail: null } }
  );

  // Typed service error passes through.
  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "POST", path: "/api/v1/entries/missing/open" }
    }),
    { ok: false, error: { code: "entry_not_found", detail: "missing file" } }
  );

  // Plain-text non-2xx falls back to internal_error.
  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "GET", path: "/api/v1/entries" }
    }),
    { ok: false, error: { code: "internal_error", detail: "upstream crash" } }
  );

  // Malformed JSON on 2xx fails safely.
  const badJson = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "request",
    payload: { method: "GET", path: "/api/v1/entries" }
  });
  assert.equal(badJson.ok, false);
  assert.equal(badJson.error.code, "internal_error");

  // Network failure maps to disconnected.
  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "GET", path: "/api/v1/status" }
    }),
    { ok: false, error: { code: "disconnected", detail: "fetch failed" } }
  );
});

test("forwardRequest handles job removal and empty-body clear-finished", async () => {
  const storage = new FakeExtensionStorage({
    [STORAGE_TOKEN_KEY]: "pair-token",
    [STORAGE_PORT_KEY]: 47200
  });
  const calls = [];
  const queue = [
    jsonResponse({ removed: true }, 200),
    jsonResponse({ removedCount: 2 }, 200)
  ];
  const relay = new CacheBackgroundRelay(storage, async (url, init) => {
    calls.push({ url, init });
    return queue.shift();
  });

  assert.deepEqual(
    await relay.forwardRequest({ method: "DELETE", path: "/api/v1/jobs/job-1" }),
    { ok: true, data: { removed: true } }
  );
  assert.equal(calls[0].url, "http://127.0.0.1:47200/api/v1/jobs/job-1");
  assert.equal(calls[0].init.method, "DELETE");
  assert.equal(calls[0].init.redirect, "error");
  assert.deepEqual(calls[0].init.headers, { Authorization: "Bearer pair-token" });
  assert.equal(calls[0].init.body, undefined);

  assert.deepEqual(
    await relay.forwardRequest({ method: "POST", path: "/api/v1/jobs/clear-finished" }),
    { ok: true, data: { removedCount: 2 } }
  );
  assert.equal(calls[1].url, "http://127.0.0.1:47200/api/v1/jobs/clear-finished");
  assert.equal(calls[1].init.method, "POST");
  assert.equal(calls[1].init.redirect, "error");
  assert.deepEqual(calls[1].init.headers, { Authorization: "Bearer pair-token" });
  assert.equal(calls[1].init.body, undefined);
});

test("unpaired requests omit Authorization header so service can return 401", async () => {
  const storage = new FakeExtensionStorage();
  let capturedHeaders = null;
  const relay = new CacheBackgroundRelay(storage, async (_url, init) => {
    capturedHeaders = init.headers;
    return jsonResponse({ error: { code: "unauthorized", detail: null } }, 401);
  });

  const result = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "request",
    payload: { method: "GET", path: "/api/v1/status" }
  });
  assert.deepEqual(capturedHeaders, {});
  assert.deepEqual(result, { ok: false, error: { code: "unauthorized", detail: null } });
});

test("runtime listener supports Chrome callback style, Firefox Promise style, and ignores other messages", async () => {
  const storage = new FakeExtensionStorage();
  const relay = new CacheBackgroundRelay(storage, async () => jsonResponse({}));

  let chromeListener = null;
  attachRuntimeListener(
    { id: "ext-1", onMessage: { addListener: (fn) => { chromeListener = fn; } } },
    relay,
    false
  );
  assert.equal(chromeListener({ type: "other" }, { id: "ext-1" }, () => {}), undefined);
  assert.equal(
    chromeListener({ type: CACHE_MESSAGE_TYPE, op: "getPairingState" }, { id: "foreign" }, () => {}),
    undefined
  );

  const chromeReply = await new Promise((resolve) => {
    const keepOpen = chromeListener(
      { type: CACHE_MESSAGE_TYPE, op: "getPairingState" },
      { id: "ext-1" },
      resolve
    );
    assert.equal(keepOpen, true);
  });
  assert.deepEqual(chromeReply, { ok: true, data: { paired: false, port: DEFAULT_CACHE_PORT } });

  let firefoxListener = null;
  attachRuntimeListener(
    { id: "ext-1", onMessage: { addListener: (fn) => { firefoxListener = fn; } } },
    relay,
    true
  );
  assert.equal(firefoxListener({ type: "other" }, { id: "ext-1" }), undefined);
  const firefoxReply = await firefoxListener(
    { type: CACHE_MESSAGE_TYPE, op: "getPairingState" },
    { id: "ext-1" }
  );
  assert.deepEqual(firefoxReply, { ok: true, data: { paired: false, port: DEFAULT_CACHE_PORT } });
});

test("hasPermission and request check optional loopback host permission before fetching", async () => {
  const storage = new FakeExtensionStorage({ [STORAGE_TOKEN_KEY]: "tok" });
  let granted = false;
  let fetchCalls = 0;
  const permissions = {
    contains: async ({ origins }) => {
      assert.deepEqual(origins, [LOCAL_CACHE_ORIGIN]);
      return granted;
    }
  };
  const relay = new CacheBackgroundRelay(
    storage,
    async () => {
      fetchCalls += 1;
      return jsonResponse({ readiness: "ready" });
    },
    { permissions }
  );

  assert.deepEqual(await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "hasPermission" }), {
    ok: true,
    data: { granted: false }
  });
  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "GET", path: "/api/v1/status" }
    }),
    { ok: false, error: { code: "permission_required", detail: null } }
  );
  assert.equal(fetchCalls, 0, "must not attempt fetch without loopback host permission");

  granted = true;
  assert.deepEqual(await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "hasPermission" }), {
    ok: true,
    data: { granted: true }
  });
  assert.deepEqual(
    await relay.handleMessage({
      type: CACHE_MESSAGE_TYPE,
      op: "request",
      payload: { method: "GET", path: "/api/v1/status" }
    }),
    { ok: true, data: { readiness: "ready" } }
  );
  assert.equal(fetchCalls, 1);
});

test("requestPermission invokes permissions.request synchronously in runtime.onMessage for Chrome user gesture", async () => {
  const storage = new FakeExtensionStorage();
  const calls = [];
  let nextResult = true;
  const permissions = {
    request: (query) => {
      calls.push(query);
      return Promise.resolve(nextResult);
    }
  };
  const relay = new CacheBackgroundRelay(storage, async () => jsonResponse({}), { permissions });

  let listener = null;
  attachRuntimeListener(
    { id: "ext-1", onMessage: { addListener: (fn) => { listener = fn; } } },
    relay,
    false
  );

  const grantedReply = await new Promise((resolve) => {
    const keepOpen = listener(
      { type: CACHE_MESSAGE_TYPE, op: "requestPermission", payload: { language: "en" } },
      { id: "ext-1" },
      resolve
    );
    // Crucial: permissions.request must have fired synchronously before listener returned.
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], { origins: [LOCAL_CACHE_ORIGIN] });
    assert.equal(keepOpen, true);
  });
  assert.deepEqual(grantedReply, { ok: true, data: { granted: true } });

  nextResult = false;
  const deniedReply = await new Promise((resolve) => {
    listener(
      { type: CACHE_MESSAGE_TYPE, op: "requestPermission" },
      { id: "ext-1" },
      resolve
    );
    assert.equal(calls.length, 2);
  });
  assert.deepEqual(deniedReply, { ok: true, data: { granted: false } });
});

test("requestPermission falls back to localized popup on gesture errors, cleans up on close, and supports tab fallback", async () => {
  assert.equal(isUserGestureError(new Error("permissions.request may only be called from a user input handler")), true);
  assert.equal(isUserGestureError({ message: "permissions.request may only be called from a user input handler" }), true);
  assert.equal(isUserGestureError(new Error("This function must be called during a user gesture.")), true);
  assert.equal(isUserGestureError("user gesture required"), true);
  assert.equal(isUserGestureError(new Error("unexpected failure")), false);
  assert.equal(isUserGestureError({ message: "unexpected failure" }), false);

  const storage = new FakeExtensionStorage();
  const msgListeners = new Set();
  const winRemovedListeners = new Set();
  const tabRemovedListeners = new Set();
  const createdWindows = [];
  const createdTabs = [];
  let alreadyGranted = false;

  const runtime = {
    id: "ext-1",
    getURL: (p) => `moz-extension://ext-1/${p}`,
    onMessage: {
      addListener: (fn) => msgListeners.add(fn),
      removeListener: (fn) => msgListeners.delete(fn)
    }
  };
  const windows = {
    getLastFocused: async () => ({ left: 100, top: 50, width: 1000, height: 800 }),
    create: async (opts) => {
      createdWindows.push(opts);
      return { id: 77, tabs: [{ id: 88 }] };
    },
    onRemoved: {
      addListener: (fn) => winRemovedListeners.add(fn),
      removeListener: (fn) => winRemovedListeners.delete(fn)
    }
  };
  const tabs = {
    create: async (opts) => {
      createdTabs.push(opts);
      return { id: 99 };
    },
    onRemoved: {
      addListener: (fn) => tabRemovedListeners.add(fn),
      removeListener: (fn) => tabRemovedListeners.delete(fn)
    }
  };
  const permissions = {
    contains: async () => alreadyGranted,
    request: async () => {
      throw new Error("permissions.request may only be called from a user input handler");
    }
  };

  const relay = new CacheBackgroundRelay(storage, async () => jsonResponse({}), {
    permissions, runtime, windows, tabs
  });

  // 1. If already granted in Firefox, short-circuit without opening a popup window.
  alreadyGranted = true;
  assert.deepEqual(
    await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "requestPermission", payload: { language: "zh-Hans" } }),
    { ok: true, data: { granted: true } }
  );
  assert.equal(createdWindows.length, 0);

  const flush = () => new Promise((resolve) => setImmediate(resolve));

  // 2. Not granted: opens centered localized popup, coalesces duplicate requests, resolves on result message.
  alreadyGranted = false;
  const firstPending = relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "requestPermission",
    payload: { language: "zh-Hans" }
  });
  const secondPending = relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "requestPermission",
    payload: { language: "zh-Hans" }
  });
  await flush();
  assert.equal(createdWindows.length, 1);
  assert.deepEqual(createdWindows[0], {
    url: `moz-extension://ext-1/${PERMISSION_PAGE_PATH}?lang=zh-Hans`,
    type: "popup",
    width: 420,
    height: 220,
    left: 390,
    top: 340
  });
  assert.equal(msgListeners.size, 1);
  assert.equal(winRemovedListeners.size, 1);
  assert.equal(tabRemovedListeners.size, 1);

  let ack = null;
  for (const fn of [...msgListeners]) {
    fn({ type: PERMISSION_RESULT_TYPE, granted: true }, { id: "ext-1", tab: { id: 88, windowId: 77 } }, (r) => { ack = r; });
  }
  assert.deepEqual(await firstPending, { ok: true, data: { granted: true } });
  assert.deepEqual(await secondPending, { ok: true, data: { granted: true } });
  assert.deepEqual(ack, { ok: true });
  assert.equal(msgListeners.size, 0, "onMessage listener cleaned up");
  assert.equal(winRemovedListeners.size, 0, "windows.onRemoved listener cleaned up");
  assert.equal(tabRemovedListeners.size, 0, "tabs.onRemoved listener cleaned up");

  // 3. Closing popup window without clicking resolves granted: false and cleans up all listeners.
  const closePending = relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "requestPermission",
    payload: { language: "invalid-lang" }
  });
  await flush();
  assert.equal(createdWindows[1].url, `moz-extension://ext-1/${PERMISSION_PAGE_PATH}?lang=en`);
  for (const fn of [...winRemovedListeners]) fn(77);
  assert.deepEqual(await closePending, { ok: true, data: { granted: false } });
  assert.equal(msgListeners.size, 0);
  assert.equal(winRemovedListeners.size, 0);
  assert.equal(tabRemovedListeners.size, 0);

  // 4. Falls back to tabs.create on cross-realm `{ message }` gesture rejection, and cleans up on tab close.
  const tabOnlyRelay = new CacheBackgroundRelay(storage, async () => jsonResponse({}), {
    permissions: {
      contains: async () => false,
      request: () => Promise.reject({ message: "permissions.request may only be called from a user input handler" })
    },
    runtime,
    tabs
  });
  const tabPending = tabOnlyRelay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "requestPermission",
    payload: { language: "zh-Hant" }
  });
  await flush();
  assert.equal(createdTabs.length, 1);
  assert.equal(createdTabs[0].url, `moz-extension://ext-1/${PERMISSION_PAGE_PATH}?lang=zh-Hant`);
  for (const fn of [...tabRemovedListeners]) fn(99);
  assert.deepEqual(await tabPending, { ok: true, data: { granted: false } });
  assert.equal(msgListeners.size, 0);
  assert.equal(tabRemovedListeners.size, 0);
});

test("cache-permission.js localizes from ?lang= and calls permissions.request synchronously on Allow click", async (t) => {
  const vm = require("node:vm");
  const scriptSource = fs.readFileSync(path.resolve(__dirname, "../src/cache-permission.js"), "utf8");
  const makeNode = () => {
    const handlers = new Map();
    return {
      textContent: "",
      disabled: false,
      addEventListener: (type, fn) => handlers.set(type, fn),
      trigger: (type, ev = {}) => handlers.get(type)?.(ev)
    };
  };
  const nodes = { title: makeNode(), description: makeNode(), allow: makeNode(), cancel: makeNode() };
  const docHandlers = new Map();
  const requested = [];
  const sent = [];
  let closed = 0;

  const sandbox = {
    URLSearchParams,
    document: {
      title: "",
      documentElement: { lang: "en" },
      getElementById: (id) => nodes[id] ?? null,
      addEventListener: (type, fn) => docHandlers.set(type, fn)
    },
    window: {
      location: { search: "?lang=zh-Hans" },
      close: () => { closed += 1; }
    },
    navigator: { language: "en-US" },
    fetch: async (url) => ({
      ok: true,
      json: async () => JSON.parse(fs.readFileSync(path.resolve(__dirname, "..", url.replace(/^ext:\/\//, "")), "utf8"))
    }),
    browser: {
      runtime: {
        getURL: (p) => `ext://${p}`,
        sendMessage: async (msg) => { sent.push({ type: msg.type, granted: msg.granted }); return { ok: true }; }
      },
      permissions: {
        request: (query) => { requested.push({ origins: [...query.origins] }); return Promise.resolve(true); }
      }
    }
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(scriptSource, sandbox);
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(sandbox.document.documentElement.lang, "zh-Hans");
  assert.equal(nodes.title.textContent, "允许本地缓存访问");
  assert.equal(nodes.allow.textContent, "允许");
  assert.equal(nodes.cancel.textContent, "取消");

  // Allow click calls permissions.request synchronously before returning, then reports granted and closes.
  nodes.allow.trigger("click");
  assert.deepEqual(requested, [{ origins: [LOCAL_CACHE_ORIGIN] }]);
  assert.equal(nodes.allow.disabled, true);
  assert.equal(nodes.cancel.disabled, true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(sent, [{ type: PERMISSION_RESULT_TYPE, granted: true }]);
  assert.equal(closed, 1);
});

test("manifest declares optional localhost host permission, Firefox 128+, background worker, and prelude order", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "../manifest.json"), "utf8")
  );
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.deepEqual(manifest.host_permissions, [
    "https://www.bilibili.com/*",
    "https://api.bilibili.com/*"
  ]);
  assert.equal(manifest.host_permissions.includes(LOCAL_CACHE_ORIGIN), false);
  assert.deepEqual(manifest.optional_host_permissions, [LOCAL_CACHE_ORIGIN]);
  assert.equal(manifest.browser_specific_settings.gecko.strict_min_version, "128.0");
  assert.deepEqual(manifest.background, { service_worker: "src/background.js" });

  const scripts = manifest.content_scripts[0].js;
  const storageIndex = scripts.indexOf("src/content-storage.js");
  const cacheClientIndex = scripts.indexOf("src/content-cache-client.js");
  const controlsIndex = scripts.indexOf("src/content-controls.js");
  assert.ok(storageIndex >= 0);
  assert.equal(cacheClientIndex, storageIndex + 1);
  assert.equal(controlsIndex, cacheClientIndex + 1);
});
