//! Browser profile discovery uses directory names and browser metadata only.
use crate::browsers::chromium_browsers;
use crate::config::{home_dir, validate_browser_spec};
use serde::Serialize;
use slicc_browsers::Browser;
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Serialize)]
pub(crate) struct BrowserProfile {
    browser: &'static str,
    /// Directory basename used by yt-dlp, independent of the display name.
    profile: String,
    name: String,
}

pub(crate) fn discover() -> Vec<BrowserProfile> {
    let Some(home) = home_dir().filter(|path| path.is_absolute()) else {
        return Vec::new();
    };
    discover_in(std::env::consts::OS, &home, |key| {
        std::env::var_os(key)
            .map(PathBuf::from)
            .filter(|path| path.is_absolute())
    })
}

enum ProfileRoots {
    Windows { local: PathBuf, roaming: PathBuf },
    MacOS(PathBuf),
    Linux(PathBuf),
}

impl ProfileRoots {
    fn chromium_root(&self, browser: &Browser) -> Option<PathBuf> {
        let (base, parts) = match self {
            Self::Windows { local, roaming } => {
                let windows = browser.windows.as_ref()?;
                let base = match windows.data_root.as_str() {
                    "LOCALAPPDATA" => local,
                    "APPDATA" => roaming,
                    _ => return None,
                };
                (base, &windows.data_dir)
            }
            Self::MacOS(support) => (support, &browser.macos.data_dir),
            Self::Linux(config) => (config, &browser.linux.as_ref()?.config_dir),
        };
        // An absent or malformed directory must never turn into a scan of the base itself.
        if parts.is_empty()
            || parts.iter().any(|part| {
                matches!(part.as_str(), "" | "." | "..") || part.contains(['/', '\\', ':'])
            })
        {
            return None;
        }
        let mut root = base.clone();
        root.extend(parts);
        Some(root)
    }
}

fn discover_in(
    os: &str,
    home: &Path,
    env: impl Fn(&str) -> Option<PathBuf>,
) -> Vec<BrowserProfile> {
    let mut profiles = Vec::new();
    let roots = match os {
        "windows" => ProfileRoots::Windows {
            local: env("LOCALAPPDATA").unwrap_or_else(|| home.join("AppData/Local")),
            roaming: env("APPDATA").unwrap_or_else(|| home.join("AppData/Roaming")),
        },
        "macos" => ProfileRoots::MacOS(home.join("Library/Application Support")),
        _ => ProfileRoots::Linux(env("XDG_CONFIG_HOME").unwrap_or_else(|| home.join(".config"))),
    };
    for browser in chromium_browsers() {
        if let Some(root) = roots.chromium_root(browser) {
            scan_chromium(&browser.id, &root, &mut profiles);
        }
    }
    match roots {
        ProfileRoots::Windows { roaming, .. } => {
            scan_firefox(roaming.join("Mozilla/Firefox"), true, &mut profiles);
        }
        ProfileRoots::MacOS(support) => scan_firefox(support.join("Firefox"), true, &mut profiles),
        ProfileRoots::Linux(config) => {
            // Firefox 147+ uses XDG for new installations. Older profiles stay in ~/.mozilla.
            scan_firefox(config.join("mozilla/firefox"), false, &mut profiles);
            scan_firefox(home.join(".mozilla/firefox"), false, &mut profiles);
        }
    }
    profiles.sort_by(|a, b| {
        a.browser
            .cmp(b.browser)
            .then_with(|| a.profile.cmp(&b.profile))
    });
    profiles.dedup_by(|a, b| a.browser == b.browser && a.profile == b.profile);
    profiles
}

fn scan_chromium(browser: &'static str, root: &Path, profiles: &mut Vec<BrowserProfile>) {
    let state = fs::read(root.join("Local State"))
        .ok()
        .and_then(|bytes| serde_json::from_slice::<serde_json::Value>(&bytes).ok());
    let cache = state
        .as_ref()
        .and_then(|s| s.pointer("/profile/info_cache"));
    for profile in directories(root, browser) {
        let info = cache.and_then(|map| map.get(&profile));
        if matches!(profile.as_str(), "Guest Profile" | "System Profile") {
            continue;
        }
        if info.is_none()
            && profile != "Default"
            && !profile.strip_prefix("Profile ").is_some_and(is_number)
        {
            continue;
        }
        let name = info
            .and_then(|entry| entry["name"].as_str())
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or(&profile)
            .to_owned();
        profiles.push(BrowserProfile {
            browser,
            profile,
            name,
        });
    }
}

fn scan_firefox(root: PathBuf, nested: bool, profiles: &mut Vec<BrowserProfile>) {
    let ini = fs::read_to_string(root.join("profiles.ini")).unwrap_or_default();
    let names = firefox_names(&ini, nested);
    let dir = if nested { root.join("Profiles") } else { root };
    for profile in directories(&dir, "firefox") {
        let name = names.get(profile.as_str()).copied();
        // Avoid unrelated directories next to profiles.ini when metadata is unavailable.
        let standard = profile.split_once('.').is_some_and(|(prefix, suffix)| {
            prefix.len() == 8
                && prefix.bytes().all(|b| b.is_ascii_alphanumeric())
                && !suffix.is_empty()
        });
        if name.is_none() && !standard && !dir.join(&profile).join("prefs.js").is_file() {
            continue;
        }
        let name = name
            .filter(|s| !s.is_empty())
            .unwrap_or(&profile)
            .to_owned();
        profiles.push(BrowserProfile {
            browser: "firefox",
            profile,
            name,
        });
    }
}

fn is_number(s: &str) -> bool {
    !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit())
}

fn directories(root: &Path, browser: &'static str) -> impl Iterator<Item = String> {
    fs::read_dir(root)
        .into_iter()
        .flatten()
        .filter_map(move |entry| {
            let entry = entry.ok()?;
            let id = entry.file_name().into_string().ok()?;
            (entry.file_type().ok()?.is_dir()
                && id.trim() == id
                && validate_browser_spec(&format!("{browser}:{id}")).is_ok())
            .then_some(id)
        })
}

/// Index relative ProfileN sections by the basename under yt-dlp's search root.
/// Never resolve or open a path supplied by profiles.ini.
fn firefox_names(ini: &str, nested: bool) -> BTreeMap<&str, &str> {
    let mut names = BTreeMap::new();
    let mut lines = ini
        .trim_start_matches('\u{feff}')
        .lines()
        .map(str::trim)
        .peekable();
    while let Some(section) = lines.next() {
        if !section
            .strip_prefix("[Profile")
            .and_then(|s| s.strip_suffix(']'))
            .is_some_and(is_number)
        {
            continue;
        }
        let (mut path, mut name, mut relative) = ("", "", true);
        while let Some(line) = lines.next_if(|s| !s.starts_with('[')) {
            if let Some((key, value)) = line.split_once('=') {
                match key.trim() {
                    "Path" => path = value.trim(),
                    "Name" => name = value.trim(),
                    "IsRelative" => relative = value.trim() == "1",
                    _ => {}
                }
            }
        }
        if nested {
            path = path
                .strip_prefix("Profiles/")
                .or_else(|| path.strip_prefix("Profiles\\"))
                .unwrap_or_default();
        }
        if relative && !path.is_empty() && !path.contains(['/', '\\']) {
            names.entry(path).or_insert(name);
        }
    }
    names
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn fixture(dirs: &[&str]) -> PathBuf {
        let home =
            std::env::temp_dir().join(format!("bibilili-profiles-{}", crate::model::next_job_id()));
        fs::create_dir(&home).unwrap();
        for dir in dirs {
            fs::create_dir_all(home.join(dir)).unwrap();
        }
        home
    }

    #[test]
    fn catalog_paths_require_a_known_base_and_nonempty_relative_components() {
        let windows = ProfileRoots::Windows {
            local: "local".into(),
            roaming: "roaming".into(),
        };
        let mut browser = Browser::default();
        assert_eq!(windows.chromium_root(&browser), None);
        browser.windows = Some(slicc_browsers::Windows {
            data_root: "APPDATA".into(),
            data_dir: vec!["Vendor".into(), "Browser".into()],
            ..Default::default()
        });
        assert_eq!(
            windows.chromium_root(&browser),
            Some(PathBuf::from("roaming/Vendor/Browser"))
        );
        browser.windows.as_mut().unwrap().data_root = "UNKNOWN".into();
        assert_eq!(windows.chromium_root(&browser), None);

        let mac = ProfileRoots::MacOS("support".into());
        assert_eq!(mac.chromium_root(&browser), None);
        for bad in ["", ".", "..", "/tmp", "a/b", r"a\b", "C:"] {
            browser.macos.data_dir = vec!["Vendor".into(), bad.into()];
            assert_eq!(mac.chromium_root(&browser), None, "{bad}");
        }
    }

    #[test]
    fn mac_profiles_use_existing_directories_and_only_return_display_fields() {
        let home = fixture(&[
            "Library/Application Support/BraveSoftware/Brave-Browser/Default",
            "Library/Application Support/Microsoft Edge/Default",
            "Library/Application Support/Google/Chrome Beta/Default",
            "Library/Application Support/Chromium/Default",
            "Library/Application Support/com.operasoftware.Opera/Default",
            "Library/Application Support/Arc/User Data/Default",
            "Library/Application Support/Dia/User Data/Default",
            "Library/Application Support/Google/Chrome/Default",
            "Library/Application Support/Google/Chrome/Profile 1",
            "Library/Application Support/Google/Chrome/Guest Profile",
            "Library/Application Support/Google/Chrome/System Profile",
            "Library/Application Support/Google/Chrome/Cache",
            "Library/Application Support/Google/Chrome/Bad..id",
            "Library/Application Support/Vivaldi/Profile 1",
            "Library/Application Support/Vivaldi/System Profile",
            "Library/Application Support/Firefox/Profiles/ab123456.personal",
        ]);
        let root = home.join("Library/Application Support");
        let state = json!({"profile":{"info_cache":{
            "Profile 1":{"name":"工作", "user_name":"hidden@example.org"},
            "Default":{"name":" "}, "Profile 2":{"name":"missing"},
            "Guest Profile":{}, "System Profile":{}, "Bad..id":{}, "../escape":{}
        }}});
        fs::write(root.join("Google/Chrome/Local State"), state.to_string()).unwrap();
        fs::write(root.join("Vivaldi/Local State"), state.to_string()).unwrap();
        fs::write(
            root.join("Firefox/profiles.ini"),
            "[Profile0]\nName=个人\nPath=Profiles/ab123456.personal\nIsRelative=1\n",
        )
        .unwrap();
        let profiles = discover_in("macos", &home, |_| None);
        assert_eq!(
            serde_json::to_value(profiles).unwrap(),
            json!([
                {"browser":"brave","profile":"Default","name":"Default"},
                {"browser":"chrome","profile":"Default","name":"Default"},
                {"browser":"chrome","profile":"Profile 1","name":"工作"},
                {"browser":"edge","profile":"Default","name":"Default"},
                {"browser":"firefox","profile":"ab123456.personal","name":"个人"},
                {"browser":"vivaldi","profile":"Profile 1","name":"工作"}
            ])
        );
        fs::remove_dir_all(home).unwrap();
    }

    #[test]
    fn windows_separates_local_and_roaming_roots_and_handles_missing_metadata() {
        let home = fixture(&[
            "local/BraveSoftware/Brave-Browser/User Data/Default",
            "local/Google/Chrome/User Data/Default",
            "roaming/Google/Chrome/User Data/Profile 2",
            "local/Microsoft/Edge/User Data/Profile 3",
            "local/Microsoft/Edge/User Data/Profile x",
            "local/Vivaldi/User Data/Default",
            "roaming/Mozilla/Firefox/Profiles/12345678.default",
            "roaming/Mozilla/Firefox/Profiles/release",
        ]);
        fs::write(home.join("local/Microsoft/Edge/User Data/Local State"), "{").unwrap();
        fs::write(
            home.join("roaming/Mozilla/Firefox/profiles.ini"),
            "[Profile1]\r\nPath=Profiles\\release\r\nName=Work\r\n",
        )
        .unwrap();
        let profiles = discover_in("windows", &home, |key| match key {
            "LOCALAPPDATA" => Some(home.join("local")),
            "APPDATA" => Some(home.join("roaming")),
            _ => None,
        });
        assert_eq!(
            serde_json::to_value(profiles).unwrap(),
            json!([
                {"browser":"brave","profile":"Default","name":"Default"},
                {"browser":"chrome","profile":"Default","name":"Default"},
                {"browser":"edge","profile":"Profile 3","name":"Profile 3"},
                {"browser":"firefox","profile":"12345678.default","name":"12345678.default"},
                {"browser":"firefox","profile":"release","name":"Work"},
                {"browser":"vivaldi","profile":"Default","name":"Default"}
            ])
        );
        fs::remove_dir_all(home).unwrap();
    }

    #[test]
    fn linux_deduplicates_firefox_ids_and_ignores_nonstandard_ini_paths() {
        let home = fixture(&[
            "xdg/google-chrome/Profile 4",
            "xdg/BraveSoftware/Brave-Browser/Default",
            "xdg/microsoft-edge/Default",
            ".config/microsoft-edge/Profile 2",
            "xdg/vivaldi/Default",
            "xdg/mozilla/firefox/abcd1234.default-release",
            ".mozilla/firefox/abcd1234.default-release",
            ".mozilla/firefox/legacy",
            ".mozilla/firefox/Crash Reports",
            ".mozilla/firefox/ignored",
            ".mozilla/firefox/-bad",
        ]);
        fs::write(
            home.join("xdg/mozilla/firefox/profiles.ini"),
            "[Profile1]\nName=Current\nPath=abcd1234.default-release\n",
        )
        .unwrap();
        fs::write(
            home.join(".mozilla/firefox/profiles.ini"),
            concat!(
                "[Profile0]\nName=Old\nPath=abcd1234.default-release\n",
                "[Profile1]\nPath=legacy\nName=Legacy\n",
                "[Profile2]\nIsRelative=0\nPath=/custom/ignored\n",
                "[Profile3]\nPath=../ignored\n",
                "[Profile4]\nPath=-bad\n",
                "[Install1]\nPath=ignored\n",
            ),
        )
        .unwrap();
        let profiles = discover_in("linux", &home, |key| {
            (key == "XDG_CONFIG_HOME").then(|| home.join("xdg"))
        });
        assert_eq!(
            serde_json::to_value(profiles).unwrap(),
            json!([
                {"browser":"brave","profile":"Default","name":"Default"},
                {"browser":"chrome","profile":"Profile 4","name":"Profile 4"},
                {"browser":"edge","profile":"Default","name":"Default"},
                {"browser":"firefox","profile":"abcd1234.default-release","name":"Current"},
                {"browser":"firefox","profile":"legacy","name":"Legacy"},
                {"browser":"vivaldi","profile":"Default","name":"Default"}
            ])
        );
        fs::remove_dir_all(home).unwrap();
    }
}
