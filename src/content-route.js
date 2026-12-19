(() => {
  "use strict";

  const BILIBILI_WEB_ORIGIN = "https://www.bilibili.com";
  // Note: Bilibili serves localized watch pages under a leading language tag.
  const WATCH_LOCALE_PREFIX = /^\/[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?=\/)/iu;
  const ARCHIVE_PATH_PATTERN = /^\/video\/(BV[0-9A-Za-z]+|av\d+)$/iu;
  const WATCH_LATER_PATH = "/list/watchlater";

  /**
   * Resolves Bilibili watch routes into stable extension route records.
   */
  class BilibiliRoute {
    /**
     * Returns the current document URL when one is available.
     *
     * @returns {string}
     */
    static defaultBaseHref() {
      return typeof window.location?.href === "string"
        ? window.location.href
        : BILIBILI_WEB_ORIGIN;
    }

    /**
     * Returns the normalized playable URL from raw URL-like text.
     *
     * @param {string | null | undefined} rawHref
     * @param {string} [baseHref]
     * @returns {string | null}
     */
    static normalizedVideoUrl(rawHref, baseHref = BilibiliRoute.defaultBaseHref()) {
      const raw = (rawHref ?? "").trim();

      if (!raw || /^javascript:/iu.test(raw)) {
        return null;
      }

      try {
        const url = new URL(raw, baseHref);

        if (url.protocol !== "http:" && url.protocol !== "https:") {
          return null;
        }

        return BilibiliRoute.isPlayableUrl(url, baseHref) ? url.href : null;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Builds a canonical Bilibili archive URL.
     *
     * @param {{ bvid?: string, aid?: string, page?: number | null }} params
     * @returns {string | null}
     */
    static videoUrl(params) {
      const bvid = BilibiliRoute.cleanBvid(params.bvid);
      const aid = BilibiliRoute.cleanAid(params.aid);

      if (!bvid && !aid) {
        return null;
      }

      const path = bvid ? `/video/${bvid}` : `/video/av${aid}`;
      const url = new URL(path, BILIBILI_WEB_ORIGIN);

      if (params.page && params.page > 1) {
        url.searchParams.set("p", String(params.page));
      }

      return url.href;
    }

    /**
     * Returns a watch URL suitable for sharing outside the current page.
     *
     * @param {string | URL | null | undefined} value
     * @param {string} [baseHref]
     * @param {number | null} [timeSeconds] Optional playback offset in seconds for `t`.
     * @returns {string | null}
     */
    static shareUrlFor(
      value,
      baseHref = BilibiliRoute.defaultBaseHref(),
      timeSeconds = null
    ) {
      const raw = typeof value === "string" ? value.trim() : value;

      if (!raw || (typeof raw === "string" && /^javascript:/iu.test(raw))) {
        return null;
      }

      try {
        const url = BilibiliRoute.urlFor(raw, baseHref);
        const identity = BilibiliRoute.playableIdentityForUrl(url, baseHref);

        if (!identity) {
          return null;
        }

        const shareUrl = new URL(url.href);
        shareUrl.search = "";
        shareUrl.hash = "";

        if (identity.startsWith("video:")) {
          const page = BilibiliRoute.videoPageForUrl(url);

          if (page > 1) {
            shareUrl.searchParams.set("p", String(page));
          }
        }

        if (Number.isFinite(timeSeconds) && timeSeconds >= 0) {
          shareUrl.searchParams.set("t", String(Math.floor(timeSeconds)));
        }

        return shareUrl.href;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Normalizes Bilibili BV ids from route or data values.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanBvid(value) {
      const text = (value ?? "").trim();
      return /^BV[0-9A-Za-z]+$/u.test(text) ? text : null;
    }

    /**
     * Normalizes Bilibili numeric archive ids from route or data values.
     *
     * @param {string | null | undefined} value
     * @returns {string | null}
     */
    static cleanAid(value) {
      const text = (value ?? "").trim().replace(/^av/iu, "");
      return /^\d+$/u.test(text) ? text : null;
    }

    /**
     * Returns true for Bilibili documents that can host the extension layout.
     *
     * @param {URL | Location} url
     * @returns {boolean}
     */
    static isWatchPage(url) {
      if (url.hostname !== "www.bilibili.com") {
        return false;
      }

      const path = BilibiliRoute.watchPath(url.pathname);
      return ARCHIVE_PATH_PATTERN.test(path) || path === WATCH_LATER_PATH;
    }

    /**
     * Removes the optional locale and trailing slashes for watch route matching.
     *
     * @param {string} pathname
     * @returns {string}
     */
    static watchPath(pathname) {
      return pathname.replace(WATCH_LOCALE_PREFIX, "").replace(/\/+$/u, "");
    }

    /**
     * Returns true for Bilibili routes that open a playable watch target.
     *
     * @param {URL} url
     * @param {string} [baseHref]
     * @returns {boolean}
     */
    static isPlayableUrl(url, baseHref = BilibiliRoute.defaultBaseHref()) {
      return (
        url.hostname === "www.bilibili.com" &&
        Boolean(BilibiliRoute.playableIdentityForUrl(url, baseHref))
      );
    }

    /**
     * Returns a stable identity for a playable Bilibili URL.
     *
     * @param {string | URL} value
     * @param {string} [baseHref]
     * @returns {string | null}
     */
    static playableIdentityForUrl(value, baseHref = BilibiliRoute.defaultBaseHref()) {
      const url = BilibiliRoute.bilibiliUrlFor(value, baseHref);

      if (!url) {
        return null;
      }

      const videoId = BilibiliRoute.watchPath(url.pathname).match(ARCHIVE_PATH_PATTERN)?.[1];

      if (videoId) {
        const normalizedId =
          /^av/iu.test(videoId) ? videoId.toLowerCase() : videoId;

        return `video:${normalizedId}`;
      }

      const path = url.pathname.replace(/\/+$/u, "");
      const bangumiMatch = path.match(
        /^\/bangumi\/play\/((?:ep|ss|md)\d+)$/iu
      );

      if (bangumiMatch) {
        return `bangumi:${bangumiMatch[1].toLowerCase()}`;
      }

      return null;
    }

    /**
     * Returns the archive identity needed for video-info cover fetches.
     *
     * @param {string | URL} value
     * @param {string} [baseHref]
     * @returns {ArchiveVideoIdentity | null}
     */
    static archiveIdentityForUrl(value, baseHref = BilibiliRoute.defaultBaseHref()) {
      const url = BilibiliRoute.bilibiliUrlFor(value, baseHref);

      if (!url) {
        return null;
      }

      const videoId = BilibiliRoute.watchPath(url.pathname).match(ARCHIVE_PATH_PATTERN)?.[1];

      if (!videoId) {
        return null;
      }

      const bvid = BilibiliRoute.cleanBvid(videoId);

      if (bvid) {
        return {
          key: `bvid:${bvid}`,
          queryName: "bvid",
          queryValue: bvid
        };
      }

      const aid = BilibiliRoute.cleanAid(videoId);

      if (aid) {
        return {
          key: `aid:${aid}`,
          queryName: "aid",
          queryValue: aid
        };
      }

      return null;
    }

    /**
     * Returns a watch route key that distinguishes archive pages within one BV.
     *
     * @param {string | URL} value
     * @param {string} [baseHref]
     * @returns {string | null}
     */
    static watchRouteKeyForUrl(value, baseHref = BilibiliRoute.defaultBaseHref()) {
      try {
        const url = BilibiliRoute.urlFor(value, baseHref);
        const identity = BilibiliRoute.playableIdentityForUrl(url, baseHref);

        if (!identity) {
          return null;
        }

        if (identity.startsWith("video:")) {
          return `${identity}:p${BilibiliRoute.videoPageForUrl(url)}`;
        }

        return identity;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Reads the one-based archive page number from a Bilibili watch URL.
     *
     * @param {URL} url
     * @returns {number}
     */
    static videoPageForUrl(url) {
      const page = Number.parseInt(url.searchParams.get("p") ?? "", 10);

      return Number.isSafeInteger(page) && page > 0 ? page : 1;
    }

    /**
     * Parses a URL-like value and keeps only Bilibili web URLs.
     *
     * @param {string | URL} value
     * @param {string} [baseHref]
     * @returns {URL | null}
     */
    static bilibiliUrlFor(value, baseHref = BilibiliRoute.defaultBaseHref()) {
      try {
        const url = BilibiliRoute.urlFor(value, baseHref);

        return url.hostname === "www.bilibili.com" ? url : null;
      } catch (_error) {
        return null;
      }
    }

    /**
     * Parses a URL-like value against a base URL.
     *
     * @param {string | URL} value
     * @param {string} baseHref
     * @returns {URL}
     */
    static urlFor(value, baseHref) {
      return value instanceof URL ? value : new URL(value, baseHref);
    }
  }

  /**
   * @typedef {object} ArchiveVideoIdentity
   * @property {string} key Per-session preview cache key.
   * @property {"bvid" | "aid"} queryName Bilibili video-info query name.
   * @property {string} queryValue Bilibili archive id query value.
   */

  window.__bibililiRoute = Object.freeze({
    BILIBILI_WEB_ORIGIN,
    BilibiliRoute
  });
})();
