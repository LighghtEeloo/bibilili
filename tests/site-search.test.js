const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const test = require("node:test");
const { loadContentRuntime } = require("./helpers/content-runtime.js");

loadContentRuntime();
const {
  Md5,
  SITE_SEARCH_KIND,
  SiteSearchAdapter,
  SiteSearchOutcome,
  WbiSigner
} = global.__bibililiSearch;
const { UiStrings } = global.__bibililiI18n;

const DOC_KEYS = Object.freeze({
  imgKey: "7cd084941338484aae1ad9425b84077c",
  subKey: "4932caff0ff746eab6f01bf08b70ac45"
});

test("md5 matches the platform digest across block boundaries and UTF-8", () => {
  for (const text of ["", "a", "abc", "x".repeat(55), "x".repeat(56), "x".repeat(64), "y".repeat(200), "哔哩哔哩 ✓"]) {
    assert.equal(Md5.hex(text), createHash("md5").update(text).digest("hex"));
  }
});

test("wbi signing reproduces the documented example", () => {
  assert.equal(WbiSigner.mixinKey(DOC_KEYS), "ea1db124af3c7062474693fa704f4ff8");
  assert.equal(
    WbiSigner.signedQuery({ foo: "114", bar: "514", zab: 1919810 }, DOC_KEYS, 1702204169 * 1000),
    "bar=514&foo=114&wts=1702204169&zab=1919810&w_rid=8f6f2b5b3d485fe1886cec6a0be8c5d4"
  );
});

test("wbi keys come from navigation image file names", () => {
  assert.deepEqual(WbiSigner.keysFromNav({
    code: -101,
    data: {
      wbi_img: {
        img_url: "https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png",
        sub_url: "https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png"
      }
    }
  }), DOC_KEYS);
  assert.equal(WbiSigner.keysFromNav({ data: { wbi_img: { img_url: "x.png" } } }), null);
  assert.equal(WbiSigner.keysFromNav(null), null);
});

test("signed queries strip characters Bilibili removes before signing", () => {
  const query = WbiSigner.signedQuery({ keyword: "it's (fun)!*" }, DOC_KEYS, 0);
  assert.match(query, /^keyword=its%20fun&wts=0&w_rid=[0-9a-f]{32}$/u);
});

test("request urls sign the keyword, page, and video search type", () => {
  const url = new URL(SiteSearchAdapter.requestUrl("猫 cat", 2, DOC_KEYS, 1000));
  assert.equal(url.origin + url.pathname, "https://api.bilibili.com/x/web-interface/wbi/search/type");
  assert.equal(url.searchParams.get("keyword"), "猫 cat");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("search_type"), "video");
  assert.equal(url.searchParams.get("wts"), "1");
  assert.match(url.searchParams.get("w_rid"), /^[0-9a-f]{32}$/u);
  assert.equal(
    SiteSearchAdapter.pageUrl("猫 cat"),
    "https://search.bilibili.com/video?keyword=%E7%8C%AB+cat"
  );
});

test("outcomes distinguish results, risk control, signature rejection, and failure", () => {
  assert.equal(SiteSearchAdapter.outcome({ code: 0, data: { result: [] } }), SiteSearchOutcome.RESULTS);
  assert.equal(SiteSearchAdapter.outcome({ code: 0, data: {} }), SiteSearchOutcome.RESULTS);
  assert.equal(
    SiteSearchAdapter.outcome({ code: 0, data: { v_voucher: "voucher_1" } }),
    SiteSearchOutcome.BLOCKED
  );
  assert.equal(SiteSearchAdapter.outcome({ code: -412 }), SiteSearchOutcome.BLOCKED);
  assert.equal(SiteSearchAdapter.outcome({ code: -352 }), SiteSearchOutcome.BLOCKED);
  assert.equal(SiteSearchAdapter.outcome({ code: -403 }), SiteSearchOutcome.REJECTED);
  assert.equal(SiteSearchAdapter.outcome({ code: -400 }), SiteSearchOutcome.FAILED);
  assert.equal(SiteSearchAdapter.outcome("nope"), SiteSearchOutcome.FAILED);
});

test("page counts follow numPages and stop at Bilibili's limit", () => {
  assert.equal(SiteSearchAdapter.pageCount({ data: { numPages: 3 } }), 3);
  assert.equal(SiteSearchAdapter.pageCount({ data: { numPages: 120 } }), 50);
  assert.equal(SiteSearchAdapter.pageCount({ data: {} }), 0);
});

test("results become site search video items", () => {
  const items = SiteSearchAdapter.itemsFromPayload({
    code: 0,
    data: {
      result: [
        {
          type: "video",
          bvid: "BV1xx411c7mD",
          title: "Learn <em class=\"keyword\">Cats</em> &amp; dogs &#39;now&#x21;",
          pic: "//i0.hdslb.com/bfs/archive/cover.jpg",
          author: "Uploader",
          play: 12345,
          duration: "62:05"
        },
        { type: "video", bvid: "", title: "No id" },
        { type: "video", bvid: "BV1yy411c7mD", title: "<em class=\"keyword\"></em>" },
        { type: "ketang", bvid: "BV1zz411c7mD", title: "Course" }
      ]
    }
  }, "en");

  assert.equal(items.length, 1);
  const [item] = items;
  assert.equal(item.targetUrl, "https://www.bilibili.com/video/BV1xx411c7mD");
  assert.equal(item.title, "Learn Cats & dogs 'now!");
  assert.equal(item.thumbnailUrl, "https://i0.hdslb.com/bfs/archive/cover.jpg");
  assert.equal(item.sourceKind, SITE_SEARCH_KIND);
  assert.equal(item.author, "Uploader");
  assert.equal(item.durationSeconds, 3725);
  assert.equal(item.duration, "1:02:05");
  assert.equal(item.viewCount, UiStrings.viewCount("12.3K", "en"));
  assert.equal(item.timestamp, undefined);
});

test("durations accept minute and hour forms", () => {
  assert.equal(SiteSearchAdapter.durationSeconds("4:25"), 265);
  assert.equal(SiteSearchAdapter.durationSeconds("1:02:30"), 3750);
  assert.equal(SiteSearchAdapter.durationSeconds(90), 90);
  assert.equal(SiteSearchAdapter.durationSeconds("0:00"), null);
  assert.equal(SiteSearchAdapter.durationSeconds("abc"), null);
});

test("homepage recommendation urls sign feed parameters and refresh type by batch", () => {
  const first = new URL(SiteSearchAdapter.homeRequestUrl(1, DOC_KEYS, 1000));
  assert.equal(
    first.origin + first.pathname,
    "https://api.bilibili.com/x/web-interface/wbi/index/top/feed/rcmd"
  );
  assert.equal(first.searchParams.get("fresh_type"), "3");
  assert.equal(first.searchParams.get("fresh_idx"), "1");
  assert.equal(first.searchParams.get("fresh_idx_1h"), "1");
  assert.equal(first.searchParams.get("ps"), "20");
  assert.equal(first.searchParams.get("feed_version"), "V8");
  assert.equal(first.searchParams.get("web_location"), "1430650");
  assert.equal(first.searchParams.get("wts"), "1");
  assert.match(first.searchParams.get("w_rid"), /^[0-9a-f]{32}$/u);

  const second = new URL(SiteSearchAdapter.homeRequestUrl(2, DOC_KEYS, 2000));
  assert.equal(second.searchParams.get("fresh_type"), "4");
  assert.equal(second.searchParams.get("fresh_idx"), "2");
  assert.equal(second.searchParams.get("fresh_idx_1h"), "2");
  assert.equal(SiteSearchAdapter.homePageUrl(), "https://www.bilibili.com/");
});

test("homepage feed outcomes, continuation, and video adaptation filter non-videos and ads", () => {
  assert.equal(
    SiteSearchAdapter.outcome({ code: 0, data: { v_voucher: "voucher", item: [] } }),
    SiteSearchOutcome.RESULTS
  );
  assert.equal(SiteSearchAdapter.homeHasMore({ data: { item: [{}] } }, 1), true);
  assert.equal(SiteSearchAdapter.homeHasMore({ data: { item: [{}] } }, 50), false);
  assert.equal(SiteSearchAdapter.homeHasMore({ data: { item: [] } }, 1), false);

  const items = SiteSearchAdapter.homeItemsFromPayload({
    code: 0,
    data: {
      item: [
        {
          goto: "av",
          bvid: "BV1home411c7mD",
          title: "Home &amp; feed video",
          pic: "http://i0.hdslb.com/bfs/archive/home.jpg",
          owner: { name: "Creator" },
          stat: { view: 98765 },
          duration: 352,
          business_info: null
        },
        { goto: "live", bvid: "BV1live411c7mD", title: "Live room" },
        { goto: "av", bvid: "BV1ad411c7mD", title: "Sponsored", business_info: { ad: true } },
        { goto: "av", bvid: "BV1ad2411c7mD", title: "Ad flag", is_ads: true },
        { goto: "av", bvid: "", title: "Missing id" },
        { goto: "av", bvid: "BV1empty411c7mD", title: "   " }
      ]
    }
  }, "en");

  assert.equal(items.length, 1);
  const [item] = items;
  assert.equal(item.targetUrl, "https://www.bilibili.com/video/BV1home411c7mD");
  assert.equal(item.title, "Home & feed video");
  assert.equal(item.thumbnailUrl, "https://i0.hdslb.com/bfs/archive/home.jpg");
  assert.equal(item.sourceKind, SITE_SEARCH_KIND);
  assert.equal(item.author, "Creator");
  assert.equal(item.durationSeconds, 352);
  assert.equal(item.duration, "5:52");
  assert.equal(item.viewCount, UiStrings.viewCount("98.8K", "en"));
  assert.equal(item.timestamp, undefined);
});
