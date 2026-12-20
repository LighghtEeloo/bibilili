const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

global.window = globalThis;

require("../src/content-dom.js");
require("../src/content-i18n.js");

const { LanguageResolver, UiLanguage, UiMessage, UiStrings } = globalThis.__bibililiI18n;

UiStrings.configure({
  sourceLabelMessageNames: {
    parts: "sourcePartsLabel",
    history: "sourceHistoryLabel"
  },
  watchActionLabelMessageNames: {
    share: "watchActionShareLabel"
  },
  shareActionKind: "share"
});

function fakeElement(attributes = {}, textContent = "") {
  return {
    textContent,
    getAttribute: (name) => attributes[name] ?? null,
    closest: () => null
  };
}

test("loads catalog messages and formats known labels", async () => {
  const previousFetch = global.fetch;
  const requestedUrls = [];

  global.fetch = async (url) => {
    requestedUrls.push(url);

    return {
      ok: true,
      json: async () => ({
        sourcePartsLabel: { message: "Parts" },
        sourceHistoryLabel: { message: "History" },
        watchActionCopyLinkLabel: { message: "Copy link" },
        watchActionCountLabel: {
          message: "$action$ ($count$)",
          placeholders: {
            action: { content: "$1" },
            count: { content: "$2" }
          }
        },
        viewCount: { message: "$1 views" }
      })
    };
  };

  try {
    await UiStrings.load(UiLanguage.ENGLISH);

    assert.deepEqual(requestedUrls, ["_locales/en/messages.json"]);
    assert.equal(
      UiStrings.sourceLabel("parts", UiLanguage.ENGLISH),
      "Parts"
    );
    assert.equal(
      UiStrings.sourceLabel("history", UiLanguage.ENGLISH),
      "History"
    );
    assert.equal(
      UiStrings.watchActionButtonLabel("share", "2", UiLanguage.ENGLISH),
      "Copy link (2)"
    );
    assert.equal(UiStrings.viewCount("10", UiLanguage.ENGLISH), "10 views");
  } finally {
    global.fetch = previousFetch;
  }
});

test("interpolates named placeholders and positional substitutions", () => {
  assert.equal(
    UiStrings.interpolate(
      {
        message: "$action$ $count$ $$ $1",
        placeholders: {
          action: { content: "$1" },
          count: { content: "$2" }
        }
      },
      ["Like", "12"]
    ),
    "Like 12 $ Like"
  );
});

test("falls back to browser i18n messages before catalogs load", () => {
  const previousChrome = global.chrome;
  const calls = [];

  global.chrome = {
    i18n: {
      getMessage: (name, substitutions) => {
        calls.push({ name, substitutions });
        return `${name}:${substitutions.join(",")}`;
      }
    }
  };

  try {
    assert.equal(
      UiStrings.viewCount("10", UiLanguage.TRADITIONAL_CHINESE),
      "viewCount:10"
    );
    assert.deepEqual(calls, [
      { name: "viewCount", substitutions: ["10"] }
    ]);
  } finally {
    global.chrome = previousChrome;
  }
});

test("resolves language from document and Bilibili chrome signals", () => {
  const document = {
    documentElement: fakeElement({ lang: "zh-TW" }),
    body: fakeElement(),
    cookie: "",
    querySelector: () => null,
    querySelectorAll: () => []
  };

  const ownedHeader = {
    textContent: "History",
    closest: () => ({})
  };
  const nativeHeader = {
    textContent: "稍后再看 推荐 评论",
    closest: () => null
  };

  assert.equal(
    LanguageResolver.resolve(document),
    UiLanguage.TRADITIONAL_CHINESE
  );
  for (const language of Object.values(UiLanguage)) {
    assert.equal(LanguageResolver.resolve(document, language), language);
  }
  for (const preference of [null, "", "de", "toString", {}, ["en"]]) {
    assert.equal(LanguageResolver.resolve(document, preference), UiLanguage.TRADITIONAL_CHINESE);
  }
  assert.equal(
    LanguageResolver.pageChromeLanguage({
      querySelectorAll: (selector) => (
        selector === "header" ? [ownedHeader, nativeHeader, nativeHeader] : []
      )
    }),
    UiLanguage.SIMPLIFIED_CHINESE
  );
  assert.equal(
    LanguageResolver.cookieLanguage("theme=dark; locale=english"),
    UiLanguage.ENGLISH
  );
});

test("all three locale catalogs contain every UiMessage key with non-empty translations", () => {
  const locales = ["en", "zh_CN", "zh_TW"];
  const catalogs = Object.fromEntries(locales.map((dir) => [
    dir,
    JSON.parse(fs.readFileSync(path.resolve(__dirname, `../_locales/${dir}/messages.json`), "utf8"))
  ]));
  const enKeys = Object.keys(catalogs.en).sort();

  for (const locale of locales) {
    assert.deepEqual(
      Object.keys(catalogs[locale]).sort(),
      enKeys,
      `locale ${locale} key set must match en`
    );
    for (const key of enKeys) {
      const entry = catalogs[locale][key];
      assert.ok(entry && typeof entry.message === "string" && entry.message.trim().length > 0,
        `missing or empty ${locale}.${key}`);
    }
  }
  for (const key of Object.values(UiMessage)) {
    assert.ok(Object.hasOwn(catalogs.en, key), `UiMessage key missing from en catalog: ${key}`);
  }
});
