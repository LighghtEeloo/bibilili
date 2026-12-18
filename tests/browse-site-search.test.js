const assert = require("node:assert/strict");
const test = require("node:test");
const { loadContentRuntime } = require("./helpers/content-runtime.js");
const { RailElement } = require("./helpers/rail-dom.js");

const { BrowsePanel, BrowseScope, SiteMode } = loadContentRuntime();
const { UiMessage, UiStrings } = global.__bibililiI18n;
const { SITE_SEARCH_KIND, SiteSearchAdapter } = global.__bibililiSearch;

const NAV_PAYLOAD = Object.freeze({
  code: -101,
  data: {
    wbi_img: {
      img_url: "https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png",
      sub_url: "https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png"
    }
  }
});

function resultEntry(index, title = "Video " + index) {
  return {
    type: "video",
    bvid: "BV1site" + index,
    title: "<em class=\"keyword\">" + title + "</em>",
    author: "Author " + index,
    pic: "//i0.hdslb.com/bfs/archive/" + index + ".jpg",
    play: 100 + index,
    duration: "3:0" + (index % 10)
  };
}

function resultsPage(indexes, numPages = 1) {
  return { code: 0, data: { numPages, result: indexes.map((index) => resultEntry(index)) } };
}

function homeEntry(index, title = "Home " + index) {
  return {
    goto: "av",
    bvid: "BV1home" + index,
    title,
    owner: { name: "Creator " + index },
    pic: "//i0.hdslb.com/bfs/archive/home-" + index + ".jpg",
    stat: { view: 500 + index },
    duration: 120 + index,
    business_info: null
  };
}

function homePage(indexes) {
  return { code: 0, data: { item: indexes.map((index) => homeEntry(index)) } };
}

function siteRequests(respond) {
  const calls = { search: [], nav: 0, opened: [] };
  return {
    calls,
    nav: async () => {
      calls.nav += 1;
      return NAV_PAYLOAD;
    },
    search: async (url) => {
      const parsed = new URL(url);
      calls.search.push(parsed);
      const page = Number(parsed.searchParams.get("page") ?? parsed.searchParams.get("fresh_idx"));
      return respond(page, calls.search.length, parsed);
    },
    openPage: (url) => calls.opened.push(url)
  };
}

function siteFixture(respond) {
  const document = {
    addEventListener() {},
    removeEventListener() {},
    createElement: (tagName) => new RailElement(document, tagName),
    createElementNS: (_namespace, tagName) => new RailElement(document, tagName)
  };
  document.body = document.createElement("body");
  document.activeElement = document.body;
  const root = document.createElement("div");
  document.body.append(root);
  const host = {
    created: [],
    keyFor: (item) => "route:" + item.targetUrl,
    isCurrent: () => false,
    hydrate: (item) => item,
    create(item, isCurrent, key, sourceKind) {
      const card = document.createElement("span");
      card.className = "bibilili-video-card";
      host.update(card, item, isCurrent, key, sourceKind);
      host.created.push(card);
      return card;
    },
    update(card, item, _isCurrent, key, sourceKind) {
      card.dataset.bibililiCardKey = key;
      card.dataset.bibililiCardSourceKind = sourceKind;
      card.renderedItem = item;
    },
    setDemand() {},
    requestMore: async () => 0
  };
  const requests = siteRequests(respond);
  const panel = new BrowsePanel(document, root, {
    cardHost: host,
    site: requests,
    measure: () => ({ width: 610, height: 400, cardWidth: 190, cardHeight: 126, gap: 10 })
  });
  return { document, panel, host, calls: requests.calls };
}

function sourceList(titles) {
  return {
    kind: "history",
    root: null,
    items: titles.map((title, index) => ({
      targetUrl: "https://www.bilibili.com/video/BV1src" + index,
      title,
      author: "Author"
    })),
    pagination: { hasMore: false, status: "ready" }
  };
}

function openSource(panel, titles = ["Alpha", "Beta"]) {
  panel.open({ title: "History", count: titles.length, language: "en", source: sourceList(titles) });
}

function keyEvent(key, target, overrides = {}) {
  return {
    key,
    target,
    shiftKey: false,
    isComposing: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() {},
    ...overrides
  };
}

function type(panel, text) {
  panel.searchInput.value = text;
  panel.searchInput.dispatch("input");
}

function scopeButton(panel, scope) {
  return panel.scopeButtons.get(scope);
}

async function waitFor(predicate, timeout = 2000) {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeout) throw new Error("Timed out waiting for site search");
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

function emptyTitle(panel) {
  return panel.grid.root.querySelector(".bibilili-browse-empty-title")?.textContent ?? null;
}

function homeButton(panel) {
  return panel.grid.root.querySelector(".bibilili-browse-empty-home");
}

function tail(panel) {
  return panel.grid.root.querySelector(".bibilili-browse-tail");
}

test("panels without site access have no scope switch", () => {
  const document = {
    addEventListener() {},
    removeEventListener() {},
    createElement: (tagName) => new RailElement(document, tagName),
    createElementNS: (_namespace, tagName) => new RailElement(document, tagName)
  };
  document.body = document.createElement("body");
  const panel = new BrowsePanel(document, document.body);
  assert.equal(panel.scopeSwitch, null);
  assert.equal(panel.searchRow.querySelector(".bibilili-browse-scope"), null);
});

test("site scope prompts, searches only on Enter, and renders results", async () => {
  const { panel, host, calls } = siteFixture(() => resultsPage([1, 2, 3]));
  openSource(panel);

  const site = scopeButton(panel, BrowseScope.SITE);
  assert.equal(scopeButton(panel, BrowseScope.SOURCE).getAttribute("aria-checked"), "true");
  site.dispatch("click");
  assert.equal(panel.scope, BrowseScope.SITE);
  assert.equal(site.getAttribute("aria-checked"), "true");
  assert.equal(site.tabIndex, 0);
  assert.equal(panel.searchInput.placeholder, UiStrings.message(UiMessage.BROWSE_SITE_SEARCH_LABEL, "en"));
  assert.equal(emptyTitle(panel), UiStrings.message(UiMessage.BROWSE_SITE_PROMPT, "en"));
  assert.equal(panel.filterBar.root.hidden, true);

  type(panel, "cats");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(calls.search.length, 0);

  const enter = keyEvent("Enter", panel.searchInput);
  panel.handleKeydown(enter);
  assert.equal(enter.defaultPrevented, true);
  await waitFor(() => panel.site.items.length === 3);

  const [request] = calls.search;
  assert.equal(request.searchParams.get("keyword"), "cats");
  assert.equal(request.searchParams.get("page"), "1");
  assert.equal(request.searchParams.get("search_type"), "video");
  assert.match(request.searchParams.get("w_rid"), /^[0-9a-f]{32}$/u);
  assert.equal(calls.nav, 1);
  assert.equal(panel.title.textContent, UiStrings.message(UiMessage.BROWSE_SITE_TITLE, "en", ["cats"]));
  assert.equal(panel.count.textContent, UiStrings.message(UiMessage.BROWSE_ITEM_COUNT_LABEL, "en", ["3"]));
  assert.equal(emptyTitle(panel), null);
  assert.equal(tail(panel), null);
  const siteCards = host.created.filter((card) => card.dataset.bibililiCardSourceKind === SITE_SEARCH_KIND);
  assert.equal(siteCards.length, 3);
  assert.equal(siteCards[0].renderedItem.title, "Video 1");
});

test("a first site page in transit shows the shared loading view in the empty slot", async () => {
  let release = null;
  const { panel } = siteFixture(() => new Promise((resolve) => {
    release = () => resolve(resultsPage([1]));
  }));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "cats");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => release !== null);

  const loading = tail(panel);
  assert.equal(loading.dataset.state, "loading");
  assert.equal(emptyTitle(panel), null);
  assert.ok(loading.querySelector(".bibilili-loading-view")?.querySelector(".bibilili-loading-indicator"));
  assert.equal(
    loading.querySelector(".bibilili-browse-tail-label").textContent,
    UiStrings.message(UiMessage.SOURCE_MORE_LOADING_LABEL, "en")
  );
  assert.equal(loading.parentElement.style.height, "400px");
  assert.equal(loading.parentElement.dataset.solo, "true");

  release();
  await waitFor(() => panel.site.items.length === 1);
  assert.equal(tail(panel), null);
});

test("site results continue to the last page without duplicates", async () => {
  const { panel, calls } = siteFixture((page) => page === 1
    ? resultsPage([1, 2], 2)
    : resultsPage([2, 3], 2));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "dogs");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));

  await waitFor(() => calls.search.length === 2 && panel.site.controller === null);
  assert.deepEqual(panel.site.items.map((item) => item.title), ["Video 1", "Video 2", "Video 3"]);
  assert.equal(calls.search[1].searchParams.get("page"), "2");
  assert.equal(panel.site.source().pagination.hasMore, false);
  assert.equal(tail(panel), null);
});

test("an empty site search explains itself and Escape clears before closing", async () => {
  const { panel } = siteFixture(() => resultsPage([], 0));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "nothing");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.controller === null && panel.site.page === 1);

  assert.equal(emptyTitle(panel), UiStrings.message(UiMessage.BROWSE_SEARCH_EMPTY, "en"));
  assert.equal(
    panel.grid.root.querySelector(".bibilili-browse-empty-hint").textContent,
    UiStrings.message(UiMessage.BROWSE_SITE_EMPTY_HINT, "en")
  );

  panel.handleKeydown(keyEvent("Escape", panel.searchInput));
  assert.equal(panel.searchInput.value, "");
  assert.equal(panel.site.query, "");
  assert.equal(emptyTitle(panel), UiStrings.message(UiMessage.BROWSE_SITE_PROMPT, "en"));
  assert.equal(panel.isOpen, true);

  panel.handleKeydown(keyEvent("Escape", panel.searchInput));
  assert.equal(panel.isOpen, false);
});

test("risk control hands the query to Bilibili's search page", async () => {
  const { panel, calls } = siteFixture(() => ({ code: 0, data: { v_voucher: "voucher_1" } }));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "猫");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.blocked);

  const blocked = tail(panel);
  assert.equal(blocked.dataset.state, "blocked");
  assert.equal(blocked.textContent, UiStrings.message(UiMessage.BROWSE_SITE_BLOCKED, "en"));
  panel.grid.render();
  assert.equal(calls.search.length, 1);

  blocked.dispatch("click");
  assert.deepEqual(calls.opened, [SiteSearchAdapter.pageUrl("猫")]);
  assert.equal(calls.search.length, 1);
});

test("a failed site page keeps a retry row", async () => {
  const { panel, calls } = siteFixture((_page, count) => count === 1
    ? { code: -500 }
    : resultsPage([1]));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "retry");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.status === "error");

  const retry = tail(panel);
  assert.equal(retry.dataset.state, "error");
  assert.equal(emptyTitle(panel), null);
  retry.dispatch("click");
  await waitFor(() => panel.site.items.length === 1);
  assert.equal(calls.search.length, 2);
});

test("a rejected signature refreshes the keys once", async () => {
  const { panel, calls } = siteFixture((_page, count) => count === 1
    ? { code: -403 }
    : resultsPage([1]));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "keys");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.items.length === 1);

  assert.equal(calls.nav, 2);
  assert.equal(calls.search.length, 2);
});

test("a new search discards the previous request's completion", async () => {
  let releaseFirst = null;
  const { panel } = siteFixture((_page, count, url) => count === 1
    ? new Promise((resolve) => { releaseFirst = () => resolve(resultsPage([9])); })
    : resultsPage([1]));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "first");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => releaseFirst !== null);

  type(panel, "second");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.items.length === 1);
  releaseFirst();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(panel.site.query, "second");
  assert.deepEqual(panel.site.items.map((item) => item.title), ["Video 1"]);
});

test("source no-matches offers a site search for the query", async () => {
  const { panel, calls } = siteFixture(() => resultsPage([4]));
  openSource(panel);
  type(panel, "zzz");

  const button = panel.grid.root.querySelector(".bibilili-browse-empty-site");
  assert.equal(button.hidden, false);
  assert.equal(button.textContent, UiStrings.message(UiMessage.BROWSE_SITE_SEARCH_FOR, "en", ["zzz"]));

  button.dispatch("click");
  assert.equal(panel.scope, BrowseScope.SITE);
  await waitFor(() => panel.site.items.length === 1);
  assert.equal(calls.search[0].searchParams.get("keyword"), "zzz");
  assert.equal(panel.searchInput.value, "zzz");
});

test("switching scopes carries the field text and keeps each scope's state", async () => {
  const { panel, calls } = siteFixture(() => resultsPage([1, 2]));
  openSource(panel, ["Alpha", "Beta"]);
  type(panel, "alp");
  assert.equal(panel.filteredCount, 1);

  const sourceButton = scopeButton(panel, BrowseScope.SOURCE);
  sourceButton.focus();
  panel.handleKeydown(keyEvent("ArrowRight", sourceButton));
  assert.equal(panel.scope, BrowseScope.SITE);
  assert.equal(panel.document.activeElement, scopeButton(panel, BrowseScope.SITE));
  assert.equal(panel.searchInput.value, "alp");
  assert.equal(calls.search.length, 0);

  type(panel, "beta");
  scopeButton(panel, BrowseScope.SOURCE).dispatch("click");
  assert.equal(panel.scope, BrowseScope.SOURCE);
  assert.equal(panel.query, "beta");
  assert.equal(panel.filteredCount, 1);
});

test("site results survive a page session and reopen in the last scope", async () => {
  const { panel } = siteFixture(() => resultsPage([1, 2]));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  type(panel, "keep");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.items.length === 2);

  panel.close(false);
  panel.resetSession();
  openSource(panel);
  assert.equal(panel.scope, BrowseScope.SITE);
  assert.equal(panel.searchInput.value, "keep");
  assert.equal(panel.filteredCount, 2);
  assert.equal(panel.title.textContent, UiStrings.message(UiMessage.BROWSE_SITE_TITLE, "en", ["keep"]));

  panel.close(false);
  panel.open({
    title: "History",
    count: 2,
    language: "en",
    source: sourceList(["Alpha", "Beta"]),
    scope: BrowseScope.SOURCE
  });
  assert.equal(panel.scope, BrowseScope.SOURCE);
  assert.equal(panel.searchInput.value, "");
  assert.equal(panel.title.textContent, "History");
  assert.equal(panel.site.items.length, 2);
});

test("idle site prompt offers homepage recommendations when empty and hides while typing", async () => {
  const { panel, host, calls } = siteFixture((page, _count, url) => {
    if (url.pathname.endsWith("/feed/rcmd")) {
      return page === 1 ? homePage([1, 2]) : page === 2 ? homePage([2, 3]) : homePage([]);
    }
    return resultsPage([9]);
  });
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");

  assert.equal(panel.count.hidden, true);
  const emptyRow = panel.grid.root.querySelector(".bibilili-browse-empty-row");
  assert.equal(emptyRow.style.height, "400px");
  const button = homeButton(panel);
  assert.equal(button.hidden, false);
  assert.equal(button.textContent, UiStrings.message(UiMessage.BROWSE_SITE_HOME_ACTION, "en"));

  type(panel, "cat");
  assert.equal(homeButton(panel).hidden, true);
  type(panel, "   ");
  assert.equal(homeButton(panel).hidden, false);

  homeButton(panel).dispatch("click");
  assert.equal(panel.document.activeElement, panel.searchInput);
  await waitFor(() => calls.search.length === 3 && panel.site.controller === null);

  assert.equal(panel.site.mode, SiteMode.HOME);
  assert.equal(calls.search[0].pathname, "/x/web-interface/wbi/index/top/feed/rcmd");
  assert.equal(calls.search[0].searchParams.get("fresh_type"), "3");
  assert.equal(calls.search[1].searchParams.get("fresh_type"), "4");
  assert.equal(calls.search[1].searchParams.get("fresh_idx"), "2");
  assert.deepEqual(panel.site.items.map((item) => item.title), ["Home 1", "Home 2", "Home 3"]);
  assert.equal(panel.count.hidden, false);
  assert.equal(
    panel.title.textContent,
    UiStrings.message(UiMessage.BROWSE_SITE_TITLE, "en", [
      UiStrings.message(UiMessage.BROWSE_SITE_HOME_LABEL, "en")
    ])
  );
  assert.equal(panel.count.textContent, UiStrings.message(UiMessage.BROWSE_ITEM_COUNT_LABEL, "en", ["3"]));
  const homeCards = host.created.filter((card) => card.dataset.bibililiCardSourceKind === SITE_SEARCH_KIND);
  assert.equal(homeCards.length, 3);

  // Empty Enter keeps homepage recommendations; submitting a query switches to search.
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  assert.equal(panel.site.mode, SiteMode.HOME);
  assert.equal(panel.site.items.length, 3);

  type(panel, "cats");
  panel.handleKeydown(keyEvent("Enter", panel.searchInput));
  await waitFor(() => panel.site.mode === SiteMode.SEARCH && panel.site.items.length === 1);
  assert.equal(panel.site.items[0].title, "Video 9");
});

test("Escape clears homepage recommendations back to the prompt and keeps session across navigation", async () => {
  const { panel } = siteFixture((page) => page === 1 ? homePage([1, 2]) : homePage([]));
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");
  homeButton(panel).dispatch("click");
  await waitFor(() => panel.site.items.length === 2 && panel.site.controller === null);

  panel.close(false);
  panel.resetSession();
  openSource(panel);
  assert.equal(panel.scope, BrowseScope.SITE);
  assert.equal(panel.site.mode, SiteMode.HOME);
  assert.equal(panel.filteredCount, 2);

  panel.handleKeydown(keyEvent("Escape", panel.searchInput));
  assert.equal(panel.isOpen, true);
  assert.equal(panel.site.mode, SiteMode.IDLE);
  assert.equal(emptyTitle(panel), UiStrings.message(UiMessage.BROWSE_SITE_PROMPT, "en"));
  assert.equal(homeButton(panel).hidden, false);

  panel.handleKeydown(keyEvent("Escape", panel.searchInput));
  assert.equal(panel.isOpen, false);
});

test("homepage feed handles risk control, retryable failure, and empty batches", async () => {
  let step = 0;
  const { panel, calls } = siteFixture(() => {
    step += 1;
    if (step === 1) return { code: -412 };
    if (step === 2) return { code: -500 };
    if (step === 3) return homePage([]);
    return homePage([1]);
  });
  openSource(panel);
  scopeButton(panel, BrowseScope.SITE).dispatch("click");

  homeButton(panel).dispatch("click");
  await waitFor(() => panel.site.blocked);
  const blocked = tail(panel);
  assert.equal(blocked.dataset.state, "blocked");
  assert.equal(blocked.parentElement.dataset.solo, "true");
  assert.equal(blocked.parentElement.style.height, "400px");
  assert.equal(blocked.textContent, UiStrings.message(UiMessage.BROWSE_SITE_HOME_BLOCKED, "en"));
  blocked.dispatch("click");
  assert.deepEqual(calls.opened, [SiteSearchAdapter.homePageUrl()]);

  panel.handleKeydown(keyEvent("Escape", panel.searchInput));
  homeButton(panel).dispatch("click");
  await waitFor(() => panel.site.status === "error");
  const retry = tail(panel);
  assert.equal(retry.dataset.state, "error");
  assert.equal(retry.parentElement.dataset.solo, "true");
  assert.equal(retry.parentElement.style.height, "400px");

  retry.dispatch("click");
  await waitFor(() => panel.site.page === 1 && panel.site.controller === null);
  assert.equal(emptyTitle(panel), UiStrings.message(UiMessage.BROWSE_SITE_HOME_EMPTY, "en"));
  assert.equal(homeButton(panel).hidden, false);
  assert.equal(homeButton(panel).textContent, UiStrings.message(UiMessage.SOURCE_MORE_RETRY_LABEL, "en"));

  homeButton(panel).dispatch("click");
  await waitFor(() => panel.site.items.length === 1);
  assert.equal(panel.site.items[0].title, "Home 1");
});
