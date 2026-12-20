const assert = require("node:assert/strict");
const test = require("node:test");

global.window = globalThis;

require("../src/content-theme.js");

const {
  BILIBILI_DARK_PAGE_ATTR,
  BILIBILI_LEGACY_DARK_COMMON_ATTR,
  BILIBILI_THEME_CHANGE_EVENT,
  BILIBILI_THEME_COOKIE_NAME,
  BILIBILI_THEME_STYLE_LINK_SELECTOR,
  BROWSER_DARK_SCHEME_QUERY,
  BilibiliThemeSync,
  ThemeMode
} = globalThis.__bibililiTheme;

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  add(value) {
    this.values.add(value);
  }

  remove(value) {
    this.values.delete(value);
  }

  contains(value) {
    return this.values.has(value);
  }
}

class FakeElement {
  constructor() {
    this.attributes = new Map();
    this.classList = new FakeClassList();
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }
}

function fakeDocument({ cookie = "", stylesheetHref = "" } = {}) {
  let cookieValue = cookie;
  const documentElement = new FakeElement();
  const stylesheet = stylesheetHref ? { href: stylesheetHref } : null;
  const cookieWrites = [];
  const events = [];
  const document = {
    documentElement,
    cookieWrites,
    defaultView: {
      CustomEvent,
      dispatchEvent: (event) => {
        events.push(event);
        return true;
      }
    },
    querySelector: (selector) =>
      selector === BILIBILI_THEME_STYLE_LINK_SELECTOR ? stylesheet : null
  };

  Object.defineProperty(document, "cookie", {
    get() {
      return cookieValue;
    },
    set(value) {
      cookieWrites.push(value);
      const match = String(value).match(/^([^=]+)=([^;]*)/u);

      if (!match) {
        return;
      }

      const records = new Map(
        cookieValue
          .split(";")
          .map((record) => record.trim())
          .filter(Boolean)
          .map((record) => {
            const index = record.indexOf("=");
            return index === -1
              ? [record, ""]
              : [record.slice(0, index), record.slice(index + 1)];
          })
      );
      records.set(match[1], match[2]);
      cookieValue = Array.from(records, ([key, recordValue]) =>
        `${key}=${recordValue}`
      ).join("; ");
    }
  });

  return { document, documentElement, stylesheet, cookieWrites, events };
}

test("BilibiliThemeSync resolves the browser color scheme", () => {
  const originalMatchMedia = global.matchMedia;

  global.matchMedia = (query) => {
    assert.equal(query, BROWSER_DARK_SCHEME_QUERY);
    return { matches: true };
  };

  try {
    assert.equal(BilibiliThemeSync.systemTheme(), ThemeMode.DARK);
  } finally {
    global.matchMedia = originalMatchMedia;
  }
});

test("BilibiliThemeSync writes Bilibili theme controls", () => {
  const originalMatchMedia = global.matchMedia;
  const state = fakeDocument({
    cookie: `${BILIBILI_THEME_COOKIE_NAME}=light`,
    stylesheetHref:
      "https://s1.hdslb.com/bfs/seed/jinkela/short/bili-theme/light.css?x=1"
  });

  global.matchMedia = () => ({ matches: true });

  try {
    assert.equal(BilibiliThemeSync.sync(state.document), ThemeMode.DARK);
  } finally {
    global.matchMedia = originalMatchMedia;
  }

  assert.match(
    state.cookieWrites.at(-1),
    /^theme_style=dark; path=\/; domain=\.bilibili\.com;/u
  );
  assert.equal(
    state.documentElement.getAttribute(BILIBILI_DARK_PAGE_ATTR),
    "common"
  );
  assert.equal(
    state.documentElement.hasAttribute(BILIBILI_LEGACY_DARK_COMMON_ATTR),
    true
  );
  assert.equal(
    state.stylesheet.href,
    "https://s1.hdslb.com/bfs/seed/jinkela/short/bili-theme/dark.css?x=1"
  );
});

test("BilibiliThemeSync removes dark markers for light mode", () => {
  const originalMatchMedia = global.matchMedia;
  const state = fakeDocument({
    cookie: `${BILIBILI_THEME_COOKIE_NAME}=dark`,
    stylesheetHref:
      "https://s1.hdslb.com/bfs/seed/jinkela/short/bili-theme/dark.css"
  });
  state.documentElement.setAttribute(BILIBILI_DARK_PAGE_ATTR, "common");
  state.documentElement.setAttribute(BILIBILI_LEGACY_DARK_COMMON_ATTR, "");

  global.matchMedia = () => ({ matches: false });

  try {
    assert.equal(BilibiliThemeSync.sync(state.document), ThemeMode.LIGHT);
  } finally {
    global.matchMedia = originalMatchMedia;
  }

  assert.equal(state.documentElement.hasAttribute(BILIBILI_DARK_PAGE_ATTR), false);
  assert.equal(
    state.documentElement.hasAttribute(BILIBILI_LEGACY_DARK_COMMON_ATTR),
    false
  );
  assert.equal(
    state.stylesheet.href,
    "https://s1.hdslb.com/bfs/seed/jinkela/short/bili-theme/light.css"
  );
});

test("repeated dark theme synchronization preserves root attributes without writes", (t) => {
  const { document, documentElement } = fakeDocument();
  t.mock.method(BilibiliThemeSync, "systemTheme", () => ThemeMode.DARK);
  BilibiliThemeSync.sync(document);
  const writes = t.mock.method(documentElement, "setAttribute");

  BilibiliThemeSync.sync(document);
  BilibiliThemeSync.sync(document);
  assert.equal(writes.mock.callCount(), 0);

  documentElement.removeAttribute(BILIBILI_DARK_PAGE_ATTR);
  BilibiliThemeSync.sync(document);
  assert.equal(writes.mock.callCount(), 1);
  assert.equal(documentElement.getAttribute(BILIBILI_DARK_PAGE_ATTR), "common");
});

test("theme changes notify Bilibili components once per change", (t) => {
  const state = fakeDocument({
    cookie: `${BILIBILI_THEME_COOKIE_NAME}=light`,
    stylesheetHref:
      "https://s1.hdslb.com/bfs/seed/jinkela/short/bili-theme/light.css"
  });
  const systemTheme = t.mock.method(
    BilibiliThemeSync,
    "systemTheme",
    () => ThemeMode.DARK
  );

  BilibiliThemeSync.sync(state.document);
  BilibiliThemeSync.sync(state.document);
  assert.deepEqual(
    state.events.map((event) => [event.type, event.detail]),
    [[BILIBILI_THEME_CHANGE_EVENT, ThemeMode.DARK]]
  );

  systemTheme.mock.mockImplementation(() => ThemeMode.LIGHT);
  BilibiliThemeSync.sync(state.document);
  BilibiliThemeSync.sync(state.document);
  assert.deepEqual(
    state.events.map((event) => [event.type, event.detail]),
    [
      [BILIBILI_THEME_CHANGE_EVENT, ThemeMode.DARK],
      [BILIBILI_THEME_CHANGE_EVENT, ThemeMode.LIGHT]
    ]
  );
});

test("matching theme state sends no Bilibili theme notification", (t) => {
  const state = fakeDocument({
    cookie: `${BILIBILI_THEME_COOKIE_NAME}=light`,
    stylesheetHref:
      "https://s1.hdslb.com/bfs/seed/jinkela/short/bili-theme/light.css"
  });
  t.mock.method(BilibiliThemeSync, "systemTheme", () => ThemeMode.LIGHT);

  assert.equal(BilibiliThemeSync.sync(state.document), ThemeMode.LIGHT);
  assert.deepEqual(state.events, []);
  assert.deepEqual(state.cookieWrites, []);
});

test("theme notification rejects unsupported modes and missing windows", () => {
  const state = fakeDocument();

  assert.equal(BilibiliThemeSync.announceThemeChange(state.document, "sepia"), false);
  assert.deepEqual(state.events, []);

  state.document.defaultView = null;
  assert.equal(
    BilibiliThemeSync.announceThemeChange(state.document, ThemeMode.DARK),
    false
  );

  assert.equal(
    BilibiliThemeSync.announceThemeChange(
      { defaultView: { dispatchEvent: () => true } },
      ThemeMode.DARK
    ),
    false
  );
});
