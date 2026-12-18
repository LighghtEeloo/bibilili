(() => {
  "use strict";

  const { BilibiliRoute } = window.__bibililiRoute;
  const { UiStrings } = window.__bibililiI18n;

  /**
   * Card source marker for site search results. It sits outside the closed
   * video-list source kinds: results are rendered as cards but never routed
   * into the dock.
   */
  const SITE_SEARCH_KIND = "site_search";
  const SITE_SEARCH_URL = "https://api.bilibili.com/x/web-interface/wbi/search/type";
  const SITE_SEARCH_PAGE_URL = "https://search.bilibili.com/video";
  const SITE_SEARCH_MAX_PAGES = 50;
  const SITE_HOME_FEED_URL = "https://api.bilibili.com/x/web-interface/wbi/index/top/feed/rcmd";
  const SITE_HOME_PAGE_URL = "https://www.bilibili.com/";
  const SITE_HOME_PAGE_SIZE = 20;
  const SITE_HOME_MAX_PAGES = 50;
  const SITE_HOME_FEED_VERSION = "V8";
  const SITE_HOME_WEB_LOCATION = 1430650;
  const WBI_KEY_PATTERN = /^[0-9A-Za-z]{32}$/u;
  const WBI_STRIPPED_CHARACTERS = /[!'()*]/gu;
  const WBI_MIXIN_ORDER = Object.freeze([
    46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
    27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
    37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
    22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52
  ]);
  const HTML_ENTITIES = Object.freeze({
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: "\""
  });

  /**
   * Closed outcomes of one site search response.
   */
  const SiteSearchOutcome = Object.freeze({
    RESULTS: "results",
    BLOCKED: "blocked",
    REJECTED: "rejected",
    FAILED: "failed"
  });

  const MD5_SHIFTS = Object.freeze([
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ]);
  const MD5_CONSTANTS = Object.freeze([
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391
  ]);

  /**
   * MD5 digest over UTF-8 text. WBI request signing requires it, and the
   * content script carries no dependencies.
   */
  class Md5 {
    /**
     * @param {string} text
     * @returns {string} Lowercase hexadecimal digest.
     */
    static hex(text) {
      const bytes = new TextEncoder().encode(String(text));
      const length = bytes.length;
      const words = new Uint32Array((((length + 8) >>> 6) + 1) * 16);

      for (let index = 0; index < length; index += 1) {
        words[index >>> 2] |= bytes[index] << ((index % 4) * 8);
      }
      words[length >>> 2] |= 0x80 << ((length % 4) * 8);
      words[words.length - 2] = (length * 8) >>> 0;
      words[words.length - 1] = Math.floor(length / 0x20000000);

      const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
      for (let block = 0; block < words.length; block += 16) {
        let [a, b, c, d] = state;
        for (let step = 0; step < 64; step += 1) {
          let mixed;
          let wordIndex;
          if (step < 16) {
            mixed = (b & c) | (~b & d);
            wordIndex = step;
          } else if (step < 32) {
            mixed = (d & b) | (~d & c);
            wordIndex = (5 * step + 1) % 16;
          } else if (step < 48) {
            mixed = b ^ c ^ d;
            wordIndex = (3 * step + 5) % 16;
          } else {
            mixed = c ^ (b | ~d);
            wordIndex = (7 * step) % 16;
          }
          const sum = (a + mixed + MD5_CONSTANTS[step] + words[block + wordIndex]) | 0;
          const shift = MD5_SHIFTS[step];
          a = d;
          d = c;
          c = b;
          b = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0;
        }
        state[0] = (state[0] + a) | 0;
        state[1] = (state[1] + b) | 0;
        state[2] = (state[2] + c) | 0;
        state[3] = (state[3] + d) | 0;
      }

      return state.map((word) => {
        let hex = "";
        for (let byte = 0; byte < 4; byte += 1) {
          hex += ((word >>> (byte * 8)) & 0xff).toString(16).padStart(2, "0");
        }
        return hex;
      }).join("");
    }
  }

  /**
   * @typedef {object} WbiKeys
   * @property {string} imgKey
   * @property {string} subKey
   */

  /**
   * Signs Bilibili WBI requests. The keys are the file names of the two
   * images in the account navigation payload, which Bilibili returns with or
   * without a signed-in account.
   */
  class WbiSigner {
    /**
     * @param {object} payload Account navigation response.
     * @returns {WbiKeys | null}
     */
    static keysFromNav(payload) {
      const image = payload?.data?.wbi_img;
      const imgKey = WbiSigner.keyFromUrl(image?.img_url);
      const subKey = WbiSigner.keyFromUrl(image?.sub_url);
      return imgKey && subKey ? { imgKey, subKey } : null;
    }

    /**
     * @param {unknown} value
     * @returns {string | null}
     */
    static keyFromUrl(value) {
      if (typeof value !== "string") return null;
      const name = value.slice(value.lastIndexOf("/") + 1).split(".")[0];
      return WBI_KEY_PATTERN.test(name) ? name : null;
    }

    /**
     * @param {WbiKeys} keys
     * @returns {string}
     */
    static mixinKey(keys) {
      const raw = keys.imgKey + keys.subKey;
      return WBI_MIXIN_ORDER.map((index) => raw[index]).join("").slice(0, 32);
    }

    /**
     * Returns the signed query string. Values lose the characters Bilibili
     * strips before signing, so the sent query matches the signed one.
     *
     * @param {Record<string, string | number>} params
     * @param {WbiKeys} keys
     * @param {number} [nowMs]
     * @returns {string}
     */
    static signedQuery(params, keys, nowMs = Date.now()) {
      const entries = Object.entries({ ...params, wts: Math.floor(nowMs / 1000) })
        .map(([name, value]) => [name, String(value).replace(WBI_STRIPPED_CHARACTERS, "")])
        .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
      const query = entries
        .map(([name, value]) => encodeURIComponent(name) + "=" + encodeURIComponent(value))
        .join("&");
      return query + "&w_rid=" + Md5.hex(query + WbiSigner.mixinKey(keys));
    }
  }

  /**
   * Converts Bilibili video search responses into video items.
   */
  class SiteSearchAdapter {
    /**
     * @param {string} query
     * @param {number} page One-based result page.
     * @param {WbiKeys} keys
     * @param {number} [nowMs]
     * @returns {string}
     */
    static requestUrl(query, page, keys, nowMs = Date.now()) {
      return SITE_SEARCH_URL + "?" + WbiSigner.signedQuery({
        keyword: query,
        page,
        search_type: "video"
      }, keys, nowMs);
    }

    /**
     * @param {string} query
     * @returns {string} Bilibili's own search page for the query.
     */
    static pageUrl(query) {
      const url = new URL(SITE_SEARCH_PAGE_URL);
      url.searchParams.set("keyword", query);
      return url.href;
    }

    /**
     * Builds one signed homepage recommendation feed request URL.
     *
     * Note: Bilibili's web homepage uses `fresh_type=3` for the initial batch
     * and `fresh_type=4` for subsequent scroll batches.
     *
     * @param {number} page One-based feed batch index.
     * @param {WbiKeys} keys
     * @param {number} [nowMs]
     * @returns {string}
     */
    static homeRequestUrl(page, keys, nowMs = Date.now()) {
      return SITE_HOME_FEED_URL + "?" + WbiSigner.signedQuery({
        feed_version: SITE_HOME_FEED_VERSION,
        fresh_idx: page,
        fresh_idx_1h: page,
        fresh_type: page === 1 ? 3 : 4,
        ps: SITE_HOME_PAGE_SIZE,
        web_location: SITE_HOME_WEB_LOCATION
      }, keys, nowMs);
    }

    /**
     * @returns {string} Bilibili's homepage URL.
     */
    static homePageUrl() {
      return SITE_HOME_PAGE_URL;
    }

    /**
     * Classifies one response.
     *
     * Note: Bilibili's risk control can answer with code 0 and a verification
     * voucher in place of results.
     *
     * @param {unknown} payload
     * @returns {string} Closed SiteSearchOutcome value.
     */
    static outcome(payload) {
      if (!payload || typeof payload !== "object") return SiteSearchOutcome.FAILED;
      const code = Number(payload.code);
      if (code === -412 || code === -352) return SiteSearchOutcome.BLOCKED;
      if (code === -403) return SiteSearchOutcome.REJECTED;
      if (code !== 0) return SiteSearchOutcome.FAILED;
      if (
        payload.data?.v_voucher &&
        !Array.isArray(payload.data?.result) &&
        !Array.isArray(payload.data?.item)
      ) {
        return SiteSearchOutcome.BLOCKED;
      }
      return SiteSearchOutcome.RESULTS;
    }

    /**
     * @param {object} payload
     * @returns {number} Available pages, capped at Bilibili's page limit.
     */
    static pageCount(payload) {
      const pages = Math.floor(Number(payload?.data?.numPages));
      return Number.isFinite(pages) && pages > 0 ? Math.min(pages, SITE_SEARCH_MAX_PAGES) : 0;
    }

    /**
     * Returns whether another homepage recommendation batch may be requested.
     *
     * @param {object} payload
     * @param {number} page Completed one-based batch index.
     * @returns {boolean}
     */
    static homeHasMore(payload, page) {
      const entries = payload?.data?.item;
      return Array.isArray(entries) && entries.length > 0 && page < SITE_HOME_MAX_PAGES;
    }

    /**
     * @param {object} payload
     * @param {string} language
     * @returns {object[]} Video items in Bilibili's relevance order.
     */
    static itemsFromPayload(payload, language) {
      const entries = payload?.data?.result;
      if (!Array.isArray(entries)) return [];
      return entries
        .map((entry) => SiteSearchAdapter.itemFromEntry(entry, language))
        .filter(Boolean);
    }

    /**
     * @param {object} payload
     * @param {string} language
     * @returns {object[]} Video items in Bilibili's homepage recommendation order.
     */
    static homeItemsFromPayload(payload, language) {
      const entries = payload?.data?.item;
      if (!Array.isArray(entries)) return [];
      return entries
        .map((entry) => SiteSearchAdapter.homeItemFromEntry(entry, language))
        .filter(Boolean);
    }

    /**
     * @param {object} entry One homepage recommendation feed entry.
     * @param {string} language
     * @returns {object | null}
     */
    static homeItemFromEntry(entry, language) {
      if (!entry || typeof entry !== "object") return null;
      if (entry.goto && entry.goto !== "av") return null;
      // Note: Bilibili mixes promoted/ad cards carrying business_info into feed/rcmd.
      if (entry.business_info || entry.is_ads) return null;
      const bvid = BilibiliRoute.cleanBvid(typeof entry.bvid === "string" ? entry.bvid : "");
      const title = SiteSearchAdapter.plainText(entry.title);
      if (!bvid || !title) return null;

      const durationSeconds = SiteSearchAdapter.durationSeconds(entry.duration);
      const item = {
        targetUrl: BilibiliRoute.videoUrl({ bvid }),
        title,
        thumbnailUrl: SiteSearchAdapter.thumbnailUrl(entry.pic),
        sourceKind: SITE_SEARCH_KIND,
        duration: SiteSearchAdapter.formatDuration(durationSeconds),
        author: SiteSearchAdapter.plainText(entry.owner?.name) || null,
        viewCount: SiteSearchAdapter.viewCount(entry.stat?.view, language),
        progress: null
      };
      if (durationSeconds !== null) item.durationSeconds = durationSeconds;
      return item;
    }

    /**
     * @param {object} entry One `search_type=video` result.
     * @param {string} language
     * @returns {object | null}
     */
    static itemFromEntry(entry, language) {
      if (!entry || typeof entry !== "object") return null;
      if (entry.type && entry.type !== "video") return null;
      const bvid = BilibiliRoute.cleanBvid(typeof entry.bvid === "string" ? entry.bvid : "");
      const title = SiteSearchAdapter.plainText(entry.title);
      if (!bvid || !title) return null;

      const durationSeconds = SiteSearchAdapter.durationSeconds(entry.duration);
      const item = {
        targetUrl: BilibiliRoute.videoUrl({ bvid }),
        title,
        thumbnailUrl: SiteSearchAdapter.thumbnailUrl(entry.pic),
        sourceKind: SITE_SEARCH_KIND,
        duration: SiteSearchAdapter.formatDuration(durationSeconds),
        author: SiteSearchAdapter.plainText(entry.author) || null,
        viewCount: SiteSearchAdapter.viewCount(entry.play, language),
        progress: null
      };
      if (durationSeconds !== null) item.durationSeconds = durationSeconds;
      return item;
    }

    /**
     * Reads Bilibili's highlighted result markup as plain text without
     * parsing it as HTML.
     *
     * @param {unknown} value
     * @returns {string}
     */
    static plainText(value) {
      if (typeof value !== "string") return "";
      return value
        .replace(/<[^>]*>/gu, "")
        .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (entity, name) => {
          if (name[0] !== "#") return HTML_ENTITIES[name.toLowerCase()] ?? entity;
          const codePoint = name[1] === "x" || name[1] === "X"
            ? Number.parseInt(name.slice(2), 16)
            : Number.parseInt(name.slice(1), 10);
          return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity;
        })
        .replace(/\s+/gu, " ")
        .trim();
    }

    /**
     * @param {unknown} value
     * @returns {string | null}
     */
    static thumbnailUrl(value) {
      if (typeof value !== "string" || !value) return null;
      try {
        const url = new URL(value.startsWith("//") ? "https:" + value : value);
        if (url.protocol === "http:") url.protocol = "https:";
        return url.protocol === "https:" ? url.href : null;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Parses `m:ss` or `h:mm:ss` durations. Minutes may exceed 59.
     *
     * @param {unknown} value
     * @returns {number | null}
     */
    static durationSeconds(value) {
      if (typeof value === "number") {
        return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
      }
      if (typeof value !== "string" || !/^\d+(:\d{1,2}){1,2}$/u.test(value.trim())) return null;
      const seconds = value.trim().split(":").reduce((total, part) => total * 60 + Number(part), 0);
      return seconds > 0 ? seconds : null;
    }

    /**
     * @param {number | null} seconds
     * @returns {string | null}
     */
    static formatDuration(seconds) {
      if (!seconds) return null;
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const remainder = String(seconds % 60).padStart(2, "0");
      return hours > 0
        ? `${hours}:${String(minutes).padStart(2, "0")}:${remainder}`
        : `${minutes}:${remainder}`;
    }

    /**
     * @param {unknown} value
     * @param {string} language
     * @returns {string | null}
     */
    static viewCount(value, language) {
      const count = Number(value);
      if (!Number.isFinite(count) || count <= 0) return null;
      let label = String(count);
      try {
        label = new Intl.NumberFormat(UiStrings.numberLocale(language), {
          maximumFractionDigits: 1,
          notation: "compact"
        }).format(count);
      } catch (_error) {
        // Keep the plain count.
      }
      return UiStrings.viewCount(label, language);
    }
  }

  /**
   * Site search signing and result adaptation loaded before the main
   * content-script runtime.
   */
  window.__bibililiSearch = Object.freeze({
    Md5,
    SITE_SEARCH_KIND,
    SiteSearchAdapter,
    SiteSearchOutcome,
    WbiSigner
  });
})();
