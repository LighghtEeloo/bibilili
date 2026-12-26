//! Local picker scope and yt-dlp support are independent of the upstream catalog.
use slicc_browsers::Browser;
use std::sync::LazyLock;

pub(crate) enum YtDlpSource {
    NamedProfiles,
    AutomaticOnly,
    CookieFile,
}

/// Manual input also supports browsers that the extension does not list.
pub(crate) fn yt_dlp_source(id: &str) -> Option<YtDlpSource> {
    match id {
        "brave" | "chrome" | "chromium" | "edge" | "firefox" | "vivaldi" | "whale" => {
            Some(YtDlpSource::NamedProfiles)
        }
        "opera" => Some(YtDlpSource::AutomaticOnly),
        "safari" => Some(YtDlpSource::CookieFile),
        _ => None,
    }
}

/// Only scan brands shown in the picker. Catalog updates must not expand filesystem access.
pub(crate) fn chromium_browsers() -> &'static [Browser] {
    static BROWSERS: LazyLock<Vec<Browser>> = LazyLock::new(|| {
        slicc_browsers::catalog()
            .browsers
            .into_iter()
            .filter(|b| b.engine == "chromium" && b.channel == "stable")
            .filter(|b| matches!(b.id.as_str(), "chrome" | "edge" | "brave" | "vivaldi"))
            .filter(|b| matches!(yt_dlp_source(&b.id), Some(YtDlpSource::NamedProfiles)))
            .collect()
    });
    &BROWSERS
}
