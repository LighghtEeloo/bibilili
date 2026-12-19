const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

require("../src/background.js");

const {
  CACHE_MESSAGE_TYPE,
  STORAGE_TOKEN_KEY,
  STORAGE_PORT_KEY,
  DEFAULT_CACHE_PORT,
  CacheBackgroundRelay,
  attachRuntimeListener,
  isAllowedRoute,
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

  const cleared = await relay.handleMessage({ type: CACHE_MESSAGE_TYPE, op: "clearPairing" });
  assert.deepEqual(cleared, { ok: true, data: { paired: false, port: 49000 } });
  assert.equal(storage.data.has(STORAGE_TOKEN_KEY), false);
  assert.equal(storage.data.get(STORAGE_PORT_KEY), 49000);

  // Whitespace-only token clears pairing without failing.
  await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "setPairing",
    payload: { token: "abc" }
  });
  const blank = await relay.handleMessage({
    type: CACHE_MESSAGE_TYPE,
    op: "setPairing",
    payload: { token: "   " }
  });
  assert.deepEqual(blank, { ok: true, data: { paired: false, port: 49000 } });
  assert.equal(storage.data.has(STORAGE_TOKEN_KEY), false);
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

  for (const payload of [null, {}, { token: 123 }]) {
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
    ["PATCH", "/api/v1/config"],
    ["GET", "/api/v1/jobs"],
    ["POST", "/api/v1/jobs"],
    ["POST", "/api/v1/jobs/job_1-a.2/cancel"],
    ["POST", "/api/v1/jobs/job_1-a.2/retry"],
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
    { method: "POST", path: "/api/v1/entries/entry_1" },
    { method: "GET", path: "/api/v1/entries/entry_1" },
    { method: "GET", path: "/api/v1/config" },
    { method: "DELETE", path: "/api/v1/jobs" },
    { method: "PUT", path: "/api/v1/config" },
    { method: "HEAD", path: "/api/v1/status" },
    { method: "get", path: "/api/v1/status" },
    { method: "GET", path: "http://127.0.0.1:47123/api/v1/status" },
    { method: "GET", path: "/api/v1/status?foo=1" },
    { method: "GET", path: "/api/v1/status#frag" },
    { method: "GET", path: "/api/v2/status" },
    { method: "POST", path: "/api/v1/jobs/../cancel" },
    { method: "POST", path: "/api/v1/jobs/./retry" },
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

test("manifest declares cache relay permissions, background worker, and cache client prelude order", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "../manifest.json"), "utf8")
  );
  assert.ok(manifest.permissions.includes("storage"));
  assert.ok(manifest.host_permissions.includes("http://127.0.0.1/*"));
  assert.deepEqual(manifest.background, { service_worker: "src/background.js" });

  const scripts = manifest.content_scripts[0].js;
  const storageIndex = scripts.indexOf("src/content-storage.js");
  const cacheClientIndex = scripts.indexOf("src/content-cache-client.js");
  const controlsIndex = scripts.indexOf("src/content-controls.js");
  assert.ok(storageIndex >= 0);
  assert.equal(cacheClientIndex, storageIndex + 1);
  assert.equal(controlsIndex, cacheClientIndex + 1);
});
