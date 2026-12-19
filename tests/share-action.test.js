const assert = require("node:assert/strict");
const test = require("node:test");
const { FakeStorage, loadContentRuntime } = require("./helpers/content-runtime.js");
const { railFixture } = require("./helpers/rail-dom.js");

const { LayoutRoot, WatchActionKind } = loadContentRuntime();
const { UiLanguage, UiStrings } = global.__bibililiI18n;
const { PopupPanel } = global.__bibililiControls;

test.before(async () => {
  const previousFetch = global.fetch;
  global.fetch = async (path) => ({ ok: true, json: async () => require(`../${path}`) });
  try {
    await UiStrings.loadSupported();
  } finally {
    global.fetch = previousFetch;
  }
});

function fixture(t, { href = "https://www.bilibili.com/video/BV1xx411c7mD/?p=2&vd_source=abc", currentTime = 83.8, language = UiLanguage.SIMPLIFIED_CHINESE } = {}) {
  const previous = {
    localStorage: global.localStorage,
    href: global.location.href,
    addEventListener: global.addEventListener,
    removeEventListener: global.removeEventListener
  };
  global.localStorage = new FakeStorage();
  global.location.href = href;
  global.addEventListener = () => {};
  global.removeEventListener = () => {};

  const { document, layout } = railFixture(LayoutRoot, 0);
  document.rail = null;
  document.documentElement = { clientWidth: 1280, clientHeight: 800, classList: { toggle: () => {} } };
  const docListeners = new Map();
  document.addEventListener = (type, listener) => {
    if (!docListeners.has(type)) docListeners.set(type, new Set());
    docListeners.get(type).add(listener);
  };
  document.removeEventListener = (type, listener) => {
    docListeners.get(type)?.delete(listener);
  };
  document.dispatch = (type, event = {}) => {
    for (const listener of [...(docListeners.get(type) ?? [])]) listener(event);
  };

  layout.language = language;
  layout.root = document.body;
  const player = document.createElement("div");
  const media = document.createElement("video");
  media.currentTime = currentTime;
  player.append(media);
  document.body.append(player);
  layout.playerNode = player;

  const shareButton = layout.watchActionButtonFor(WatchActionKind.SHARE);
  shareButton.getBoundingClientRect = () => ({ left: 400, right: 470, top: 750, bottom: 782, width: 70, height: 32 });
  document.body.append(shareButton);

  const copied = [];
  t.mock.method(LayoutRoot, "copyTextToClipboard", async (_doc, text) => {
    copied.push(text);
  });

  t.after(() => {
    layout.closeSharePopover();
    layout.sharePanel?.destroy();
    layout.morePanel?.destroy();
    Object.assign(global, previous);
  });

  return { document, layout, media, shareButton, copied };
}

test("hovering share shows live timestamped copy option while clicking share still copies the clean URL", (t) => {
  const { document, layout, media, shareButton, copied } = fixture(t);

  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  assert.equal(layout.sharePanel.isOpen, true);
  assert.equal(document.activeElement, document.body, "hover does not steal focus");
  assert.equal(layout.shareTimestampLabel.textContent, "精准空降 01:23");
  assert.equal(layout.shareTimestampButton.getAttribute("aria-label"), "精准空降 01:23");

  media.currentTime = 3665.4;
  media.dispatch("timeupdate");
  assert.equal(layout.shareTimestampLabel.textContent, "精准空降 1:01:05");

  layout.shareTimestampButton.dispatch("click", { detail: 1 });
  assert.deepEqual(copied, ["https://www.bilibili.com/video/BV1xx411c7mD/?p=2&t=3665"]);
  assert.equal(layout.sharePanel.isOpen, false);
  assert.equal(media.listeners.get("timeupdate")?.size ?? 0, 0, "closing detaches playback updates");

  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  assert.equal(layout.sharePanel.isOpen, true);
  shareButton.dispatch("click", { detail: 1 });
  assert.deepEqual(copied, [
    "https://www.bilibili.com/video/BV1xx411c7mD/?p=2&t=3665",
    "https://www.bilibili.com/video/BV1xx411c7mD/?p=2"
  ]);
  assert.equal(layout.sharePanel.isOpen, false);
});

test("moving the pointer across the gap keeps the popover open and leaving both dismisses it", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { layout, shareButton } = fixture(t);

  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  shareButton.dispatch("pointerleave", { pointerType: "mouse" });
  t.mock.timers.tick(80);
  layout.sharePanel.root.dispatch("pointerenter", { pointerType: "mouse" });
  t.mock.timers.tick(200);
  assert.equal(layout.sharePanel.isOpen, true);

  layout.sharePanel.root.dispatch("pointerleave", { pointerType: "mouse" });
  t.mock.timers.tick(160);
  assert.equal(layout.sharePanel.isOpen, false);
});

test("touch hover, missing playback time, and video loading suppress the share popover", (t) => {
  const { layout, media, shareButton } = fixture(t, { currentTime: Number.NaN });

  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  assert.equal(layout.sharePanel, null);

  media.currentTime = 0;
  shareButton.dispatch("pointerenter", { pointerType: "touch" });
  assert.equal(layout.sharePanel, null);

  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  assert.equal(layout.shareTimestampLabel.textContent, "精准空降 00:00");

  layout.setVideoLoading(true);
  assert.equal(layout.sharePanel.isOpen, false);
  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  assert.equal(layout.sharePanel.isOpen, false);
});

test("keyboard navigation opens, dismisses without reopening on focus return, and copies at current time", (t) => {
  const { document, layout, shareButton, copied } = fixture(t, { language: UiLanguage.ENGLISH, currentTime: 12 });
  const originalMatches = shareButton.matches.bind(shareButton);
  shareButton.matches = (selector) => selector === ":focus-visible" || originalMatches(selector);

  shareButton.dispatch("keydown", { key: "ArrowUp", preventDefault() {} });
  assert.equal(layout.sharePanel.isOpen, true);
  assert.equal(document.activeElement, layout.shareTimestampButton);
  assert.equal(layout.shareTimestampLabel.textContent, "Copy link at 00:12");

  // Returning focus to the share button with :focus-visible must not reopen the popover.
  const previousFocus = shareButton.focus.bind(shareButton);
  shareButton.focus = () => {
    previousFocus();
    shareButton.dispatch("focus");
  };
  layout.sharePanel.root.dispatch("keydown", { key: "Escape", preventDefault() {}, stopPropagation() {} });
  assert.equal(layout.sharePanel.isOpen, false);
  assert.equal(document.activeElement, shareButton);

  shareButton.dispatch("keydown", { key: "ArrowDown", preventDefault() {} });
  layout.shareTimestampButton.dispatch("click", { detail: 0 });
  assert.deepEqual(copied, ["https://www.bilibili.com/video/BV1xx411c7mD/?p=2&t=12"]);
  assert.equal(layout.sharePanel.isOpen, false);
  assert.equal(document.activeElement, shareButton);
});

test("share popover sits beside More when unpinned and closes both panels on activation", (t) => {
  const { document, layout, shareButton, copied } = fixture(t, { language: UiLanguage.TRADITIONAL_CHINESE, currentTime: 65 });
  layout.morePanel = new PopupPanel(document, "bibilili-more-popup");
  layout.morePanel.ensure();
  layout.morePanel.root.getBoundingClientRect = () => ({ left: 960, right: 1260, top: 600, bottom: 740, width: 300, height: 140 });
  const moreAnchor = document.createElement("button");
  document.body.append(moreAnchor);
  layout.morePanel.root.append(shareButton);
  layout.morePanel.open(moreAnchor);

  shareButton.dispatch("pointerenter", { pointerType: "mouse" });
  layout.sharePanel.root.getBoundingClientRect = () => ({ left: 0, right: 150, top: 0, bottom: 40, width: 150, height: 40 });
  layout.sharePanel.position();
  assert.equal(layout.sharePanel.isOpen, true);
  assert.equal(layout.sharePanel.root.dataset.placement, "left");
  assert.equal(layout.sharePanel.root.style.left, "802px");
  assert.equal(layout.sharePanel.root.style.top, "746px");
  assert.equal(layout.shareTimestampLabel.textContent, "精準空降 01:05");

  layout.morePanel.root.getBoundingClientRect = () => ({ left: 40, right: 340, top: 600, bottom: 740, width: 300, height: 140 });
  layout.sharePanel.position();
  assert.equal(layout.sharePanel.root.dataset.placement, "right");
  assert.equal(layout.sharePanel.root.style.left, "348px");

  layout.shareTimestampButton.dispatch("click", { detail: 1 });
  assert.deepEqual(copied, ["https://www.bilibili.com/video/BV1xx411c7mD/?p=2&t=65"]);
  assert.equal(layout.sharePanel.isOpen, false);
  assert.equal(layout.morePanel.isOpen, false);
});
